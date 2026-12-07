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
    labelId: 'Proses Animasi & Render',
    labelEn: 'Animation & Rendering',
    descId: 'Pengerjaan motion graphics, transisi, sinkronisasi audio, dan render HD.',
    descEn: 'Animating motion graphics, transitions, audio sync, and HD rendering.',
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
    const res = await fetch('/api/bumper-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        company_website: String(meta.company_website || ''),
        _started_at: Number(meta._started_at || 0),
      }),
    })
    if (res.status === 404) return { unavailable: true }
    const data = await res.json().catch(() => null)
    if (res.ok && data?.ok && data?.order?.order_code) {
      return { ok: true, order: data.order }
    }
    if (res.status === 429 || data?.rateLimited) {
      return {
        ok: false,
        rateLimited: true,
        retryAfter: Number(data?.retryAfter || res.headers.get('Retry-After') || 60),
        error: data?.error || 'Terlalu banyak percobaan pengiriman. Coba lagi sebentar lagi.',
      }
    }
    if (data?.fallback || res.status === 503) {
      return { ok: false, fallback: true }
    }
    return {
      ok: false,
      fallback: false,
      error: data?.error || `Gagal menyimpan order (HTTP ${res.status}).`,
    }
  } catch {
    return { unavailable: true }
  }
}

async function callGatewayTrackOrder(code, fresh = false) {
  if (typeof window === 'undefined') return { unavailable: true }
  try {
    const qs = new URLSearchParams({ code })
    if (fresh) {
      qs.set('fresh', '1')
      qs.set('_t', String(Date.now()))
    }
    const res = await fetch(`/api/bumper-order?${qs.toString()}`, {
      headers: { Accept: 'application/json' },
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
  const payload = {
    p_buyer_name: String(form.buyer_name || '').trim(),
    p_buyer_whatsapp: String(form.buyer_whatsapp || '').trim(),
    p_organization: String(form.organization || '').trim(),
    p_event_name: String(form.event_name || '').trim(),
    p_event_date: String(form.event_date || '').trim(),
    p_deadline_date: String(form.deadline_date || '').trim(),
    p_bumper_type: String(form.bumper_type || BUMPER_TYPE_OPTIONS[0]).trim(),
    p_screen_ratio: String(form.screen_ratio || SCREEN_RATIO_OPTIONS[0]).trim(),
    p_duration: String(form.duration || DURATION_OPTIONS[1]).trim(),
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
  })
  if (gw.ok && gw.order?.order_code) {
    const publicView = toPublicOrderView(gw.order)
    upsertLocalReceipt({
      ...publicView,
      id: Date.now(),
      reference_link: payload.p_reference_link,
      assets_drive_link: payload.p_assets_drive_link,
    })
    return { ok: true, source: 'supabase', order: publicView }
  }
  if (gw.rateLimited || (!gw.unavailable && !gw.fallback && gw.error)) {
    return { ok: false, rateLimited: Boolean(gw.rateLimited), error: gw.error }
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
    admin_notes: 'Brief diterima. Silakan lanjut kirim ringkasan brief & konfirmasi DP melalui tombol WhatsApp agar segera masuk antrean produksi.',
    admin_reply: '',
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
export async function trackBumperOrderByCode(rawCode, { fresh = false } = {}) {
  const code = normalizeOrderCode(rawCode)
  if (!code) return { found: false, order: null }

  const gw = await callGatewayTrackOrder(code, fresh)
  if (gw.rateLimited) {
    return { found: false, rateLimited: true, retryAfter: gw.retryAfter, error: gw.error, order: null }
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

  const baseFields = {
    buyer_name: String(form.buyer_name || '').trim(),
    buyer_whatsapp: String(form.buyer_whatsapp || '').trim(),
    organization: String(form.organization || '').trim(),
    event_name: String(form.event_name || '').trim(),
    event_date: String(form.event_date || '').trim(),
    deadline_date: String(form.deadline_date || '').trim(),
    bumper_type: String(form.bumper_type || BUMPER_TYPE_OPTIONS[0]).trim(),
    screen_ratio: String(form.screen_ratio || SCREEN_RATIO_OPTIONS[0]).trim(),
    duration: String(form.duration || DURATION_OPTIONS[1]).trim(),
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
  const patch = {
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

  try {
    const { supabase } = await import('./supabase.js')
    const { data, error } = await supabase
      .from('bumper_orders')
      .update(patch)
      .eq('order_code', order.order_code)
      .select()
      .single()
    if (!error && data) return { ok: true, source: 'supabase', order: data }
    if (error && !isMissingTableError(error)) {
      return { ok: false, error: `Gagal memperbarui di Supabase: ${error.message}` }
    }
  } catch {
    // Fallback ke localStorage
  }

  const next = readLocalOrders().map((it) =>
    normalizeOrderCode(it.order_code) === normalizeOrderCode(order.order_code)
      ? { ...it, ...patch }
      : it
  )
  writeLocalOrders(next)
  return {
    ok: true,
    source: 'local',
    order: { ...order, ...patch },
    warning: 'Perubahan tersimpan di lokal browser (jalankan supabase/setup.sql untuk sinkronisasi Supabase).',
  }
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
  const refLink = String(rawBrief?.reference_link ?? order?.reference_link ?? '').trim()
  const driveLink = String(rawBrief?.assets_drive_link ?? order?.assets_drive_link ?? '').trim()
  const mustText = String(rawBrief?.must_include_text ?? order?.must_include_text ?? '').trim()
  const storyFlow = String(rawBrief?.storyboard_flow ?? order?.storyboard_flow ?? '').trim()

  if (isEn) {
    return [
      `Hi AKV! I just submitted the Bumper Design Order Form.`,
      ``,
      `Order Code: ${order.order_code}`,
      `Name / PIC: ${order.buyer_name}`,
      order.organization ? `Organization / Brand: ${order.organization}` : null,
      `Event / Project: ${order.event_name}`,
      order.event_date ? `Event Date: ${order.event_date}` : null,
      `Target Deadline: ${order.deadline_date || '-'}`,
      `Bumper Type: ${order.bumper_type}`,
      `Screen Ratio: ${order.screen_ratio}`,
      `Duration: ${order.duration}`,
      `Visual Style: ${order.visual_style}`,
      order.color_palette ? `Colors: ${order.color_palette}` : null,
      mustText ? `On-Screen Text: ${mustText}` : null,
      storyFlow ? `Scene Flow: ${storyFlow}` : null,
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
    `Halo AKV! Saya baru saja mengisi Form Order Bumper Design.`,
    ``,
    `Kode Order: ${order.order_code}`,
    `Nama / PIC: ${order.buyer_name}`,
    order.organization ? `Instansi / Brand: ${order.organization}` : null,
    `Nama Acara: ${order.event_name}`,
    order.event_date ? `Tanggal Acara: ${order.event_date}` : null,
    `Deadline: ${order.deadline_date || '-'}`,
    `Jenis Bumper: ${order.bumper_type}`,
    `Rasio Layar: ${order.screen_ratio}`,
    `Durasi: ${order.duration}`,
    `Gaya Visual: ${order.visual_style}`,
    order.color_palette ? `Warna: ${order.color_palette}` : null,
    mustText ? `Teks Wajib: ${mustText}` : null,
    storyFlow ? `Alur Adegan: ${storyFlow}` : null,
    refLink ? `Link Referensi: ${refLink}` : null,
    driveLink ? `Folder Drive Aset: ${driveLink}` : null,
    order.buyer_questions ? `Pertanyaan: ${order.buyer_questions}` : null,
    ``,
    `Link Lacak Order: ${trackingUrl}`,
    `Mohon info estimasi harga & konfirmasi DP ya kak.`,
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
  const intl = normalizeWhatsappIntl(order.buyer_whatsapp || '')
  const lines = [
    `Halo Kak ${order.buyer_name}, update progres pesanan bumper *${order.event_name}* dari AKV:`,
    ``,
    `Kode Order: *${order.order_code}*`,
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
