import { waitUntil } from '@vercel/functions'
import {
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  createLoadShedder,
  fetchWithTimeout,
  getOrCreateRequestId,
  getSupabaseServerConfig,
  isTurnstileConfigured,
  jsonResponse,
  logStructured,
  recordRequestSlo,
  requireOwnerAal2,
  verifyTurnstileToken,
} from './_lib/shield.js'
import { sendOrderNotifications, sendSystemErrorAlert } from './_lib/notify.js'
import { syncOrderToGoogleSheet, verifyWebhookSecret } from './_lib/googleSheet.js'
import { getIdempotentResponse, saveIdempotentResponse } from './_lib/idempotency.js'
import { validateStageTransition } from './_lib/orderFsm.js'
import { isFeatureEnabled } from './_lib/featureFlags.js'
import { writeAdminAuditLog } from './_lib/audit.js'
import { validateOrderBriefAntiSpam } from '../src/utils/orderValidation.js'

const MAX_ORDER_BODY_BYTES = 16 * 1024 // 16 KB
const CODE_PATTERN = /^[A-Z0-9-]{5,24}$/
const MIN_HUMAN_FILL_MS = 600
const ALLOWED_SERVICES = new Set(['bumper', 'video', 'grafis', 'branding', 'dokumen', 'website'])

export const liveOrderLoadShedder = createLoadShedder({ name: 'live-order', maxInflight: 150 })

function normalizeWhatsappIntl(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) return `62${digits}`
  return digits
}

function normalizeCode(raw = '') {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '')
}

function clampText(val, maxLen) {
  return String(val || '').trim().slice(0, maxLen)
}

async function markOrderSheetSynced(supabase, orderCode, synced, errMsg = '') {
  const dbKey = supabase.serviceRoleKey
  if (!supabase.configured || !dbKey || !orderCode) return
  try {
    await fetchWithTimeout(
      `${supabase.url}/rest/v1/bumper_orders?order_code=eq.${encodeURIComponent(orderCode)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: dbKey,
          Authorization: `Bearer ${dbKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          sheet_synced: Boolean(synced),
          sheet_sync_error: synced ? '' : String(errMsg || '').slice(0, 240),
        }),
      },
      4000
    )
  } catch {
    // Non-fatal
  }
}

/**
 * GET /api/bumper-order
 * - mode=config: public-safe order config (Google Form URL, Kill Switch order_form_open, manual payment flag)
 * - mode=invoice&code=...&t=...: Invoice + instruksi transfer manual (khusus token valid / Admin)
 * - code=...: pelacakan order publik (read replica support + Edge cache singkat)
 */
export async function GET(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const rl = await checkRateLimit(request, {
    bucket: 'bumper-track-get',
    limit: 30,
    windowSec: 60,
  })
  if (!rl.allowed) {
    recordRequestSlo(429, Date.now() - started)
    return jsonResponse(
      {
        ok: false,
        rateLimited: true,
        retryAfter: rl.retryAfterSec,
        error: `Terlalu banyak pencarian kode order. Coba lagi dalam ${rl.retryAfterSec} detik.`,
      },
      429,
      { 'X-Request-Id': requestId, ...rl.headers }
    )
  }

  const url = new URL(request.url)
  const code = normalizeCode(url.searchParams.get('code') || '')
  const mode = String(url.searchParams.get('mode') || '').trim().toLowerCase()
  const invoiceToken = String(url.searchParams.get('t') || '').trim().slice(0, 64)

  // Public-safe order config
  if (mode === 'config') {
    const envFormUrl = String(process.env.VITE_GOOGLE_FORM_URL || '').trim()
    const [orderFormOpen, manualPaymentEnabled] = await Promise.all([
      isFeatureEnabled('order_form_open', 'order-config'),
      isFeatureEnabled('manual_payment_enabled', 'order-config'),
    ])
    const supabase = getSupabaseServerConfig()
    let googleFormUrl = envFormUrl
    if (supabase.configured) {
      try {
        const cfgRes = await fetchWithTimeout(
          `${supabase.readUrl}/rest/v1/rpc/get_public_order_config`,
          {
            method: 'POST',
            headers: {
              apikey: supabase.key,
              Authorization: `Bearer ${supabase.key}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: '{}',
          },
          3500,
          request.signal
        )
        if (cfgRes.ok) {
          const cfg = await cfgRes.json().catch(() => null)
          const dbUrl = String(cfg?.google_form_url || '').trim()
          if (dbUrl) googleFormUrl = dbUrl
        }
      } catch {
        // Fallback ke env
      }
    }
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse(
      {
        ok: true,
        google_form_url: googleFormUrl,
        order_form_open: orderFormOpen,
        manual_payment_enabled: manualPaymentEnabled,
        turnstile_configured: isTurnstileConfigured(),
      },
      200,
      {
        'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=120',
        'X-Request-Id': requestId,
      }
    )
  }

  // Optional Turnstile check when explicitly triggered from public track search form
  if (request.headers.get('x-akv-verify-turnstile') === '1') {
    const tToken = request.headers.get('x-turnstile-token') || url.searchParams.get('turnstile') || ''
    const tv = await verifyTurnstileToken(request, tToken)
    if (!tv.ok) {
      recordRequestSlo(tv.status || 403, Date.now() - started)
      return jsonResponse({ ok: false, error: tv.error }, tv.status || 403, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }
  }

  if (!CODE_PATTERN.test(code)) {
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse(
      { ok: true, found: false, order: null, error: 'Format kode order tidak valid.' },
      200,
      { 'X-Request-Id': requestId, ...rl.headers }
    )
  }

  const supabase = getSupabaseServerConfig()
  if (!supabase.configured) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
      'X-Request-Id': requestId,
      ...rl.headers,
    })
  }

  if (mode === 'invoice') {
    try {
      const [res, manualEnabled] = await Promise.all([
        fetchWithTimeout(
          `${supabase.readUrl}/rest/v1/rpc/get_order_invoice`,
          {
            method: 'POST',
            headers: {
              apikey: supabase.key,
              Authorization: `Bearer ${supabase.key}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ p_order_code: code, p_token: invoiceToken }),
          },
          5000,
          request.signal
        ),
        isFeatureEnabled('manual_payment_enabled', code),
      ])
      if (!res.ok) {
        if (res.status === 404 || res.status >= 500) {
          recordRequestSlo(503, Date.now() - started)
          return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
            'X-Request-Id': requestId,
            ...rl.headers,
          })
        }
        recordRequestSlo(res.status, Date.now() - started)
        return jsonResponse({ ok: false, found: false, error: 'Invoice tidak dapat diakses.' }, res.status, {
          'X-Request-Id': requestId,
          ...rl.headers,
        })
      }
      const data = await res.json()
      const row = Array.isArray(data) ? data[0] : data
      if (!row?.order_code) {
        recordRequestSlo(200, Date.now() - started)
        return jsonResponse(
          { ok: true, found: false, order: null },
          200,
          { 'Cache-Control': 'private, no-store', 'X-Request-Id': requestId, ...rl.headers }
        )
      }
      const enriched = manualEnabled ? row : { ...row, manual_payment: null }
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse(
        { ok: true, found: true, source: 'supabase', order: enriched, manual_payment_enabled: manualEnabled },
        200,
        { 'Cache-Control': 'private, no-store', 'X-Request-Id': requestId, ...rl.headers }
      )
    } catch (err) {
      logStructured('error', 'invoice_gateway_error', { requestId, error: err?.message || String(err) })
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }
  }

  try {
    const res = await fetchWithTimeout(
      `${supabase.readUrl}/rest/v1/rpc/track_bumper_order`,
      {
        method: 'POST',
        headers: {
          apikey: supabase.key,
          Authorization: `Bearer ${supabase.key}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ p_order_code: code }),
      },
      5000,
      request.signal
    )

    if (!res.ok) {
      if (res.status === 404 || res.status >= 500) {
        recordRequestSlo(503, Date.now() - started)
        return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
          'X-Request-Id': requestId,
          ...rl.headers,
        })
      }
      const errJson = await res.json().catch(() => null)
      recordRequestSlo(res.status, Date.now() - started)
      return jsonResponse(
        { ok: false, found: false, error: errJson?.message || 'Gagal memeriksa status order.' },
        res.status,
        { 'X-Request-Id': requestId, ...rl.headers }
      )
    }

    const data = await res.json()
    const row = Array.isArray(data) ? data[0] : data
    if (!row?.order_code) {
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, found: false, order: null }, 200, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }

    const wantsFresh = url.searchParams.get('fresh') === '1'
    const cacheHeaders = wantsFresh
      ? {
          'Cache-Control': 'no-store, max-age=0',
          'Vercel-CDN-Cache-Control': 'no-store',
        }
      : {
          'Cache-Control': 'public, max-age=0, s-maxage=10, stale-while-revalidate=30',
          'Vercel-CDN-Cache-Control': 'public, s-maxage=10, stale-while-revalidate=30',
        }

    recordRequestSlo(200, Date.now() - started)
    return jsonResponse(
      { ok: true, found: true, source: 'supabase', order: row },
      200,
      {
        ...cacheHeaders,
        'X-Request-Id': requestId,
      }
    )
  } catch (err) {
    logStructured('error', 'track_order_gateway_error', { requestId, error: err?.message || String(err) })
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
      'X-Request-Id': requestId,
      ...rl.headers,
    })
  }
}

/**
 * POST /api/bumper-order
 * Gateway Order Universal + Pembayaran Manual + Order FSM + Atomic Voucher CAS/Saga + Sheet Resync.
 */
export async function POST(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)
  const action = String(request.headers.get('x-akv-action') || '').trim().toLowerCase()

  // 1) Webhook 2-Arah dari Google Apps Script (Google Form -> Supabase)
  if (action === 'gform-intake') {
    const expectedSecret = String(
      process.env.GOOGLE_WEBHOOK_SECRET || process.env.GOOGLE_SHEETS_WEBHOOK_SECRET || ''
    ).trim()
    if (!expectedSecret) {
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse(
        { ok: false, error: 'GOOGLE_WEBHOOK_SECRET belum dikonfigurasi di Vercel.' },
        503,
        { 'X-Request-Id': requestId }
      )
    }
    const receivedSecret = request.headers.get('x-webhook-secret') || ''
    if (!verifyWebhookSecret(receivedSecret, expectedSecret)) {
      recordRequestSlo(401, Date.now() - started)
      return jsonResponse({ ok: false, error: 'INVALID_SECRET' }, 401, { 'X-Request-Id': requestId })
    }

    const gformRl = await checkRateLimit(request, {
      bucket: 'gform-intake-webhook',
      limit: 20,
      windowSec: 60,
    })
    if (!gformRl.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Rate limit webhook tercapai.' }, 429, {
        'X-Request-Id': requestId,
        ...gformRl.headers,
      })
    }

    let gBody
    try {
      const rawText = await request.text()
      if (Buffer.byteLength(rawText, 'utf8') > MAX_ORDER_BODY_BYTES) {
        recordRequestSlo(413, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Payload melebihi batas 16 KB.' }, 413, {
          'X-Request-Id': requestId,
          ...gformRl.headers,
        })
      }
      gBody = JSON.parse(rawText)
    } catch {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'JSON webhook tidak valid.' }, 400, {
        'X-Request-Id': requestId,
        ...gformRl.headers,
      })
    }

    const rawSvc = clampText(gBody?.service_type, 32).toLowerCase()
    const gPayload = {
      p_service_type: ALLOWED_SERVICES.has(rawSvc) ? rawSvc : 'bumper',
      p_buyer_name: clampText(gBody?.buyer_name, 120),
      p_buyer_whatsapp: clampText(gBody?.buyer_whatsapp, 40),
      p_organization: clampText(gBody?.organization, 140),
      p_event_name: clampText(gBody?.event_name, 180),
      p_event_date: clampText(gBody?.event_date, 60),
      p_deadline_date: clampText(gBody?.deadline_date || 'Menyesuaikan WA', 60),
      p_bumper_type: clampText(gBody?.bumper_type, 120),
      p_screen_ratio: clampText(gBody?.screen_ratio, 120),
      p_duration: clampText(gBody?.duration, 80),
      p_visual_style: clampText(gBody?.visual_style, 120),
      p_color_palette: clampText(gBody?.color_palette, 160),
      p_must_include_text: clampText(gBody?.must_include_text, 600),
      p_storyboard_flow: clampText(gBody?.storyboard_flow, 1200),
      p_reference_link: clampText(gBody?.reference_link, 500),
      p_assets_drive_link: clampText(gBody?.assets_drive_link, 500),
      p_buyer_questions: clampText(gBody?.buyer_questions, 800),
    }

    const waNorm = normalizeWhatsappIntl(gPayload.p_buyer_whatsapp)
    if (gPayload.p_buyer_name.length < 2 || gPayload.p_event_name.length < 2 || waNorm.length < 8) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse(
        { ok: false, error: 'Data wajib Google Form belum lengkap (nama, WA, judul proyek).' },
        400,
        { 'X-Request-Id': requestId, ...gformRl.headers }
      )
    }

    const supabase = getSupabaseServerConfig()
    if (!supabase.configured) {
      recordRequestSlo(500, Date.now() - started)
      return jsonResponse({ ok: false, code: 'DB_SAVE_FAILED', error: 'Supabase belum dikonfigurasi.' }, 500, {
        'X-Request-Id': requestId,
        ...gformRl.headers,
      })
    }

    try {
      const res = await fetchWithTimeout(
        `${supabase.url}/rest/v1/rpc/create_bumper_order`,
        {
          method: 'POST',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${supabase.key}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(gPayload),
        },
        6000,
        request.signal
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        logStructured('error', 'gform_db_save_failed', { requestId, status: res.status, detail: errText.slice(0, 180) })
        recordRequestSlo(500, Date.now() - started)
        return jsonResponse(
          { ok: false, code: 'DB_SAVE_FAILED', error: 'Gagal menyimpan order Google Form ke database.' },
          500,
          { 'X-Request-Id': requestId, ...gformRl.headers }
        )
      }
      const data = await res.json()
      const row = Array.isArray(data) ? data[0] : data
      if (!row?.order_code) {
        recordRequestSlo(500, Date.now() - started)
        return jsonResponse({ ok: false, code: 'DB_SAVE_FAILED', error: 'Order code tidak terbentuk.' }, 500, {
          'X-Request-Id': requestId,
          ...gformRl.headers,
        })
      }

      const siteUrl = String(process.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').trim().replace(/\/$/, '')
      const trackingUrl = `${siteUrl}/lacak-order/${encodeURIComponent(row.order_code)}`
      const bgPromise = Promise.allSettled([
        markOrderSheetSynced(supabase, row.order_code, true),
        sendOrderNotifications({
          ...row,
          service_type: row.service_type || gPayload.p_service_type,
          buyer_whatsapp: gPayload.p_buyer_whatsapp,
          reference_link: gPayload.p_reference_link,
          assets_drive_link: gPayload.p_assets_drive_link,
        }),
      ]).catch(() => {})
      if (typeof waitUntil === 'function') {
        try {
          waitUntil(bgPromise)
        } catch {
          // Non-Vercel fallback
        }
      }

      recordRequestSlo(201, Date.now() - started)
      return jsonResponse(
        { ok: true, order_code: row.order_code, tracking_url: trackingUrl, order: row },
        201,
        { 'X-Request-Id': requestId, ...gformRl.headers }
      )
    } catch (err) {
      logStructured('error', 'gform_intake_error', { requestId, error: err?.message || String(err) })
      recordRequestSlo(500, Date.now() - started)
      return jsonResponse({ ok: false, code: 'DB_SAVE_FAILED', error: 'Gagal menyimpan order ke Supabase.' }, 500, {
        'X-Request-Id': requestId,
        ...gformRl.headers,
      })
    }
  }

  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) {
    recordRequestSlo(originCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status, { 'X-Request-Id': requestId })
  }

  // 2) Buyer Konfirmasi Transfer Manual di /invoice/:code?t=<token>
  if (action === 'confirm-transfer') {
    const manualEnabled = await isFeatureEnabled('manual_payment_enabled', 'confirm-transfer')
    if (!manualEnabled) {
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse(
        { ok: false, error: 'Konfirmasi transfer manual di situs sedang dinonaktifkan. Konfirmasi langsung via WhatsApp.' },
        503,
        { 'X-Request-Id': requestId }
      )
    }

    const rl = await checkRateLimit(request, { bucket: 'transfer-confirm', limit: 5, windowSec: 600 })
    if (!rl.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Terlalu banyak pengiriman konfirmasi transfer. Tunggu sebentar.' }, 429, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }

    const body = await request.json().catch(() => ({}))
    const tv = await verifyTurnstileToken(request, body?.turnstileToken)
    if (!tv.ok) {
      recordRequestSlo(tv.status || 403, Date.now() - started)
      return jsonResponse({ ok: false, error: tv.error }, tv.status || 403, { 'X-Request-Id': requestId, ...rl.headers })
    }

    const code = normalizeCode(body?.order_code || '')
    const token = clampText(body?.invoice_token, 64)
    const senderName = clampText(body?.sender_name, 120)
    const reference = clampText(body?.reference, 120)
    const amount = Math.max(0, Math.min(999_999_999, Math.round(Number(body?.amount) || 0)))
    const note = clampText(body?.note, 400)

    if (!CODE_PATTERN.test(code) || senderName.length < 2) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Kode order dan nama pengirim transfer wajib diisi.' }, 400, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }

    const supabase = getSupabaseServerConfig()
    if (!supabase.configured) {
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }

    const res = await fetchWithTimeout(
      `${supabase.url}/rest/v1/rpc/submit_manual_transfer`,
      {
        method: 'POST',
        headers: {
          apikey: supabase.key,
          Authorization: `Bearer ${supabase.key}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          p_order_code: code,
          p_token: token,
          p_sender_name: senderName,
          p_reference: reference,
          p_amount: amount,
          p_note: note,
        }),
      },
      6000,
      request.signal
    )

    if (!res.ok) {
      const errJson = await res.json().catch(() => null)
      if (res.status === 404 || res.status >= 500) {
        recordRequestSlo(503, Date.now() - started)
        return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
          'X-Request-Id': requestId,
          ...rl.headers,
        })
      }
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse(
        { ok: false, error: errJson?.message || 'Gagal mengirim konfirmasi transfer.' },
        400,
        { 'X-Request-Id': requestId, ...rl.headers }
      )
    }

    const row = await res.json().catch(() => null)
    const alertPromise = sendOrderNotifications(
      {
        ...(row || {}),
        order_code: code,
        transfer_sender_name: senderName,
        transfer_reference: reference,
      },
      { kind: 'transfer' }
    ).catch(() => {})
    if (typeof waitUntil === 'function') {
      try {
        waitUntil(alertPromise)
      } catch {
        // Non-Vercel fallback
      }
    }

    recordRequestSlo(200, Date.now() - started)
    return jsonResponse({ ok: true, order: row }, 200, { 'X-Request-Id': requestId, ...rl.headers })
  }

  // 3) Admin Actions (dilindungi requireOwnerAal2 + Audit Log)
  if (
    [
      'test-notify',
      'test-sheet',
      'resync-pending-sheets',
      'verify-payment',
      'update-stage',
      'claim-voucher',
      'release-voucher',
    ].includes(action)
  ) {
    const auth = await requireOwnerAal2(request)
    if (!auth.ok) {
      recordRequestSlo(auth.status, Date.now() - started)
      return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status, {
        'X-Request-Id': requestId,
        ...(auth.headers || {}),
      })
    }

    const adminRl = await checkRateLimit(request, { bucket: `admin-${action}`, limit: 20, windowSec: 60 })
    if (!adminRl.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Tunggu sebentar sebelum menjalankan aksi ini lagi.' }, 429, {
        'X-Request-Id': requestId,
        ...adminRl.headers,
      })
    }

    const supabase = getSupabaseServerConfig()

    if (action === 'test-notify') {
      const sample = {
        order_code: 'AKV-TES01-0001',
        service_type: 'bumper',
        buyer_name: 'Tes Dashboard AKV',
        buyer_whatsapp: '0881081772005',
        organization: 'Arah Karya Visual',
        event_name: 'Verifikasi Koneksi Notifikasi Order',
        deadline_date: 'Hari ini',
        bumper_type: 'Opening Bumper Acara',
        screen_ratio: '16:9 Full HD',
        duration: '15-30 detik',
        buyer_questions: 'Pesan tes otomatis dari Dashboard Admin AKV.',
      }
      const result = await sendOrderNotifications(sample, { isTest: true })
      await writeAdminAuditLog(request, auth, { action: 'test_notify', target: 'notifications' })
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, result }, 200, { 'X-Request-Id': requestId, ...adminRl.headers })
    }

    if (action === 'test-sheet') {
      const result = await syncOrderToGoogleSheet(
        { order_code: 'AKV-TES01-0001', service_type: 'bumper', buyer_name: 'Tes Dashboard AKV' },
        { isTest: true }
      )
      await writeAdminAuditLog(request, auth, { action: 'test_sheet_sync', target: 'google_sheet', meta: { ok: result.ok } })
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, result }, 200, { 'X-Request-Id': requestId, ...adminRl.headers })
    }

    if (action === 'resync-pending-sheets') {
      if (!supabase.configured) {
        recordRequestSlo(503, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Supabase belum dikonfigurasi.' }, 503, { 'X-Request-Id': requestId })
      }
      const listRes = await fetchWithTimeout(
        `${supabase.url}/rest/v1/bumper_orders?sheet_synced=eq.false&order=created_at.asc&limit=20`,
        {
          headers: { apikey: supabase.key, Authorization: `Bearer ${auth.token}`, Accept: 'application/json' },
        },
        5000,
        request.signal
      )
      if (!listRes.ok) {
        recordRequestSlo(502, Date.now() - started)
        return jsonResponse(
          { ok: false, error: 'Gagal membaca order tertunda (pastikan sudah jalankan supabase/setup.sql terbaru).' },
          502,
          { 'X-Request-Id': requestId }
        )
      }
      const pending = await listRes.json().catch(() => [])
      let synced = 0
      let failed = 0
      for (const ord of Array.isArray(pending) ? pending : []) {
        const sr = await syncOrderToGoogleSheet(ord)
        if (sr.ok) {
          synced += 1
          await fetchWithTimeout(
            `${supabase.url}/rest/v1/bumper_orders?order_code=eq.${encodeURIComponent(ord.order_code)}`,
            {
              method: 'PATCH',
              headers: {
                apikey: supabase.key,
                Authorization: `Bearer ${auth.token}`,
                'Content-Type': 'application/json',
                Prefer: 'return=minimal',
              },
              body: JSON.stringify({ sheet_synced: true, sheet_sync_error: '' }),
            },
            4000
          ).catch(() => {})
        } else {
          failed += 1
          if (sr.circuitOpen) break
        }
      }
      await writeAdminAuditLog(request, auth, {
        action: 'resync_pending_sheets',
        target: 'google_sheet',
        meta: { total: Array.isArray(pending) ? pending.length : 0, synced, failed },
      })
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse(
        { ok: true, processed: Array.isArray(pending) ? pending.length : 0, synced, failed },
        200,
        { 'X-Request-Id': requestId, ...adminRl.headers }
      )
    }

    const body = await request.json().catch(() => ({}))

    if (action === 'update-stage') {
      const code = normalizeCode(body?.order_code || '')
      const fsm = validateStageTransition(body?.current_stage, body?.next_stage)
      if (!fsm.ok) {
        recordRequestSlo(fsm.status, Date.now() - started)
        return jsonResponse({ ok: false, code: fsm.code, error: fsm.error }, fsm.status, {
          'X-Request-Id': requestId,
          ...adminRl.headers,
        })
      }
      if (!CODE_PATTERN.test(code)) {
        recordRequestSlo(400, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Kode order tidak valid.' }, 400, { 'X-Request-Id': requestId })
      }
      const patchRes = await fetchWithTimeout(
        `${supabase.url}/rest/v1/bumper_orders?order_code=eq.${encodeURIComponent(code)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${auth.token}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          },
          body: JSON.stringify({ stage_step: fsm.to, updated_at: new Date().toISOString() }),
        },
        5000,
        request.signal
      )
      if (!patchRes.ok) {
        recordRequestSlo(502, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Gagal memperbarui tahap order di Supabase.' }, 502, {
          'X-Request-Id': requestId,
        })
      }
      const rows = await patchRes.json().catch(() => [])
      await writeAdminAuditLog(request, auth, {
        action: 'order_stage_updated',
        target: code,
        meta: { from: fsm.from, to: fsm.to },
      })
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, order: rows?.[0] || null }, 200, { 'X-Request-Id': requestId, ...adminRl.headers })
    }

    if (action === 'verify-payment') {
      const code = normalizeCode(body?.order_code || '')
      const decision = String(body?.decision || '').trim().toLowerCase()
      if (!CODE_PATTERN.test(code) || !['dp_paid', 'paid', 'reject'].includes(decision)) {
        recordRequestSlo(400, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Parameter verifikasi transfer tidak valid.' }, 400, {
          'X-Request-Id': requestId,
        })
      }
      const nextStatus = decision === 'reject' ? 'unpaid' : decision
      const dpAmount = Math.max(0, Math.round(Number(body?.dp_amount) || 0))
      const patchBody = {
        payment_status: nextStatus,
        updated_at: new Date().toISOString(),
      }
      if (decision !== 'reject' && dpAmount > 0) patchBody.dp_amount = dpAmount
      if (decision === 'dp_paid' && Number(body?.current_stage || 1) < 2) patchBody.stage_step = 2

      const patchRes = await fetchWithTimeout(
        `${supabase.url}/rest/v1/bumper_orders?order_code=eq.${encodeURIComponent(code)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${auth.token}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          },
          body: JSON.stringify(patchBody),
        },
        5000,
        request.signal
      )
      if (!patchRes.ok) {
        recordRequestSlo(502, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Gagal menyimpan verifikasi pembayaran.' }, 502, {
          'X-Request-Id': requestId,
        })
      }
      const rows = await patchRes.json().catch(() => [])
      await writeAdminAuditLog(request, auth, {
        action: 'manual_transfer_verified',
        target: code,
        meta: { decision, nextStatus, dpAmount },
      })
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, order: rows?.[0] || null }, 200, { 'X-Request-Id': requestId, ...adminRl.headers })
    }

    if (action === 'claim-voucher' || action === 'release-voucher') {
      const rpcName = action === 'claim-voucher' ? 'claim_promo_voucher' : 'release_promo_voucher'
      const rpcBody =
        action === 'claim-voucher'
          ? {
              p_code: clampText(body?.code, 32),
              p_subtotal: Math.max(0, Math.round(Number(body?.subtotal) || 0)),
              p_service_type: clampText(body?.service_type || 'all', 32),
            }
          : { p_code: clampText(body?.code, 32) }

      const rpcRes = await fetchWithTimeout(
        `${supabase.url}/rest/v1/rpc/${rpcName}`,
        {
          method: 'POST',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${auth.token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(rpcBody),
        },
        5000,
        request.signal
      )
      const data = await rpcRes.json().catch(() => null)
      if (!rpcRes.ok || (action === 'claim-voucher' && !data?.ok)) {
        recordRequestSlo(rpcRes.ok ? 409 : 502, Date.now() - started)
        return jsonResponse(
          { ok: false, error: data?.error || data?.message || 'Gagal memproses kuota voucher secara atomik.' },
          rpcRes.ok ? 409 : 502,
          { 'X-Request-Id': requestId, ...adminRl.headers }
        )
      }
      await writeAdminAuditLog(request, auth, { action: rpcName, target: rpcBody.p_code, meta: data || {} })
      recordRequestSlo(200, Date.now() - started)
      return jsonResponse({ ok: true, result: data }, 200, { 'X-Request-Id': requestId, ...adminRl.headers })
    }
  }

  // 4) PUBLIC NEW ORDER CREATION (Kill Switch -> Bulkhead -> Idempotency -> Rate Limit -> Turnstile -> Anti-Spam)
  const sizeCheck = checkPayloadSize(request, MAX_ORDER_BODY_BYTES)
  if (!sizeCheck.ok) {
    recordRequestSlo(sizeCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status, { 'X-Request-Id': requestId })
  }

  // Feature Flag Emergency Kill Switch
  const formOpen = await isFeatureEnabled('order_form_open', 'order-submit')
  if (!formOpen) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse(
      {
        ok: false,
        code: 'ORDER_PAUSED',
        error: 'Antrean form order sedang penuh sementara. Silakan hubungi admin AKV langsung lewat WhatsApp.',
      },
      503,
      { 'X-Request-Id': requestId, 'Retry-After': '300' }
    )
  }

  // Idempotency-Key Deduplication (15 menit anti-dobel order)
  const idempotencyKey = request.headers.get('idempotency-key') || ''
  if (idempotencyKey) {
    const existing = await getIdempotentResponse('order-create', idempotencyKey)
    if (existing?.order?.order_code) {
      recordRequestSlo(201, Date.now() - started)
      return jsonResponse(
        existing,
        201,
        { 'X-Request-Id': requestId, 'X-Idempotent-Replayed': 'true' }
      )
    }
  }

  // Bulkhead Load Shedder (503 ORDER_BUSY)
  const slot = liveOrderLoadShedder.tryAcquire()
  if (!slot.acquired) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse(
      {
        ok: false,
        code: 'ORDER_BUSY',
        error: 'Server pemesanan sedang padat. Tunggu beberapa detik lalu kirim ulang.',
      },
      503,
      { 'X-Request-Id': requestId, 'Retry-After': '5' }
    )
  }

  try {
    const burstLimit = await checkRateLimit(request, {
      bucket: 'bumper-order-burst',
      limit: 2,
      windowSec: 60,
    })
    if (!burstLimit.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          rateLimited: true,
          retryAfter: burstLimit.retryAfterSec,
          error: `Terlalu cepat mengirim order. Tunggu ${burstLimit.retryAfterSec} detik lalu coba lagi.`,
        },
        429,
        { 'X-Request-Id': requestId, ...burstLimit.headers }
      )
    }

    const sustainedLimit = await checkRateLimit(request, {
      bucket: 'bumper-order-window',
      limit: 5,
      windowSec: 600,
    })
    if (!sustainedLimit.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          rateLimited: true,
          retryAfter: sustainedLimit.retryAfterSec,
          error: 'Batas pengiriman form sementara tercapai. Silakan lanjut koordinasi lewat WhatsApp AKV.',
        },
        429,
        { 'X-Request-Id': requestId, ...sustainedLimit.headers }
      )
    }

    let body
    try {
      const rawText = await request.text()
      if (Buffer.byteLength(rawText, 'utf8') > MAX_ORDER_BODY_BYTES) {
        recordRequestSlo(413, Date.now() - started)
        return jsonResponse({ ok: false, error: 'Ukuran data brief melebihi batas 16 KB.' }, 413, {
          'X-Request-Id': requestId,
          ...sustainedLimit.headers,
        })
      }
      body = JSON.parse(rawText)
    } catch {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Format payload JSON tidak valid.' }, 400, {
        'X-Request-Id': requestId,
        ...sustainedLimit.headers,
      })
    }

    // Anti-bot honeypot check
    if (String(body?.company_website || body?.website_hp || '').trim().length > 0) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Permintaan tidak dapat diproses.' }, 400, {
        'X-Request-Id': requestId,
        ...sustainedLimit.headers,
      })
    }

    // Anti-bot instant submission check
    const startedAt = Number(body?._started_at || 0)
    if (Number.isFinite(startedAt) && startedAt > 0) {
      const elapsedMs = Date.now() - startedAt
      if (elapsedMs >= 0 && elapsedMs < MIN_HUMAN_FILL_MS) {
        recordRequestSlo(400, Date.now() - started)
        return jsonResponse(
          { ok: false, error: 'Pengiriman terlalu cepat terdeteksi. Mohon periksa kembali isian brief lalu kirim ulang.' },
          400,
          { 'X-Request-Id': requestId, ...sustainedLimit.headers }
        )
      }
    }

    // Cloudflare Turnstile verification (aktif otomatis saat TURNSTILE_SECRET_KEY terpasang di prod)
    const turnstile = await verifyTurnstileToken(request, body?.turnstileToken)
    if (!turnstile.ok) {
      recordRequestSlo(turnstile.status || 403, Date.now() - started)
      return jsonResponse({ ok: false, error: turnstile.error }, turnstile.status || 403, {
        'X-Request-Id': requestId,
        ...sustainedLimit.headers,
      })
    }

    const rawService = clampText(body?.p_service_type ?? body?.service_type, 32).toLowerCase()
    const payload = {
      p_service_type: ALLOWED_SERVICES.has(rawService) ? rawService : 'bumper',
      p_buyer_name: clampText(body?.p_buyer_name ?? body?.buyer_name, 120),
      p_buyer_whatsapp: clampText(body?.p_buyer_whatsapp ?? body?.buyer_whatsapp, 40),
      p_organization: clampText(body?.p_organization ?? body?.organization, 140),
      p_event_name: clampText(body?.p_event_name ?? body?.event_name, 180),
      p_event_date: clampText(body?.p_event_date ?? body?.event_date, 60),
      p_deadline_date: clampText(body?.p_deadline_date ?? body?.deadline_date, 60),
      p_bumper_type: clampText(body?.p_bumper_type ?? body?.bumper_type, 120),
      p_screen_ratio: clampText(body?.p_screen_ratio ?? body?.screen_ratio, 120),
      p_duration: clampText(body?.p_duration ?? body?.duration, 80),
      p_visual_style: clampText(body?.p_visual_style ?? body?.visual_style, 120),
      p_color_palette: clampText(body?.p_color_palette ?? body?.color_palette, 160),
      p_must_include_text: clampText(body?.p_must_include_text ?? body?.must_include_text, 600),
      p_storyboard_flow: clampText(body?.p_storyboard_flow ?? body?.storyboard_flow, 1200),
      p_reference_link: clampText(body?.p_reference_link ?? body?.reference_link, 500),
      p_assets_drive_link: clampText(body?.p_assets_drive_link ?? body?.assets_drive_link, 500),
      p_buyer_questions: clampText(body?.p_buyer_questions ?? body?.buyer_questions, 800),
    }

    // Validasi Kondisional Anti-Asal (shared client & server)
    const validation = validateOrderBriefAntiSpam(payload)
    if (!validation.ok) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, field: validation.code, error: validation.error }, 400, {
        'X-Request-Id': requestId,
        ...sustainedLimit.headers,
      })
    }

    const normalizedWa = validation.normalizedWhatsapp || normalizeWhatsappIntl(payload.p_buyer_whatsapp)

    // Batas tambahan per nomor WA (mencegah spam dari banyak IP ke nomor sama)
    const waLimit = await checkRateLimit(request, {
      bucket: 'bumper-order-wa',
      limit: 3,
      windowSec: 900,
      keySuffix: normalizedWa,
    })
    if (!waLimit.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          rateLimited: true,
          retryAfter: waLimit.retryAfterSec,
          error: 'Nomor WhatsApp ini sudah mencapai batas pengiriman sementara. Hubungi admin AKV via WhatsApp.',
        },
        429,
        { 'X-Request-Id': requestId, ...waLimit.headers }
      )
    }

    const supabase = getSupabaseServerConfig()
    if (!supabase.configured) {
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
        'X-Request-Id': requestId,
        ...sustainedLimit.headers,
      })
    }

    const res = await fetchWithTimeout(
      `${supabase.url}/rest/v1/rpc/create_bumper_order`,
      {
        method: 'POST',
        headers: {
          apikey: supabase.key,
          Authorization: `Bearer ${supabase.key}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      },
      6000,
      request.signal
    )

    if (!res.ok) {
      let errMsg = ''
      try {
        const errJson = await res.json()
        errMsg = errJson?.message || errJson?.details || ''
      } catch {
        // Non-JSON
      }
      if (res.status === 404 || res.status >= 500) {
        recordRequestSlo(503, Date.now() - started)
        return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
          'X-Request-Id': requestId,
          ...sustainedLimit.headers,
        })
      }
      const isRateError = /terlalu banyak/i.test(errMsg)
      recordRequestSlo(isRateError ? 429 : 400, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          rateLimited: isRateError,
          error: errMsg || 'Gagal menyimpan order.',
        },
        isRateError ? 429 : 400,
        { 'X-Request-Id': requestId, ...sustainedLimit.headers }
      )
    }

    const data = await res.json()
    const row = Array.isArray(data) ? data[0] : data
    if (!row?.order_code) {
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, {
        'X-Request-Id': requestId,
        ...sustainedLimit.headers,
      })
    }

    const responseBody = { ok: true, source: 'supabase', order: row }
    if (idempotencyKey) {
      await saveIdempotentResponse('order-create', idempotencyKey, responseBody)
    }

    const notifyPayload = {
      ...row,
      service_type: row.service_type || payload.p_service_type,
      buyer_whatsapp: payload.p_buyer_whatsapp,
      reference_link: payload.p_reference_link,
      assets_drive_link: payload.p_assets_drive_link,
    }

    const sheetEnabled = await isFeatureEnabled('google_sheet_sync', row.order_code)
    const bgPromise = Promise.allSettled([
      sendOrderNotifications(notifyPayload),
      sheetEnabled
        ? syncOrderToGoogleSheet(notifyPayload).then((sr) => {
            if (sr.configured) {
              return markOrderSheetSynced(supabase, row.order_code, sr.ok, sr.error || '')
            }
            return null
          })
        : Promise.resolve(),
    ]).catch(() => {})

    if (typeof waitUntil === 'function') {
      try {
        waitUntil(bgPromise)
      } catch {
        // Non-Vercel local fallback
      }
    }

    recordRequestSlo(201, Date.now() - started)
    return jsonResponse(responseBody, 201, { 'X-Request-Id': requestId, ...sustainedLimit.headers })
  } catch (err) {
    logStructured('error', 'create_order_gateway_error', { requestId, error: err?.message || String(err) })
    const alertP = sendSystemErrorAlert({
      title: 'POST /api/bumper-order 500',
      message: err?.message || String(err),
      requestId,
      path: '/api/bumper-order',
    }).catch(() => {})
    if (typeof waitUntil === 'function') {
      try {
        waitUntil(alertP)
      } catch {
        // ignore
      }
    }
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, { 'X-Request-Id': requestId })
  } finally {
    slot.release()
  }
}
