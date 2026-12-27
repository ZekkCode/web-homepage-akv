import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import TurnstileWidget, { isTurnstileClientEnabled } from '../components/TurnstileWidget.jsx'
import { useLocale, setLocale } from '../data/i18n.js'
import { orderWaLink, useContent } from '../data/store.js'
import { isBasicBumperOrder } from '../data/bumperPackages.js'
import { usePageSeo } from '../utils/seo.js'
import {
  BUMPER_STAGES,
  copyTextReliable,
  fetchOrderInvoice,
  formatInvoiceNumber,
  formatRupiah,
  getPaymentStatusMeta,
  normalizeOrderCode,
  parseRupiahInput,
  submitManualTransfer,
} from '../utils/bumperOrders.js'
import { getOrderService } from '../data/orderServices.js'

function formatWaDisplay(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return '+62 881-0817-72005'
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  if (intl.startsWith('62') && intl.length >= 11) {
    const rest = intl.slice(2)
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`
  }
  return `+${intl}`
}

function formatDateShort(iso, isEn) {
  if (!iso) return '-'
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return String(iso).slice(0, 10)
  }
}

export default function InvoicePage() {
  const { contact } = useContent()
  const { code: routeCode } = useParams()
  const [searchParams] = useSearchParams()
  const token = (searchParams.get('t') || '').trim()
  const locale = useLocale()
  const isEn = locale === 'en'
  const cleanCode = normalizeOrderCode(routeCode || '')
  const invNumber = formatInvoiceNumber(cleanCode)

  usePageSeo({
    title: cleanCode
      ? `${invNumber} | AKV - Arah Karya Visual`
      : isEn
        ? 'Official Invoice & Receipt | AKV - Arah Karya Visual'
        : 'Invoice & Kwitansi Resmi | AKV - Arah Karya Visual',
    description: isEn
      ? 'Official AKV (Arah Karya Visual) invoice and deposit receipt document.'
      : 'Dokumen Invoice & Kwitansi resmi dari AKV (Arah Karya Visual).',
    robots: 'noindex, nofollow, noarchive',
    locale,
  })

  const [loading, setLoading] = useState(true)
  const [order, setOrder] = useState(null)
  const [source, setSource] = useState('')
  const [copied, setCopied] = useState(false)
  const [copiedPayment, setCopiedPayment] = useState(false)

  // Form Konfirmasi Transfer Manual (Screen-only di /invoice/:code?t=<token>)
  const [senderName, setSenderName] = useState('')
  const [transferRef, setTransferRef] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferNote, setTransferNote] = useState('')
  const [transferSubmitting, setTransferSubmitting] = useState(false)
  const [transferError, setTransferError] = useState('')
  const [transferSuccess, setTransferSuccess] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      if (!cleanCode) {
        if (active) {
          setOrder(null)
          setLoading(false)
        }
        return
      }
      const res = await fetchOrderInvoice(cleanCode, token)
      if (!active) return
      if (res.found && res.order) {
        setOrder(res.order)
        setSource(res.source || '')
        setSenderName((prev) => prev || res.order.transfer_sender_name || res.order.buyer_name || '')
        setTransferRef((prev) => prev || res.order.transfer_reference || '')
        setTransferNote((prev) => prev || res.order.transfer_note || '')
        const q = parseRupiahInput(res.order.quote_amount)
        const d = Math.min(q, parseRupiahInput(res.order.discount_amount))
        const net = Math.max(0, q - d)
        const alreadyPaid = parseRupiahInput(res.order.dp_amount)
        const rem = Math.max(0, net - alreadyPaid)
        const suggested =
          parseRupiahInput(res.order.transfer_amount) ||
          (alreadyPaid > 0 ? rem : Math.round(net * 0.5))
        if (suggested > 0) setTransferAmount(String(suggested))
      } else {
        setOrder(null)
        setSource('')
      }
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [cleanCode, token])

  const waDisplay = formatWaDisplay(contact?.whatsapp || '0881081772005')
  const studioEmail = contact?.email || 'zakariamujur6@gmail.com'
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  const handleCopyInvoiceLink = async () => {
    const ok = await copyTextReliable(window.location.href)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      window.prompt(
        isEn ? 'Copy invoice link manually:' : 'Salin link invoice di bawah ini:',
        window.location.href
      )
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const quote = parseRupiahInput(order?.quote_amount)
  const discount = Math.min(quote, parseRupiahInput(order?.discount_amount))
  const netTotal = Math.max(0, quote - discount)
  const payStatus = order?.payment_status || 'unpaid'
  const paid = payStatus === 'paid' && netTotal > 0 ? netTotal : parseRupiahInput(order?.dp_amount)
  const balance = Math.max(0, netTotal - paid)
  const payMeta = getPaymentStatusMeta(payStatus)
  const orderService = getOrderService(order?.service_type)
  const stageObj =
    BUMPER_STAGES.find((s) => s.step === Number(order?.stage_step)) || BUMPER_STAGES[0]
  const trackingUrl = order?.order_code
    ? `${siteUrl}/lacak-order/${encodeURIComponent(order.order_code)}`
    : `${siteUrl}/lacak-order`

  const stampClasses =
    payStatus === 'paid'
      ? 'bg-akv-blue text-white border-2 border-akv-blue'
      : payStatus === 'dp_paid'
        ? 'bg-akv-light text-akv-royal border-2 border-akv-blue'
        : payStatus === 'pending_verification'
          ? 'bg-akv-royal text-white border-2 border-akv-royal'
          : 'bg-akv-pale text-akv-navy border-2 border-akv-navy/25'

  const manualPayment = order?.manual_payment || null
  const hasManualInstructions = Boolean(
    manualPayment && String(manualPayment.instructions || '').trim().length > 0
  )

  const handleCopyManualInstructions = async () => {
    const text = [
      manualPayment?.bank_label,
      manualPayment?.account_name ? `a.n. ${manualPayment.account_name}` : '',
      manualPayment?.instructions,
    ]
      .filter(Boolean)
      .join('\n')
    const ok = await copyTextReliable(text)
    if (ok) {
      setCopiedPayment(true)
      setTimeout(() => setCopiedPayment(false), 2000)
    }
  }

  const handleSubmitTransfer = async (e) => {
    e.preventDefault()
    setTransferError('')
    if (senderName.trim().length < 2) {
      setTransferError(
        isEn
          ? 'Enter the sender account name (at least 2 characters).'
          : 'Isi nama pengirim rekening minimal 2 karakter.'
      )
      return
    }
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setTransferError(
        isEn
          ? 'Please complete the security verification first.'
          : 'Selesaikan verifikasi keamanan Cloudflare terlebih dahulu.'
      )
      return
    }
    setTransferSubmitting(true)
    try {
      const res = await submitManualTransfer({
        order_code: order.order_code,
        invoice_token: token || order.invoice_token || '',
        sender_name: senderName.trim(),
        reference: transferRef.trim(),
        amount: parseRupiahInput(transferAmount),
        note: transferNote.trim(),
        turnstileToken,
      })
      if (!res.ok) {
        setTransferError(
          res.error || (isEn ? 'Failed to submit transfer confirmation.' : 'Gagal mengirim konfirmasi transfer.')
        )
        setTurnstileResetKey((k) => k + 1)
        return
      }
      setTransferSuccess(true)
      if (res.order) {
        setOrder((prev) => ({
          ...prev,
          ...res.order,
          manual_payment: prev?.manual_payment || res.order.manual_payment || null,
        }))
      } else {
        setOrder((prev) => ({
          ...prev,
          payment_status: 'pending_verification',
          transfer_sender_name: senderName.trim(),
          transfer_reference: transferRef.trim(),
          transfer_amount: parseRupiahInput(transferAmount),
          transfer_note: transferNote.trim(),
          transfer_submitted_at: new Date().toISOString(),
        }))
      }
    } finally {
      setTransferSubmitting(false)
    }
  }

  const waConfirmMessage = order
    ? isEn
      ? `Hi AKV! I received ${payMeta.docTitleEn} ${invNumber} for order ${order.order_code} (${order.event_name}). Total: ${formatRupiah(netTotal)}, Paid: ${formatRupiah(paid)}, Balance: ${formatRupiah(balance)}. Please share official payment instructions.`
      : `Halo AKV! Saya sudah melihat ${payMeta.docTitleId} ${invNumber} untuk order ${order.order_code} (${order.event_name}). Total: ${formatRupiah(netTotal)}, Terbayar/DP: ${formatRupiah(paid)}, Sisa: ${formatRupiah(balance)}. Mohon info instruksi pembayarannya ya kak.`
    : isEn
      ? `Hi AKV! I need help accessing the invoice for order code ${cleanCode || '-'}.`
      : `Halo AKV! Saya butuh bantuan membuka invoice untuk kode order ${cleanCode || '-'}.`

  return (
    <div className="invoice-page-root min-h-[100svh] bg-akv-pale text-akv-navy print:min-h-0 print:bg-white">
      {/* Screen-Only Action Header */}
      <header className="sticky top-0 z-40 border-b border-akv-navy/10 bg-white print:hidden">
        <div className="container-akv flex h-16 items-center justify-between gap-3">
          <Link
            to={isEn ? '/?locale=en' : '/'}
            className="flex shrink-0 items-center"
            aria-label="AKV Beranda"
          >
            <img
              src="/assets/logo-akv-sm.webp"
              alt="Logo AKV, Arah Karya Visual"
              className="h-8 w-auto select-none md:h-9"
              width="120"
              height="71"
              decoding="async"
              draggable="false"
            />
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full bg-akv-light/80 px-3 text-sm font-bold text-akv-navy transition-colors hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'ID' : 'EN'}
            </button>

            {order && (
              <>
                <Link
                  to={`/lacak-order/${encodeURIComponent(order.order_code)}${isEn ? '?locale=en' : ''}`}
                  className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal"
                >
                  <Icon name="clock" size={14} className="text-akv-royal" />
                  {isEn ? 'Track Order' : 'Lacak Order'}
                </Link>
                <button
                  type="button"
                  onClick={handleCopyInvoiceLink}
                  className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal"
                >
                  <Icon name={copied ? 'check' : 'externalLink'} size={14} className="text-akv-royal" />
                  {copied ? (isEn ? 'Copied' : 'Disalin') : isEn ? 'Copy Link' : 'Salin Link'}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  data-testid="print-invoice-btn"
                  className="btn-primary !min-h-[40px] !px-4 !py-2 !text-xs sm:!text-sm"
                >
                  <Icon name="printer" size={15} />
                  {isEn ? 'Print / Save PDF' : 'Cetak / Simpan PDF'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container-akv py-8 sm:py-10 print:m-0 print:max-w-none print:p-0">
        {loading ? (
          <div className="mx-auto max-w-xl rounded-2xl bg-white p-10 text-center shadow-card">
            <p className="text-sm font-bold text-akv-navy/65">
              {isEn ? 'Loading official invoice...' : 'Memuat dokumen invoice resmi...'}
            </p>
          </div>
        ) : !order ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-akv-navy/10 bg-white p-8 text-center shadow-card">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-akv-light text-akv-blue">
              <Icon name="file" size={22} />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-akv-navy sm:text-2xl">
              {isEn ? 'Invoice Not Available Yet' : 'Invoice Belum Tersedia atau Link Privat Diperlukan'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-akv-navy/75">
              {isEn
                ? `Invoice for order "${cleanCode || '-'}" has not been issued yet or requires the private link sent by AKV on WhatsApp.`
                : `Dokumen invoice untuk kode "${cleanCode || '-'}" belum diterbitkan oleh admin atau memerlukan tautan privat yang dikirim tim AKV lewat WhatsApp.`}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href={orderWaLink(waConfirmMessage, order ? orderService.key : '')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !py-2.5 !text-sm"
              >
                <Icon name="whatsapp" size={16} />
                {isEn ? 'Request Invoice via WA' : 'Minta Link Invoice via WA'}
              </a>
              {cleanCode && (
                <Link
                  to={`/lacak-order/${encodeURIComponent(cleanCode)}${isEn ? '?locale=en' : ''}`}
                  className="btn-secondary !py-2.5 !text-sm"
                >
                  {isEn ? 'Track Order' : 'Cek Lacak Order'}
                </Link>
              )}
              <Link
                to={isEn ? '/?locale=en' : '/'}
                className="inline-flex min-h-[42px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy hover:bg-akv-light"
              >
                {isEn ? 'Back Home' : 'Beranda'}
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Screen-only PDF Export Tip & Mobile Quick Controls */}
            <div className="mx-auto mb-5 flex max-w-[820px] flex-col gap-3 rounded-2xl border border-akv-blue/15 bg-white px-4 py-3 text-xs text-akv-navy/80 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <p className="leading-relaxed">
                <span className="font-extrabold text-akv-royal">
                  {isEn ? 'PDF Tip: ' : 'Tips Simpan PDF: '}
                </span>
                {isEn
                  ? 'Click "Print / Save PDF", choose "Save as PDF", paper A4, and enable Background graphics.'
                  : 'Klik "Cetak / Simpan PDF", pilih tujuan "Save as PDF", kertas A4, lalu aktifkan opsi Background graphics.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={handleCopyInvoiceLink}
                  className="inline-flex items-center gap-1.5 rounded-full bg-akv-pale px-3 py-1.5 text-xs font-bold text-akv-navy"
                >
                  <Icon name={copied ? 'check' : 'externalLink'} size={13} className="text-akv-royal" />
                  {copied ? (isEn ? 'Copied' : 'Disalin') : isEn ? 'Copy Link' : 'Salin Link'}
                </button>
                <Link
                  to={`/lacak-order/${encodeURIComponent(order.order_code)}${isEn ? '?locale=en' : ''}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-akv-pale px-3 py-1.5 text-xs font-bold text-akv-navy"
                >
                  {isEn ? 'Track Order' : 'Lacak Order'}
                </Link>
              </div>
            </div>

            {source === 'admin' && quote <= 0 && (
              <div className="mx-auto mb-4 max-w-[820px] rounded-xl border border-akv-blue/25 bg-akv-light/70 px-4 py-2.5 text-xs font-bold text-akv-royal print:hidden">
                Mode Pratinjau Admin: Nominal Total Biaya masih Rp 0. Isi nominal tagihan di Dashboard Admin agar buyer bisa melihat invoice ini.
              </div>
            )}

            {/* Printable A4 Sheet */}
            <article
              data-testid="invoice-sheet"
              className="invoice-sheet mx-auto max-w-[820px] overflow-hidden rounded-2xl border border-akv-navy/10 bg-white shadow-panel print:max-w-none print:rounded-none print:border-0 print:shadow-none"
            >
              {/* Top AKV Brand Bar */}
              <div className="h-2 w-full bg-akv-blue" />

              <div className="p-6 sm:p-10 print:p-6">
                {/* Header: Studio Identity & Document Stamp */}
                <div className="flex flex-col justify-between gap-6 border-b border-akv-navy/10 pb-6 sm:flex-row sm:items-start">
                  <div>
                    <img
                      src="/assets/logo-akv-sm.webp"
                      alt="Logo AKV, Arah Karya Visual"
                      className="h-10 w-auto select-none"
                      width="120"
                      height="71"
                    />
                    <p className="mt-3 text-base font-extrabold tracking-tight text-akv-navy">
                      AKV - Arah Karya Visual
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-akv-navy/70">
                      Studio Desain Grafis, Bumper Acara, Video &amp; Web · Mojokerto, Jawa Timur
                    </p>
                    <p className="mt-1 text-xs font-semibold text-akv-navy/75">
                      WA: {waDisplay} · {studioEmail} · karyavisual.arahin.biz.id
                    </p>
                  </div>

                  <div className="flex flex-col items-start sm:items-end">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-akv-blue">
                      {isEn ? payMeta.docTitleEn : payMeta.docTitleId}
                    </p>
                    <h1
                      data-testid="invoice-number"
                      className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-akv-navy sm:text-3xl"
                    >
                      {invNumber}
                    </h1>
                    <div
                      data-testid="invoice-stamp"
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.1em] ${stampClasses}`}
                    >
                      {payStatus === 'paid' && <Icon name="check" size={14} />}
                      <span>{isEn ? payMeta.stampEn : payMeta.stampId}</span>
                    </div>
                  </div>
                </div>

                {/* Metadata: Buyer & Order Info */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl bg-akv-pale p-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-akv-navy/55">
                      {isEn ? 'Billed To' : 'Ditagihkan Kepada'}
                    </p>
                    <p className="mt-1.5 text-base font-extrabold text-akv-navy">
                      {order.buyer_name || '-'}
                    </p>
                    {order.organization && (
                      <p className="mt-0.5 text-xs font-semibold text-akv-navy/80">
                        {order.organization}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs font-medium tabular-nums text-akv-navy/70">
                      WhatsApp: {order.masked_whatsapp || '-'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-akv-pale p-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-akv-navy/55">
                      {isEn ? 'Order Reference' : 'Referensi Pesanan'}
                    </p>
                    <dl className="mt-1.5 space-y-1 text-xs">
                      <div className="flex justify-between gap-3">
                        <dt className="shrink-0 font-semibold text-akv-navy/65">
                          {isEn ? 'Order Code' : 'Kode Order'}
                        </dt>
                        <dd className="text-right font-extrabold tabular-nums text-akv-royal">
                          {order.order_code}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="shrink-0 font-semibold text-akv-navy/65">
                          {isEn ? 'Issue Date' : 'Tanggal Dokumen'}
                        </dt>
                        <dd className="text-right font-bold text-akv-navy">
                          {formatDateShort(order.updated_at || order.created_at, isEn)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="shrink-0 font-semibold text-akv-navy/65">
                          {isEn ? 'Target Deadline' : 'Target Deadline'}
                        </dt>
                        <dd className="text-right font-bold text-akv-navy">
                          {order.deadline_date || '-'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="shrink-0 font-semibold text-akv-navy/65">
                          {isEn ? 'Production Stage' : 'Tahap Produksi'}
                        </dt>
                        <dd className="text-right font-bold text-akv-navy">
                          {isEn
                            ? `Stage ${stageObj.step}/6 · ${stageObj.labelEn}`
                            : `Tahap ${stageObj.step}/6 · ${stageObj.labelId}`}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Single-Line Billing Summary Table */}
                <div className="mt-6 overflow-hidden rounded-xl border border-akv-navy/12">
                  <div className="grid grid-cols-12 bg-akv-navy px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-white">
                    <div className="col-span-8">
                      {isEn ? 'Project & Deliverable Summary' : 'Rincian Layanan & Proyek'}
                    </div>
                    <div className="col-span-4 text-right">
                      {isEn ? 'Amount (IDR)' : 'Total Biaya'}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-start gap-3 bg-white px-4 py-4">
                    <div className="col-span-8 min-w-0">
                      <p className="text-sm font-extrabold text-akv-navy sm:text-base">
                        {order.event_name || '-'}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-akv-royal">
                        {isEn ? orderService.labelEn : orderService.labelId}
                        {order.bumper_type ? ` · ${order.bumper_type}` : ''}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold text-akv-navy/75">
                        {order.screen_ratio && (
                          <span className="rounded-md bg-akv-pale px-2 py-0.5">{order.screen_ratio}</span>
                        )}
                        {order.duration && (
                          <span className="rounded-md bg-akv-pale px-2 py-0.5">{order.duration}</span>
                        )}
                        {order.visual_style && (
                          <span className="rounded-md bg-akv-pale px-2 py-0.5">{order.visual_style}</span>
                        )}
                      </div>
                    </div>
                    <div
                      data-testid="invoice-quote-amount"
                      className="col-span-4 text-right text-sm font-extrabold tabular-nums text-akv-navy sm:text-base"
                    >
                      {quote > 0
                        ? formatRupiah(quote)
                        : isEn
                          ? 'Pending'
                          : 'Menunggu'}
                    </div>
                  </div>
                </div>

                {/* Notes + Payment Security & Financial Ledger */}
                <div className="mt-6 grid gap-6 sm:grid-cols-12">
                  <div className="space-y-3 sm:col-span-7">
                    {order.invoice_note && (
                      <div className="rounded-xl border border-akv-navy/10 bg-akv-pale/70 p-4">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-akv-royal">
                          {isEn ? 'Billing Notes' : 'Catatan Tagihan'}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-akv-navy/85">
                          {order.invoice_note}
                        </p>
                      </div>
                    )}

                    <div className="rounded-xl border border-akv-blue/20 bg-akv-pale p-4">
                      <div className="flex items-start gap-2.5">
                        <Icon name="shield" size={16} className="mt-0.5 shrink-0 text-akv-blue" />
                        <div>
                          <p className="text-xs font-extrabold text-akv-navy">
                            {isEn ? 'Official Payment Channel Policy' : 'Kebijakan Keamanan Pembayaran'}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-akv-navy/75">
                            {isEn
                              ? `For transaction security, official payment transfer details are never shown on public pages and are sent only via official AKV WhatsApp (${waDisplay}).`
                              : `Demi keamanan transaksi, detail tujuan transfer resmi AKV tidak ditampilkan pada halaman publik ini dan hanya dikirim langsung melalui WhatsApp resmi AKV (${waDisplay}).`}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-5">
                    <div className="rounded-xl border border-akv-navy/12 bg-white p-4">
                      <dl className="space-y-2.5 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-xs font-semibold text-akv-navy/70">
                            {discount > 0
                              ? isEn
                                ? 'Subtotal'
                                : 'Subtotal Layanan'
                              : isEn
                                ? 'Total Project Fee'
                                : 'Total Harga'}
                          </dt>
                          <dd className="font-bold tabular-nums text-akv-navy">
                            {formatRupiah(quote)}
                          </dd>
                        </div>
                        {discount > 0 && (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-xs font-semibold text-akv-blue">
                                {isEn ? 'Promo Voucher' : 'Diskon Voucher'}
                                {order.voucher_code ? ` (${order.voucher_code})` : ''}
                              </dt>
                              <dd
                                data-testid="invoice-discount-amount"
                                className="font-extrabold tabular-nums text-akv-blue"
                              >
                                - {formatRupiah(discount)}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-t border-akv-navy/8 pt-2">
                              <dt className="text-xs font-bold text-akv-navy">
                                {isEn ? 'Net Total' : 'Total Tagihan'}
                              </dt>
                              <dd
                                data-testid="invoice-net-amount"
                                className="font-extrabold tabular-nums text-akv-navy"
                              >
                                {formatRupiah(netTotal)}
                              </dd>
                            </div>
                          </>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-xs font-semibold text-akv-navy/70">
                            {isEn ? 'Paid / Deposit (DP)' : 'Sudah Dibayar / DP'}
                          </dt>
                          <dd
                            data-testid="invoice-dp-amount"
                            className="font-bold tabular-nums text-akv-royal"
                          >
                            {formatRupiah(paid)}
                          </dd>
                        </div>
                        <div className="border-t border-akv-navy/12 pt-3">
                          <div className="flex items-baseline justify-between gap-3">
                            <dt className="text-xs font-extrabold uppercase tracking-wider text-akv-navy">
                              {isEn ? 'Balance Due' : 'Sisa Tagihan'}
                            </dt>
                            <dd
                              data-testid="invoice-balance-amount"
                              className={`text-lg font-extrabold tabular-nums ${
                                balance === 0 && netTotal > 0 ? 'text-akv-blue' : 'text-akv-navy'
                              }`}
                            >
                              {formatRupiah(balance)}
                            </dd>
                          </div>
                          {balance === 0 && netTotal > 0 && (
                            <p className="mt-1 text-right text-[11px] font-extrabold uppercase tracking-wider text-akv-blue">
                              {isEn ? 'Settled in Full' : 'Lunas 100%'}
                            </p>
                          )}
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>

                {/* Footer: Tracking Link & Official Signer */}
                <div className="mt-8 flex flex-col justify-between gap-6 border-t border-akv-navy/10 pt-6 sm:flex-row sm:items-end">
                  <div className="max-w-md space-y-1.5 text-xs text-akv-navy/70">
                    <p className="font-bold text-akv-navy">
                      {isEn ? 'Live Production Tracker:' : 'Tautan Lacak Progres Pesanan:'}
                    </p>
                    <p className="break-all font-mono text-[11px] font-semibold text-akv-royal">
                      {trackingUrl}
                    </p>
                    <p className="pt-1 text-[11px] leading-relaxed text-akv-navy/60">
                      {isEn
                        ? 'This digital invoice/receipt is officially issued by AKV (Arah Karya Visual) without requiring a wet signature. File master backup is retained for 30 days after delivery.'
                        : 'Dokumen digital ini diterbitkan resmi oleh AKV (Arah Karya Visual) dan sah tanpa tanda tangan basah. Cadangan file master disimpan maksimal 30 hari setelah pengiriman final.'}
                    </p>
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-akv-navy/55">
                      {isEn ? 'Issued By' : 'Diterbitkan Oleh'}
                    </p>
                    <p className="mt-5 text-sm font-extrabold text-akv-navy">
                      Zakaria Mujur Prasetyo
                    </p>
                    <p className="text-xs font-semibold text-akv-navy/65">
                      {isEn ? 'Manager' : 'Pengelola'} · AKV (Arah Karya Visual)
                    </p>
                  </div>
                </div>
              </div>
            </article>

            {/* Screen-Only Manual Payment Instructions & Transfer Confirmation (Only inside private token Invoice) */}
            {quote > 0 && payStatus !== 'paid' && (
              <section
                data-testid="manual-payment-section"
                className="mx-auto mt-6 max-w-[820px] space-y-5 print:hidden"
              >
                {hasManualInstructions && (
                  <div className="rounded-2xl border border-akv-blue/25 bg-white p-6 shadow-card">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-akv-blue">
                          {isEn ? 'Official Manual Transfer Instructions' : 'Instruksi Pembayaran Transfer Manual'}
                        </p>
                        <h2 className="mt-1 text-lg font-extrabold text-akv-navy">
                          {manualPayment.bank_label || (isEn ? 'Bank Transfer / QRIS' : 'Transfer Bank / QRIS Resmi AKV')}
                        </h2>
                        {manualPayment.account_name && (
                          <p className="mt-0.5 text-xs font-bold text-akv-royal">
                            a.n. {manualPayment.account_name}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyManualInstructions}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-akv-pale px-3.5 py-1.5 text-xs font-extrabold text-akv-royal transition-colors hover:bg-akv-blue hover:text-white"
                      >
                        <Icon name={copiedPayment ? 'check' : 'file'} size={14} />
                        {copiedPayment
                          ? isEn
                            ? 'Copied'
                            : 'Disalin'
                          : isEn
                            ? 'Copy Details'
                            : 'Salin Instruksi'}
                      </button>
                    </div>
                    <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-akv-pale p-4 font-sans text-sm font-semibold leading-relaxed text-akv-navy">
                      {manualPayment.instructions}
                    </pre>
                    <p className="mt-3 text-xs text-akv-navy/65">
                      {isBasicBumperOrder(order)
                        ? isEn
                          ? `Basic package: paid in full. Balance due: ${formatRupiah(balance)}.`
                          : `Paket Basic: pembayaran lunas di awal. Sisa tagihan: ${formatRupiah(balance)}.`
                        : isEn
                        ? `Suggested 50% DP: ${formatRupiah(Math.round(netTotal * 0.5))} · Remaining balance: ${formatRupiah(balance)}.`
                        : `Rekomendasi DP 50%: ${formatRupiah(Math.round(netTotal * 0.5))} · Sisa tagihan: ${formatRupiah(balance)}.`}
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-akv-navy/10 bg-white p-6 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-akv-navy sm:text-lg">
                        {isEn ? 'Confirm Your Manual Transfer' : 'Konfirmasi Pembayaran Transfer Manual'}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-akv-navy/70">
                        {isEn
                          ? 'After transferring, submit the sender name and transfer reference so the AKV owner can verify in 1 click.'
                          : 'Setelah melakukan transfer, isi nama pengirim dan nomor referensi agar Owner AKV langsung menerima notifikasi untuk verifikasi 1 klik.'}
                      </p>
                    </div>
                    {payStatus === 'pending_verification' && (
                      <span className="rounded-full bg-akv-royal px-3 py-1 text-xs font-extrabold text-white">
                        {isEn ? 'Pending Verification' : 'Menunggu Verifikasi'}
                      </span>
                    )}
                  </div>

                  {payStatus === 'pending_verification' || transferSuccess ? (
                    <div
                      data-testid="transfer-submitted-card"
                      className="mt-4 rounded-xl border border-akv-blue/25 bg-akv-pale p-4 text-xs text-akv-navy"
                    >
                      <p className="font-extrabold text-akv-royal">
                        {isEn
                          ? 'Transfer confirmation received! Waiting for AKV owner verification.'
                          : 'Konfirmasi transfer sudah diterima! Pesanan berstatus Menunggu Verifikasi Owner AKV.'}
                      </p>
                      <dl className="mt-3 grid gap-2 sm:grid-cols-3">
                        <div>
                          <dt className="font-semibold text-akv-navy/60">{isEn ? 'Sender Name' : 'Nama Pengirim'}</dt>
                          <dd className="mt-0.5 font-extrabold text-akv-navy">{order.transfer_sender_name || senderName || '-'}</dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-akv-navy/60">{isEn ? 'Amount' : 'Nominal'}</dt>
                          <dd className="mt-0.5 font-extrabold tabular-nums text-akv-navy">
                            {formatRupiah(order.transfer_amount || parseRupiahInput(transferAmount))}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-akv-navy/60">{isEn ? 'Reference / Bank' : 'No. Referensi / Bank'}</dt>
                          <dd className="mt-0.5 font-bold text-akv-navy">{order.transfer_reference || transferRef || '-'}</dd>
                        </div>
                      </dl>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitTransfer} className="mt-4 space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-akv-navy/80">
                            {isEn ? 'Sender Account Name *' : 'Nama Pengirim / Rekening *'}
                          </span>
                          <input
                            type="text"
                            required
                            data-testid="transfer-sender-input"
                            value={senderName}
                            onChange={(e) => setSenderName(e.target.value)}
                            placeholder={isEn ? 'e.g. Raka Pratama' : 'Contoh: Raka Pratama'}
                            className="w-full rounded-xl border-2 border-akv-navy/12 bg-white px-3.5 py-2.5 text-sm font-medium text-akv-navy focus:border-akv-blue focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-akv-navy/80">
                            {isEn ? 'Transfer Amount (IDR)' : 'Nominal Transfer (Rp)'}
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            data-testid="transfer-amount-input"
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value.replace(/\D/g, ''))}
                            placeholder={String(Math.round(netTotal * 0.5))}
                            className="w-full rounded-xl border-2 border-akv-navy/12 bg-white px-3.5 py-2.5 text-sm font-bold tabular-nums text-akv-navy focus:border-akv-blue focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-akv-navy/80">
                            {isEn ? 'Bank / QRIS Reference No.' : 'No. Referensi / Bank Asal'}
                          </span>
                          <input
                            type="text"
                            data-testid="transfer-ref-input"
                            value={transferRef}
                            onChange={(e) => setTransferRef(e.target.value)}
                            placeholder={isEn ? 'e.g. BCA / QRIS Ref #123456' : 'Contoh: BCA / QRIS Ref 202612...'}
                            className="w-full rounded-xl border-2 border-akv-navy/12 bg-white px-3.5 py-2.5 text-sm font-medium text-akv-navy focus:border-akv-blue focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-xs font-bold text-akv-navy/80">
                            {isEn ? 'Note (Optional)' : 'Catatan (Opsional)'}
                          </span>
                          <input
                            type="text"
                            value={transferNote}
                            onChange={(e) => setTransferNote(e.target.value)}
                            placeholder={isEn ? 'e.g. 50% DP transfer' : 'Contoh: Transfer DP 50%'}
                            className="w-full rounded-xl border-2 border-akv-navy/12 bg-white px-3.5 py-2.5 text-sm font-medium text-akv-navy focus:border-akv-blue focus:outline-none"
                          />
                        </label>
                      </div>

                      {isTurnstileClientEnabled() && (
                        <TurnstileWidget
                          resetKey={turnstileResetKey}
                          onToken={setTurnstileToken}
                          onExpire={() => setTurnstileToken('')}
                        />
                      )}

                      {transferError && (
                        <p role="alert" className="rounded-xl bg-akv-pale px-3.5 py-2 text-xs font-bold text-akv-royal">
                          {transferError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[11px] text-akv-navy/60">
                          {isEn
                            ? 'You may also send the transfer receipt screenshot on WhatsApp for faster confirmation.'
                            : 'Kamu juga boleh melampirkan tangkapan layar bukti transfer lewat WhatsApp.'}
                        </p>
                        <button
                          type="submit"
                          data-testid="submit-transfer-btn"
                          disabled={transferSubmitting}
                          className="btn-primary !min-h-[42px] !px-5 !py-2 !text-xs sm:!text-sm disabled:opacity-60"
                        >
                          <Icon name="check" size={15} />
                          {transferSubmitting
                            ? isEn
                              ? 'Submitting...'
                              : 'Mengirim...'
                            : isEn
                              ? 'Submit Transfer Confirmation'
                              : 'Kirim Konfirmasi Transfer'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>
            )}

            {/* Screen-Only Support Bar Below Invoice */}
            <div className="mx-auto mt-6 flex max-w-[820px] flex-wrap items-center justify-between gap-3 print:hidden">
              <Link
                to={`/lacak-order/${encodeURIComponent(order.order_code)}${isEn ? '?locale=en' : ''}`}
                className="btn-secondary !py-2.5 !text-sm"
              >
                {isEn ? 'Back to Order Tracker' : 'Kembali ke Lacak Order'}
              </Link>
              <a
                href={orderWaLink(waConfirmMessage, order ? orderService.key : '')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !py-2.5 !text-sm"
              >
                <Icon name="whatsapp" size={16} />
                {isEn ? 'Confirm Payment on WhatsApp' : 'Konfirmasi Pembayaran via WA'}
              </a>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
