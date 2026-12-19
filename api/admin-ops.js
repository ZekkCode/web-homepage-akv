import {
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  clearLocalCacheNamespace,
  fetchWithTimeout,
  getOrCreateRequestId,
  getSloSnapshot,
  getSupabaseServerConfig,
  jsonResponse,
  recordRequestSlo,
  requireOwnerAal2,
} from './_lib/shield.js'
import { DEFAULT_FEATURE_FLAGS, getAllFeatureFlags } from './_lib/featureFlags.js'
import { writeAdminAuditLog } from './_lib/audit.js'

const MAX_OPS_BODY_BYTES = 16 * 1024

export async function GET(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const auth = await requireOwnerAal2(request)
  if (!auth.ok) {
    recordRequestSlo(auth.status, Date.now() - started)
    return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status, {
      'X-Request-Id': requestId,
      ...(auth.headers || {}),
    })
  }

  const url = new URL(request.url)
  const resource = String(url.searchParams.get('resource') || 'slo').trim().toLowerCase()
  const supabase = getSupabaseServerConfig()

  if (resource === 'flags') {
    const flags = await getAllFeatureFlags({ fresh: true })
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, flags }, 200, { 'X-Request-Id': requestId })
  }

  if (resource === 'audit-logs') {
    let logs = []
    if (supabase.configured) {
      try {
        const res = await fetchWithTimeout(
          `${supabase.url}/rest/v1/admin_audit_logs?select=*&order=created_at.desc&limit=40`,
          {
            headers: {
              apikey: supabase.key,
              Authorization: `Bearer ${auth.token}`,
              Accept: 'application/json',
            },
          },
          4500,
          request.signal
        )
        if (res.ok) logs = await res.json().catch(() => [])
      } catch {
        // Tabel audit belum dimigrasi
      }
    }
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, logs: Array.isArray(logs) ? logs : [] }, 200, { 'X-Request-Id': requestId })
  }

  if (resource === 'payment-settings') {
    let settings = {
      google_sheet_url: '',
      google_form_buyer_url: '',
      google_form_edit_url: '',
      google_apps_script_url: '',
      show_gform_on_order: false,
      manual_payment_bank_label: '',
      manual_payment_account_name: 'Zakaria Mujur Prasetyo',
      manual_payment_instructions: '',
    }
    if (supabase.configured) {
      try {
        const res = await fetchWithTimeout(
          `${supabase.url}/rest/v1/admin_settings?id=eq.1&select=*&limit=1`,
          {
            headers: {
              apikey: supabase.key,
              Authorization: `Bearer ${auth.token}`,
              Accept: 'application/json',
            },
          },
          4500,
          request.signal
        )
        if (res.ok) {
          const rows = await res.json().catch(() => [])
          if (Array.isArray(rows) && rows[0]) {
            settings = { ...settings, ...rows[0] }
          }
        }
      } catch {
        // Fallback default
      }
    }
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, settings }, 200, { 'X-Request-Id': requestId })
  }

  // Default: resource === 'slo'
  let pendingSheetSyncCount = 0
  let pendingTransferCount = 0
  if (supabase.configured) {
    try {
      const [sheetRes, payRes] = await Promise.all([
        fetchWithTimeout(
          `${supabase.url}/rest/v1/bumper_orders?sheet_synced=eq.false&select=order_code&limit=100`,
          {
            headers: { apikey: supabase.key, Authorization: `Bearer ${auth.token}`, Accept: 'application/json' },
          },
          3500,
          request.signal
        ),
        fetchWithTimeout(
          `${supabase.url}/rest/v1/bumper_orders?payment_status=eq.pending_verification&select=order_code&limit=100`,
          {
            headers: { apikey: supabase.key, Authorization: `Bearer ${auth.token}`, Accept: 'application/json' },
          },
          3500,
          request.signal
        ),
      ])
      if (sheetRes.ok) {
        const rows = await sheetRes.json().catch(() => [])
        if (Array.isArray(rows)) pendingSheetSyncCount = rows.length
      }
      if (payRes.ok) {
        const rows = await payRes.json().catch(() => [])
        if (Array.isArray(rows)) pendingTransferCount = rows.length
      }
    } catch {
      // Non-fatal
    }
  }

  recordRequestSlo(200, Date.now() - started)
  return jsonResponse(
    {
      ok: true,
      slo: getSloSnapshot(),
      pendingSheetSyncCount,
      pendingTransferCount,
      owner: { email: auth.email, aal: auth.aal, mfaEnrolled: auth.mfaEnrolled },
    },
    200,
    { 'X-Request-Id': requestId }
  )
}

export async function POST(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) {
    recordRequestSlo(originCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status, { 'X-Request-Id': requestId })
  }

  const sizeCheck = checkPayloadSize(request, MAX_OPS_BODY_BYTES)
  if (!sizeCheck.ok) {
    recordRequestSlo(sizeCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status, { 'X-Request-Id': requestId })
  }

  const rl = await checkRateLimit(request, { bucket: 'admin-ops-write', limit: 30, windowSec: 60 })
  if (!rl.allowed) {
    recordRequestSlo(429, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Terlalu banyak permintaan admin.' }, 429, {
      'X-Request-Id': requestId,
      ...rl.headers,
    })
  }

  const auth = await requireOwnerAal2(request)
  if (!auth.ok) {
    recordRequestSlo(auth.status, Date.now() - started)
    return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status, {
      'X-Request-Id': requestId,
      ...(auth.headers || {}),
    })
  }

  const url = new URL(request.url)
  const body = await request.json().catch(() => ({}))
  const resource = String(url.searchParams.get('resource') || body?.resource || '').trim().toLowerCase()
  const supabase = getSupabaseServerConfig()
  if (!supabase.configured) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Supabase belum dikonfigurasi.' }, 503, { 'X-Request-Id': requestId })
  }

  if (resource === 'flags') {
    const key = String(body?.key || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
    if (!key) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Key feature flag tidak valid.' }, 400, { 'X-Request-Id': requestId })
    }
    const baseDesc = DEFAULT_FEATURE_FLAGS.find((f) => f.key === key)?.description || ''
    const row = {
      key,
      enabled: Boolean(body?.enabled),
      rollout_percent: Math.min(100, Math.max(0, Math.round(Number(body?.rollout_percent ?? 100)))),
      description: String(body?.description || baseDesc).slice(0, 300),
      updated_at: new Date().toISOString(),
    }

    const res = await fetchWithTimeout(
      `${supabase.url}/rest/v1/feature_flags?on_conflict=key`,
      {
        method: 'POST',
        headers: {
          apikey: supabase.key,
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify(row),
      },
      5000,
      request.signal
    )

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '')
      recordRequestSlo(502, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          error: `Gagal menyimpan feature flag ke Supabase (jalankan supabase/setup.sql terbaru). ${errTxt.slice(0, 120)}`,
        },
        502,
        { 'X-Request-Id': requestId }
      )
    }

    await clearLocalCacheNamespace('akv-flags')
    await writeAdminAuditLog(request, auth, {
      action: 'feature_flag_updated',
      target: key,
      meta: { enabled: row.enabled, rollout_percent: row.rollout_percent },
    })

    const flags = await getAllFeatureFlags({ fresh: true })
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, flags }, 200, { 'X-Request-Id': requestId, ...rl.headers })
  }

  if (resource === 'payment-settings') {
    const patch = {
      id: 1,
      manual_payment_bank_label: String(body?.manual_payment_bank_label || '').trim().slice(0, 140),
      manual_payment_account_name: String(body?.manual_payment_account_name || '').trim().slice(0, 140),
      manual_payment_instructions: String(body?.manual_payment_instructions || '').trim().slice(0, 2000),
      updated_at: new Date().toISOString(),
    }

    const res = await fetchWithTimeout(
      `${supabase.url}/rest/v1/admin_settings?on_conflict=id`,
      {
        method: 'POST',
        headers: {
          apikey: supabase.key,
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify(patch),
      },
      5000,
      request.signal
    )

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '')
      recordRequestSlo(502, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          error: `Gagal menyimpan instruksi pembayaran manual (jalankan supabase/setup.sql terbaru). ${errTxt.slice(0, 120)}`,
        },
        502,
        { 'X-Request-Id': requestId }
      )
    }

    await writeAdminAuditLog(request, auth, {
      action: 'payment_settings_updated',
      target: 'admin_settings',
      meta: { bankLabel: patch.manual_payment_bank_label, hasInstructions: Boolean(patch.manual_payment_instructions) },
    })

    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, settings: patch }, 200, { 'X-Request-Id': requestId, ...rl.headers })
  }

  recordRequestSlo(400, Date.now() - started)
  return jsonResponse({ ok: false, error: 'Resource admin-ops tidak dikenal.' }, 400, { 'X-Request-Id': requestId })
}
