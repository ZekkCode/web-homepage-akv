/**
 * Utilitas Voucher Promo (Admin-Only di /admin-akv + Invoice PDF) dan
 * Pengaturan Kartu Rekapan Orderan (Google Sheet / Google Form / Apps Script).
 * Mendukung mode ganda: Supabase production + localStorage cadangan.
 */

const LOCAL_VOUCHERS_KEY = 'akv-admin-vouchers-v1'
const LOCAL_RECAP_KEY = 'akv-admin-recap-settings-v1'

export function normalizeVoucherCode(raw = '') {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32)
}

export function sanitizePositiveInt(val, max = 999_999_999) {
  const digits = String(val ?? '').replace(/\D/g, '')
  if (!digits) return 0
  const n = Number(digits)
  return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n)) : 0
}

/**
 * Validasi dan hitung potongan voucher terhadap subtotal tagihan & jenis layanan.
 */
export function computeVoucherDiscount(voucher, subtotalRaw, serviceType = 'bumper', now = new Date()) {
  const subtotal = sanitizePositiveInt(subtotalRaw)
  if (!voucher) {
    return { valid: false, reason: 'Voucher tidak ditemukan.', discount: 0, netTotal: subtotal, code: '' }
  }

  const code = normalizeVoucherCode(voucher.code)
  if (!code) {
    return { valid: false, reason: 'Kode voucher kosong.', discount: 0, netTotal: subtotal, code: '' }
  }
  if (voucher.active === false) {
    return { valid: false, reason: `Voucher ${code} sedang nonaktif.`, discount: 0, netTotal: subtotal, code }
  }

  const scope = String(voucher.service_scope || 'all').toLowerCase()
  const cleanService = String(serviceType || 'bumper').toLowerCase()
  if (scope !== 'all' && scope !== cleanService) {
    return {
      valid: false,
      reason: `Voucher ${code} hanya berlaku untuk layanan ${scope}.`,
      discount: 0,
      netTotal: subtotal,
      code,
    }
  }

  const expiresAt = String(voucher.expires_at || '').trim()
  if (expiresAt) {
    const expDate = new Date(`${expiresAt.slice(0, 10)}T23:59:59+07:00`)
    if (!Number.isNaN(expDate.getTime()) && now.getTime() > expDate.getTime()) {
      return { valid: false, reason: `Voucher ${code} sudah kedaluwarsa (${expiresAt}).`, discount: 0, netTotal: subtotal, code }
    }
  }

  const maxUses = sanitizePositiveInt(voucher.max_uses, 100_000)
  const usedCount = sanitizePositiveInt(voucher.used_count, 100_000)
  if (maxUses > 0 && usedCount >= maxUses) {
    return { valid: false, reason: `Kuota voucher ${code} sudah habis (${usedCount}/${maxUses}).`, discount: 0, netTotal: subtotal, code }
  }

  const minAmount = sanitizePositiveInt(voucher.min_amount)
  if (minAmount > 0 && subtotal < minAmount) {
    return {
      valid: false,
      reason: `Minimal tagihan untuk ${code} adalah Rp ${minAmount.toLocaleString('id-ID')}.`,
      discount: 0,
      netTotal: subtotal,
      code,
    }
  }

  const type = voucher.discount_type === 'percent' ? 'percent' : 'fixed'
  const rawVal = sanitizePositiveInt(voucher.discount_value)
  let discount = 0
  if (type === 'percent') {
    const pct = Math.min(100, Math.max(0, rawVal))
    discount = Math.round((subtotal * pct) / 100)
  } else {
    discount = Math.min(subtotal, rawVal)
  }

  const netTotal = Math.max(0, subtotal - discount)
  return { valid: true, reason: '', discount, netTotal, code }
}

function readLocalVouchers() {
  try {
    const raw = window.localStorage.getItem(LOCAL_VOUCHERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalVouchers(list) {
  try {
    window.localStorage.setItem(LOCAL_VOUCHERS_KEY, JSON.stringify(list.slice(0, 100)))
  } catch {
    // Abaikan jika quota terbatas
  }
}

function isMissingTable(error) {
  const msg = String(error?.message || '').toLowerCase()
  const code = String(error?.code || '')
  return code === '42P01' || code === 'PGRST205' || msg.includes('could not find the table') || msg.includes('does not exist')
}

export async function adminFetchVouchers() {
  try {
    const { supabase } = await import('./supabase.js')
    const { data, error } = await supabase
      .from('promo_vouchers')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error && Array.isArray(data)) {
      writeLocalVouchers(data)
      return { ok: true, source: 'supabase', vouchers: data }
    }
    if (error && !isMissingTable(error)) {
      return { ok: false, source: 'local', vouchers: readLocalVouchers(), warning: error.message }
    }
  } catch {
    // Fallback lokal
  }
  return { ok: true, source: 'local', vouchers: readLocalVouchers() }
}

export async function adminSaveVoucher(voucher) {
  const code = normalizeVoucherCode(voucher.code)
  if (code.length < 3) {
    return { ok: false, error: 'Kode voucher minimal 3 karakter (huruf/angka).' }
  }
  const discountType = voucher.discount_type === 'percent' ? 'percent' : 'fixed'
  const rawVal = sanitizePositiveInt(voucher.discount_value)
  const discountValue = discountType === 'percent' ? Math.min(100, rawVal) : rawVal
  if (discountValue <= 0) {
    return { ok: false, error: 'Nilai diskon harus lebih besar dari 0.' }
  }

  const row = {
    code,
    discount_type: discountType,
    discount_value: discountValue,
    min_amount: sanitizePositiveInt(voucher.min_amount),
    max_uses: sanitizePositiveInt(voucher.max_uses, 100_000),
    used_count: sanitizePositiveInt(voucher.used_count, 100_000),
    service_scope: String(voucher.service_scope || 'all').toLowerCase(),
    expires_at: String(voucher.expires_at || '').trim().slice(0, 10),
    active: voucher.active !== false,
  }

  try {
    const { supabase } = await import('./supabase.js')
    const { data, error } = await supabase
      .from('promo_vouchers')
      .upsert(row, { onConflict: 'code' })
      .select()
      .single()
    if (!error && data) {
      const next = [data, ...readLocalVouchers().filter((v) => v.code !== data.code)]
      writeLocalVouchers(next)
      return { ok: true, source: 'supabase', voucher: data }
    }
    if (error && !isMissingTable(error)) {
      return { ok: false, error: `Gagal menyimpan voucher: ${error.message}` }
    }
  } catch {
    // Fallback lokal
  }

  const localRow = {
    id: voucher.id || Date.now(),
    ...row,
    created_at: voucher.created_at || new Date().toISOString(),
  }
  const next = [localRow, ...readLocalVouchers().filter((v) => v.code !== localRow.code)]
  writeLocalVouchers(next)
  return {
    ok: true,
    source: 'local',
    voucher: localRow,
    warning: 'Voucher tersimpan lokal (jalankan supabase/setup.sql untuk sinkron Supabase).',
  }
}

export async function adminDeleteVoucher(code) {
  const clean = normalizeVoucherCode(code)
  try {
    const { supabase } = await import('./supabase.js')
    const { error } = await supabase.from('promo_vouchers').delete().eq('code', clean)
    if (!error) {
      writeLocalVouchers(readLocalVouchers().filter((v) => v.code !== clean))
      return { ok: true, source: 'supabase' }
    }
    if (!isMissingTable(error)) {
      return { ok: false, error: `Gagal menghapus voucher: ${error.message}` }
    }
  } catch {
    // Fallback lokal
  }
  writeLocalVouchers(readLocalVouchers().filter((v) => v.code !== clean))
  return { ok: true, source: 'local' }
}

export async function adminIncrementVoucherUsage(code) {
  const clean = normalizeVoucherCode(code)
  if (!clean) return
  try {
    const { supabase } = await import('./supabase.js')
    const { data } = await supabase
      .from('promo_vouchers')
      .select('used_count')
      .eq('code', clean)
      .single()
    if (data) {
      await supabase
        .from('promo_vouchers')
        .update({ used_count: (Number(data.used_count) || 0) + 1 })
        .eq('code', clean)
    }
  } catch {
    // Best-effort increment
  }
  const next = readLocalVouchers().map((v) =>
    v.code === clean ? { ...v, used_count: (Number(v.used_count) || 0) + 1 } : v
  )
  writeLocalVouchers(next)
}

/* ---------- Kartu Rekapan Orderan (Admin-Only Settings) ---------- */

const DEFAULT_RECAP_SETTINGS = {
  google_sheet_url: '',
  google_form_buyer_url: '',
  google_form_edit_url: '',
  google_apps_script_url: '',
  show_gform_on_order: false,
}

function readLocalRecap() {
  try {
    const raw = window.localStorage.getItem(LOCAL_RECAP_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return { ...DEFAULT_RECAP_SETTINGS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return { ...DEFAULT_RECAP_SETTINGS }
  }
}

function writeLocalRecap(cfg) {
  try {
    window.localStorage.setItem(LOCAL_RECAP_KEY, JSON.stringify({ ...DEFAULT_RECAP_SETTINGS, ...cfg }))
  } catch {
    // Abaikan jika localStorage terbatas
  }
}

export async function adminFetchRecapSettings() {
  try {
    const { supabase } = await import('./supabase.js')
    const { data, error } = await supabase
      .from('admin_settings')
      .select('*')
      .eq('id', 1)
      .single()
    if (!error && data) {
      const merged = {
        google_sheet_url: data.google_sheet_url || '',
        google_form_buyer_url: data.google_form_buyer_url || '',
        google_form_edit_url: data.google_form_edit_url || '',
        google_apps_script_url: data.google_apps_script_url || '',
        show_gform_on_order: Boolean(data.show_gform_on_order),
      }
      writeLocalRecap(merged)
      return { ok: true, source: 'supabase', settings: merged }
    }
    if (error && !isMissingTable(error) && error.code !== 'PGRST116') {
      return { ok: false, source: 'local', settings: readLocalRecap(), warning: error.message }
    }
  } catch {
    // Fallback lokal
  }
  return { ok: true, source: 'local', settings: readLocalRecap() }
}

export async function adminSaveRecapSettings(input) {
  const clean = {
    id: 1,
    google_sheet_url: String(input.google_sheet_url || '').trim(),
    google_form_buyer_url: String(input.google_form_buyer_url || '').trim(),
    google_form_edit_url: String(input.google_form_edit_url || '').trim(),
    google_apps_script_url: String(input.google_apps_script_url || '').trim(),
    show_gform_on_order: Boolean(input.show_gform_on_order),
    updated_at: new Date().toISOString(),
  }

  writeLocalRecap(clean)

  try {
    const { supabase } = await import('./supabase.js')
    const { error } = await supabase.from('admin_settings').upsert(clean, { onConflict: 'id' })
    if (!error) return { ok: true, source: 'supabase', settings: clean }
    if (!isMissingTable(error)) {
      return { ok: false, error: `Gagal menyimpan ke Supabase: ${error.message}` }
    }
  } catch {
    // Fallback lokal
  }
  return {
    ok: true,
    source: 'local',
    settings: clean,
    warning: 'Link rekapan tersimpan di lokal browser (jalankan supabase/setup.sql untuk sinkronisasi Supabase).',
  }
}

export async function adminTestGoogleSheetSync() {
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
        'X-AKV-Action': 'test-sheet',
        Accept: 'application/json',
      },
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` }
    }
    return { ok: true, result: data.result }
  } catch {
    return { ok: false, error: 'Endpoint /api/bumper-order tidak terjangkau (aktif di produksi Vercel).' }
  }
}

/**
 * Ambil URL Google Form pembeli yang bersifat publik (hanya bila Admin mengaktifkannya).
 * Tidak pernah mengekspos URL Spreadsheet, Form Edit, maupun Apps Script ke publik.
 */
export async function fetchPublicOrderConfig() {
  const envUrl = String(import.meta.env.VITE_GOOGLE_FORM_URL || '').trim()
  const base = {
    google_form_url: envUrl,
    order_form_open: true,
    manual_payment_enabled: true,
    turnstile_configured: false,
  }
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/bumper-order?mode=config', {
        headers: { Accept: 'application/json' },
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.ok) {
          return {
            google_form_url: String(data.google_form_url || envUrl).trim(),
            order_form_open: data.order_form_open !== false,
            manual_payment_enabled: data.manual_payment_enabled !== false,
            turnstile_configured: Boolean(data.turnstile_configured),
          }
        }
      }
    } catch {
      // Lanjut fallback
    }
    const local = readLocalRecap()
    if (local.show_gform_on_order && local.google_form_buyer_url) {
      return { ...base, google_form_url: local.google_form_buyer_url }
    }
  }
  return base
}
