/**
 * Validasi kondisional anti-asal untuk brief order (dipakai serentak di browser dan server).
 * Menolak ketikan acak (asdf, aaaaa), angka pada nama, nomor WA palsu (08000000000),
 * serta URL tidak valid atau berprotokol berbahaya.
 */

const KEYBOARD_SMASH = /^(asdf|qwer|zxcv|hjkl|yuio|jklm|aaaa|bbbb|cccc|xxxx|zzzz|test123|12345|00000)/i

export function normalizeWhatsappDigits(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) return `62${digits}`
  return digits
}

export function isGibberishText(raw = '') {
  const clean = String(raw || '').trim()
  if (!clean) return false
  const compact = clean.replace(/\s+/g, '')
  if (compact.length < 2) return true
  // Karakter sama berulang >= 5x (mis. "aaaaaa", "xxxxxx")
  if (/(.)\1{4,}/i.test(compact)) return true
  // Pola ketikan acak keyboard
  if (KEYBOARD_SMASH.test(compact)) return true
  // Kata panjang tanpa vokal sama sekali (kecuali singkatan <= 5 huruf seperti "PT", "CV", "BEM", "SMK")
  if (compact.length >= 7 && /^[a-z]+$/i.test(compact) && !/[aeiouy]/i.test(compact)) return true
  // Hanya simbol / tanda baca
  if (!/[a-z0-9]/i.test(compact)) return true
  return false
}

export function validateBuyerName(raw = '') {
  const clean = String(raw || '').trim()
  if (clean.length < 2) {
    return { ok: false, field: 'buyer_name', code: 'buyer_name', error: 'Nama pemesan minimal 2 karakter.' }
  }
  if (/\d/.test(clean)) {
    return { ok: false, field: 'buyer_name', code: 'buyer_name', error: 'Nama pemesan tidak boleh mengandung angka.' }
  }
  if (isGibberishText(clean)) {
    return { ok: false, field: 'buyer_name', code: 'buyer_name', error: 'Masukkan nama pemesan asli (bukan teks acak).' }
  }
  return { ok: true }
}

export function validateWhatsappNumber(raw = '') {
  const digitsOnly = String(raw || '').replace(/\D/g, '')
  const intl = normalizeWhatsappDigits(digitsOnly)
  if (intl.length < 9 || intl.length > 15) {
    return {
      ok: false,
      field: 'buyer_whatsapp',
      code: 'buyer_whatsapp',
      error: 'Nomor WhatsApp tidak valid (gunakan 9-15 digit, contoh 0881081772005).',
    }
  }
  // Tolak nomor semua angka sama atau 08000000000 / 62800000000 / 123456789
  const localBody = intl.startsWith('62') ? intl.slice(2) : intl
  if (/^(\d)\1{6,}$/.test(localBody)) {
    return {
      ok: false,
      field: 'buyer_whatsapp',
      code: 'buyer_whatsapp',
      error: 'Nomor WhatsApp terdeteksi tidak valid (angka berulang).',
    }
  }
  if (/^(800000|000000|12345678|81234567890?$)/.test(localBody)) {
    return {
      ok: false,
      field: 'buyer_whatsapp',
      code: 'buyer_whatsapp',
      error: 'Gunakan nomor WhatsApp aktif milikmu, bukan nomor contoh/palsu.',
    }
  }
  return { ok: true, normalized: intl }
}

export function validateProjectTitle(raw = '') {
  const clean = String(raw || '').trim()
  if (clean.length < 2) {
    return { ok: false, field: 'event_name', code: 'event_name', error: 'Nama acara / judul proyek minimal 2 karakter.' }
  }
  if (isGibberishText(clean)) {
    return { ok: false, field: 'event_name', code: 'event_name', error: 'Tulis judul proyek atau nama acara yang jelas.' }
  }
  return { ok: true }
}

export function validateOptionalExternalUrls(raw = '') {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return { ok: true }
  const tokens = trimmed.split(/[\r\n,]+/).map((s) => s.trim()).filter(Boolean)
  for (const token of tokens) {
    if (/^(javascript|data|vbscript|file):/i.test(token)) {
      return { ok: false, error: 'Tautan tidak aman (protokol tidak diizinkan).' }
    }
    const candidate = /^https?:\/\//i.test(token) ? token : `https://${token}`
    try {
      const u = new URL(candidate)
      if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) {
        return { ok: false, error: `Format link tidak valid: "${token.slice(0, 48)}".` }
      }
    } catch {
      return { ok: false, error: `Format link tidak valid: "${token.slice(0, 48)}".` }
    }
  }
  return { ok: true }
}

export function validateOrderBriefAntiSpam(fields = {}) {
  const nameRes = validateBuyerName(fields.buyer_name ?? fields.p_buyer_name)
  if (!nameRes.ok) return nameRes

  const waRes = validateWhatsappNumber(fields.buyer_whatsapp ?? fields.p_buyer_whatsapp)
  if (!waRes.ok) return waRes

  const titleRes = validateProjectTitle(fields.event_name ?? fields.p_event_name)
  if (!titleRes.ok) return titleRes

  const deadline = String(fields.deadline_date ?? fields.p_deadline_date ?? '').trim()
  if (!deadline || isGibberishText(deadline)) {
    return {
      ok: false,
      field: 'deadline_date',
      code: 'deadline_date',
      error: 'Target deadline proyek wajib diisi dengan tanggal/waktu yang jelas.',
    }
  }

  const refVal = String(fields.reference_link ?? fields.p_reference_link ?? '').trim()
  if (refVal) {
    if (/^(javascript|data|vbscript|file):/i.test(refVal) || /^https?:\/\//i.test(refVal)) {
      const refRes = validateOptionalExternalUrls(refVal)
      if (!refRes.ok) return { ...refRes, field: 'reference_link', code: 'reference_link' }
    }
  }

  const driveVal = String(fields.assets_drive_link ?? fields.p_assets_drive_link ?? '').trim()
  if (driveVal) {
    const driveRes = validateOptionalExternalUrls(driveVal)
    if (!driveRes.ok) return { ...driveRes, field: 'assets_drive_link', code: 'assets_drive_link' }
  }

  return { ok: true, normalizedWhatsapp: waRes.normalized }
}
