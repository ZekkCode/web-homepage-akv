import {
  fetchWithTimeout,
  getOrCreateRequestId,
  getSupabaseServerConfig,
  jsonResponse,
  logStructured,
  recordRequestSlo,
} from './_lib/shield.js'
import { syncOrderToGoogleSheet, verifyWebhookSecret } from './_lib/googleSheet.js'
import { isFeatureEnabled } from './_lib/featureFlags.js'

async function runSheetOutboxCron(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const cronSecret = String(process.env.CRON_SECRET || '').trim()
  if (!cronSecret) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse({ ok: false, error: 'CRON_SECRET belum dikonfigurasi di Vercel.' }, 503, {
      'X-Request-Id': requestId,
    })
  }

  const authHeader = request.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!verifyWebhookSecret(bearer, cronSecret)) {
    recordRequestSlo(401, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Token cron tidak valid.' }, 401, { 'X-Request-Id': requestId })
  }

  const syncEnabled = await isFeatureEnabled('google_sheet_sync', 'cron')
  if (!syncEnabled) {
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, skipped: true, reason: 'google_sheet_sync_disabled' }, 200, {
      'X-Request-Id': requestId,
    })
  }

  const supabase = getSupabaseServerConfig()
  const dbKey = supabase.serviceRoleKey || supabase.key
  if (!supabase.configured || !supabase.serviceRoleKey) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse(
      { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY diperlukan untuk menjalankan Cron outbox retry.' },
      503,
      { 'X-Request-Id': requestId }
    )
  }

  try {
    const listRes = await fetchWithTimeout(
      `${supabase.url}/rest/v1/bumper_orders?sheet_synced=eq.false&order=created_at.asc&limit=20`,
      {
        headers: {
          apikey: dbKey,
          Authorization: `Bearer ${dbKey}`,
          Accept: 'application/json',
        },
      },
      6000,
      request.signal
    )

    if (!listRes.ok) {
      recordRequestSlo(502, Date.now() - started)
      return jsonResponse({ ok: false, error: `Gagal membaca outbox order (HTTP ${listRes.status}).` }, 502, {
        'X-Request-Id': requestId,
      })
    }

    const pending = await listRes.json().catch(() => [])
    if (!Array.isArray(pending) || pending.length === 0) {
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, processed: 0, synced: 0, failed: 0 }, 200, { 'X-Request-Id': requestId })
    }

    let synced = 0
    let failed = 0
    for (const order of pending) {
      const r = await syncOrderToGoogleSheet(order)
      if (r.ok) {
        synced += 1
        await fetchWithTimeout(
          `${supabase.url}/rest/v1/bumper_orders?order_code=eq.${encodeURIComponent(order.order_code)}`,
          {
            method: 'PATCH',
            headers: {
              apikey: dbKey,
              Authorization: `Bearer ${dbKey}`,
              'Content-Type': 'application/json',
              Prefer: 'return=minimal',
            },
            body: JSON.stringify({ sheet_synced: true, sheet_sync_error: '' }),
          },
          4000
        ).catch(() => {})
      } else {
        failed += 1
        await fetchWithTimeout(
          `${supabase.url}/rest/v1/bumper_orders?order_code=eq.${encodeURIComponent(order.order_code)}`,
          {
            method: 'PATCH',
            headers: {
              apikey: dbKey,
              Authorization: `Bearer ${dbKey}`,
              'Content-Type': 'application/json',
              Prefer: 'return=minimal',
            },
            body: JSON.stringify({ sheet_sync_error: String(r.error || 'Sync failed').slice(0, 240) }),
          },
          4000
        ).catch(() => {})
        if (r.circuitOpen) break
      }
    }

    logStructured('info', 'cron_sheet_outbox_done', { requestId, processed: pending.length, synced, failed })
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, processed: pending.length, synced, failed }, 200, { 'X-Request-Id': requestId })
  } catch (err) {
    logStructured('error', 'cron_sheet_outbox_error', { requestId, error: err?.message || String(err) })
    recordRequestSlo(500, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Terjadi kesalahan saat menjalankan outbox cron.' }, 500, {
      'X-Request-Id': requestId,
    })
  }
}

export async function GET(request) {
  return runSheetOutboxCron(request)
}

export async function POST(request) {
  return runSheetOutboxCron(request)
}
