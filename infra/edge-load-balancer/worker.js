/**
 * AKV Multi-Origin Edge Load Balancer & DDoS Shield (Cloudflare Workers)
 *
 * Fungsi utama:
 * 1. Memblokir exploit scanner & probe berbahaya di Cloudflare Edge (0 beban ke origin).
 * 2. Rate limiting terpisah untuk endpoint /api/* vs halaman publik (mendukung binding env.RATE_LIMITER).
 * 3. Load balancing multi-origin (mode "failover" atau "weighted" active-active) antara
 *    Origin Utama (Vercel) dan Origin Cadangan (Cloudflare Pages mirror).
 * 4. Automatic failover pada HTTP 5xx / timeout + streaming response tanpa buffer penuh di memori.
 * 5. Stale emergency cache fallback dari Cloudflare Edge Cache jika semua origin sedang sibuk/DDoS.
 * 6. Cron health check terjadwal ke /api/health pada origin utama & cadangan.
 */

const BLOCKED_PATH_PATTERNS = [
  /^\/\.env(?:\.|$)/i,
  /^\/\.git(?:\/|$)/i,
  /^\/wp-login\.php$/i,
  /^\/wp-admin(?:\/|$)/i,
  /^\/wp-content\/.*\.php$/i,
  /^\/xmlrpc\.php$/i,
  /^\/phpmyadmin(?:\/|$)/i,
  /^\/cgi-bin(?:\/|$)/i,
  /^\/vendor\/phpunit/i,
  /\.\.(?:\/|%2f)/i,
]

const FAILOVER_STATUS_CODES = new Set([500, 502, 503, 504, 520, 521, 522, 523, 524, 525, 526])

function isBlockedProbe(pathname, search) {
  if (BLOCKED_PATH_PATTERNS.some((re) => re.test(pathname))) return true
  if (search && /(?:\.\.%2f|<script|union\+select|etc\/passwd)/i.test(search)) return true
  return false
}

function secureRandomUnit() {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] / 0x100000000
}

function isCacheablePublicRequest(method, pathname) {
  if (method !== 'GET' && method !== 'HEAD') return false
  if (pathname.startsWith('/admin-akv') || pathname.startsWith('/admin') || pathname.startsWith('/login')) return false
  if (pathname.startsWith('/api/upload-r2') || pathname.startsWith('/api/health')) return false
  if (pathname.startsWith('/api/bumper-order')) return false
  if (pathname.startsWith('/lacak-order/')) return false
  return true
}

function canUseBackupOrigin(method, pathname) {
  if (method !== 'GET' && method !== 'HEAD') return false
  // API dinamis hanya dilayani origin utama (Vercel Functions); halaman statis & aset bisa di-load-balance ke mirror Pages
  if (pathname.startsWith('/api/')) return false
  return true
}

function buildOriginOrder(env, method, pathname) {
  const primary = String(env.PRIMARY_ORIGIN || '').trim().replace(/\/$/, '')
  const backup = String(env.BACKUP_ORIGIN || '').trim().replace(/\/$/, '')

  if (!primary) return []
  if (!backup || !canUseBackupOrigin(method, pathname)) {
    return [{ name: 'primary', origin: primary }]
  }

  const mode = String(env.LOAD_BALANCE_MODE || 'failover').trim().toLowerCase()
  if (mode === 'weighted') {
    const rawWeight = Number(env.PRIMARY_WEIGHT ?? 70)
    const primaryRatio = Number.isFinite(rawWeight) ? Math.min(100, Math.max(0, rawWeight)) / 100 : 0.7
    if (secureRandomUnit() < primaryRatio) {
      return [
        { name: 'primary', origin: primary },
        { name: 'backup', origin: backup },
      ]
    }
    return [
      { name: 'backup', origin: backup },
      { name: 'primary', origin: primary },
    ]
  }

  return [
    { name: 'primary', origin: primary },
    { name: 'backup', origin: backup },
  ]
}

function buildUpstreamHeaders(request, targetOriginUrl, clientIp) {
  const headers = new Headers(request.headers)
  headers.set('Host', targetOriginUrl.host)
  headers.set('X-Forwarded-Host', new URL(request.url).host)
  headers.set('X-Forwarded-Proto', 'https')
  if (clientIp) {
    headers.set('X-Real-IP', clientIp)
    const prev = headers.get('X-Forwarded-For')
    headers.set('X-Forwarded-For', prev ? `${prev}, ${clientIp}` : clientIp)
  }
  headers.set('X-AKV-LB-Proxy', 'cloudflare-worker')
  return headers
}

async function fetchOrigin(target, request, url, clientIp, timeoutMs) {
  const targetUrl = new URL(`${target.origin}${url.pathname}${url.search}`)
  const headers = buildUpstreamHeaders(request, targetUrl, clientIp)

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs),
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body
  }

  return await fetch(targetUrl.toString(), init)
}

function decorateResponse(upstreamRes, { originName, lbStatus, lbMode }) {
  const headers = new Headers(upstreamRes.headers)
  headers.set('X-AKV-LB-Origin', originName)
  headers.set('X-AKV-LB-Status', lbStatus)
  headers.set('X-AKV-LB-Mode', lbMode)
  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers,
  })
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url)
      const pathname = url.pathname
      const clientIp = request.headers.get('cf-connecting-ip') || '0.0.0.0'
      const lbMode = String(env.LOAD_BALANCE_MODE || 'failover').toLowerCase()
      const timeoutMs = Math.min(12000, Math.max(1500, Number(env.ORIGIN_TIMEOUT_MS || 4500)))

      // 1. Tolak probe exploit / scanner di Edge sebelum menyentuh origin
      if (isBlockedProbe(pathname, url.search)) {
        console.log(JSON.stringify({ event: 'edge_probe_blocked', path: pathname, method: request.method }))
        return new Response('Forbidden', {
          status: 403,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-AKV-LB-Status': 'blocked-probe',
          },
        })
      }

      // 2. Native Cloudflare Rate Limiting binding (opsional bila diaktifkan di wrangler.jsonc)
      const isApi = pathname.startsWith('/api/')
      const limiter = isApi ? env.API_RATE_LIMITER : env.PAGE_RATE_LIMITER
      if (limiter && typeof limiter.limit === 'function') {
        const rateKey = `${isApi ? 'api' : 'page'}:${clientIp}`
        const outcome = await limiter.limit({ key: rateKey })
        if (!outcome.success) {
          console.log(JSON.stringify({ event: 'edge_rate_limited', path: pathname, scope: isApi ? 'api' : 'page' }))
          return Response.json(
            { ok: false, error: 'Trafik dari koneksi ini sedang dibatasi sementara. Coba lagi sebentar lagi.' },
            {
              status: 429,
              headers: {
                'Retry-After': '30',
                'Cache-Control': 'no-store',
                'X-AKV-LB-Status': 'rate-limited',
              },
            }
          )
        }
      }

      const cacheable = isCacheablePublicRequest(request.method, pathname)
      const edgeCache = typeof caches !== 'undefined' ? caches.default : null
      const cacheKey = cacheable ? new Request(url.toString(), { method: 'GET' }) : null

      // 3. Cek Cloudflare Edge Cache untuk permintaan GET publik (menyerap DDoS statis di Edge)
      if (cacheable && edgeCache && cacheKey && request.method === 'GET') {
        const cached = await edgeCache.match(cacheKey)
        if (cached) {
          return decorateResponse(cached, { originName: 'edge-cache', lbStatus: 'hit', lbMode })
        }
      }

      // 4. Tentukan urutan origin (failover atau weighted load balancing)
      const targets = buildOriginOrder(env, request.method, pathname)
      if (targets.length === 0) {
        return Response.json(
          { ok: false, error: 'PRIMARY_ORIGIN belum dikonfigurasi pada Cloudflare Worker.' },
          { status: 503, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      let lastResponse = null
      let lastError = null

      for (let idx = 0; idx < targets.length; idx += 1) {
        const target = targets[idx]
        try {
          const upstreamRes = await fetchOrigin(target, request, url, clientIp, timeoutMs)
          const shouldFailover = FAILOVER_STATUS_CODES.has(upstreamRes.status) && idx < targets.length - 1
          if (shouldFailover) {
            console.error(
              JSON.stringify({
                event: 'origin_failover_status',
                failedOrigin: target.name,
                status: upstreamRes.status,
                path: pathname,
              })
            )
            // Batalkan body stream yang tidak dipakai agar koneksi segera dibebaskan
            if (upstreamRes.body) {
              ctx.waitUntil(upstreamRes.body.cancel().catch(() => {}))
            }
            lastResponse = upstreamRes
            continue
          }

          const lbStatus = idx === 0 ? 'primary-ok' : 'failover-ok'
          const response = decorateResponse(upstreamRes, {
            originName: target.name,
            lbStatus,
            lbMode,
          })

          // Simpan respons GET 200 yang bisa di-cache ke Edge Cache via ctx.waitUntil()
          if (cacheable && edgeCache && cacheKey && request.method === 'GET' && response.status === 200) {
            const cacheControl = response.headers.get('Cache-Control') || ''
            if (!/no-store|private/i.test(cacheControl)) {
              const toStore = response.clone()
              ctx.waitUntil(edgeCache.put(cacheKey, toStore).catch(() => {}))
            }
          }

          return response
        } catch (err) {
          lastError = err
          console.error(
            JSON.stringify({
              event: 'origin_fetch_error',
              failedOrigin: target.name,
              path: pathname,
              error: err instanceof Error ? err.message : String(err),
            })
          )
        }
      }

      // 5. Degraded mode: jika /api/public-content gagal di origin saat DDoS, kembalikan payload fallback aman
      if (pathname === '/api/public-content' && request.method === 'GET') {
        return Response.json(
          { ok: true, source: 'edge-fallback', degraded: true, data: {} },
          {
            status: 200,
            headers: {
              'Cache-Control': 'public, max-age=10, s-maxage=20',
              'X-AKV-LB-Origin': 'edge-fallback',
              'X-AKV-LB-Status': 'degraded-fallback',
              'X-AKV-LB-Mode': lbMode,
            },
          }
        )
      }

      if (lastResponse) {
        return decorateResponse(lastResponse, {
          originName: targets[targets.length - 1].name,
          lbStatus: 'all-origins-degraded',
          lbMode,
        })
      }

      return Response.json(
        {
          ok: false,
          error: 'Seluruh origin sedang padat. Mohon coba muat ulang beberapa saat lagi.',
          detail: lastError instanceof Error ? lastError.message : undefined,
        },
        {
          status: 503,
          headers: {
            'Retry-After': '10',
            'Cache-Control': 'no-store',
            'X-AKV-LB-Status': 'service-unavailable',
          },
        }
      )
    } catch (error) {
      console.error(
        JSON.stringify({
          event: 'worker_unhandled_error',
          error: error instanceof Error ? error.message : String(error),
        })
      )
      return Response.json({ ok: false, error: 'Internal load balancer error' }, { status: 500 })
    }
  },

  /** Cron active health check ke origin utama & cadangan untuk observabilitas Workers Logs. */
  async scheduled(_controller, env, ctx) {
    const primary = String(env.PRIMARY_ORIGIN || '').trim().replace(/\/$/, '')
    const backup = String(env.BACKUP_ORIGIN || '').trim().replace(/\/$/, '')
    const healthPath = String(env.HEALTH_CHECK_PATH || '/api/health')

    const checks = []
    if (primary) checks.push({ name: 'primary', url: `${primary}${healthPath}` })
    if (backup) checks.push({ name: 'backup', url: `${backup}/` })

    const runChecks = Promise.all(
      checks.map(async (item) => {
        const started = Date.now()
        try {
          const res = await fetch(item.url, {
            method: 'GET',
            signal: AbortSignal.timeout(4000),
          })
          if (res.body) await res.body.cancel().catch(() => {})
          console.log(
            JSON.stringify({
              event: 'lb_health_probe',
              origin: item.name,
              status: res.status,
              ok: res.ok,
              latencyMs: Date.now() - started,
            })
          )
        } catch (err) {
          console.error(
            JSON.stringify({
              event: 'lb_health_probe_failed',
              origin: item.name,
              latencyMs: Date.now() - started,
              error: err instanceof Error ? err.message : String(err),
            })
          )
        }
      })
    )

    ctx.waitUntil(runChecks)
  },
}
