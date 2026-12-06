import {
  checkRateLimit,
  fetchWithTimeout,
  getSupabaseServerConfig,
  jsonResponse,
} from './_lib/shield.js'

async function buildHealthResponse(request, includeBody = true) {
  const rl = await checkRateLimit(request, {
    bucket: 'health-probe',
    limit: 120,
    windowSec: 60,
  })
  if (!rl.allowed) {
    return jsonResponse(
      { ok: false, status: 'rate_limited', error: 'Terlalu banyak health probe.' },
      429,
      rl.headers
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
        `${supabase.url}/rest/v1/contact?select=id&limit=1`,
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
      console.error(JSON.stringify({ event: 'health_deep_failed', error: err?.message || String(err) }))
    }
  }

  const statusCode = deep && !upstreamOk ? 503 : 200
  const headers = {
    'Cache-Control': 'no-store, max-age=0',
    'X-AKV-Region': region,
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
      timestamp: new Date().toISOString(),
      upstream: {
        supabaseConfigured: supabase.configured,
        checked: deep,
        healthy: upstreamOk,
        latencyMs: upstreamLatencyMs,
      },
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
