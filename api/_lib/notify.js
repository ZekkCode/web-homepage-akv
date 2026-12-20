import { fetchWithTimeout, logStructured } from './shield.js'

function escapeHtml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function getSiteUrl() {
  return String(process.env.VITE_SITE_URL || process.env.SITE_URL || 'https://karyavisual.arahin.biz.id')
    .trim()
    .replace(/\/$/, '')
}

function getAdminRoute() {
  return String(process.env.VITE_ADMIN_ROUTE || '/admin-akv').trim() || '/admin-akv'
}

const SERVICE_LABEL_MAP = {
  bumper: 'Bumper Acara & Motion',
  video: 'Editing Video & Reels',
  grafis: 'Desain Grafis, Poster & Peta 3D',
  branding: 'Logo & Identitas Brand',
  dokumen: 'CV ATS, Portofolio & Dokumen',
  website: 'Website & UI/UX Aplikasi',
}

function getServiceLabel(serviceType) {
  return SERVICE_LABEL_MAP[String(serviceType || '').toLowerCase()] || SERVICE_LABEL_MAP.bumper
}

/**
 * Kirim notifikasi instan ke Telegram Bot admin AKV.
 * Aktif otomatis bila TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID diset di Environment Variables Vercel.
 */
async function sendTelegramAlert(order, { siteUrl, adminUrl, trackUrl, isTest = false }) {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatId = String(process.env.TELEGRAM_CHAT_ID || '').trim()
  if (!token || !chatId) {
    return { configured: false, ok: false, skipped: true }
  }

  const serviceLabel = getServiceLabel(order.service_type)
  const heading = isTest
    ? '<b>TES NOTIFIKASI ORDER AKV</b>'
    : `<b>ORDER BARU MASUK (${escapeHtml(serviceLabel)}) - AKV</b>`

  const lines = [
    heading,
    '',
    `<b>Kode Order:</b> <code>${escapeHtml(order.order_code)}</code>`,
    `<b>Layanan:</b> ${escapeHtml(serviceLabel)}`,
    `<b>Pemesan:</b> ${escapeHtml(order.buyer_name)}`,
    `<b>WhatsApp:</b> ${escapeHtml(order.buyer_whatsapp || order.masked_whatsapp || '-')}`,
    order.organization ? `<b>Instansi:</b> ${escapeHtml(order.organization)}` : null,
    `<b>Proyek / Acara:</b> ${escapeHtml(order.event_name)}`,
    `<b>Deadline:</b> ${escapeHtml(order.deadline_date || '-')}`,
    `<b>Jenis / Paket:</b> ${escapeHtml(order.bumper_type || '-')}`,
    order.screen_ratio ? `<b>Format:</b> ${escapeHtml(order.screen_ratio)}` : null,
    order.duration ? `<b>Durasi / Lingkup:</b> ${escapeHtml(order.duration)}` : null,
    order.buyer_questions ? `\n<b>Pertanyaan Buyer:</b>\n${escapeHtml(String(order.buyer_questions).slice(0, 350))}` : null,
    '',
    `<a href="${escapeHtml(trackUrl)}">Lihat Lacak Order</a>`,
    `<a href="${escapeHtml(adminUrl)}">Buka Dashboard Admin</a>`,
    `${escapeHtml(siteUrl)}`,
  ].filter((l) => l !== null)

  try {
    const res = await fetchWithTimeout(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join('\n'),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      },
      4500
    )
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return { configured: true, ok: false, error: `Telegram HTTP ${res.status}: ${errText.slice(0, 140)}` }
    }
    return { configured: true, ok: true }
  } catch (err) {
    return { configured: true, ok: false, error: err?.message || 'Telegram request failed' }
  }
}

/**
 * Kirim notifikasi email instan melalui Resend API.
 * Aktif otomatis bila RESEND_API_KEY diset di Environment Variables Vercel.
 */
async function sendEmailAlert(order, { adminUrl, trackUrl, isTest = false }) {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim()
  if (!apiKey) {
    return { configured: false, ok: false, skipped: true }
  }

  const toEmail = String(process.env.NOTIFY_EMAIL_TO || 'zakariamujur6@gmail.com').trim()
  const fromEmail = String(process.env.NOTIFY_EMAIL_FROM || 'AKV Orders <onboarding@resend.dev>').trim()
  const serviceLabel = getServiceLabel(order.service_type)
  const subject = isTest
    ? `[TES] Notifikasi Order AKV (${order.order_code})`
    : `[ORDER BARU · ${serviceLabel}] ${order.order_code} - ${order.event_name || order.buyer_name}`

  const rows = [
    ['Kode Order', order.order_code],
    ['Kategori Layanan', serviceLabel],
    ['Nama Pemesan / PIC', order.buyer_name],
    ['WhatsApp', order.buyer_whatsapp || order.masked_whatsapp || '-'],
    ['Instansi / Brand', order.organization || '-'],
    ['Nama Proyek / Acara', order.event_name || '-'],
    ['Tanggal Acara', order.event_date || '-'],
    ['Target Deadline', order.deadline_date || '-'],
    ['Jenis / Paket', order.bumper_type || '-'],
    ['Format / Ukuran', order.screen_ratio || '-'],
    ['Durasi / Lingkup', order.duration || '-'],
    ['Gaya Visual', order.visual_style || '-'],
    ['Link Referensi', order.reference_link || '-'],
    ['Folder Aset Drive', order.assets_drive_link || '-'],
    ['Pertanyaan Buyer', order.buyer_questions || '-'],
  ]
    .map(
      ([label, val]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #DCEBFF;font-weight:700;color:#12275E;width:36%;vertical-align:top">${escapeHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #DCEBFF;color:#0D1B3D">${escapeHtml(val)}</td></tr>`
    )
    .join('')

  const html = `
    <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;max-width:620px;margin:0 auto;background:#F4F8FF;padding:24px;border-radius:16px">
      <div style="background:#0D1B3D;color:#FFFFFF;padding:20px 24px;border-radius:12px">
        <p style="margin:0;font-size:12px;font-weight:700;color:#7FAEE8;letter-spacing:0.06em;text-transform:uppercase">${isTest ? 'Tes Koneksi Notifikasi' : 'Order Baru Masuk'}</p>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:800">${escapeHtml(order.order_code)} · ${escapeHtml(order.event_name || 'AKV Order')}</h1>
      </div>
      <div style="background:#FFFFFF;margin-top:16px;border-radius:12px;overflow:hidden;border:1px solid #DCEBFF">
        <table style="width:100%;border-collapse:collapse;font-size:13px">${rows}</table>
      </div>
      <div style="margin-top:18px;display:flex;gap:12px">
        <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#0B5CFF;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:999px;font-size:13px;font-weight:700">Buka Dashboard Admin</a>
        <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#DCEBFF;color:#0D1B3D;text-decoration:none;padding:10px 18px;border-radius:999px;font-size:13px;font-weight:700;margin-left:8px">Lihat Lacak Order</a>
      </div>
    </div>
  `

  try {
    const res = await fetchWithTimeout(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject,
          html,
        }),
      },
      4500
    )
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return { configured: true, ok: false, error: `Resend HTTP ${res.status}: ${errText.slice(0, 140)}` }
    }
    return { configured: true, ok: true, to: toEmail }
  } catch (err) {
    return { configured: true, ok: false, error: err?.message || 'Resend request failed' }
  }
}

/**
 * Dual Alerting Webhook (Discord / Slack) terpisah untuk ORDER_ALERT_WEBHOOK_URL.
 */
async function sendOrderWebhookAlert(order, { adminUrl, trackUrl, isTest = false, kind = 'order' }) {
  const webhookUrl = String(process.env.ORDER_ALERT_WEBHOOK_URL || '').trim()
  if (!webhookUrl) return { configured: false, ok: false, sent: false, skipped: true }

  const serviceLabel = getServiceLabel(order.service_type)
  const title = isTest
    ? `[TES] Koneksi Webhook Order AKV (${order.order_code})`
    : kind === 'transfer'
      ? `[KONFIRMASI TRANSFER] ${order.order_code} - ${order.buyer_name}`
      : `[ORDER BARU · ${serviceLabel}] ${order.order_code} - ${order.event_name}`

  const content = [
    `**${title}**`,
    `Layanan: ${serviceLabel}`,
    `Pemesan: ${order.buyer_name} (${order.buyer_whatsapp || order.masked_whatsapp || '-'})`,
    order.transfer_sender_name
      ? `Pengirim Transfer: ${order.transfer_sender_name} · Ref: ${order.transfer_reference || '-'}`
      : null,
    `Deadline: ${order.deadline_date || '-'}`,
    `Lacak: ${trackUrl}`,
    `Admin: ${adminUrl}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const res = await fetchWithTimeout(
      webhookUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, text: content }),
      },
      4500
    )
    if (!res.ok) return { configured: true, ok: false, sent: false, error: `Webhook HTTP ${res.status}` }
    return { configured: true, ok: true, sent: true }
  } catch (err) {
    return { configured: true, ok: false, sent: false, error: err?.message || 'Webhook request failed' }
  }
}

/**
 * Dual Alerting khusus error 500 & crash client ke ALERT_WEBHOOK_URL (terpisah dari alert order).
 */
export async function sendSystemErrorAlert({ title, message, requestId = '', path = '', details = {} }) {
  const webhookUrl = String(process.env.ALERT_WEBHOOK_URL || '').trim()
  logStructured('error', 'system_alert', { title, message, requestId, path, details })
  if (!webhookUrl) return { configured: false, ok: false, skipped: true }

  const text = [
    `**[AKV SYSTEM ALERT] ${String(title || 'Runtime Error').slice(0, 120)}**`,
    `Path: ${path || '-'} | ReqID: ${requestId || '-'}`,
    `Detail: ${String(message || '-').slice(0, 400)}`,
  ].join('\n')

  try {
    const res = await fetchWithTimeout(
      webhookUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, text }),
      },
      4000
    )
    return { configured: true, ok: res.ok }
  } catch {
    return { configured: true, ok: false }
  }
}

/**
 * Kirim notifikasi multi-channel (Telegram + Email Resend + Order Webhook) secara paralel dan non-blocking.
 */
export async function sendOrderNotifications(order, { isTest = false, kind = 'order' } = {}) {
  const siteUrl = getSiteUrl()
  const adminUrl = `${siteUrl}${getAdminRoute()}`
  const trackUrl = `${siteUrl}/lacak-order/${encodeURIComponent(order.order_code || '')}`

  const [telegram, email, webhook] = await Promise.all([
    sendTelegramAlert(order, { siteUrl, adminUrl, trackUrl, isTest }),
    sendEmailAlert(order, { adminUrl, trackUrl, isTest }),
    sendOrderWebhookAlert(order, { adminUrl, trackUrl, isTest, kind }),
  ])

  const normalizedTelegram = { ...telegram, sent: Boolean(telegram.ok), reason: telegram.error || '' }
  const normalizedEmail = { ...email, sent: Boolean(email.ok), reason: email.error || '' }
  const normalizedWebhook = { ...webhook, sent: Boolean(webhook.ok), reason: webhook.error || '' }

  if (normalizedTelegram.configured && !normalizedTelegram.ok) {
    logStructured('warn', 'notify_telegram_failed', { error: normalizedTelegram.error })
  }
  if (normalizedEmail.configured && !normalizedEmail.ok) {
    logStructured('warn', 'notify_email_failed', { error: normalizedEmail.error })
  }
  if (normalizedWebhook.configured && !normalizedWebhook.ok) {
    logStructured('warn', 'notify_webhook_failed', { error: normalizedWebhook.error })
  }

  return { telegram: normalizedTelegram, email: normalizedEmail, webhook: normalizedWebhook }
}
