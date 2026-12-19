import { getCache, invalidateByTag } from '@vercel/functions'
import {
  checkRateLimit,
  checkSameOrigin,
  clearLocalCacheNamespace,
  createCircuitBreaker,
  fetchWithTimeout,
  getOrCreateRequestId,
  getSupabaseServerConfig,
  jsonResponse,
  readCachedValue,
  recordRequestSlo,
  requireOwnerAal2,
  writeCachedValue,
} from './_lib/shield.js'
import { getAllFeatureFlags, toPublicFlagsMap } from './_lib/featureFlags.js'
import { writeAdminAuditLog } from './_lib/audit.js'

const CACHE_NAMESPACE = 'akv-public'
const FRESH_KEY = 'snapshot-v1'
const STALE_KEY = 'snapshot-stale-v1'
const CACHE_TAG = 'akv-public-content'
const FRESH_TTL_SEC = 120
const STALE_TTL_SEC = 86400

const supabaseCircuit = createCircuitBreaker({
  name: 'supabase-public-content',
  failureThreshold: 3,
  cooldownMs: 30000,
})

async function fetchSupabaseRest(supabase, path, signal) {
  const res = await fetchWithTimeout(
    `${supabase.readUrl}/rest/v1/${path}`,
    {
      headers: {
        apikey: supabase.key,
        Authorization: `Bearer ${supabase.key}`,
        Accept: 'application/json',
      },
    },
    4500,
    signal
  )
  if (!res.ok) {
    if (res.status >= 500) {
      throw new Error(`Supabase HTTP ${res.status} on ${path}`)
    }
    return null
  }
  return await res.json()
}

async function fetchPublicSnapshot(supabase, signal) {
  const queries = [
    ['contact', 'contact?select=*&limit=1'],
    ['services', 'services?select=*&order=id'],
    ['portfolioItems', 'portfolio_items?select=*&order=id'],
    ['testimonials', 'testimonials?select=*&order=id'],
    ['teamMembers', 'team_members?select=*&order=id'],
    ['pricingPackages', 'pricing_packages?select=*&order=id'],
    ['faqs', 'faqs?select=*&order=id'],
    ['promoPopups', 'promo_popups?select=*&order=sort_order.asc,id.asc'],
    ['articles', 'articles?select=*&order=sort_order.asc,id.desc'],
  ]

  let hardErrors = 0
  const results = await Promise.all(
    queries.map(async ([name, path]) => {
      try {
        const data = await fetchSupabaseRest(supabase, path, signal)
        return [name, data]
      } catch (err) {
        hardErrors += 1
        console.error(JSON.stringify({ event: 'public_content_table_error', table: name, error: err?.message || String(err) }))
        return [name, null]
      }
    })
  )

  if (hardErrors >= 5) {
    throw new Error(`Supabase upstream degraded (${hardErrors} table errors)`)
  }

  const data = {}
  for (const [name, raw] of results) {
    if (name === 'contact') {
      if (Array.isArray(raw) && raw[0]) {
        const { id, ...rest } = raw[0]
        data.contact = rest
      }
    } else if (Array.isArray(raw) && raw.length > 0) {
      data[name] = raw
    }
  }

  const flagsList = await getAllFeatureFlags()
  data.featureFlags = toPublicFlagsMap(flagsList, 'public')

  return data
}

const CDN_OK_HEADERS = {
  'Cache-Control': 'public, max-age=30, s-maxage=120, stale-while-revalidate=86400, stale-if-error=86400',
  'Vercel-CDN-Cache-Control': 'public, s-maxage=120, stale-while-revalidate=86400',
  'Vercel-Cache-Tag': CACHE_TAG,
}

const CDN_DEGRADED_HEADERS = {
  'Cache-Control': 'public, max-age=10, s-maxage=20, stale-while-revalidate=300',
  'Vercel-CDN-Cache-Control': 'public, s-maxage=20, stale-while-revalidate=300',
  'Vercel-Cache-Tag': CACHE_TAG,
}

/**
 * GET /api/public-content
 * Shielding layer di Edge CDN + Vercel Runtime Cache agar lonjakan trafik / DDoS
 * dilayani dari CDN/Cache tanpa membanjiri Supabase REST secara langsung.
 */
export async function GET(request) {
  const rl = await checkRateLimit(request, {
    bucket: 'public-content-get',
    limit: 120,
    windowSec: 60,
  })
  if (!rl.allowed) {
    return jsonResponse(
      { ok: false, error: 'Terlalu banyak permintaan konten. Coba sebentar lagi.' },
      429,
      rl.headers
    )
  }

  const region = process.env.VERCEL_REGION || 'local'

  const cachedFresh = await readCachedValue(CACHE_NAMESPACE, FRESH_KEY)
  if (cachedFresh) {
    return jsonResponse(
      {
        ok: true,
        source: 'cache',
        degraded: false,
        region,
        fetchedAt: cachedFresh.fetchedAt,
        data: cachedFresh.data,
      },
      200,
      { ...CDN_OK_HEADERS, 'X-AKV-Shield': 'runtime-hit' }
    )
  }

  const supabase = getSupabaseServerConfig()
  if (!supabase.configured || supabaseCircuit.isOpen()) {
    const stale = await readCachedValue(CACHE_NAMESPACE, STALE_KEY)
    return jsonResponse(
      {
        ok: true,
        source: stale ? 'stale-cache' : 'fallback',
        degraded: true,
        region,
        fetchedAt: stale?.fetchedAt || null,
        data: stale?.data || {},
      },
      200,
      {
        ...CDN_DEGRADED_HEADERS,
        'X-AKV-Shield': supabaseCircuit.isOpen() ? 'circuit-open' : 'unconfigured',
      }
    )
  }

  try {
    const data = await fetchPublicSnapshot(supabase, request.signal)
    supabaseCircuit.recordSuccess()

    const payload = { fetchedAt: new Date().toISOString(), data }
    await Promise.all([
      writeCachedValue(CACHE_NAMESPACE, FRESH_KEY, payload, {
        ttlSec: FRESH_TTL_SEC,
        tags: [CACHE_TAG],
      }),
      writeCachedValue(CACHE_NAMESPACE, STALE_KEY, payload, {
        ttlSec: STALE_TTL_SEC,
        tags: [CACHE_TAG],
      }),
    ])

    return jsonResponse(
      {
        ok: true,
        source: 'origin',
        degraded: false,
        region,
        fetchedAt: payload.fetchedAt,
        data,
      },
      200,
      { ...CDN_OK_HEADERS, 'X-AKV-Shield': 'origin-fresh' }
    )
  } catch (err) {
    supabaseCircuit.recordFailure(err?.message || String(err))
    const stale = await readCachedValue(CACHE_NAMESPACE, STALE_KEY)
    return jsonResponse(
      {
        ok: true,
        source: stale ? 'stale-error' : 'fallback',
        degraded: true,
        region,
        fetchedAt: stale?.fetchedAt || null,
        data: stale?.data || {},
      },
      200,
      { ...CDN_DEGRADED_HEADERS, 'X-AKV-Shield': 'stale-fallback' }
    )
  }
}

/**
 * POST /api/public-content
 * Khusus admin terverifikasi: bersihkan cache CDN & Runtime Cache setelah perubahan CMS disimpan.
 */
export async function POST(request) {
  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status)

  const rl = await checkRateLimit(request, {
    bucket: 'public-content-purge',
    limit: 20,
    windowSec: 60,
  })
  if (!rl.allowed) {
    return jsonResponse({ ok: false, error: 'Batas penyegaran cache tercapai.' }, 429, rl.headers)
  }

  const auth = await requireOwnerAal2(request)
  if (!auth.ok) {
    return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status, auth.headers || {})
  }

  await clearLocalCacheNamespace(CACHE_NAMESPACE)
  await clearLocalCacheNamespace('akv-flags')

  if (process.env.VERCEL) {
    try {
      await Promise.allSettled([
        invalidateByTag(CACHE_TAG),
        getCache({ namespace: CACHE_NAMESPACE }).expireTag(CACHE_TAG),
      ])
    } catch (err) {
      console.error(JSON.stringify({ event: 'cache_purge_error', error: err?.message || String(err) }))
    }
  }

  // Opsional: purge Cloudflare Edge cache bila CLOUDFLARE_ZONE_ID & CLOUDFLARE_API_TOKEN diset
  const cfZone = String(process.env.CLOUDFLARE_ZONE_ID || '').trim()
  const cfToken = String(process.env.CLOUDFLARE_API_TOKEN || '').trim()
  if (cfZone && cfToken) {
    await fetchWithTimeout(
      `https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(cfZone)}/purge_cache`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ purge_everything: true }),
      },
      4000
    ).catch(() => {})
  }

  await writeAdminAuditLog(request, auth, { action: 'cms_cache_invalidated', target: CACHE_TAG })

  return jsonResponse({ ok: true, invalidated: CACHE_TAG, requestId: getOrCreateRequestId(request) }, 200, rl.headers)
}
