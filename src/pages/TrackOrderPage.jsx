import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { useLocale, setLocale } from '../data/i18n.js'
import { useContent, waLink } from '../data/store.js'
import { usePageSeo } from '../utils/seo.js'
import {
  BUMPER_STAGES,
  copyTextReliable,
  getRecentLocalOrders,
  normalizeOrderCode,
  trackBumperOrderByCode,
} from '../utils/bumperOrders.js'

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

export default function TrackOrderPage() {
  useContent() // Re-render bila nomor WA admin diperbarui
  const { code: routeCode } = useParams()
  const navigate = useNavigate()
  const locale = useLocale()
  const isEn = locale === 'en'
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://akv.zakariamp.id').replace(/\/$/, '')

  usePageSeo({
    title: isEn
      ? 'Track Bumper Order Status | AKV - Arah Karya Visual'
      : 'Lacak Status & Alur Order Bumper | AKV - Arah Karya Visual',
    description: isEn
      ? 'Check your AKV bumper design order timeline, completion estimate, brief summary, and team notes using your order code.'
      : 'Masukkan kode orderan AKV untuk memantau 6 tahap pengerjaan desain bumper, estimasi selesai, ringkasan brief, dan catatan tim.',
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

  const performLookup = useCallback(async (rawCode) => {
    const clean = normalizeOrderCode(rawCode)
    if (!clean) return
    setLoading(true)
    setNotFound(false)
    setRateLimitError('')
    setSearchedCode(clean)
    try {
      const res = await trackBumperOrderByCode(clean)
      if (res.rateLimited) {
        setOrder(null)
        setNotFound(false)
        setRateLimitError(
          res.error ||
            (isEn
              ? 'Too many lookup requests. Please wait a moment and try again.'
              : 'Terlalu banyak percobaan pencarian. Tunggu sebentar lalu coba lagi.')
        )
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
    const currentClean = normalizeOrderCode(routeCode || '')
    if (clean === currentClean) {
      performLookup(clean)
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

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-akv-light bg-white/95 backdrop-blur-md">
        <div className="container-akv flex h-14 items-center justify-between gap-3 md:h-16">
          <Link to={isEn ? '/?locale=en' : '/'} className="flex shrink-0 items-center gap-2" aria-label="AKV Beranda">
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-akv-navy/10 bg-white text-[11px] font-extrabold text-akv-navy/75 transition-colors hover:border-akv-blue hover:text-akv-blue"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to={isEn ? '/order-bumper?locale=en' : '/order-bumper'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-blue px-3.5 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-akv-blue-dark sm:px-4 sm:text-sm"
            >
              <Icon name="film" size={15} />
              <span>{isEn ? 'Order Bumper' : 'Form Bumper'}</span>
            </Link>
            <Link
              to={isEn ? '/?locale=en' : '/'}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-akv-navy/15 bg-white px-4 py-1.5 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue sm:text-sm"
            >
              {isEn ? 'Home' : 'Beranda'}
            </Link>
          </div>
        </div>
      </header>

      <main className="container-akv py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          {/* Intro + Search Bar */}
          <div className="text-center">
            <p className="eyebrow mb-3">{isEn ? 'Order Status Tracker' : 'Lacak Alur Orderan'}</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-akv-navy sm:text-4xl">
              {isEn ? 'Track Your Bumper Production' : 'Cek Progres Order Desain Bumper'}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-akv-navy/70 sm:text-base">
              {isEn
                ? 'Enter the AKV order code you received after submitting your brief to inspect the 6-step timeline and team notes.'
                : 'Masukkan kode orderan AKV yang kamu terima setelah mengisi form untuk melihat 6 tahap progres, estimasi selesai, dan catatan tim.'}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row"
          >
            <label htmlFor="order-code-input" className="sr-only">
              {isEn ? 'Order code' : 'Kode orderan'}
            </label>
            <input
              id="order-code-input"
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder={isEn ? 'Example: AKV-DES01-4829' : 'Contoh: AKV-DES01-4829'}
              className="flex-1 rounded-full border-2 border-akv-navy/15 bg-white px-5 py-3 font-mono text-sm font-bold uppercase tracking-wider text-akv-navy placeholder:font-sans placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-akv-navy/45 focus:border-akv-blue focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !inputCode.trim()}
              className="btn-primary justify-center !px-7 !py-3 !text-sm disabled:opacity-60"
            >
              {loading
                ? isEn
                  ? 'Checking...'
                  : 'Mencari...'
                : isEn
                  ? 'Track Order'
                  : 'Lacak Order'}
            </button>
          </form>

          {/* Recent order shortcuts saved on this device */}
          {recentOrders.length > 0 && (
            <div className="mx-auto mt-4 flex max-w-xl flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-bold text-akv-navy/55">
                {isEn ? 'Recent on this device:' : 'Terakhir di perangkat ini:'}
              </span>
              {recentOrders.map((rec) => (
                <button
                  key={rec.order_code}
                  type="button"
                  onClick={() =>
                    navigate(`/lacak-order/${encodeURIComponent(rec.order_code)}${isEn ? '?locale=en' : ''}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-akv-blue/25 bg-white px-3 py-1 font-mono text-[11px] font-extrabold text-akv-blue transition-colors hover:border-akv-blue hover:bg-akv-blue hover:text-white"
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
              className="mx-auto mt-8 max-w-xl rounded-3xl border-2 border-akv-blue/25 bg-white p-6 text-center shadow-soft"
            >
              <p className="text-base font-extrabold text-akv-navy">
                {isEn ? 'Too Many Requests' : 'Batas Pencarian Sementara Tercapai'}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-akv-navy/70 sm:text-sm">
                {rateLimitError}
              </p>
            </div>
          )}

          {/* Not Found State */}
          {notFound && (
            <div className="mx-auto mt-8 max-w-xl rounded-3xl border border-akv-navy/10 bg-white p-7 text-center shadow-soft">
              <p className="text-base font-extrabold text-akv-navy">
                {isEn
                  ? `Order code "${searchedCode}" was not found`
                  : `Kode orderan "${searchedCode}" belum ditemukan`}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-akv-navy/65 sm:text-sm">
                {isEn
                  ? 'Double-check your order code (e.g. AKV-DES01-4829) or contact AKV on WhatsApp for assistance.'
                  : 'Pastikan penulisan kode order sudah benar (contoh: AKV-DES01-4829) atau hubungi admin AKV lewat WhatsApp jika butuh bantuan.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <a
                  href={waLink(
                    isEn
                      ? `Hi AKV! I want to check my bumper order status for code ${searchedCode}.`
                      : `Halo AKV! Saya mau cek status order bumper dengan kode ${searchedCode}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary !py-2.5 !text-xs sm:!text-sm"
                >
                  <Icon name="whatsapp" size={16} />
                  {isEn ? 'Ask on WhatsApp' : 'Tanya Admin via WA'}
                </a>
                <Link
                  to={isEn ? '/order-bumper?locale=en' : '/order-bumper'}
                  className="btn-secondary !py-2.5 !text-xs sm:!text-sm"
                >
                  {isEn ? 'Fill Bumper Form' : 'Isi Form Order Bumper'}
                </Link>
              </div>
            </div>
          )}

          {/* Order Details & 6-Step Progress Timeline */}
          {order && (
            <div className="mt-8 space-y-6">
              {/* Top Status Summary Card */}
              <section className="rounded-3xl border border-akv-blue/20 bg-white p-5 shadow-card sm:p-7">
                <div className="flex flex-col justify-between gap-4 border-b border-akv-navy/10 pb-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        data-testid="tracked-order-code"
                        className="rounded-full bg-akv-blue/10 px-3 py-1 font-mono text-xs font-extrabold tracking-wider text-akv-blue"
                      >
                        {order.order_code}
                      </span>
                      <span className="rounded-full bg-akv-navy px-3 py-1 text-[11px] font-extrabold tabular-nums text-white">
                        {isEn
                          ? `Stage ${currentStage.step}/6 · ${currentStage.labelEn}`
                          : `Tahap ${currentStage.step}/6 · ${currentStage.labelId}`}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-xl font-extrabold text-akv-navy sm:text-2xl">
                      {order.event_name}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-akv-navy/60">
                      {order.organization ? `${order.organization} · ` : ''}
                      {order.bumper_type}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => performLookup(order.order_code)}
                      disabled={loading}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-akv-navy/12 bg-akv-pale/70 px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue disabled:opacity-60"
                    >
                      <Icon name="clock" size={14} className="text-akv-blue" />
                      {loading ? (isEn ? 'Updating...' : 'Memuat...') : isEn ? 'Refresh' : 'Muat Ulang'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-akv-navy/12 bg-white px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue"
                    >
                      <Icon name={copiedLink ? 'check' : 'externalLink'} size={14} className="text-akv-blue" />
                      {copiedLink ? (isEn ? 'Copied' : 'Disalin') : isEn ? 'Copy Link' : 'Salin Link'}
                    </button>
                    <a
                      href={waLink(
                        isEn
                          ? `Hi AKV! I want to ask about bumper order progress for code ${order.order_code} (${order.event_name}).`
                          : `Halo AKV! Saya mau menanyakan progres order bumper kode ${order.order_code} (${order.event_name}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary shrink-0 justify-center !py-2.5 !text-xs sm:!text-sm"
                    >
                      <Icon name="whatsapp" size={16} />
                      {isEn ? 'Chat AKV Team' : 'Chat Admin via WA'}
                    </a>
                  </div>
                </div>

                {/* Progress Bar + Meta */}
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-akv-pale/80 p-3.5">
                    <p className="text-xs font-bold text-akv-navy/55">
                      {isEn ? 'Target Deadline' : 'Target Deadline'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-navy">
                      {order.deadline_date || '-'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-akv-pale/80 p-3.5">
                    <p className="text-xs font-bold text-akv-navy/55">
                      {isEn ? 'Estimated Finish' : 'Estimasi Selesai'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-blue">
                      {order.estimated_finish ||
                        (isEn ? 'Confirmed after DP' : 'Diinfo setelah konfirmasi DP')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-akv-pale/80 p-3.5">
                    <p className="text-xs font-bold text-akv-navy/55">
                      {isEn ? 'Last Updated' : 'Update Terakhir'}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-navy">
                      {formatDateTime(order.updated_at, isEn)}
                    </p>
                  </div>
                </div>

                {/* Admin Progress Notes & Answer to Buyer Questions */}
                {(order.admin_notes || order.admin_reply) && (
                  <div className="mt-5 space-y-3 rounded-2xl border border-akv-blue/20 bg-akv-light/45 p-4">
                    {order.admin_notes && (
                      <div>
                        <p className="text-xs font-extrabold text-akv-blue">
                          {isEn ? 'Latest Team Note' : 'Catatan Progres Tim AKV'}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-akv-navy/85">
                          {order.admin_notes}
                        </p>
                      </div>
                    )}
                    {order.admin_reply && (
                      <div className={order.admin_notes ? 'border-t border-akv-blue/15 pt-3' : ''}>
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
              <section className="rounded-3xl border border-akv-navy/10 bg-white p-5 shadow-soft sm:p-7">
                <h3 className="text-base font-extrabold text-akv-navy sm:text-lg">
                  {isEn ? '6-Stage Production Timeline' : 'Alur 6 Tahap Pengerjaan Bumper'}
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
                                  ? 'border-2 border-akv-blue bg-akv-light text-akv-blue ring-4 ring-akv-blue/15'
                                  : 'border-2 border-akv-navy/15 bg-white text-akv-navy/40'
                            }`}
                          >
                            {isDone ? <Icon name="check" size={14} /> : stage.step}
                          </span>
                          {stage.step < 6 && (
                            <span
                              className={`mt-1.5 h-6 w-0.5 rounded-full ${
                                stage.step < currentStage.step ? 'bg-akv-blue' : 'bg-akv-navy/10'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 pb-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={`text-sm font-extrabold ${
                                isDone || isCurrent ? 'text-akv-navy' : 'text-akv-navy/45'
                              }`}
                            >
                              {stage.step}. {isEn ? stage.labelEn : stage.labelId}
                            </p>
                            {isCurrent && (
                              <span className="rounded-full bg-akv-blue px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                                {isEn ? 'In Progress' : 'Sedang Berjalan'}
                              </span>
                            )}
                            {isDone && (
                              <span className="rounded-full bg-akv-light px-2.5 py-0.5 text-[10px] font-bold text-akv-blue">
                                {isEn ? 'Done' : 'Selesai'}
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-1 text-xs leading-relaxed ${
                              isDone || isCurrent ? 'text-akv-navy/70' : 'text-akv-navy/40'
                            }`}
                          >
                            {isEn ? stage.descEn : stage.descId}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>

              {/* Privacy-Safe Brief Summary */}
              <section className="rounded-3xl border border-akv-navy/10 bg-white p-5 shadow-soft sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-akv-navy/10 pb-3.5">
                  <h3 className="text-base font-extrabold text-akv-navy sm:text-lg">
                    {isEn ? 'Brief & Buyer Question Summary' : 'Ringkasan Brief & Pertanyaan Buyer'}
                  </h3>
                  <span className="rounded-full bg-akv-pale px-3 py-1 text-[11px] font-bold text-akv-navy/65">
                    {isEn ? 'Privacy Protected' : 'Privasi Terlindungi'}
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2 sm:text-sm">
                  <div>
                    <dt className="font-bold text-akv-navy/55">{isEn ? 'Buyer / PIC' : 'Pemesan / PIC'}</dt>
                    <dd className="mt-0.5 font-extrabold text-akv-navy">{order.buyer_name}</dd>
                  </div>
                  <div>
                    <dt className="font-bold text-akv-navy/55">{isEn ? 'WhatsApp (Masked)' : 'WhatsApp (Disamarkan)'}</dt>
                    <dd className="mt-0.5 font-mono font-bold text-akv-navy">{order.masked_whatsapp}</dd>
                  </div>
                  <div>
                    <dt className="font-bold text-akv-navy/55">{isEn ? 'Screen Ratio' : 'Rasio Layar'}</dt>
                    <dd className="mt-0.5 font-semibold text-akv-navy">{order.screen_ratio || '-'}</dd>
                  </div>
                  <div>
                    <dt className="font-bold text-akv-navy/55">{isEn ? 'Duration & Style' : 'Durasi & Gaya Visual'}</dt>
                    <dd className="mt-0.5 font-semibold text-akv-navy">
                      {[order.duration, order.visual_style].filter(Boolean).join(' · ') || '-'}
                    </dd>
                  </div>
                  {order.color_palette && (
                    <div className="sm:col-span-2">
                      <dt className="font-bold text-akv-navy/55">{isEn ? 'Color Palette' : 'Palet Warna'}</dt>
                      <dd className="mt-0.5 font-semibold text-akv-navy">{order.color_palette}</dd>
                    </div>
                  )}
                  {order.must_include_text && (
                    <div className="sm:col-span-2">
                      <dt className="font-bold text-akv-navy/55">{isEn ? 'On-Screen Text' : 'Teks Wajib di Layar'}</dt>
                      <dd className="mt-0.5 whitespace-pre-line font-semibold text-akv-navy">
                        {order.must_include_text}
                      </dd>
                    </div>
                  )}
                  {order.storyboard_flow && (
                    <div className="sm:col-span-2">
                      <dt className="font-bold text-akv-navy/55">{isEn ? 'Scene Flow / Storyboard' : 'Alur Adegan Bumper'}</dt>
                      <dd className="mt-0.5 whitespace-pre-line font-semibold text-akv-navy">
                        {order.storyboard_flow}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="font-bold text-akv-navy/55">{isEn ? 'Reference Link' : 'Link Referensi'}</dt>
                    <dd className="mt-0.5 font-bold text-akv-blue">
                      {order.has_reference_link
                        ? isEn
                          ? 'Received by AKV team'
                          : 'Tersimpan & diterima tim AKV'
                        : isEn
                          ? 'Not attached yet'
                          : 'Belum dilampirkan'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-akv-navy/55">{isEn ? 'Google Drive Assets' : 'Folder Aset Drive'}</dt>
                    <dd className="mt-0.5 font-bold text-akv-blue">
                      {order.has_assets_link
                        ? isEn
                          ? 'Received by AKV team'
                          : 'Tersimpan & diterima tim AKV'
                        : isEn
                          ? 'Not attached yet'
                          : 'Belum dilampirkan'}
                    </dd>
                  </div>
                  {order.buyer_questions && (
                    <div className="sm:col-span-2 rounded-2xl bg-akv-pale/80 p-3.5">
                      <dt className="font-bold text-akv-navy/60">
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
            <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-akv-navy/10 bg-white p-6 text-center shadow-soft sm:p-8">
              <p className="text-sm font-extrabold text-akv-navy">
                {isEn ? 'Need to order a new event bumper?' : 'Belum punya kode orderan?'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-akv-navy/65 sm:text-sm">
                {isEn
                  ? 'Fill out our dedicated Bumper Design form to send your brief, references, and questions, and get your tracking code right away.'
                  : 'Isi formulir khusus Desain Bumper untuk kirim brief, link referensi, dan pertanyaanmu, lalu langsung dapatkan kode lacak otomatis.'}
              </p>
              <Link
                to={isEn ? '/order-bumper?locale=en' : '/order-bumper'}
                className="btn-primary mt-5 !py-2.5 !text-xs sm:!text-sm"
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
