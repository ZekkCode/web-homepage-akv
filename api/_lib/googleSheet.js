import crypto from 'node:crypto'
import { fetchWithTimeout } from './shield.js'

const SERVICE_LABEL_MAP = {
  bumper: 'Bumper Acara & Motion',
  video: 'Editing Video & Reels',
  grafis: 'Desain Grafis, Poster & Peta 3D',
  branding: 'Logo & Identitas Brand',
  dokumen: 'CV ATS, Portofolio & Dokumen',
  website: 'Website & UI/UX Aplikasi',
}

/**
 * Perbandingan rahasia webhook tahan timing-attack menggunakan SHA-256 + crypto.timingSafeEqual.
 */
export function verifyWebhookSecret(received, expected) {
  const a = String(received || '').trim()
  const b = String(expected || '').trim()
  if (!a || !b) return false
  const hashA = crypto.createHash('sha256').update(a).digest()
  const hashB = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(hashA, hashB)
}

/**
 * Kirim salinan order dari Web AKV ke Google Spreadsheet melalui Web App `/exec` Google Apps Script.
 * Wajib memakai `redirect: 'follow'` dan memverifikasi `parsed.ok === true` karena
 * Google Apps Script selalu mengembalikan HTTP 200 meskipun terjadi error internal.
 */
export async function syncOrderToGoogleSheet(order, { isTest = false } = {}) {
  const scriptUrl = String(process.env.GOOGLE_APPS_SCRIPT_URL || '').trim()
  const secret = String(process.env.GOOGLE_WEBHOOK_SECRET || '').trim()

  if (!scriptUrl || !secret) {
    return { configured: false, ok: false, skipped: true }
  }

  const siteUrl = String(process.env.VITE_SITE_URL || process.env.SITE_URL || 'https://akv.zakariamp.id')
    .trim()
    .replace(/\/$/, '')
  const code = String(order?.order_code || '').trim()
  const serviceKey = String(order?.service_type || 'bumper').toLowerCase()
  const serviceLabel = SERVICE_LABEL_MAP[serviceKey] || SERVICE_LABEL_MAP.bumper

  const payload = {
    webhook_secret: secret,
    is_test: Boolean(isTest),
    order_code: code,
    service_type: serviceKey,
    service_label: serviceLabel,
    buyer_name: order?.buyer_name || '',
    buyer_whatsapp: order?.buyer_whatsapp || '',
    organization: order?.organization || '',
    event_name: order?.event_name || '',
    event_date: order?.event_date || '',
    deadline_date: order?.deadline_date || '',
    bumper_type: order?.bumper_type || '',
    screen_ratio: order?.screen_ratio || '',
    duration: order?.duration || '',
    visual_style: order?.visual_style || '',
    color_palette: order?.color_palette || '',
    must_include_text: order?.must_include_text || '',
    storyboard_flow: order?.storyboard_flow || '',
    reference_link: order?.reference_link || '',
    assets_drive_link: order?.assets_drive_link || '',
    buyer_questions: order?.buyer_questions || '',
    tracking_url: code ? `${siteUrl}/lacak-order/${encodeURIComponent(code)}` : `${siteUrl}/lacak-order`,
  }

  try {
    const res = await fetchWithTimeout(
      scriptUrl,
      {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      },
      6500
    )

    const text = await res.text().catch(() => '')
    let parsed = null
    try {
      parsed = JSON.parse(text)
    } catch {
      return {
        configured: true,
        ok: false,
        error: `Respons Apps Script bukan JSON valid (HTTP ${res.status}). Pastikan akses Web App diset "Anyone".`,
      }
    }

    if (!res.ok || parsed?.ok !== true) {
      return {
        configured: true,
        ok: false,
        error: parsed?.error || `Google Apps Script menolak sinkronisasi (HTTP ${res.status}).`,
      }
    }

    return {
      configured: true,
      ok: true,
      sheetName: parsed.sheet_name || '',
      rows: parsed.rows || null,
    }
  } catch (err) {
    return {
      configured: true,
      ok: false,
      error: err?.message || 'Gagal menghubungi URL Google Apps Script.',
    }
  }
}
