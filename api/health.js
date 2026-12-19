import {
  checkRateLimit,
  fetchWithTimeout,
  getOrCreateRequestId,
  getSloSnapshot,
  getSupabaseServerConfig,
  jsonResponse,
  recordRequestSlo,
} from './_lib/shield.js'

async function buildHealthResponse(request, includeBody = true) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)
  const rl = await checkRateLimit(request, {
    bucket: 'health-probe',
    limit: 120,
    windowSec: 60,
  })
  if (!rl.allowed) {
    recordRequestSlo(429, Date.now() - started)
    return jsonResponse(
      { ok: false, status: 'rate_limited', error: 'Terlalu banyak health probe.' },
      429,
      { 'X-Request-Id': requestId, ...rl.headers }
    )
  }

  const url = new URL(request.url)
  const deep = url.searchParams.get('deep') === '1'
  const region = process.env.VERCEL_REGION || 'local'
  const supabase = getSupabaseServerConfig()

  let upstreamOk = true
  let upstreamLatencyMs = null

  if (deep && supabase.configured) {
    const start = Date.now()
    try {
      const res = await fetchWithTimeout(
        `${supabase.readUrl}/rest/v1/contact?select=id&limit=1`,
        {
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${supabase.key}`,
            Accept: 'application/json',
          },
        },
        2500,
        request.signal
      )
      upstreamLatencyMs = Date.now() - start
      upstreamOk = res.ok
    } catch (err) {
      upstreamLatencyMs = Date.now() - start
      upstreamOk = false
      console.error(JSON.stringify({ event: 'health_deep_failed', requestId, error: err?.message || String(err) }))
    }
  }

  const statusCode = deep && !upstreamOk ? 503 : 200
  recordRequestSlo(statusCode, Date.now() - started)

  const headers = {
    'Cache-Control': 'no-store, max-age=0',
    'X-AKV-Region': region,
    'X-Request-Id': requestId,
    ...rl.headers,
  }

  if (!includeBody) {
    return new Response(null, { status: statusCode, headers })
  }

  return jsonResponse(
    {
      ok: statusCode === 200,
      status: statusCode === 200 ? 'healthy' : 'degraded',
      service: 'akv-web',
      region,
      poolerMode: 'supavisor-https',
      timestamp: new Date().toISOString(),
      upstream: {
        supabaseConfigured: supabase.configured,
        readReplicaEnabled: supabase.readUrl !== supabase.url,
        checked: deep,
        healthy: upstreamOk,
        latencyMs: upstreamLatencyMs,
      },
      slo: getSloSnapshot(),
    },
    statusCode,
    headers
  )
}

export async function GET(request) {
  return buildHealthResponse(request, true)
}

export async function HEAD(request) {
  return buildHealthResponse(request, false)
}
