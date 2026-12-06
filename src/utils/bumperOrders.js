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
 *   - Fallback lokal (jika tabel/RPC belum dijalankan di Supabase):
 *     tersimpan di localStorage (`akv-bumper-orders`) agar form, lacak,
 *     dan admin tetap berjalan mulus tanpa error.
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
    descId: 'Tim menyusun arahan visual, palet warna, tipografi, dan alur adegan bumper sesuai referensi.',
    descEn: 'Crafting visual direction, color palette, typography, and scene flow matching your references.',
  },
  {
    step: 4,
    key: 'animation_render',
    labelId: 'Proses Animasi & Render',
    labelEn: 'Animation & Rendering',
    descId: 'Tahap pengerjaan motion graphics, transisi, sinkronisasi audio/BGM, dan rendering kualitas HD.',
    descEn: 'Executing motion graphics, transitions, audio/BGM sync, and high-definition rendering.',
  },
  {
    step: 5,
    key: 'preview_revision',
    labelId: 'Pratinjau & Revisi',
    labelEn: 'Preview & Revision',
    descId: 'Pratinjau hasil dikirim lewat WhatsApp untuk kamu cek dan sesuaikan revisi hingga pas.',
    descEn: 'Draft preview sent via WhatsApp for your review and guided refinements.',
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

export const SCREEN_RATIO_OPTIONS = [
  '16:9 Full HD (LED Panggung / Proyektor / Zoom)',
  '9:16 Vertikal (Instagram Reels / TikTok / Standing LED)',
  'Ukuran LED Videotron Custom (tulis ukuran di catatan)',
]

export const DURATION_OPTIONS = [
  '5-10 detik (Cepat & Padat)',
  '15-30 detik (Standar Acara / Holding Loop)',
  '30-60 detik (Intro Lengkap / Teaser)',
  'Custom (sesuai kebutuhan alur)',
]

export const VISUAL_STYLE_OPTIONS = [
  'Korporat Elegan & Modern',
  'Akademik / Seminar Nasional Formal',
  'Enerjik / Youth / Festival Kampus',
  'Budaya / Tradisional / Pagelaran Seni',
  'Futuristik / Teknologi / Clean Minimalist',
]

export function maskWhatsapp(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length <= 6) return digits ? `${digits.slice(0, 2)}****` : '-'
  return `${digits.slice(0, 4)}****${digits.slice(-4)}`
}

export function normalizeOrderCode(code = '') {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, '')
}

export function generateLocalOrderCode(existingOrders = [], now = new Date()) {
  const monthIdx = now.getMonth()
  const year = now.getFullYear()
  const monthCode = MONTH_CODES_ID[monthIdx] || 'BLN'

  const sameMonthCount = existingOrders.filter((ord) => {
    const d = new Date(ord.created_at || Date.now())
    return d.getFullYear() === year && d.getMonth() === monthIdx
  }).length

  const seq = String(sameMonthCount + 1).padStart(2, '0')
  const rand = String(Math.floor(1000 + Math.random() * 9000))
  return `AKV-${monthCode}${seq}-${rand}`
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
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders))
  } catch {
    // Abaikan error quota / mode privat browser
  }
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
      return { ok: false, fallback: res.status === 404 || res.status >= 500, status: res.status }
    }
    const data = await res.json()
    return { ok: true, data }
  } catch {
    return { ok: false, fallback: true }
  }
}

/**
 * Buat order bumper baru dari form publik (/order-bumper).
 * Otomatis memakai Supabase RPC `create_bumper_order` jika tersedia, dengan fallback localStorage.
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

  const rpc = await callPublicRpc('create_bumper_order', payload)
  if (rpc.ok && rpc.data) {
    const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data
    if (row?.order_code) {
      return { ok: true, source: 'supabase', order: toPublicOrderView(row) }
    }
  }

  // Fallback lokal (tetap simpan order lengkap di browser agar langsung bisa dilacak & diuji)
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
    admin_notes: 'Brief diterima. Silakan lanjut konfirmasi DP melalui tombol WhatsApp agar segera masuk antrean produksi.',
    admin_reply: '',
    created_at: nowIso,
    updated_at: nowIso,
  }
  writeLocalOrders([localRow, ...existing])
  return { ok: true, source: 'local', order: toPublicOrderView(localRow) }
}

/**
 * Lacak order publik berdasarkan kode orderan (mis. AKV-DES01-4829).
 * Hanya mengembalikan data tersamarkan tanpa mengekspos nomor WA / link mentah.
 */
export async function trackBumperOrderByCode(rawCode) {
  const code = normalizeOrderCode(rawCode)
  if (!code) return { found: false, order: null }

  const rpc = await callPublicRpc('track_bumper_order', { p_order_code: code })
  if (rpc.ok && rpc.data) {
    const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data
    if (row?.order_code) {
      return { found: true, source: 'supabase', order: toPublicOrderView(row) }
    }
  }

  const localMatch = readLocalOrders().find((it) => normalizeOrderCode(it.order_code) === code)
  if (localMatch) {
    return { found: true, source: 'local', order: toPublicOrderView(localMatch) }
  }

  return { found: false, order: null }
}

/** ---------- API khusus Admin (/admin-akv) ---------- */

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
  } catch {
    // Fallback ke localStorage jika tabel belum dibuat di Supabase
  }
  return {
    ok: true,
    source: 'local',
    orders: readLocalOrders(),
    warning: 'Tabel bumper_orders belum aktif di Supabase. Menampilkan data lokal browser (jalankan supabase/setup.sql).',
  }
}

export async function adminCreateManualOrder(form) {
  const existingLocal = readLocalOrders()
  const nowIso = new Date().toISOString()

  try {
    const { supabase } = await import('./supabase.js')
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const { count } = await supabase
      .from('bumper_orders')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', startOfMonth.toISOString())

    const monthCode = MONTH_CODES_ID[new Date().getMonth()] || 'BLN'
    const seq = String((count || 0) + 1).padStart(2, '0')
    const rand = String(Math.floor(1000 + Math.random() * 9000))
    const orderCode = `AKV-${monthCode}${seq}-${rand}`

    const row = {
      order_code: orderCode,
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

    const { data, error } = await supabase.from('bumper_orders').insert(row).select().single()
    if (!error && data) return { ok: true, source: 'supabase', order: data }
  } catch {
    // Fallback ke localStorage
  }

  const localRow = {
    id: Date.now(),
    order_code: generateLocalOrderCode(existingLocal),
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
    created_at: nowIso,
    updated_at: nowIso,
  }
  writeLocalOrders([localRow, ...existingLocal])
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
    if (!error) return { ok: true, source: 'supabase' }
  } catch {
    // Fallback lokal
  }

  const next = readLocalOrders().filter(
    (it) => normalizeOrderCode(it.order_code) !== normalizeOrderCode(orderCode)
  )
  writeLocalOrders(next)
  return { ok: true, source: 'local' }
}

export function buildBuyerWaOrderMessage(order, trackingUrl) {
  const lines = [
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
    order.buyer_questions ? `Pertanyaan: ${order.buyer_questions}` : null,
    ``,
    `Link Lacak Order: ${trackingUrl}`,
    `Mohon info estimasi harga & konfirmasi DP ya kak.`,
  ].filter((l) => l !== null)
  return lines.join('\n')
}

export function buildAdminWaUpdateLink(order, trackingUrl) {
  const stage = BUMPER_STAGES.find((s) => s.step === Number(order.stage_step)) || BUMPER_STAGES[0]
  const digits = String(order.buyer_whatsapp || '').replace(/\D/g, '')
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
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
