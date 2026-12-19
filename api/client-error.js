import { waitUntil } from '@vercel/functions'
import {
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  getOrCreateRequestId,
  jsonResponse,
  recordRequestSlo,
} from './_lib/shield.js'
import { sendSystemErrorAlert } from './_lib/notify.js'

const MAX_ERROR_BODY_BYTES = 8 * 1024

/**
 * POST /api/client-error
 * Menangkap crash runtime frontend (ErrorBoundary) -> structured log + ALERT_WEBHOOK_URL.
 */
export async function POST(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) {
    recordRequestSlo(originCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status, { 'X-Request-Id': requestId })
  }

  const sizeCheck = checkPayloadSize(request, MAX_ERROR_BODY_BYTES)
  if (!sizeCheck.ok) {
    recordRequestSlo(sizeCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status, { 'X-Request-Id': requestId })
  }

  const rl = await checkRateLimit(request, {
    bucket: 'client-error-report',
    limit: 15,
    windowSec: 60,
  })
  if (!rl.allowed) {
    recordRequestSlo(429, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Rate limit client error tercapai.' }, 429, {
      'X-Request-Id': requestId,
      ...rl.headers,
    })
  }

  const body = await request.json().catch(() => ({}))
  const message = String(body?.message || 'Unhandled React Error').slice(0, 350)
  const path = String(body?.path || '/').slice(0, 180)
  const stack = String(body?.stack || '').slice(0, 500)

  const alertPromise = sendSystemErrorAlert({
    title: 'Client Runtime Crash (ErrorBoundary)',
    message,
    requestId,
    path,
    details: { stack, ua: String(request.headers.get('user-agent') || '').slice(0, 120) },
  }).catch(() => {})

  if (typeof waitUntil === 'function') {
    try {
      waitUntil(alertPromise)
    } catch {
      await alertPromise
    }
  } else {
    await alertPromise
  }

  recordRequestSlo(202, Date.now() - started)
  return jsonResponse({ ok: true, requestId }, 202, { 'X-Request-Id': requestId, ...rl.headers })
}
