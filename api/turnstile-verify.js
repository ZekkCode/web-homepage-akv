import {
  TURNSTILE_COOKIE_NAME,
  buildCookieHeader,
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  getOrCreateRequestId,
  getRequestHost,
  isTurnstileConfigured,
  jsonResponse,
  parseCookies,
  recordRequestSlo,
  verifyTurnstileToken,
} from './_lib/shield.js'
import { isFeatureEnabled } from './_lib/featureFlags.js'

const GATE_COOKIE_TTL_SEC = 6 * 60 * 60 // 6 jam sesuai blueprint

/**
 * GET /api/turnstile-verify
 * Cek apakah pengunjung perlu melewati Turnstile Entry Gate (cookie HttpOnly 6 jam).
 */
export async function GET(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)
  const reqHost = getRequestHost(request)
  const isLoopback = reqHost === 'localhost' || reqHost === '127.0.0.1'
  const configured = isTurnstileConfigured() && !isLoopback
  const gateEnabled = configured ? await isFeatureEnabled('turnstile_entry_gate', 'entry') : false
  const cookies = parseCookies(request)
  const verified = cookies[TURNSTILE_COOKIE_NAME] === '1'

  recordRequestSlo(200, Date.now() - started)
  return jsonResponse(
    {
      ok: true,
      configured,
      required: gateEnabled && !verified,
      verified: verified || !gateEnabled,
    },
    200,
    { 'X-Request-Id': requestId }
  )
}

/**
 * POST /api/turnstile-verify
 * Verifikasi token Cloudflare Turnstile ke siteverify + cek hostname -> set cookie HttpOnly 6 jam.
 */
export async function POST(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) {
    recordRequestSlo(originCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status, { 'X-Request-Id': requestId })
  }

  const sizeCheck = checkPayloadSize(request, 4 * 1024)
  if (!sizeCheck.ok) {
    recordRequestSlo(sizeCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status, { 'X-Request-Id': requestId })
  }

  const rl = await checkRateLimit(request, {
    bucket: 'turnstile-verify',
    limit: 20,
    windowSec: 60,
  })
  if (!rl.allowed) {
    recordRequestSlo(429, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Terlalu banyak percobaan verifikasi.' }, 429, {
      'X-Request-Id': requestId,
      ...rl.headers,
    })
  }

  const body = await request.json().catch(() => ({}))
  const verify = await verifyTurnstileToken(request, body?.token)
  if (!verify.ok) {
    recordRequestSlo(verify.status || 403, Date.now() - started)
    return jsonResponse({ ok: false, error: verify.error }, verify.status || 403, {
      'X-Request-Id': requestId,
      ...rl.headers,
    })
  }

  const cookieHeader = buildCookieHeader(TURNSTILE_COOKIE_NAME, '1', {
    maxAge: GATE_COOKIE_TTL_SEC,
    httpOnly: true,
    sameSite: 'Lax',
  })

  recordRequestSlo(200, Date.now() - started)
  return jsonResponse(
    { ok: true, verified: true, ttlSec: GATE_COOKIE_TTL_SEC },
    200,
    {
      'X-Request-Id': requestId,
      'Set-Cookie': cookieHeader,
      ...rl.headers,
    }
  )
}
