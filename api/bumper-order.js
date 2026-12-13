import { waitUntil } from '@vercel/functions'
import {
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  fetchWithTimeout,
  getSupabaseServerConfig,
  jsonResponse,
  verifyAdminJwt,
} from './_lib/shield.js'
import { sendOrderNotifications } from './_lib/notify.js'
import { syncOrderToGoogleSheet, verifyWebhookSecret } from './_lib/googleSheet.js'

const MAX_ORDER_BODY_BYTES = 16 * 1024 // 16 KB
const CODE_PATTERN = /^[A-Z0-9-]{5,24}$/
const MIN_HUMAN_FILL_MS = 600
const ALLOWED_SERVICES = new Set(['bumper', 'video', 'grafis', 'branding', 'dokumen', 'website'])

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

/**
 * GET /api/bumper-order?code=AKV-DES01-4829
 * Gateway pelacakan order dengan validasi format, rate limit per IP, dan Edge cache singkat.
 */
export async function GET(request) {
  const rl = await checkRateLimit(request, {
    bucket: 'bumper-track-get',
    limit: 30,
    windowSec: 60,
  })
  if (!rl.allowed) {
    return jsonResponse(
      {
        ok: false,
        rateLimited: true,
        retryAfter: rl.retryAfterSec,
        error: `Terlalu banyak pencarian kode order. Coba lagi dalam ${rl.retryAfterSec} detik.`,
      },
      429,
      rl.headers
    )
  }

  const url = new URL(request.url)
  const code = normalizeCode(url.searchParams.get('code') || '')
  const mode = String(url.searchParams.get('mode') || '').trim().toLowerCase()
  const invoiceToken = String(url.searchParams.get('t') || '').trim().slice(0, 64)

  // Public-safe order config (hanya mengembalikan URL Google Form pembeli jika diaktifkan Admin)
  if (mode === 'config') {
    const envFormUrl = String(process.env.VITE_GOOGLE_FORM_URL || '').trim()
    const supabase = getSupabaseServerConfig()
    if (!supabase.configured) {
      return jsonResponse(
        { ok: true, google_form_url: envFormUrl },
        200,
        { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300', ...rl.headers }
      )
    }
    try {
      const cfgRes = await fetchWithTimeout(
        `${supabase.url}/rest/v1/rpc/get_public_order_config`,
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
        return jsonResponse(
          { ok: true, google_form_url: dbUrl || envFormUrl },
          200,
          { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300', ...rl.headers }
        )
      }
    } catch {
      // Fallback ke env
    }
    return jsonResponse(
      { ok: true, google_form_url: envFormUrl },
      200,
      { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300', ...rl.headers }
    )
  }

  if (!CODE_PATTERN.test(code)) {
    return jsonResponse(
      { ok: true, found: false, order: null, error: 'Format kode order tidak valid.' },
      200,
      rl.headers
    )
  }

  const supabase = getSupabaseServerConfig()
  if (!supabase.configured) {
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, rl.headers)
  }

  if (mode === 'invoice') {
    try {
      const res = await fetchWithTimeout(
        `${supabase.url}/rest/v1/rpc/get_order_invoice`,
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
      )
      if (!res.ok) {
        if (res.status === 404 || res.status >= 500) {
          return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, rl.headers)
        }
        return jsonResponse({ ok: false, found: false, error: 'Invoice tidak dapat diakses.' }, res.status, rl.headers)
      }
      const data = await res.json()
      const row = Array.isArray(data) ? data[0] : data
      if (!row?.order_code) {
        return jsonResponse(
          { ok: true, found: false, order: null },
          200,
          { 'Cache-Control': 'private, no-store', ...rl.headers }
        )
      }
      return jsonResponse(
        { ok: true, found: true, source: 'supabase', order: row },
        200,
        { 'Cache-Control': 'private, no-store', ...rl.headers }
      )
    } catch (err) {
      console.error(JSON.stringify({ event: 'invoice_gateway_error', error: err?.message || String(err) }))
      return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, rl.headers)
    }
  }

  try {
    const res = await fetchWithTimeout(
      `${supabase.url}/rest/v1/rpc/track_bumper_order`,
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
        return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, rl.headers)
      }
      const errJson = await res.json().catch(() => null)
      return jsonResponse(
        { ok: false, found: false, error: errJson?.message || 'Gagal memeriksa status order.' },
        res.status,
        rl.headers
      )
    }

    const data = await res.json()
    const row = Array.isArray(data) ? data[0] : data
    if (!row?.order_code) {
      return jsonResponse({ ok: true, found: false, order: null }, 200, rl.headers)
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

    return jsonResponse(
      { ok: true, found: true, source: 'supabase', order: row },
      200,
      {
        ...cacheHeaders,
        ...rl.headers,
      }
    )
  } catch (err) {
    console.error(JSON.stringify({ event: 'track_order_gateway_error', error: err?.message || String(err) }))
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, rl.headers)
  }
}

/**
 * POST /api/bumper-order
 * Gateway pengiriman brief bumper dengan perlindungan anti-DDoS & anti-spam:
 * - Same-origin enforcement
 * - Payload size limit (16 KB)
 * - Rate limit ganda (burst 2/mnt + sustained 5/10mnt per IP, plus 3/15mnt per nomor WA)
 * - Honeypot + timing check anti-bot
 */
export async function POST(request) {
  const action = String(request.headers.get('x-akv-action') || '').trim().toLowerCase()

  // Webhook 2-Arah dari Google Apps Script (Google Form -> Supabase + /lacak-order + Admin + Alert)
  // Server-to-server call (tidak ada header Origin browser), dilindungi timingSafeEqual X-Webhook-Secret.
  if (action === 'gform-intake') {
    const expectedSecret = String(process.env.GOOGLE_WEBHOOK_SECRET || '').trim()
    if (!expectedSecret) {
      return jsonResponse(
        { ok: false, error: 'GOOGLE_WEBHOOK_SECRET belum dikonfigurasi di Vercel.' },
        503
      )
    }
    const receivedSecret = request.headers.get('x-webhook-secret') || ''
    if (!verifyWebhookSecret(receivedSecret, expectedSecret)) {
      return jsonResponse({ ok: false, error: 'INVALID_SECRET' }, 401)
    }

    const gformRl = await checkRateLimit(request, {
      bucket: 'gform-intake-webhook',
      limit: 20,
      windowSec: 60,
    })
    if (!gformRl.allowed) {
      return jsonResponse({ ok: false, error: 'Rate limit webhook tercapai.' }, 429, gformRl.headers)
    }

    let gBody
    try {
      const rawText = await request.text()
      if (Buffer.byteLength(rawText, 'utf8') > MAX_ORDER_BODY_BYTES) {
        return jsonResponse({ ok: false, error: 'Payload melebihi batas 16 KB.' }, 413, gformRl.headers)
      }
      gBody = JSON.parse(rawText)
    } catch {
      return jsonResponse({ ok: false, error: 'JSON webhook tidak valid.' }, 400, gformRl.headers)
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
      return jsonResponse(
        { ok: false, error: 'Data wajib Google Form belum lengkap (nama, WA, judul proyek).' },
        400,
        gformRl.headers
      )
    }

    const supabase = getSupabaseServerConfig()
    if (!supabase.configured) {
      return jsonResponse({ ok: false, code: 'DB_SAVE_FAILED', error: 'Supabase belum dikonfigurasi.' }, 500, gformRl.headers)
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
        console.error(JSON.stringify({ event: 'gform_db_save_failed', status: res.status, detail: errText.slice(0, 180) }))
        return jsonResponse(
          { ok: false, code: 'DB_SAVE_FAILED', error: 'Gagal menyimpan order Google Form ke database.' },
          500,
          gformRl.headers
        )
      }
      const data = await res.json()
      const row = Array.isArray(data) ? data[0] : data
      if (!row?.order_code) {
        return jsonResponse({ ok: false, code: 'DB_SAVE_FAILED', error: 'Order code tidak terbentuk.' }, 500, gformRl.headers)
      }

      const siteUrl = String(process.env.VITE_SITE_URL || 'https://akv.zakariamp.id').trim().replace(/\/$/, '')
      const trackingUrl = `${siteUrl}/lacak-order/${encodeURIComponent(row.order_code)}`
      const notifyPromise = sendOrderNotifications({
        ...row,
        service_type: row.service_type || gPayload.p_service_type,
        buyer_whatsapp: gPayload.p_buyer_whatsapp,
        reference_link: gPayload.p_reference_link,
        assets_drive_link: gPayload.p_assets_drive_link,
      }).catch(() => {})
      if (typeof waitUntil === 'function') {
        try {
          waitUntil(notifyPromise)
        } catch {
          // Abaikan di non-Vercel lokal
        }
      }

      return jsonResponse(
        { ok: true, order_code: row.order_code, tracking_url: trackingUrl, order: row },
        201,
        gformRl.headers
      )
    } catch (err) {
      console.error(JSON.stringify({ event: 'gform_intake_error', error: err?.message || String(err) }))
      return jsonResponse({ ok: false, code: 'DB_SAVE_FAILED', error: 'Gagal menyimpan order ke Supabase.' }, 500, gformRl.headers)
    }
  }

  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) {
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status)
  }

  // Endpoint khusus Admin: uji koneksi Telegram Bot & Email Resend dari /admin-akv
  if (action === 'test-notify') {
    const auth = await verifyAdminJwt(request)
    if (!auth.ok) {
      return jsonResponse({ ok: false, error: auth.error }, auth.status, auth.headers || {})
    }
    const testRl = await checkRateLimit(request, {
      bucket: 'admin-notify-test',
      limit: 6,
      windowSec: 60,
    })
    if (!testRl.allowed) {
      return jsonResponse({ ok: false, error: 'Tunggu sebentar sebelum tes notifikasi lagi.' }, 429, testRl.headers)
    }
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
    return jsonResponse({ ok: true, result }, 200, testRl.headers)
  }

  // Endpoint khusus Admin: uji koneksi 2-Arah Google Spreadsheet Apps Script dari /admin-akv
  if (action === 'test-sheet') {
    const auth = await verifyAdminJwt(request)
    if (!auth.ok) {
      return jsonResponse({ ok: false, error: auth.error }, auth.status, auth.headers || {})
    }
    const sheetRl = await checkRateLimit(request, {
      bucket: 'admin-sheet-test',
      limit: 6,
      windowSec: 60,
    })
    if (!sheetRl.allowed) {
      return jsonResponse({ ok: false, error: 'Tunggu sebentar sebelum tes Google Sheet lagi.' }, 429, sheetRl.headers)
    }
    const result = await syncOrderToGoogleSheet(
      { order_code: 'AKV-TES01-0001', service_type: 'bumper', buyer_name: 'Tes Dashboard AKV' },
      { isTest: true }
    )
    return jsonResponse({ ok: true, result }, 200, sheetRl.headers)
  }

  const sizeCheck = checkPayloadSize(request, MAX_ORDER_BODY_BYTES)
  if (!sizeCheck.ok) {
    return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status)
  }

  const burstLimit = await checkRateLimit(request, {
    bucket: 'bumper-order-burst',
    limit: 2,
    windowSec: 60,
  })
  if (!burstLimit.allowed) {
    return jsonResponse(
      {
        ok: false,
        rateLimited: true,
        retryAfter: burstLimit.retryAfterSec,
        error: `Terlalu cepat mengirim order. Tunggu ${burstLimit.retryAfterSec} detik lalu coba lagi.`,
      },
      429,
      burstLimit.headers
    )
  }

  const sustainedLimit = await checkRateLimit(request, {
    bucket: 'bumper-order-window',
    limit: 5,
    windowSec: 600,
  })
  if (!sustainedLimit.allowed) {
    return jsonResponse(
      {
        ok: false,
        rateLimited: true,
        retryAfter: sustainedLimit.retryAfterSec,
        error: 'Batas pengiriman form sementara tercapai. Silakan lanjut koordinasi lewat WhatsApp AKV.',
      },
      429,
      sustainedLimit.headers
    )
  }

  let body
  try {
    const rawText = await request.text()
    if (Buffer.byteLength(rawText, 'utf8') > MAX_ORDER_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Ukuran data brief melebihi batas 16 KB.' }, 413, sustainedLimit.headers)
    }
    body = JSON.parse(rawText)
  } catch {
    return jsonResponse({ ok: false, error: 'Format payload JSON tidak valid.' }, 400, sustainedLimit.headers)
  }

  // Anti-bot honeypot check
  if (String(body?.company_website || body?.website_hp || '').trim().length > 0) {
    return jsonResponse({ ok: false, error: 'Permintaan tidak dapat diproses.' }, 400, sustainedLimit.headers)
  }

  // Anti-bot instant submission check (hanya jika field timestamp dikirim oleh klien)
  const startedAt = Number(body?._started_at || 0)
  if (Number.isFinite(startedAt) && startedAt > 0) {
    const elapsedMs = Date.now() - startedAt
    if (elapsedMs >= 0 && elapsedMs < MIN_HUMAN_FILL_MS) {
      return jsonResponse(
        { ok: false, error: 'Pengiriman terlalu cepat terdeteksi. Mohon periksa kembali isian brief lalu kirim ulang.' },
        400,
        sustainedLimit.headers
      )
    }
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

  const normalizedWa = normalizeWhatsappIntl(payload.p_buyer_whatsapp)
  if (payload.p_buyer_name.length < 2) {
    return jsonResponse({ ok: false, error: 'Nama pemesan minimal 2 karakter.' }, 400, sustainedLimit.headers)
  }
  if (normalizedWa.length < 9 || normalizedWa.length > 15) {
    return jsonResponse(
      { ok: false, error: 'Nomor WhatsApp tidak valid (gunakan 9-15 digit, contoh 081234567890).' },
      400,
      sustainedLimit.headers
    )
  }
  if (payload.p_event_name.length < 2) {
    return jsonResponse({ ok: false, error: 'Nama acara / judul proyek minimal 2 karakter.' }, 400, sustainedLimit.headers)
  }
  if (!payload.p_deadline_date) {
    return jsonResponse({ ok: false, error: 'Target deadline proyek wajib diisi.' }, 400, sustainedLimit.headers)
  }

  // Batas tambahan per nomor WA (mencegah spam dari banyak IP ke nomor sama)
  const waLimit = await checkRateLimit(request, {
    bucket: 'bumper-order-wa',
    limit: 3,
    windowSec: 900,
    keySuffix: normalizedWa,
  })
  if (!waLimit.allowed) {
    return jsonResponse(
      {
        ok: false,
        rateLimited: true,
        retryAfter: waLimit.retryAfterSec,
        error: 'Nomor WhatsApp ini sudah mencapai batas pengiriman sementara. Hubungi admin AKV via WhatsApp.',
      },
      429,
      waLimit.headers
    )
  }

  const supabase = getSupabaseServerConfig()
  if (!supabase.configured) {
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, sustainedLimit.headers)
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
        // Abaikan jika body bukan JSON
      }
      if (res.status === 404 || res.status >= 500) {
        return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, sustainedLimit.headers)
      }
      const isRateError = /terlalu banyak/i.test(errMsg)
      return jsonResponse(
        {
          ok: false,
          rateLimited: isRateError,
          error: errMsg || 'Gagal menyimpan order bumper.',
        },
        isRateError ? 429 : 400,
        sustainedLimit.headers
      )
    }

    const data = await res.json()
    const row = Array.isArray(data) ? data[0] : data
    if (!row?.order_code) {
      return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, sustainedLimit.headers)
    }

    const notifyPayload = {
      ...row,
      service_type: row.service_type || payload.p_service_type,
      buyer_whatsapp: payload.p_buyer_whatsapp,
      reference_link: payload.p_reference_link,
      assets_drive_link: payload.p_assets_drive_link,
    }
    const bgPromise = Promise.allSettled([
      sendOrderNotifications(notifyPayload),
      syncOrderToGoogleSheet(notifyPayload),
    ]).catch(() => {})
    if (typeof waitUntil === 'function') {
      try {
        waitUntil(bgPromise)
      } catch {
        // Non-Vercel local fallback
      }
    }

    return jsonResponse({ ok: true, source: 'supabase', order: row }, 201, sustainedLimit.headers)
  } catch (err) {
    console.error(JSON.stringify({ event: 'create_order_gateway_error', error: err?.message || String(err) }))
    return jsonResponse({ ok: false, fallback: true, code: 'RPC_UNAVAILABLE' }, 503, sustainedLimit.headers)
  }
}
