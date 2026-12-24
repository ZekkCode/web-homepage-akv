import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import TurnstileWidget, { isTurnstileClientEnabled } from '../components/TurnstileWidget.jsx'
import { useLocale, setLocale } from '../data/i18n.js'
import { orderWaLink, useContent } from '../data/store.js'
import { isBasicBumperOrder } from '../data/bumperPackages.js'
import { usePageSeo } from '../utils/seo.js'
import {
  BUMPER_STAGES,
  copyTextReliable,
  getPaymentStatusMeta,
  getRecentLocalOrders,
  normalizeOrderCode,
  trackBumperOrderByCode,
} from '../utils/bumperOrders.js'
import { getOrderService } from '../data/orderServices.js'

function formatDateTime(iso, isEn) {
  if (!iso) return '-'
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

/** Paket Basic dibayar lunas, jadi kata DP/deposit di label tahap diganti. Label aslinya tetap dipakai ekspor spreadsheet. */
function paymentWording(order, text) {
  if (!isBasicBumperOrder(order)) return text
  return String(text || '')
    .replace(/Konfirmasi DP/g, 'Konfirmasi Pembayaran')
    .replace(/konfirmasi DP/g, 'konfirmasi pembayaran')
    .replace(/DP dikonfirmasi/g, 'pembayaran dikonfirmasi')
    .replace(/Deposit &/g, 'Payment &')
    .replace(/deposit confirmed/g, 'payment confirmed')
}

function getStageActionGuidance(order, currentStage, svc, isEn) {
  const step = Number(currentStage?.step) || 1
  const svcName = isEn ? svc.shortEn : svc.shortId
  const isBasic = isBasicBumperOrder(order)
  const payId = isBasic ? 'pembayaran lunas' : 'DP 50%'
  const payEn = isBasic ? 'full payment' : '50% DP'
  if (step === 1) {
    return {
      title: isEn
        ? `Next step: Confirm quote & ${payEn} to enter queue`
        : `Langkah berikutnya: Konfirmasi estimasi & ${payId} agar masuk antrean`,
      desc: isEn
        ? 'If you have not sent your order code on WhatsApp yet, tap the button below so our team can confirm the quote, finish date, and payment details.'
        : 'Jika belum chat admin AKV, kirim kode ordermu lewat WhatsApp agar tim langsung konfirmasi estimasi biaya, jadwal selesai, dan info pembayaran.',
      ctaLabel: isEn ? 'Confirm Quote & Payment via WA' : 'Konfirmasi Harga & Pembayaran via WA',
      waText: isEn
        ? `Hi AKV! I want to confirm the quote and ${payEn} for ${svcName} order ${order.order_code} (${order.event_name}).`
        : `Halo AKV! Saya mau konfirmasi estimasi harga & ${payId} untuk order ${svcName} kode ${order.order_code} (${order.event_name}).`,
      accent: 'bg-akv-light',
    }
  }
  if (step === 5) {
    return {
      title: isEn
        ? 'Preview ready: Send revision notes or final approval'
        : 'Pratinjau siap dicek: Kirim catatan revisi atau ACC final',
      desc: isEn
        ? 'Review the preview sent by our team on WhatsApp, then reply with any adjustments or approve for final master export.'
        : 'Cek pratinjau yang dikirim tim AKV di WhatsApp, lalu kirim daftar penyesuaian atau konfirmasi ACC untuk export file final.',
      ctaLabel: isEn ? 'Send Revision / ACC on WA' : 'Kirim Catatan Revisi / ACC via WA',
      waText: isEn
        ? `Hi AKV! Here is my feedback / approval for ${svcName} preview ${order.order_code} (${order.event_name}): `
        : `Halo AKV! Berikut catatan revisi / ACC pratinjau untuk order ${svcName} kode ${order.order_code} (${order.event_name}): `,
      accent: 'bg-akv-light',
    }
  }
  if (step === 6) {
    return {
      title: isEn
        ? 'Order completed: Master files delivered'
        : 'Pesanan selesai: File master sudah dikirim',
      desc: isEn
        ? 'Thank you for trusting AKV. Download and back up your master files promptly (temporary studio backup is kept for 30 days).'
        : 'Terima kasih sudah mempercayakan proyekmu ke AKV. Pastikan file master segera diunduh dan dicadangkan (arsip studio disimpan maksimal 30 hari).',
      ctaLabel: isEn ? 'Need Help or Re-Download?' : 'Butuh Bantuan / Unduh Ulang?',
      waText: isEn
        ? `Hi AKV! Regarding completed ${svcName} order ${order.order_code} (${order.event_name}), I need assistance with the delivered files.`
        : `Halo AKV! Terkait order ${svcName} selesai kode ${order.order_code} (${order.event_name}), saya butuh bantuan terkait file final.`,
      accent: 'bg-akv-pale',
    }
  }
  return null
}

export default function TrackOrderPage() {
  useContent() // Re-render bila nomor WA admin diperbarui
  const { code: routeCode } = useParams()
  const navigate = useNavigate()
  const locale = useLocale()
  const isEn = locale === 'en'
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  usePageSeo({
    title: isEn
      ? 'Track AKV Order Status | AKV - Arah Karya Visual'
      : 'Lacak Status & Progres Order AKV | AKV - Arah Karya Visual',
    description: isEn
      ? 'Check your AKV creative order timeline across all services, completion estimate, invoice status, brief summary, and team notes using your order code.'
      : 'Masukkan kode orderan AKV untuk memantau 6 tahap pengerjaan desain, bumper, video, CV, atau website, estimasi selesai, status invoice, dan catatan tim.',
    robots: routeCode ? 'noindex, nofollow' : undefined,
    canonical: routeCode ? undefined : isEn ? `${siteUrl}/lacak-order?locale=en` : `${siteUrl}/lacak-order`,
    alternates: routeCode ? undefined : { id: `${siteUrl}/lacak-order`, en: `${siteUrl}/lacak-order?locale=en` },
    locale,
  })

  const [inputCode, setInputCode] = useState(routeCode ? normalizeOrderCode(routeCode) : '')
  const [loading, setLoading] = useState(false)
  const [searchedCode, setSearchedCode] = useState('')
  const [order, setOrder] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [rateLimitError, setRateLimitError] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)
  const [recentOrders, setRecentOrders] = useState(() => getRecentLocalOrders(5))
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)

  const performLookup = useCallback(async (rawCode, { fresh = false, token = '' } = {}) => {
    const clean = normalizeOrderCode(rawCode)
    if (!clean) return
    setLoading(true)
    setNotFound(false)
    setRateLimitError('')
    setSearchedCode(clean)
    try {
      const res = await trackBumperOrderByCode(clean, { fresh, turnstileToken: token })
      if (res.rateLimited || res.forbidden) {
        setOrder(null)
        setNotFound(false)
        setRateLimitError(
          res.error ||
            (isEn
              ? 'Too many lookup requests. Please wait a moment and try again.'
              : 'Terlalu banyak percobaan pencarian. Tunggu sebentar lalu coba lagi.')
        )
        if (token) setTurnstileResetKey((k) => k + 1)
      } else if (res.found && res.order) {
        setOrder(res.order)
        setNotFound(false)
        setRecentOrders(getRecentLocalOrders(5))
      } else {
        setOrder(null)
        setNotFound(true)
      }
    } finally {
      setLoading(false)
    }
  }, [isEn])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (routeCode) {
      const clean = normalizeOrderCode(routeCode)
      setInputCode(clean)
      performLookup(clean)
    } else {
      setOrder(null)
      setNotFound(false)
      setRateLimitError('')
      setSearchedCode('')
      setInputCode('')
      setRecentOrders(getRecentLocalOrders(5))
    }
  }, [routeCode, performLookup])

  const handleSubmit = (e) => {
    e.preventDefault()
    const clean = normalizeOrderCode(inputCode)
    if (!clean) return
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setRateLimitError(
        isEn
          ? 'Complete the security verification below before searching.'
          : 'Selesaikan verifikasi keamanan Cloudflare di bawah sebelum melacak.'
      )
      return
    }
    const currentClean = normalizeOrderCode(routeCode || '')
    if (clean === currentClean) {
      performLookup(clean, { fresh: true, token: turnstileToken })
    } else {
      navigate(`/lacak-order/${encodeURIComponent(clean)}${isEn ? '?locale=en' : ''}`)
    }
  }

  const handleCopyShareLink = async () => {
    if (!order?.order_code) return
    const url = `${window.location.origin}/lacak-order/${encodeURIComponent(order.order_code)}`
    const ok = await copyTextReliable(url)
    if (ok) {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } else {
      window.prompt(
        isEn ? 'Copy tracking link manually:' : 'Salin link lacak di bawah ini:',
        url
      )
    }
  }

  const currentStage =
    BUMPER_STAGES.find((s) => s.step === Number(order?.stage_step)) || BUMPER_STAGES[0]
  const orderService = order ? getOrderService(order.service_type) : null
  const stageAction = order ? getStageActionGuidance(order, currentStage, orderService, isEn) : null
  const payMeta = order ? getPaymentStatusMeta(order.payment_status) : null
  const invoicePath =
    order && order.has_invoice && order.invoice_public
      ? (() => {
          const qs = new URLSearchParams()
          if (order.invoice_token) qs.set('t', order.invoice_token)
          if (isEn) qs.set('locale', 'en')
          const q = qs.toString()
          return `/invoice/${encodeURIComponent(order.order_code)}${q ? `?${q}` : ''}`
        })()
      : ''

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white">
        <div className="container-akv flex h-16 items-center justify-between gap-4">
          <Link to={isEn ? '/?locale=en' : '/'} className="flex shrink-0 items-center" aria-label="AKV Beranda">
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

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full bg-akv-light/80 px-3 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to={isEn ? '/order?locale=en' : '/order'}
              className="btn-primary !min-h-[42px] !px-4 !py-2 !text-sm"
            >
              {isEn ? 'Order Form' : 'Form Order'}
            </Link>
            <Link
              to={isEn ? '/?locale=en' : '/'}
              className="hidden sm:inline-flex min-h-[42px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-light hover:text-akv-blue"
            >
              {isEn ? 'Home' : 'Beranda'}
            </Link>
          </div>
        </div>
      </header>

      <main className="container-akv py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          {/* Intro + Search Bar */}
          <div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-5xl">
              {isEn ? 'Track Your AKV Order Progress' : 'Cek Progres Order Layanan AKV'}
            </h1>
            <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-akv-navy/80">
              {isEn
                ? 'Enter the AKV order code you received after submitting your brief to inspect all 6 production milestones, invoice status, and team notes.'
                : 'Masukkan kode orderan AKV yang kamu terima setelah mengisi form untuk melihat 6 tahap progres, estimasi selesai, status invoice, dan catatan tim.'}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-3"
          >
            <div className="flex max-w-xl flex-col gap-3 sm:flex-row">
              <label htmlFor="order-code-input" className="sr-only">
                {isEn ? 'Order code' : 'Kode orderan'}
              </label>
              <input
                id="order-code-input"
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                placeholder={isEn ? 'Example: AKV-DES01-4829' : 'Contoh: AKV-DES01-4829'}
                className="flex-1 rounded-full border-2 border-akv-navy/15 bg-white px-5 py-3 text-base font-bold uppercase tabular-nums tracking-wider text-akv-navy placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-akv-navy/50 focus:border-akv-blue focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !inputCode.trim()}
                className="btn-primary justify-center !px-7 disabled:opacity-60"
              >
                {loading
                  ? isEn
                    ? 'Checking...'
                    : 'Mencari...'
                  : isEn
                    ? 'Track Order'
                    : 'Lacak Order'}
              </button>
            </div>
            {isTurnstileClientEnabled() && (
              <TurnstileWidget
                size="compact"
                resetKey={turnstileResetKey}
                onToken={setTurnstileToken}
                onExpire={() => setTurnstileToken('')}
              />
            )}
          </form>

          {/* Recent order shortcuts saved on this device */}
          {recentOrders.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-akv-navy/65">
                {isEn ? 'Recent on this device:' : 'Terakhir di perangkat ini:'}
              </span>
              {recentOrders.map((rec) => (
                <button
                  key={rec.order_code}
                  type="button"
                  onClick={() =>
                    navigate(`/lacak-order/${encodeURIComponent(rec.order_code)}${isEn ? '?locale=en' : ''}`)
                  }
                  className="inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-sm font-bold tabular-nums text-akv-royal transition-colors duration-150 hover:bg-akv-blue hover:text-white"
                >
                  <span>{rec.order_code}</span>
                </button>
              ))}
            </div>
          )}

          {/* Rate Limit Notice */}
          {rateLimitError && (
            <div
              role="alert"
              className="mx-auto mt-8 max-w-xl rounded-2xl bg-white p-6 text-center"
            >
              <p className="text-base font-extrabold text-akv-navy">
                {isEn ? 'Too Many Requests' : 'Batas Pencarian Sementara Tercapai'}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-akv-navy/75">
                {rateLimitError}
              </p>
            </div>
          )}

          {/* Not Found State */}
          {notFound && (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl bg-white p-7 text-center">
              <p className="text-base font-extrabold text-akv-navy">
                {isEn
                  ? `Order code "${searchedCode}" was not found`
                  : `Kode orderan "${searchedCode}" belum ditemukan`}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-akv-navy/70">
                {isEn
                  ? 'Double-check your order code (e.g. AKV-DES01-4829) or contact AKV on WhatsApp for assistance.'
                  : 'Pastikan penulisan kode order sudah benar (contoh: AKV-DES01-4829) atau hubungi admin AKV lewat WhatsApp jika butuh bantuan.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <a
                  href={orderWaLink(
                    isEn
                      ? `Hi AKV! I want to check my order status for code ${searchedCode}.`
                      : `Halo AKV! Saya mau cek status order dengan kode ${searchedCode}.`,
                    ''
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary !py-2.5 !text-sm"
                >
                  <Icon name="whatsapp" size={16} />
                  {isEn ? 'Ask on WhatsApp' : 'Tanya Admin via WA'}
                </a>
                <Link
                  to={isEn ? '/order?locale=en' : '/order'}
                  className="btn-secondary !py-2.5 !text-sm"
                >
                  {isEn ? 'Open Order Form' : 'Isi Form Order'}
                </Link>
              </div>
            </div>
          )}

          {/* Order Details & 6-Step Progress Timeline */}
          {order && (
            <div className="mt-8 space-y-6">
              {/* Top Status Summary Card */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="flex flex-col justify-between gap-4 pb-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        data-testid="tracked-order-code"
                        className="rounded-full bg-akv-light px-3.5 py-1 text-sm font-extrabold tabular-nums tracking-wider text-akv-royal"
                      >
                        {order.order_code}
                      </span>
                      {orderService && (
                        <span
                          data-testid="tracker-service-badge"
                          className="inline-flex items-center gap-1 rounded-full bg-akv-pale px-3 py-1 text-xs font-extrabold text-akv-navy border border-akv-navy/12"
                        >
                          <Icon name={orderService.icon} size={12} className="text-akv-blue" />
                          {isEn ? orderService.shortEn : orderService.shortId}
                        </span>
                      )}
                      <span className="rounded-full bg-akv-navy px-3 py-1 text-xs font-extrabold tabular-nums text-white">
                        {isEn
                          ? `Stage ${currentStage.step}/6 · ${paymentWording(order, currentStage.labelEn)}`
                          : `Tahap ${currentStage.step}/6 · ${paymentWording(order, currentStage.labelId)}`}
                      </span>
                      {order.has_invoice && payMeta && (
                        <span
                          data-testid="tracker-payment-badge"
                          className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                            order.payment_status === 'paid'
                              ? 'bg-akv-blue text-white'
                              : order.payment_status === 'dp_paid'
                                ? 'bg-akv-light text-akv-royal'
                                : order.payment_status === 'pending_verification'
                                  ? 'bg-akv-royal text-white'
                                  : 'bg-akv-pale text-akv-navy border border-akv-navy/15'
                          }`}
                        >
                          {isEn ? payMeta.labelEn : payMeta.labelId}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2.5 text-xl font-extrabold text-akv-navy sm:text-2xl">
                      {order.event_name}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-akv-navy/65">
                      {order.organization ? `${order.organization} · ` : ''}
                      {order.bumper_type}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => performLookup(order.order_code, { fresh: true })}
                      disabled={loading}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal disabled:opacity-60"
                    >
                      <Icon name="clock" size={14} className="text-akv-royal" />
                      {loading ? (isEn ? 'Updating...' : 'Memuat...') : isEn ? 'Refresh' : 'Muat Ulang'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal"
                    >
                      <Icon name={copiedLink ? 'check' : 'externalLink'} size={14} className="text-akv-royal" />
                      {copiedLink ? (isEn ? 'Copied' : 'Disalin') : isEn ? 'Copy Link' : 'Salin Link'}
                    </button>
                    <a
                      href={orderWaLink(
                        isEn
                          ? `Hi AKV! I want to ask about order progress for code ${order.order_code} (${order.event_name}).`
                          : `Halo AKV! Saya mau menanyakan progres order kode ${order.order_code} (${order.event_name}).`,
                          orderService.key
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary shrink-0 justify-center !py-2.5 !text-sm"
                    >
                      <Icon name="whatsapp" size={16} />
                      {isEn ? 'Chat AKV Team' : 'Chat Admin via WA'}
                    </a>
                  </div>
                </div>

                {/* Progress Meta */}
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-akv-pale p-4">
                    <p className="text-xs font-bold text-akv-navy/60">
                      {isEn ? 'Target Deadline' : 'Target Deadline'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-navy">
                      {order.deadline_date || '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-akv-pale p-4">
                    <p className="text-xs font-bold text-akv-navy/60">
                      {isEn ? 'Estimated Finish' : 'Estimasi Selesai'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-royal">
                      {order.estimated_finish ||
                        (isEn ? 'Confirmed after payment' : 'Diinfo setelah konfirmasi pembayaran')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-akv-pale p-4">
                    <p className="text-xs font-bold text-akv-navy/60">
                      {isEn ? 'Last Updated' : 'Update Terakhir'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-navy">
                      {formatDateTime(order.updated_at, isEn)}
                    </p>
                  </div>
                </div>

                {/* Conditional Official Invoice / Receipt Link (shown only when Admin enables invoice_public) */}
                {invoicePath && payMeta && (
                  <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-akv-blue/20 bg-akv-pale px-5 py-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-akv-light text-akv-blue">
                        <Icon name="file" size={18} />
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-akv-navy">
                          {isEn ? payMeta.docTitleEn : payMeta.docTitleId}
                        </p>
                        <p className="mt-0.5 text-xs text-akv-navy/70">
                          {isEn
                            ? 'View or save your official AKV A4 invoice / deposit receipt PDF.'
                            : 'Buka atau simpan PDF Invoice / Kwitansi resmi ukuran A4 dari AKV.'}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={invoicePath}
                      data-testid="tracker-invoice-link"
                      className="btn-secondary shrink-0 justify-center !min-h-[42px] !px-4 !py-2 !text-xs sm:!text-sm"
                    >
                      <Icon name="printer" size={15} />
                      {isEn ? 'View / Download Invoice PDF' : 'Lihat / Unduh Invoice PDF'}
                    </Link>
                  </div>
                )}

                {/* Stage-Aware Next Step Banner */}
                {stageAction && (
                  <div className={`mt-5 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between ${stageAction.accent}`}>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-akv-navy">{stageAction.title}</p>
                      <p className="mt-1 max-w-[54ch] text-sm leading-relaxed text-akv-navy/80">
                        {stageAction.desc}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      <a
                        href={orderWaLink(stageAction.waText, orderService.key)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary !min-h-[42px] !px-5 !py-2 !text-sm"
                      >
                        <Icon name="whatsapp" size={16} />
                        {stageAction.ctaLabel}
                      </a>
                      {currentStage.step === 6 && (
                        <Link
                          to={isEn ? '/order?locale=en' : '/order'}
                          className="btn-secondary !min-h-[42px] !px-4 !py-2 !text-sm"
                        >
                          {isEn ? 'New Project Order' : 'Order Proyek Baru'}
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {/* Admin Progress Notes & Answer to Buyer Questions */}
                {(order.admin_notes || order.admin_reply) && (
                  <div className="mt-5 space-y-3 rounded-2xl bg-akv-light/60 p-5">
                    {order.admin_notes && (
                      <div>
                        <p className="text-xs font-extrabold text-akv-royal">
                          {isEn ? 'Latest Team Note' : 'Catatan Progres Tim AKV'}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-akv-navy/85">
                          {paymentWording(order, order.admin_notes)}
                        </p>
                      </div>
                    )}
                    {order.admin_reply && (
                      <div className={order.admin_notes ? 'pt-2' : ''}>
                        <p className="text-xs font-extrabold text-akv-royal">
                          {isEn ? 'Reply to Your Question' : 'Jawaban Atas Pertanyaan Buyer'}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-akv-navy/85">
                          {order.admin_reply}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* 6-Step Visual Timeline */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <h3 className="text-lg font-extrabold text-akv-navy">
                  {isEn ? '6-Stage Production Timeline' : 'Alur 6 Tahap Pengerjaan Proyek'}
                </h3>
                <ol className="mt-5 space-y-4">
                  {BUMPER_STAGES.map((stage) => {
                    const isDone = stage.step < currentStage.step || currentStage.step === 6
                    const isCurrent = stage.step === currentStage.step && currentStage.step < 6
                    return (
                      <li key={stage.step} className="flex items-start gap-3.5">
                        <div className="flex flex-col items-center">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums transition-colors ${
                              isDone
                                ? 'bg-akv-blue text-white'
                                : isCurrent
                                  ? 'bg-akv-navy text-white'
                                  : 'bg-akv-pale text-akv-navy/50'
                            }`}
                          >
                            {isDone ? <Icon name="check" size={14} /> : stage.step}
                          </span>
                          {stage.step < 6 && (
                            <span
                              className={`mt-1.5 h-6 w-0.5 rounded-full ${
                                stage.step < currentStage.step ? 'bg-akv-blue' : 'bg-akv-light'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 pb-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={`text-sm font-extrabold ${
                                isDone || isCurrent ? 'text-akv-navy' : 'text-akv-navy/50'
                              }`}
                            >
                              {stage.step}. {paymentWording(order, isEn ? stage.labelEn : stage.labelId)}
                            </p>
                            {isCurrent && (
                              <span className="rounded-full bg-akv-blue px-2.5 py-0.5 text-xs font-extrabold text-white">
                                {isEn ? 'In Progress' : 'Sedang Berjalan'}
                              </span>
                            )}
                            {isDone && (
                              <span className="rounded-full bg-akv-light px-2.5 py-0.5 text-xs font-bold text-akv-royal">
                                {isEn ? 'Done' : 'Selesai'}
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-1 text-sm leading-relaxed ${
                              isDone || isCurrent ? 'text-akv-navy/75' : 'text-akv-navy/45'
                            }`}
                          >
                            {paymentWording(order, isEn ? stage.descEn : stage.descId)}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>

              {/* Privacy-Safe Brief Summary */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <h3 className="text-lg font-extrabold text-akv-navy">
                    {isEn ? 'Brief & Buyer Question Summary' : 'Ringkasan Brief & Pertanyaan Buyer'}
                  </h3>
                  <span className="rounded-full bg-akv-pale px-3 py-1 text-xs font-bold text-akv-navy/70">
                    {isEn ? 'Privacy Protected' : 'Privasi Terlindungi'}
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Buyer / PIC' : 'Pemesan / PIC'}</dt>
                    <dd className="mt-0.5 font-extrabold text-akv-navy">{order.buyer_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'WhatsApp (Masked)' : 'WhatsApp (Disamarkan)'}</dt>
                    <dd className="mt-0.5 font-bold tabular-nums text-akv-navy">{order.masked_whatsapp}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Format / Output' : 'Format / Ukuran'}</dt>
                    <dd className="mt-0.5 font-semibold text-akv-navy">{order.screen_ratio || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Scope & Visual Style' : 'Lingkup & Gaya Visual'}</dt>
                    <dd className="mt-0.5 font-semibold text-akv-navy">
                      {[order.duration, order.visual_style].filter(Boolean).join(' · ') || '-'}
                    </dd>
                  </div>
                  {order.color_palette && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Color Palette' : 'Palet Warna'}</dt>
                      <dd className="mt-0.5 font-semibold text-akv-navy">{order.color_palette}</dd>
                    </div>
                  )}
                  {order.must_include_text && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Mandatory Content' : 'Teks / Konten Wajib'}</dt>
                      <dd className="mt-0.5 whitespace-pre-line font-semibold text-akv-navy">
                        {order.must_include_text}
                      </dd>
                    </div>
                  )}
                  {order.storyboard_flow && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Brief Flow / Notes' : 'Alur / Catatan Brief'}</dt>
                      <dd className="mt-0.5 whitespace-pre-line font-semibold text-akv-navy">
                        {order.storyboard_flow}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Reference Link' : 'Link Referensi'}</dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-bold text-akv-royal">
                      {order.has_reference_link ? (
                        <span>{isEn ? 'Received by AKV team' : 'Tersimpan & diterima tim AKV'}</span>
                      ) : (
                        <>
                          <span className="text-akv-navy/60">
                            {isEn ? 'Not attached yet' : 'Belum dilampirkan'}
                          </span>
                          <a
                            href={orderWaLink(
                              isEn
                                ? `Hi AKV! Here is the reference link for order ${order.order_code} (${order.event_name}): `
                                : `Halo AKV! Saya susulkan link referensi untuk order kode ${order.order_code} (${order.event_name}): `,
                                orderService.key
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-extrabold text-akv-blue underline-offset-4 hover:underline"
                          >
                            {isEn ? 'Send via WA' : 'Susulkan via WA'}
                          </a>
                        </>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-akv-navy/60">{isEn ? 'Google Drive Assets' : 'Folder Aset Drive'}</dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-bold text-akv-royal">
                      {order.has_assets_link ? (
                        <span>{isEn ? 'Received by AKV team' : 'Tersimpan & diterima tim AKV'}</span>
                      ) : (
                        <>
                          <span className="text-akv-navy/60">
                            {isEn ? 'Not attached yet' : 'Belum dilampirkan'}
                          </span>
                          <a
                            href={orderWaLink(
                              isEn
                                ? `Hi AKV! Here is the Google Drive assets link for order ${order.order_code} (${order.event_name}): `
                                : `Halo AKV! Saya susulkan link folder Google Drive aset untuk order kode ${order.order_code} (${order.event_name}): `,
                                orderService.key
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-extrabold text-akv-blue underline-offset-4 hover:underline"
                          >
                            {isEn ? 'Send via WA' : 'Susulkan via WA'}
                          </a>
                        </>
                      )}
                    </dd>
                  </div>
                  {order.buyer_questions && (
                    <div className="sm:col-span-2 rounded-2xl bg-akv-pale p-4">
                      <dt className="text-xs font-bold text-akv-navy/65">
                        {isEn ? 'Your Question / Special Note' : 'Pertanyaan & Catatan Buyer'}
                      </dt>
                      <dd className="mt-1 whitespace-pre-line font-semibold text-akv-navy">
                        {order.buyer_questions}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>
            </div>
          )}

          {/* Initial Helper Card when no code entered yet */}
          {!order && !notFound && !rateLimitError && !loading && (
            <div className="mx-auto mt-10 max-w-xl rounded-2xl bg-white p-7 text-center sm:p-8">
              <p className="text-base font-extrabold text-akv-navy">
                {isEn ? 'Need to order a new event bumper?' : 'Belum punya kode orderan?'}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-akv-navy/70">
                {isEn
                  ? 'Fill out our dedicated Bumper Design form to send your brief, references, and questions, and get your tracking code right away.'
                  : 'Isi formulir khusus Desain Bumper untuk kirim brief, link referensi, dan pertanyaanmu, lalu langsung dapatkan kode lacak otomatis.'}
              </p>
              <Link
                to={isEn ? '/order-bumper?locale=en' : '/order-bumper'}
                className="btn-primary mt-5 !py-2.5 !text-sm"
              >
                <Icon name="film" size={16} />
                {isEn ? 'Open Bumper Order Form' : 'Isi Form Order Bumper'}
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
