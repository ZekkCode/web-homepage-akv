/**
 * Utilitas Order Bumper Design & Lacak Order AKV.
 *
 * Format kode orderan: AKV-<BULAN><URUTAN>-<4_ANGKA_ACAK>
 * Contoh: AKV-DES01-4829
 *   - DES  = singkatan bulan (JAN..DES)
 *   - 01   = urutan total orderan pada bulan tersebut
 *   - 4829 = 4 digit angka acak agar tidak mudah ditebak
 *
 * Keamanan & Fallback:
 *   - Produksi (Supabase aktif): memakai RPC SECURITY DEFINER
 *     `create_bumper_order` dan `track_bumper_order` agar tabel mentah
 *     `bumper_orders` tetap tertutup (Admin-only via RLS) dan nomor WA
 *     buyer disamarkan otomatis di halaman lacak publik.
 *   - Cadangan lokal (jika tabel/RPC belum dijalankan di Supabase):
 *     tersimpan di localStorage (`akv-bumper-orders`) + brief lengkap
 *     selalu diteruskan otomatis ke pesan WhatsApp agar tidak ada data hilang.
 */

import { getOrderService, resolveOrderServiceKey } from '../data/orderServices.js'
import { orderAdmin } from '../data/site.js'

const LOCAL_ORDERS_KEY = 'akv-bumper-orders'
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()

export const MONTH_CODES_ID = [
  'JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN',
  'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES',
]

export const BUMPER_STAGES = [
  {
    step: 1,
    key: 'brief_received',
    labelId: 'Brief Diterima',
    labelEn: 'Brief Received',
    descId: 'Formulir brief dan pertanyaanmu sudah masuk. Tim AKV sedang mengecek detail dan slot jadwal.',
    descEn: 'Your brief and questions have arrived. Our team is reviewing requirements and slot availability.',
  },
  {
    step: 2,
    key: 'dp_queue',
    labelId: 'Konfirmasi DP & Antrean',
    labelEn: 'Deposit & Queue Confirmed',
    descId: 'Estimasi disepakati, DP dikonfirmasi via WhatsApp, dan pesanan masuk antrean produksi resmi.',
    descEn: 'Estimate approved, deposit confirmed via WhatsApp, and your order is scheduled in queue.',
  },
  {
    step: 3,
    key: 'concept_flow',
    labelId: 'Konsep & Alur',
    labelEn: 'Concept & Storyboard',
    descId: 'Tim menyusun warna, tipografi, dan alur adegan bumper sesuai referensi brief.',
    descEn: 'Mapping colors, typography, and scene order based on your references.',
  },
  {
    step: 4,
    key: 'animation_render',
    labelId: 'Proses Produksi & Finishing',
    labelEn: 'Production & Finishing',
    descId: 'Tim mengerjakan tahap produksi utama (animasi/desain/layout/kode) hingga kualitas siap pakai.',
    descEn: 'Team executes main production (motion/design/layout/build) through final polish.',
  },
  {
    step: 5,
    key: 'preview_revision',
    labelId: 'Pratinjau & Revisi',
    labelEn: 'Preview & Revision',
    descId: 'Pratinjau dikirim lewat WhatsApp untuk kamu cek dan sesuaikan revisi.',
    descEn: 'Draft preview sent on WhatsApp for your feedback and revisions.',
  },
  {
    step: 6,
    key: 'done_master',
    labelId: 'Selesai & File Master',
    labelEn: 'Completed & Master Files',
    descId: 'Pesanan selesai. File master HD siap tayang telah dikirim lewat WhatsApp / Google Drive.',
    descEn: 'Order complete. Final broadcast-ready HD master files delivered via WhatsApp / Google Drive.',
  },
]

export const BUMPER_TYPE_OPTIONS = [
  'Opening Bumper Acara',
  'Holding Screen Loop (Layar Tunggu)',
  'Bumper Transisi / Sesi / Pembicara',
  'Teaser / Countdown Acara',
  'Paket Lengkap (Opening + Holding + Transisi)',
]

export const BUMPER_TYPE_OPTIONS_EN = [
  'Event Opening Bumper',
  'Looping Holding Screen (Standby)',
  'Transition / Session / Speaker Bumper',
  'Event Teaser / Countdown',
  'Complete Pack (Opening + Holding + Transitions)',
]

export const SCREEN_RATIO_OPTIONS = [
  '16:9 Full HD (LED Panggung / Proyektor / Zoom)',
  '9:16 Vertikal (Instagram Reels / TikTok / Standing LED)',
  'Ukuran LED Videotron Custom (tulis ukuran di catatan)',
]

export const SCREEN_RATIO_OPTIONS_EN = [
  '16:9 Full HD (Stage LED / Projector / Zoom)',
  '9:16 Vertical (Instagram Reels / TikTok / Standing LED)',
  'Custom Videotron LED Size (specify below)',
]

export const DURATION_OPTIONS = [
  '5-10 detik (Cepat & Padat)',
  '15-30 detik (Standar Acara / Holding Loop)',
  '30-60 detik (Intro Lengkap / Teaser)',
  'Custom (sesuai kebutuhan alur)',
]

export const DURATION_OPTIONS_EN = [
  '5-10 seconds (Short & Punchy)',
  '15-30 seconds (Standard Event / Holding Loop)',
  '30-60 seconds (Full Intro / Teaser)',
  'Custom (specify below)',
]

export const VISUAL_STYLE_OPTIONS = [
  'Korporat Elegan & Modern',
  'Akademik / Seminar Nasional Formal',
  'Enerjik / Youth / Festival Kampus',
  'Budaya / Tradisional / Pagelaran Seni',
  'Futuristik / Teknologi / Clean Minimalist',
]

export const VISUAL_STYLE_OPTIONS_EN = [
  'Modern Corporate & Clean',
  'Formal Academic / National Seminar',
  'Energetic / Youth / Campus Festival',
  'Cultural / Traditional / Arts Showcase',
  'Futuristic / Tech / Clean Minimalist',
]

export const PAYMENT_STATUS_META = {
  unpaid: {
    key: 'unpaid',
    labelId: 'Menunggu DP',
    labelEn: 'Awaiting Deposit',
    stampId: 'TAGIHAN',
    stampEn: 'UNPAID INVOICE',
    docTitleId: 'INVOICE TAGIHAN',
    docTitleEn: 'INVOICE',
  },
  pending_verification: {
    key: 'pending_verification',
    labelId: 'Menunggu Verifikasi',
    labelEn: 'Pending Verification',
    stampId: 'MENUNGGU VERIFIKASI',
    stampEn: 'PENDING VERIFICATION',
    docTitleId: 'INVOICE - MENUNGGU VERIFIKASI TRANSFER',
    docTitleEn: 'INVOICE - PENDING VERIFICATION',
  },
  dp_paid: {
    key: 'dp_paid',
    labelId: 'DP Diterima',
    labelEn: 'Deposit Paid',
    stampId: 'DP DITERIMA',
    stampEn: 'DEPOSIT PAID',
    docTitleId: 'KWITANSI DP & TAGIHAN SISA',
    docTitleEn: 'DEPOSIT RECEIPT & BALANCE',
  },
  paid: {
    key: 'paid',
    labelId: 'Lunas',
    labelEn: 'Paid in Full',
    stampId: 'LUNAS',
    stampEn: 'PAID IN FULL',
    docTitleId: 'KWITANSI LUNAS',
    docTitleEn: 'OFFICIAL RECEIPT',
  },
}

export function getPaymentStatusMeta(status) {
  return PAYMENT_STATUS_META[status] || PAYMENT_STATUS_META.unpaid
}

export function parseRupiahInput(val) {
  const digits = String(val ?? '').replace(/\D/g, '')
  if (!digits) return 0
  const num = Number(digits)
  return Number.isFinite(num) && num >= 0 ? Math.min(num, 999_999_999) : 0
}

export function formatRupiah(amount = 0) {
  const num = Math.max(0, Math.round(Number(amount) || 0))
  return `Rp ${num.toLocaleString('id-ID')}`
}

export function formatInvoiceNumber(orderCode = '') {
  const clean = normalizeOrderCode(orderCode)
  if (!clean) return 'INV-AKV'
  return clean.startsWith('AKV-') ? `INV-${clean.slice(4)}` : `INV-${clean}`
}

export function generateInvoiceToken() {
  try {
    const bytes = new Uint8Array(8)
    window.crypto.getRandomValues(bytes)
    return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  } catch {
    return `${Date.now().toString(16)}${Math.floor(Math.random() * 1e6).toString(16)}`.slice(0, 16)
  }
}

/** Normalisasi nomor WhatsApp Indonesia/internasional menjadi digit tanpa '+' (08... & 8... -> 628...). */
export function normalizeWhatsappIntl(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) return `62${digits}`
  return digits
}

/** Validasi nomor WhatsApp (minimal 9 digit, maksimal 15 digit standar E.164). */
export function isValidWhatsapp(raw = '') {
  const intl = normalizeWhatsappIntl(raw)
  return intl.length >= 9 && intl.length <= 15
}

export function maskWhatsapp(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length <= 6) return digits ? `${digits.slice(0, 2)}****` : '-'
  return `${digits.slice(0, 4)}****${digits.slice(-4)}`
}

export function normalizeOrderCode(code = '') {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, '')
}

/**
 * Ekstrak 1 atau beberapa URL eksternal dari teks (dipisah baris/spasi/koma),
 * menambahkan https:// bila lupa ditulis, dan menolak protokol berbahaya.
 */
export function parseExternalUrls(raw = '') {
  const tokens = String(raw || '')
    .split(/[\r\n,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  const seen = new Set()
  const urls = []
  for (const token of tokens) {
    if (/^(javascript|data|vbscript):/i.test(token)) continue
    let candidate = token
    if (!/^https?:\/\//i.test(candidate)) {
      if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(candidate)) {
        candidate = `https://${candidate}`
      } else {
        continue
      }
    }
    try {
      const parsed = new URL(candidate)
      if (!['http:', 'https:'].includes(parsed.protocol)) continue
      const href = parsed.toString()
      if (!seen.has(href)) {
        seen.add(href)
        urls.push(href)
      }
    } catch {
      // Abaikan token bukan URL valid
    }
  }
  return urls
}

/** Salin teks ke clipboard secara andal dengan fallback textarea bila API clipboard dibatasi. */
export async function copyTextReliable(text = '') {
  const val = String(text || '')
  if (!val) return false
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(val)
      return true
    }
  } catch {
    // Lanjut ke fallback textarea
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = val
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.left = '0'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    ta.setSelectionRange(0, val.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return Boolean(ok)
  } catch {
    return false
  }
}

export function generateLocalOrderCode(existingOrders = [], now = new Date()) {
  const monthIdx = now.getMonth()
  const year = now.getFullYear()
  const monthCode = MONTH_CODES_ID[monthIdx] || 'BLN'

  const existingCodes = new Set(existingOrders.map((o) => normalizeOrderCode(o.order_code)))
  const sameMonthCount = existingOrders.filter((ord) => {
    const d = new Date(ord.created_at || Date.now())
    return d.getFullYear() === year && d.getMonth() === monthIdx
  }).length

  const seq = String(sameMonthCount + 1).padStart(2, '0')
  let code = ''
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const rand = String(Math.floor(1000 + Math.random() * 9000))
    code = `AKV-${monthCode}${seq}-${rand}`
    if (!existingCodes.has(code)) return code
  }
  return `AKV-${monthCode}${seq}-${String(Date.now()).slice(-4)}`
}

function readLocalOrders() {
  try {
    const raw = window.localStorage.getItem(LOCAL_ORDERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalOrders(orders) {
  try {
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders.slice(0, 50)))
  } catch {
    // Abaikan error quota / mode privat browser
  }
}

function upsertLocalReceipt(row) {
  if (!row?.order_code) return
  const code = normalizeOrderCode(row.order_code)
  const existing = readLocalOrders().filter((it) => normalizeOrderCode(it.order_code) !== code)
  writeLocalOrders([row, ...existing])
}

/** Daftar singkat order yang pernah dibuat/dilacak di perangkat ini agar buyer tidak kehilangan kode. */
export function getRecentLocalOrders(limit = 5) {
  return readLocalOrders()
    .slice(0, limit)
    .map((row) => ({
      order_code: row.order_code,
      event_name: row.event_name || '',
      stage_step: Math.min(6, Math.max(1, Number(row.stage_step) || 1)),
      created_at: row.created_at || '',
    }))
}

export function toPublicOrderView(row) {
  if (!row) return null
  return {
    order_code: row.order_code,
    service_type: resolveOrderServiceKey(row.service_type || 'bumper'),
    buyer_name: row.buyer_name || '',
    masked_whatsapp: row.masked_whatsapp || maskWhatsapp(row.buyer_whatsapp || ''),
    organization: row.organization || '',
    event_name: row.event_name || '',
    event_date: row.event_date || '',
    deadline_date: row.deadline_date || '',
    bumper_type: row.bumper_type || '',
    screen_ratio: row.screen_ratio || '',
    duration: row.duration || '',
    visual_style: row.visual_style || '',
    color_palette: row.color_palette || '',
    must_include_text: row.must_include_text || '',
    storyboard_flow: row.storyboard_flow || '',
    has_reference_link:
      row.has_reference_link !== undefined
        ? Boolean(row.has_reference_link)
        : Boolean(String(row.reference_link || '').trim()),
    has_assets_link:
      row.has_assets_link !== undefined
        ? Boolean(row.has_assets_link)
        : Boolean(String(row.assets_drive_link || '').trim()),
    buyer_questions: row.buyer_questions || '',
    stage_step: Math.min(6, Math.max(1, Number(row.stage_step) || 1)),
    estimated_finish: row.estimated_finish || '',
    admin_notes: row.admin_notes || '',
    admin_reply: row.admin_reply || '',
    quote_amount: parseRupiahInput(row.quote_amount),
    voucher_code: String(row.voucher_code || '').trim().toUpperCase(),
    discount_amount: parseRupiahInput(row.discount_amount),
    dp_amount: parseRupiahInput(row.dp_amount),
    payment_status: PAYMENT_STATUS_META[row.payment_status] ? row.payment_status : 'unpaid',
    invoice_note: row.invoice_note || '',
    invoice_public: Boolean(row.invoice_public),
    invoice_token: row.invoice_token || '',
    has_invoice:
      row.has_invoice !== undefined
        ? Boolean(row.has_invoice)
        : parseRupiahInput(row.quote_amount) > 0,
    transfer_sender_name: row.transfer_sender_name || '',
    transfer_reference: row.transfer_reference || '',
    transfer_amount: parseRupiahInput(row.transfer_amount),
    transfer_note: row.transfer_note || '',
    transfer_submitted_at: row.transfer_submitted_at || '',
    manual_payment: row.manual_payment && typeof row.manual_payment === 'object' ? row.manual_payment : null,
    sheet_synced: row.sheet_synced !== undefined ? Boolean(row.sheet_synced) : true,
    sheet_sync_error: row.sheet_sync_error || '',
    created_at: row.created_at || new Date().toISOString(),
    updated_at: row.updated_at || row.created_at || new Date().toISOString(),
  }
}

async function callPublicRpc(fnName, body) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return { ok: false, fallback: true }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      let errMsg = ''
      try {
        const errJson = await res.json()
        errMsg = errJson?.message || errJson?.details || ''
      } catch {
        // Abaikan bila body bukan JSON
      }
      const isMissingRpc = res.status === 404 || res.status >= 500
      return { ok: false, fallback: isMissingRpc, status: res.status, message: errMsg }
    }
    const data = await res.json()
    return { ok: true, data }
  } catch {
    return { ok: false, fallback: true }
  }
}

async function callGatewayCreateOrder(payload, meta = {}) {
  if (typeof window === 'undefined') return { unavailable: true }
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }
    if (meta.idempotencyKey) {
      headers['Idempotency-Key'] = String(meta.idempotencyKey).slice(0, 128)
    }
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...payload,
        company_website: String(meta.company_website || ''),
        _started_at: Number(meta._started_at || 0),
        turnstileToken: String(meta.turnstileToken || ''),
      }),
    })
    if (res.status === 404) return { unavailable: true }
    const data = await res.json().catch(() => null)
    if (res.ok && data?.ok && data?.order?.order_code) {
      return {
        ok: true,
        order: data.order,
        replayed: res.headers.get('X-Idempotent-Replayed') === 'true',
      }
    }
    if (res.status === 429 || data?.rateLimited) {
      return {
        ok: false,
        rateLimited: true,
        retryAfter: Number(data?.retryAfter || res.headers.get('Retry-After') || 60),
        error: data?.error || 'Terlalu banyak percobaan pengiriman. Coba lagi sebentar lagi.',
      }
    }
    if (data?.code === 'ORDER_PAUSED' || data?.code === 'ORDER_BUSY') {
      return {
        ok: false,
        fallback: false,
        code: data.code,
        error: data?.error || 'Layanan order sedang padat sementara. Coba lagi beberapa saat lagi.',
      }
    }
    if (data?.fallback || res.status === 503) {
      return { ok: false, fallback: true }
    }
    return {
      ok: false,
      fallback: false,
      field: data?.field || '',
      error: data?.error || `Gagal menyimpan order (HTTP ${res.status}).`,
    }
  } catch {
    return { unavailable: true }
  }
}

async function callGatewayTrackOrder(code, fresh = false, turnstileToken = '') {
  if (typeof window === 'undefined') return { unavailable: true }
  try {
    const qs = new URLSearchParams({ code })
    if (fresh) {
      qs.set('fresh', '1')
      qs.set('_t', String(Date.now()))
    }
    const headers = { Accept: 'application/json' }
    if (turnstileToken) {
      headers['x-akv-verify-turnstile'] = '1'
      headers['x-turnstile-token'] = String(turnstileToken)
    }
    const res = await fetch(`/api/bumper-order?${qs.toString()}`, {
      headers,
      cache: fresh ? 'no-store' : 'default',
    })
    if (res.status === 404) return { unavailable: true }
    const data = await res.json().catch(() => null)
    if (res.status === 429 || data?.rateLimited) {
      return {
        ok: false,
        rateLimited: true,
        retryAfter: Number(data?.retryAfter || res.headers.get('Retry-After') || 60),
        error: data?.error || 'Terlalu banyak pencarian kode order. Tunggu sebentar lalu coba lagi.',
      }
    }
    if (res.status === 403 && data?.error) {
      return { ok: false, forbidden: true, error: data.error }
    }
    if (res.ok && data?.ok) {
      return { ok: true, found: Boolean(data.found && data.order?.order_code), order: data.order || null }
    }
    if (data?.fallback || res.status === 503) {
      return { ok: false, fallback: true }
    }
    return { ok: false, fallback: true }
  } catch {
    return { unavailable: true }
  }
}

/**
 * Buat order bumper baru dari form publik (/order-bumper).
 * Melewati gateway /api/bumper-order (rate limit + anti-bot + same-origin) ke Supabase RPC
 * `create_bumper_order`; bila tabel belum dimigrasi, tersimpan di cadangan lokal + brief lengkap
 * diteruskan lewat pesan WhatsApp.
 */
export async function createPublicBumperOrder(form) {
  const serviceType = resolveOrderServiceKey(form.service_type || 'bumper')
  const svc = getOrderService(serviceType)
  const payload = {
    p_service_type: serviceType,
    p_buyer_name: String(form.buyer_name || '').trim(),
    p_buyer_whatsapp: String(form.buyer_whatsapp || '').trim(),
    p_organization: String(form.organization || '').trim(),
    p_event_name: String(form.event_name || '').trim(),
    p_event_date: String(form.event_date || '').trim(),
    p_deadline_date: String(form.deadline_date || '').trim(),
    p_bumper_type: String(form.bumper_type || svc.subTypesId[0] || BUMPER_TYPE_OPTIONS[0]).trim(),
    p_screen_ratio: String(form.screen_ratio || svc.formatsId[0] || SCREEN_RATIO_OPTIONS[0]).trim(),
    p_duration: String(form.duration || svc.scopesId[0] || DURATION_OPTIONS[1]).trim(),
    p_visual_style: String(form.visual_style || VISUAL_STYLE_OPTIONS[0]).trim(),
    p_color_palette: String(form.color_palette || '').trim(),
    p_must_include_text: String(form.must_include_text || '').trim(),
    p_storyboard_flow: String(form.storyboard_flow || '').trim(),
    p_reference_link: String(form.reference_link || '').trim(),
    p_assets_drive_link: String(form.assets_drive_link || '').trim(),
    p_buyer_questions: String(form.buyer_questions || '').trim(),
  }

  if (payload.p_buyer_name.length < 2) {
    return { ok: false, error: 'Nama pemesan minimal 2 karakter.' }
  }
  if (!isValidWhatsapp(payload.p_buyer_whatsapp)) {
    return { ok: false, error: 'Nomor WhatsApp tidak valid (gunakan 9-15 digit, contoh 081234567890).' }
  }
  if (payload.p_event_name.length < 2) {
    return { ok: false, error: 'Nama acara / judul proyek minimal 2 karakter.' }
  }
  if (!payload.p_deadline_date) {
    return { ok: false, error: 'Target deadline bumper jadi wajib diisi.' }
  }

  const gw = await callGatewayCreateOrder(payload, {
    company_website: form.company_website,
    _started_at: form._started_at,
    idempotencyKey: form.idempotency_key,
    turnstileToken: form.turnstile_token,
  })
  if (gw.ok && gw.order?.order_code) {
    const publicView = toPublicOrderView(gw.order)
    upsertLocalReceipt({
      ...publicView,
      id: Date.now(),
      reference_link: payload.p_reference_link,
      assets_drive_link: payload.p_assets_drive_link,
    })
    return { ok: true, source: 'supabase', order: publicView, replayed: Boolean(gw.replayed) }
  }
  if (gw.rateLimited || (!gw.unavailable && !gw.fallback && gw.error)) {
    return {
      ok: false,
      rateLimited: Boolean(gw.rateLimited),
      code: gw.code || '',
      field: gw.field || '',
      error: gw.error,
    }
  }

  // Hanya hubungi Supabase RPC langsung bila endpoint /api/bumper-order tidak tersedia (mis. vite preview)
  if (gw.unavailable) {
    const rpc = await callPublicRpc('create_bumper_order', payload)
    if (rpc.ok && rpc.data) {
      const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data
      if (row?.order_code) {
        const publicView = toPublicOrderView(row)
        upsertLocalReceipt({
          ...publicView,
          id: Date.now(),
          reference_link: payload.p_reference_link,
          assets_drive_link: payload.p_assets_drive_link,
        })
        return { ok: true, source: 'supabase', order: publicView }
      }
    } else if (!rpc.fallback && rpc.message) {
      return { ok: false, error: rpc.message }
    }
  }

  // Fallback lokal (saat RPC/tabel bumper_orders belum dijalankan di Supabase)
  const existing = readLocalOrders()
  const nowIso = new Date().toISOString()
  const localRow = {
    id: Date.now(),
    order_code: generateLocalOrderCode(existing),
    service_type: serviceType,
    buyer_name: payload.p_buyer_name,
    buyer_whatsapp: payload.p_buyer_whatsapp,
    organization: payload.p_organization,
    event_name: payload.p_event_name,
    event_date: payload.p_event_date,
    deadline_date: payload.p_deadline_date,
    bumper_type: payload.p_bumper_type,
    screen_ratio: payload.p_screen_ratio,
    duration: payload.p_duration,
    visual_style: payload.p_visual_style,
    color_palette: payload.p_color_palette,
    must_include_text: payload.p_must_include_text,
    storyboard_flow: payload.p_storyboard_flow,
    reference_link: payload.p_reference_link,
    assets_drive_link: payload.p_assets_drive_link,
    buyer_questions: payload.p_buyer_questions,
    stage_step: 1,
    estimated_finish: '',
    admin_notes: 'Brief diterima. Silakan lanjut kirim ringkasan brief & konfirmasi pembayaran melalui tombol WhatsApp agar segera masuk antrean produksi.',
    admin_reply: '',
    quote_amount: 0,
    voucher_code: '',
    discount_amount: 0,
    dp_amount: 0,
    payment_status: 'unpaid',
    invoice_note: '',
    invoice_token: generateInvoiceToken(),
    invoice_public: false,
    created_at: nowIso,
    updated_at: nowIso,
  }
  upsertLocalReceipt(localRow)
  return { ok: true, source: 'local', order: toPublicOrderView(localRow) }
}

/**
 * Lacak order publik berdasarkan kode orderan (mis. AKV-DES01-4829).
 * Melewati gateway /api/bumper-order (rate limit + Edge cache singkat) agar terlindung dari brute-force.
 */
export async function trackBumperOrderByCode(rawCode, { fresh = false, turnstileToken = '' } = {}) {
  const code = normalizeOrderCode(rawCode)
  if (!code) return { found: false, order: null }

  const gw = await callGatewayTrackOrder(code, fresh, turnstileToken)
  if (gw.rateLimited) {
    return { found: false, rateLimited: true, retryAfter: gw.retryAfter, error: gw.error, order: null }
  }
  if (gw.forbidden) {
    return { found: false, forbidden: true, error: gw.error, order: null }
  }
  if (gw.ok && gw.found && gw.order?.order_code) {
    const view = toPublicOrderView(gw.order)
    upsertLocalReceipt(view)
    return { found: true, source: 'supabase', order: view }
  }

  if (gw.unavailable) {
    const rpc = await callPublicRpc('track_bumper_order', { p_order_code: code })
    if (rpc.ok && rpc.data) {
      const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data
      if (row?.order_code) {
        const view = toPublicOrderView(row)
        upsertLocalReceipt(view)
        return { found: true, source: 'supabase', order: view }
      }
    }
  }

  const localMatch = readLocalOrders().find((it) => normalizeOrderCode(it.order_code) === code)
  if (localMatch) {
    return { found: true, source: 'local', order: toPublicOrderView(localMatch) }
  }

  return { found: false, order: null }
}

/**
 * Ambil data Invoice / Kwitansi resmi berdasarkan kode order dan token privat (atau akses Admin aktif).
 */
export async function fetchOrderInvoice(rawCode, token = '') {
  const code = normalizeOrderCode(rawCode)
  const cleanToken = String(token || '').trim()
  if (!code) return { found: false, order: null }

  // 1) Coba gateway /api/bumper-order?mode=invoice
  if (typeof window !== 'undefined') {
    try {
      const qs = new URLSearchParams({ mode: 'invoice', code })
      if (cleanToken) qs.set('t', cleanToken)
      const res = await fetch(`/api/bumper-order?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.ok && data.found && data.order?.order_code) {
          return { found: true, source: 'supabase', order: toPublicOrderView(data.order) }
        }
        if (data?.ok && !data.found) {
          // Lanjut cek sesi Admin (bila admin membuka langsung tanpa token) atau local fallback
        }
      }
    } catch {
      // Lanjut fallback
    }
  }

  // 2) Coba sesi Admin Supabase langsung (agar admin selalu bisa cetak PDF tanpa perlu ?t=...)
  try {
    const { supabase } = await import('./supabase.js')
    const { data: sessionData } = await supabase.auth.getSession()
    if (sessionData?.session?.access_token) {
      const { data, error } = await supabase
        .from('bumper_orders')
        .select('*')
        .eq('order_code', code)
        .single()
      if (!error && data?.order_code) {
        return { found: true, source: 'admin', order: toPublicOrderView(data) }
      }
    }
  } catch {
    // Lanjut fallback
  }

  // 3) Fallback RPC publik langsung (untuk mode preview lokal tanpa /api)
  const rpc = await callPublicRpc('get_order_invoice', { p_order_code: code, p_token: cleanToken })
  if (rpc.ok && rpc.data) {
    const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data
    if (row?.order_code) {
      return { found: true, source: 'supabase', order: toPublicOrderView(row) }
    }
  }

  // 4) Fallback lokal browser (bila order disimpan lokal / sebelum migrasi SQL)
  const localMatch = readLocalOrders().find((it) => normalizeOrderCode(it.order_code) === code)
  if (localMatch) {
    const tokenOk =
      Boolean(localMatch.invoice_public) ||
      !localMatch.invoice_token ||
      localMatch.invoice_token === cleanToken
    if (tokenOk) {
      return { found: true, source: 'local', order: toPublicOrderView(localMatch) }
    }
  }

  return { found: false, order: null }
}

/** ---------- API khusus Admin (/admin-akv) ---------- */

function isMissingTableError(error) {
  const msg = String(error?.message || '').toLowerCase()
  const code = String(error?.code || '')
  return code === '42P01' || code === 'PGRST205' || msg.includes('could not find the table') || msg.includes('does not exist')
}

export async function adminFetchBumperOrders() {
  try {
    const { supabase } = await import('./supabase.js')
    const { data, error } = await supabase
      .from('bumper_orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error && Array.isArray(data)) {
      return { ok: true, source: 'supabase', orders: data }
    }
    if (error && !isMissingTableError(error)) {
      return {
        ok: false,
        source: 'local',
        orders: readLocalOrders(),
        warning: `Gagal membaca Supabase (${error.message}). Menampilkan cadangan lokal browser.`,
      }
    }
  } catch {
    // Fallback ke localStorage jika tabel belum dibuat di Supabase
  }
  return {
    ok: true,
    source: 'local',
    orders: readLocalOrders(),
    warning: 'Tabel bumper_orders belum aktif di Supabase. Jalankan supabase/setup.sql di Supabase SQL Editor agar order lintas perangkat langsung masuk ke sini.',
  }
}

export async function adminCreateManualOrder(form) {
  const existingLocal = readLocalOrders()
  const nowIso = new Date().toISOString()

  const serviceType = resolveOrderServiceKey(form.service_type || 'bumper')
  const svc = getOrderService(serviceType)
  const baseFields = {
    service_type: serviceType,
    buyer_name: String(form.buyer_name || '').trim(),
    buyer_whatsapp: String(form.buyer_whatsapp || '').trim(),
    organization: String(form.organization || '').trim(),
    event_name: String(form.event_name || '').trim(),
    event_date: String(form.event_date || '').trim(),
    deadline_date: String(form.deadline_date || '').trim(),
    bumper_type: String(form.bumper_type || svc.subTypesId[0] || BUMPER_TYPE_OPTIONS[0]).trim(),
    screen_ratio: String(form.screen_ratio || svc.formatsId[0] || SCREEN_RATIO_OPTIONS[0]).trim(),
    duration: String(form.duration || svc.scopesId[0] || DURATION_OPTIONS[1]).trim(),
    visual_style: String(form.visual_style || VISUAL_STYLE_OPTIONS[0]).trim(),
    color_palette: String(form.color_palette || '').trim(),
    must_include_text: String(form.must_include_text || '').trim(),
    storyboard_flow: String(form.storyboard_flow || '').trim(),
    reference_link: String(form.reference_link || '').trim(),
    assets_drive_link: String(form.assets_drive_link || '').trim(),
    buyer_questions: String(form.buyer_questions || '').trim(),
    stage_step: Math.min(6, Math.max(1, Number(form.stage_step) || 2)),
    estimated_finish: String(form.estimated_finish || '').trim(),
    admin_notes: String(form.admin_notes || '').trim(),
    admin_reply: String(form.admin_reply || '').trim(),
    quote_amount: parseRupiahInput(form.quote_amount),
    voucher_code: String(form.voucher_code || '').trim().toUpperCase(),
    discount_amount: parseRupiahInput(form.discount_amount),
    dp_amount: parseRupiahInput(form.dp_amount),
    payment_status: PAYMENT_STATUS_META[form.payment_status] ? form.payment_status : 'unpaid',
    invoice_note: String(form.invoice_note || '').trim(),
    invoice_token: String(form.invoice_token || '').trim() || generateInvoiceToken(),
    invoice_public: Boolean(form.invoice_public),
  }

  try {
    const { supabase } = await import('./supabase.js')
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const { count, error: countErr } = await supabase
      .from('bumper_orders')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', startOfMonth.toISOString())

    if (!countErr) {
      const monthCode = MONTH_CODES_ID[new Date().getMonth()] || 'BLN'
      const seq = String((count || 0) + 1).padStart(2, '0')
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const rand = String(Math.floor(1000 + Math.random() * 9000))
        const orderCode = `AKV-${monthCode}${seq}-${rand}`
        const { data, error } = await supabase
          .from('bumper_orders')
          .insert({ order_code: orderCode, ...baseFields })
          .select()
          .single()
        if (!error && data) {
          return { ok: true, source: 'supabase', order: data }
        }
        if (error && error.code !== '23505') {
          if (!isMissingTableError(error)) {
            return { ok: false, error: `Gagal menyimpan ke Supabase: ${error.message}` }
          }
          break
        }
      }
    } else if (!isMissingTableError(countErr)) {
      return { ok: false, error: `Gagal mengakses Supabase: ${countErr.message}` }
    }
  } catch {
    // Fallback ke localStorage bila Supabase tidak terjangkau
  }

  const localRow = {
    id: Date.now(),
    order_code: generateLocalOrderCode(existingLocal),
    ...baseFields,
    created_at: nowIso,
    updated_at: nowIso,
  }
  upsertLocalReceipt(localRow)
  return {
    ok: true,
    source: 'local',
    order: localRow,
    warning: 'Order manual disimpan di lokal browser (jalankan supabase/setup.sql untuk sinkronisasi Supabase).',
  }
}

export async function adminUpdateBumperOrder(order) {
  const updatedAt = new Date().toISOString()
  const quoteAmount = parseRupiahInput(order.quote_amount)
  const voucherCode = String(order.voucher_code || '').trim().toUpperCase()
  const discountAmount = Math.min(quoteAmount, parseRupiahInput(order.discount_amount))
  const netAmount = Math.max(0, quoteAmount - discountAmount)
  const rawDp = parseRupiahInput(order.dp_amount)
  const paymentStatus = PAYMENT_STATUS_META[order.payment_status] ? order.payment_status : 'unpaid'
  const dpAmount = paymentStatus === 'paid' && netAmount > 0 ? netAmount : rawDp
  const invoiceToken = String(order.invoice_token || '').trim() || generateInvoiceToken()

  const basePatch = {
    buyer_whatsapp: String(order.buyer_whatsapp || '').trim(),
    deadline_date: String(order.deadline_date || '').trim(),
    reference_link: String(order.reference_link || '').trim(),
    assets_drive_link: String(order.assets_drive_link || '').trim(),
    stage_step: Math.min(6, Math.max(1, Number(order.stage_step) || 1)),
    estimated_finish: String(order.estimated_finish || '').trim(),
    admin_notes: String(order.admin_notes || '').trim(),
    admin_reply: String(order.admin_reply || '').trim(),
    updated_at: updatedAt,
  }
  const fullPatch = {
    ...basePatch,
    service_type: resolveOrderServiceKey(order.service_type || 'bumper'),
    quote_amount: quoteAmount,
    voucher_code: voucherCode,
    discount_amount: discountAmount,
    dp_amount: dpAmount,
    payment_status: paymentStatus,
    invoice_note: String(order.invoice_note || '').trim(),
    invoice_token: invoiceToken,
    invoice_public: Boolean(order.invoice_public),
  }

  try {
    const { supabase } = await import('./supabase.js')
    const { data, error } = await supabase
      .from('bumper_orders')
      .update(fullPatch)
      .eq('order_code', order.order_code)
      .select()
      .single()
    if (!error && data) return { ok: true, source: 'supabase', order: data }
    // Retry tanpa kolom invoice jika admin belum menjalankan migrasi setup.sql terbaru
    if (error && !isMissingTableError(error) && /column|schema/i.test(String(error.message || ''))) {
      const retry = await supabase
        .from('bumper_orders')
        .update(basePatch)
        .eq('order_code', order.order_code)
        .select()
        .single()
      if (!retry.error && retry.data) {
        return {
          ok: true,
          source: 'supabase',
          order: { ...retry.data, ...fullPatch },
          warning: 'Progres tersimpan, tetapi kolom Invoice belum ada di Supabase. Jalankan ulang supabase/setup.sql.',
        }
      }
    }
    if (error && !isMissingTableError(error)) {
      return { ok: false, error: `Gagal memperbarui di Supabase: ${error.message}` }
    }
  } catch {
    // Fallback ke localStorage
  }

  const next = readLocalOrders().map((it) =>
    normalizeOrderCode(it.order_code) === normalizeOrderCode(order.order_code)
      ? { ...it, ...fullPatch }
      : it
  )
  writeLocalOrders(next)
  return {
    ok: true,
    source: 'local',
    order: { ...order, ...fullPatch },
    warning: 'Perubahan tersimpan di lokal browser (jalankan supabase/setup.sql untuk sinkronisasi Supabase).',
  }
}

/** Konfirmasi transfer manual dari pembeli di /invoice/:code?t=<token>. */
export async function submitManualTransfer({
  order_code,
  invoice_token,
  sender_name,
  reference = '',
  amount = 0,
  note = '',
  turnstileToken = '',
}) {
  const code = normalizeOrderCode(order_code)
  const cleanSender = String(sender_name || '').trim()
  if (!code || cleanSender.length < 2) {
    return { ok: false, error: 'Nama pengirim transfer wajib diisi minimal 2 karakter.' }
  }

  const payload = {
    order_code: code,
    invoice_token: String(invoice_token || '').trim(),
    sender_name: cleanSender,
    reference: String(reference || '').trim(),
    amount: parseRupiahInput(amount),
    note: String(note || '').trim(),
    turnstileToken: String(turnstileToken || ''),
  }

  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/bumper-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AKV-Action': 'confirm-transfer',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      })
      if (res.status !== 404) {
        const data = await res.json().catch(() => null)
        if (res.ok && data?.ok) {
          const updated = data.order ? toPublicOrderView(data.order) : null
          if (updated) upsertLocalReceipt(updated)
          return { ok: true, source: 'supabase', order: updated }
        }
        if (!data?.fallback && res.status !== 503) {
          return { ok: false, error: data?.error || `Gagal mengirim konfirmasi (HTTP ${res.status}).` }
        }
      }
    } catch {
      // Lanjut fallback lokal
    }
  }

  // Fallback lokal untuk preview / sebelum migrasi SQL dijalankan
  const nowIso = new Date().toISOString()
  let updatedLocal = null
  const next = readLocalOrders().map((it) => {
    if (normalizeOrderCode(it.order_code) !== code) return it
    updatedLocal = {
      ...it,
      payment_status: 'pending_verification',
      transfer_sender_name: payload.sender_name,
      transfer_reference: payload.reference,
      transfer_amount: payload.amount,
      transfer_note: payload.note,
      transfer_submitted_at: nowIso,
      updated_at: nowIso,
    }
    return updatedLocal
  })
  if (updatedLocal) {
    writeLocalOrders(next)
    return { ok: true, source: 'local', order: toPublicOrderView(updatedLocal) }
  }
  return {
    ok: false,
    error: 'Konfirmasi transfer belum tersedia untuk order ini. Silakan konfirmasi langsung melalui WhatsApp.',
  }
}

async function getAdminAuthHeaders(actionName) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-AKV-Action': actionName,
  }
  try {
    const { supabase } = await import('./supabase.js')
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData?.session?.access_token
    if (token) headers.Authorization = `Bearer ${token}`
  } catch {
    // Tetap kirim cookie HttpOnly jika ada
  }
  return headers
}

/** Verifikasi transfer manual 1 klik di Dashboard Admin (dp_paid / paid / reject). */
export async function adminVerifyManualTransfer({ order_code, decision, dp_amount = 0, current_stage = 1 }) {
  const code = normalizeOrderCode(order_code)
  try {
    const headers = await getAdminAuthHeaders('verify-payment')
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: JSON.stringify({
        order_code: code,
        decision,
        dp_amount: parseRupiahInput(dp_amount),
        current_stage: Number(current_stage) || 1,
      }),
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.ok) {
      return { ok: true, source: 'supabase', order: data.order }
    }
    if (res.status !== 404) {
      return { ok: false, error: data?.error || `Gagal memverifikasi pembayaran (HTTP ${res.status}).` }
    }
  } catch {
    // Fallback lokal
  }

  const nextStatus = decision === 'reject' ? 'unpaid' : decision
  const updatedAt = new Date().toISOString()
  let patched = null
  const next = readLocalOrders().map((it) => {
    if (normalizeOrderCode(it.order_code) !== code) return it
    patched = {
      ...it,
      payment_status: nextStatus,
      dp_amount: decision !== 'reject' && parseRupiahInput(dp_amount) > 0 ? parseRupiahInput(dp_amount) : it.dp_amount,
      stage_step: decision === 'dp_paid' && Number(it.stage_step || 1) < 2 ? 2 : it.stage_step,
      updated_at: updatedAt,
    }
    return patched
  })
  writeLocalOrders(next)
  return { ok: true, source: 'local', order: patched }
}

/** Update tahap order lewat Order FSM (menolak rollback > 1 tahap dengan 409 INVALID_STAGE_TRANSITION). */
export async function adminUpdateOrderStageFsm(orderCode, currentStage, nextStage) {
  const code = normalizeOrderCode(orderCode)
  const headers = await getAdminAuthHeaders('update-stage')
  const res = await fetch('/api/bumper-order', {
    method: 'POST',
    credentials: 'same-origin',
    headers,
    body: JSON.stringify({
      order_code: code,
      current_stage: Number(currentStage) || 1,
      next_stage: Number(nextStage) || 1,
    }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok) {
    return { ok: false, code: data?.code || '', error: data?.error || `HTTP ${res.status}` }
  }
  return { ok: true, order: data.order }
}

/** Tombol 1-klik Admin: Sync ulang seluruh order yang masih sheet_synced = false ke Google Sheet. */
export async function adminResyncPendingSheets() {
  try {
    const headers = await getAdminAuthHeaders('resync-pending-sheets')
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` }
    }
    return {
      ok: true,
      processed: Number(data.processed) || 0,
      synced: Number(data.synced) || 0,
      failed: Number(data.failed) || 0,
    }
  } catch {
    return { ok: false, error: 'Endpoint /api/bumper-order tidak terjangkau.' }
  }
}

/** Klaim kuota voucher secara atomik (CAS anti race-condition) lewat server. */
export async function adminClaimVoucherAtomic(code, subtotal, serviceType = 'all') {
  try {
    const headers = await getAdminAuthHeaders('claim-voucher')
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: JSON.stringify({ code, subtotal: parseRupiahInput(subtotal), service_type: serviceType }),
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.ok) return { ok: true, result: data.result }
    if (res.status === 409) return { ok: false, conflict: true, error: data?.error || 'Kuota voucher habis.' }
    return { ok: false, fallback: res.status === 404 || res.status >= 500, error: data?.error || `HTTP ${res.status}` }
  } catch {
    return { ok: false, fallback: true }
  }
}

/** Kembalikan 1 slot kuota voucher (Compensating Saga) bila penerapan dibatalkan/gagal. */
export async function adminReleaseVoucherAtomic(code) {
  try {
    const headers = await getAdminAuthHeaders('release-voucher')
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: JSON.stringify({ code }),
    })
    const data = await res.json().catch(() => null)
    return { ok: Boolean(res.ok && data?.ok), result: data?.result || null }
  } catch {
    return { ok: false }
  }
}

/** Tes koneksi notifikasi Telegram Bot & Email Resend langsung dari Dashboard Admin. */
export async function adminTestOrderNotifications() {
  try {
    const { supabase } = await import('./supabase.js')
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData?.session?.access_token
    if (!token) {
      return { ok: false, error: 'Sesi login admin tidak ditemukan. Silakan login ulang.' }
    }
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-AKV-Action': 'test-notify',
        Accept: 'application/json',
      },
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `Endpoint notifikasi mengembalikan HTTP ${res.status}.` }
    }
    return { ok: true, result: data.result }
  } catch {
    return { ok: false, error: 'Endpoint /api/bumper-order tidak terjangkau (hanya aktif di produksi Vercel).' }
  }
}

export function escapeCsvCell(val) {
  let s = String(val ?? '').replace(/\r?\n/g, ' ')
  // Proteksi CSV Formula Injection (CWE-1236) terhadap awalan =, +, -, @, tab, CR
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`
  }
  return `"${s.replace(/"/g, '""')}"`
}

/**
 * Ekspor seluruh arsip order ke file CSV ramah Microsoft Excel (UTF-8 BOM, proteksi anti CSV Injection).
 */
export function exportOrdersToCsv(orders = []) {
  const headers = [
    'Kode Order',
    'No Invoice',
    'Kategori Layanan',
    'Tanggal Masuk',
    'Nama Pemesan',
    'WhatsApp',
    'Instansi / Brand',
    'Nama Acara / Proyek',
    'Tanggal Acara',
    'Target Deadline',
    'Jenis / Paket',
    'Format / Ukuran',
    'Durasi / Lingkup',
    'Gaya Visual',
    'Tahap Progres',
    'Estimasi Selesai',
    'Subtotal Harga (Rp)',
    'Kode Voucher',
    'Diskon Voucher (Rp)',
    'Total Netto (Rp)',
    'DP / Terbayar (Rp)',
    'Sisa Tagihan (Rp)',
    'Status Bayar',
    'Catatan Tagihan',
    'Link Referensi',
    'Folder Aset Drive',
    'Pertanyaan Buyer',
    'Catatan Admin',
    'Jawaban Admin',
  ]

  const rows = orders.map((ord) => {
    const stage = BUMPER_STAGES.find((s) => s.step === Number(ord.stage_step)) || BUMPER_STAGES[0]
    const svc = getOrderService(ord.service_type)
    const quote = parseRupiahInput(ord.quote_amount)
    const discount = Math.min(quote, parseRupiahInput(ord.discount_amount))
    const netTotal = Math.max(0, quote - discount)
    const paid = ord.payment_status === 'paid' && netTotal > 0 ? netTotal : parseRupiahInput(ord.dp_amount)
    const balance = Math.max(0, netTotal - paid)
    const payMeta = getPaymentStatusMeta(ord.payment_status)
    const waDigits = String(ord.buyer_whatsapp || '').replace(/\D/g, '')
    const waText = waDigits ? `="${waDigits}"` : ''

    return [
      escapeCsvCell(ord.order_code),
      escapeCsvCell(formatInvoiceNumber(ord.order_code)),
      escapeCsvCell(svc.labelId),
      escapeCsvCell(ord.created_at ? String(ord.created_at).slice(0, 16).replace('T', ' ') : ''),
      escapeCsvCell(ord.buyer_name),
      waText,
      escapeCsvCell(ord.organization),
      escapeCsvCell(ord.event_name),
      escapeCsvCell(ord.event_date),
      escapeCsvCell(ord.deadline_date),
      escapeCsvCell(ord.bumper_type),
      escapeCsvCell(ord.screen_ratio),
      escapeCsvCell(ord.duration),
      escapeCsvCell(ord.visual_style),
      escapeCsvCell(`${stage.step}/6 - ${stage.labelId}`),
      escapeCsvCell(ord.estimated_finish),
      quote,
      escapeCsvCell(ord.voucher_code || ''),
      discount,
      netTotal,
      paid,
      balance,
      escapeCsvCell(payMeta.labelId),
      escapeCsvCell(ord.invoice_note),
      escapeCsvCell(ord.reference_link),
      escapeCsvCell(ord.assets_drive_link),
      escapeCsvCell(ord.buyer_questions),
      escapeCsvCell(ord.admin_notes),
      escapeCsvCell(ord.admin_reply),
    ].join(',')
  })

  const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(',')}\r\n${rows.join('\r\n')}`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 10)
  link.href = url
  link.setAttribute('download', `akv-arsip-order-${stamp}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function adminDeleteBumperOrder(orderCode) {
  try {
    const { supabase } = await import('./supabase.js')
    const { error } = await supabase.from('bumper_orders').delete().eq('order_code', orderCode)
    if (!error) {
      const next = readLocalOrders().filter(
        (it) => normalizeOrderCode(it.order_code) !== normalizeOrderCode(orderCode)
      )
      writeLocalOrders(next)
      return { ok: true, source: 'supabase' }
    }
    if (!isMissingTableError(error)) {
      return { ok: false, error: `Gagal menghapus di Supabase: ${error.message}` }
    }
  } catch {
    // Fallback lokal
  }

  const next = readLocalOrders().filter(
    (it) => normalizeOrderCode(it.order_code) !== normalizeOrderCode(orderCode)
  )
  writeLocalOrders(next)
  return { ok: true, source: 'local' }
}

function truncateWaSnippet(text, maxLen, suffix) {
  const clean = String(text || '').trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen).trimEnd()}... ${suffix}`
}

/**
 * Susun teks ringkasan brief lengkap tanpa pemotongan (untuk tombol "Salin Brief Lengkap").
 */
export function buildFullBriefPlainText(order, trackingUrl, rawBrief = null, isEn = false) {
  const svc = getOrderService(rawBrief?.service_type ?? order?.service_type ?? 'bumper')
  const refLink = String(rawBrief?.reference_link ?? order?.reference_link ?? '').trim()
  const driveLink = String(rawBrief?.assets_drive_link ?? order?.assets_drive_link ?? '').trim()
  const mustText = String(rawBrief?.must_include_text ?? order?.must_include_text ?? '').trim()
  const storyFlow = String(rawBrief?.storyboard_flow ?? order?.storyboard_flow ?? '').trim()

  if (isEn) {
    return [
      `Hi ${(svc.key === 'bumper' && orderAdmin.name) || 'AKV'}! I just submitted a ${svc.labelEn} order brief.`,
      ``,
      `Order Code: ${order.order_code}`,
      `Service: ${svc.labelEn}`,
      `Name / PIC: ${order.buyer_name}`,
      order.organization ? `Organization / Brand: ${order.organization}` : null,
      `Project / Event: ${order.event_name}`,
      order.event_date ? `Event Date: ${order.event_date}` : null,
      `Target Deadline: ${order.deadline_date || '-'}`,
      `Package / Type: ${order.bumper_type}`,
      rawBrief?.price_estimate ? `Estimate: ${rawBrief.price_estimate}` : null,
      rawBrief?.payment_text ? `Payment: ${rawBrief.payment_text}` : null,
      `Format / Output: ${order.screen_ratio}`,
      `Duration / Scope: ${order.duration}`,
      `Visual Style: ${order.visual_style}`,
      order.color_palette ? `Colors: ${order.color_palette}` : null,
      mustText ? `Required Content: ${mustText}` : null,
      storyFlow ? `Brief / Flow Notes: ${storyFlow}` : null,
      refLink ? `Reference Link: ${refLink}` : null,
      driveLink ? `Assets Drive Link: ${driveLink}` : null,
      order.buyer_questions ? `Questions: ${order.buyer_questions}` : null,
      ``,
      `Track Order Link: ${trackingUrl}`,
      `Please let me know the quote and deposit confirmation details.`,
    ]
      .filter((l) => l !== null)
      .join('\n')
  }

  return [
    `Halo ${svc.key === 'bumper' && orderAdmin.name ? `Kak ${orderAdmin.name}` : 'AKV'}! Saya baru saja mengisi Form Order ${svc.labelId}.`,
    ``,
    `Kode Order: ${order.order_code}`,
    `Layanan: ${svc.labelId}`,
    `Nama / PIC: ${order.buyer_name}`,
    order.organization ? `Instansi / Brand: ${order.organization}` : null,
    `Nama Proyek / Acara: ${order.event_name}`,
    order.event_date ? `Tanggal Acara: ${order.event_date}` : null,
    `Deadline: ${order.deadline_date || '-'}`,
    `Jenis / Paket: ${order.bumper_type}`,
    rawBrief?.price_estimate ? `Estimasi: ${rawBrief.price_estimate}` : null,
    rawBrief?.payment_text ? `Pembayaran: ${rawBrief.payment_text}` : null,
    `Format / Output: ${order.screen_ratio}`,
    `Durasi / Lingkup: ${order.duration}`,
    `Gaya Visual: ${order.visual_style}`,
    order.color_palette ? `Warna: ${order.color_palette}` : null,
    mustText ? `Teks / Konten Wajib: ${mustText}` : null,
    storyFlow ? `Alur / Catatan Brief: ${storyFlow}` : null,
    refLink ? `Link Referensi: ${refLink}` : null,
    driveLink ? `Folder Drive Aset: ${driveLink}` : null,
    order.buyer_questions ? `Pertanyaan: ${order.buyer_questions}` : null,
    ``,
    `Link Lacak Order: ${trackingUrl}`,
    rawBrief?.price_estimate
      ? `Saya sudah setuju ketentuan pemesanan. Mohon konfirmasi harga final & cara pembayarannya ya kak.`
      : `Mohon info estimasi harga & konfirmasi DP ya kak.`,
  ]
    .filter((l) => l !== null)
    .join('\n')
}

/**
 * Susun pesan WhatsApp aman untuk URL wa.me/?text= (menjaga panjang < ~1.450 karakter
 * agar Kode Order, Link Referensi, Folder Drive, dan Link Lacak Order tidak terpotong di iOS/Android).
 */
export function buildBuyerWaOrderMessage(order, trackingUrl, rawBrief = null, isEn = false) {
  const full = buildFullBriefPlainText(order, trackingUrl, rawBrief, isEn)
  if (full.length <= 1450) return full

  const suffix = isEn ? '(full detail saved in Track Order link)' : '(detail lengkap ada di Link Lacak Order)'
  const compactBrief = {
    ...(rawBrief || {}),
    must_include_text: truncateWaSnippet(rawBrief?.must_include_text ?? order?.must_include_text, 160, suffix),
    storyboard_flow: truncateWaSnippet(rawBrief?.storyboard_flow ?? order?.storyboard_flow, 200, suffix),
  }
  const compactOrder = {
    ...order,
    buyer_questions: truncateWaSnippet(order?.buyer_questions, 180, suffix),
  }
  return buildFullBriefPlainText(compactOrder, trackingUrl, compactBrief, isEn)
}

export function buildAdminWaUpdateLink(order, trackingUrl) {
  const stage = BUMPER_STAGES.find((s) => s.step === Number(order.stage_step)) || BUMPER_STAGES[0]
  const svc = getOrderService(order.service_type)
  const intl = normalizeWhatsappIntl(order.buyer_whatsapp || '')
  const lines = [
    `Halo Kak ${order.buyer_name}, update progres pesanan ${svc.shortId} *${order.event_name}* dari AKV:`,
    ``,
    `Kode Order: *${order.order_code}*`,
    `Layanan: ${svc.labelId}`,
    `Tahap Saat Ini: *${stage.step}/6 - ${stage.labelId}*`,
    order.estimated_finish ? `Estimasi Selesai: ${order.estimated_finish}` : null,
    order.admin_notes ? `Catatan Tim: ${order.admin_notes}` : null,
    order.admin_reply ? `Jawaban Pertanyaan: ${order.admin_reply}` : null,
    ``,
    `Pantau progres lengkap di sini:`,
    trackingUrl,
  ].filter((l) => l !== null)
  const text = encodeURIComponent(lines.join('\n'))
  return intl ? `https://wa.me/${intl}?text=${text}` : `https://wa.me/?text=${text}`
}

/** Susun link WhatsApp dari Admin ke Buyer berisi ringkasan nominal & tautan Invoice/Kwitansi PDF. */
export function buildAdminWaInvoiceLink(order, invoiceUrl, trackingUrl) {
  const intl = normalizeWhatsappIntl(order.buyer_whatsapp || '')
  const quote = parseRupiahInput(order.quote_amount)
  const discount = Math.min(quote, parseRupiahInput(order.discount_amount))
  const netTotal = Math.max(0, quote - discount)
  const paid = order.payment_status === 'paid' && netTotal > 0 ? netTotal : parseRupiahInput(order.dp_amount)
  const balance = Math.max(0, netTotal - paid)
  const payMeta = getPaymentStatusMeta(order.payment_status)
  const invNo = formatInvoiceNumber(order.order_code)

  const lines = [
    `Halo Kak ${order.buyer_name}, berikut ${payMeta.docTitleId.toLowerCase()} resmi dari AKV untuk proyek *${order.event_name}*:`,
    ``,
    `No. Invoice: *${invNo}*`,
    `Kode Order: *${order.order_code}*`,
    `Status: *${payMeta.labelId}*`,
    quote > 0 && discount > 0 ? `Subtotal: ${formatRupiah(quote)}` : null,
    discount > 0 ? `Diskon Voucher${order.voucher_code ? ` (${order.voucher_code})` : ''}: -${formatRupiah(discount)}` : null,
    netTotal > 0 ? `Total Tagihan: *${formatRupiah(netTotal)}*` : null,
    paid > 0 ? `Sudah Dibayar / DP: ${formatRupiah(paid)}` : null,
    netTotal > 0 ? `Sisa Tagihan: *${formatRupiah(balance)}*` : null,
    order.invoice_note ? `Catatan: ${order.invoice_note}` : null,
    ``,
    `Lihat & Unduh PDF Invoice / Kwitansi:`,
    invoiceUrl,
    trackingUrl ? `Lacak Progres Order: ${trackingUrl}` : null,
  ].filter((l) => l !== null)

  const text = encodeURIComponent(lines.join('\n'))
  return intl ? `https://wa.me/${intl}?text=${text}` : `https://wa.me/?text=${text}`
}
