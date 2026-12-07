import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { useLocale, setLocale } from '../data/i18n.js'
import { useContent, waLink } from '../data/store.js'
import { usePageSeo } from '../utils/seo.js'
import {
  BUMPER_TYPE_OPTIONS,
  BUMPER_TYPE_OPTIONS_EN,
  DURATION_OPTIONS,
  DURATION_OPTIONS_EN,
  SCREEN_RATIO_OPTIONS,
  SCREEN_RATIO_OPTIONS_EN,
  VISUAL_STYLE_OPTIONS,
  VISUAL_STYLE_OPTIONS_EN,
  buildBuyerWaOrderMessage,
  buildFullBriefPlainText,
  copyTextReliable,
  createPublicBumperOrder,
  isValidWhatsapp,
} from '../utils/bumperOrders.js'

const LAST_CREATED_KEY = 'akv-last-bumper-order'
const DRAFT_KEY = 'akv-bumper-draft-v1'

const inputCls =
  'w-full rounded-xl border-2 border-akv-navy/12 bg-white px-4 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/40 transition-colors focus:border-akv-blue focus:outline-none'

const inputErrorCls =
  'w-full rounded-xl border-2 border-akv-blue bg-akv-pale/40 px-4 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/40 transition-colors focus:border-akv-blue focus:outline-none'

function initialForm() {
  return {
    buyer_name: '',
    buyer_whatsapp: '',
    organization: '',
    event_name: '',
    event_date: '',
    deadline_date: '',
    bumper_type: BUMPER_TYPE_OPTIONS[0],
    screen_ratio: SCREEN_RATIO_OPTIONS[0],
    custom_screen_ratio: '',
    duration: DURATION_OPTIONS[1],
    custom_duration: '',
    visual_style: VISUAL_STYLE_OPTIONS[0],
    color_palette: '',
    must_include_text: '',
    storyboard_flow: '',
    reference_link: '',
    assets_drive_link: '',
    buyer_questions: '',
    company_website: '', // Honeypot anti-bot (tersembunyi dari pengguna asli)
  }
}

function loadDraftForm() {
  const base = initialForm()
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base
    return {
      ...base,
      ...parsed,
      company_website: '',
    }
  } catch {
    return base
  }
}

function saveDraftForm(form) {
  try {
    const { company_website: _hp, ...safe } = form
    const hasContent = [
      safe.buyer_name,
      safe.buyer_whatsapp,
      safe.organization,
      safe.event_name,
      safe.event_date,
      safe.deadline_date,
      safe.custom_screen_ratio,
      safe.custom_duration,
      safe.color_palette,
      safe.must_include_text,
      safe.storyboard_flow,
      safe.reference_link,
      safe.assets_drive_link,
      safe.buyer_questions,
    ].some((v) => String(v || '').trim().length > 0)
    if (hasContent) {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(safe))
    } else {
      window.sessionStorage.removeItem(DRAFT_KEY)
    }
  } catch {
    // Abaikan jika sessionStorage dibatasi
  }
}

function clearDraftForm() {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    // Abaikan jika sessionStorage dibatasi
  }
}

function loadSessionReceipt() {
  try {
    const raw = window.sessionStorage.getItem(LAST_CREATED_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.order?.order_code ? parsed : null
  } catch {
    return null
  }
}

function saveSessionReceipt(receipt) {
  try {
    if (!receipt) window.sessionStorage.removeItem(LAST_CREATED_KEY)
    else window.sessionStorage.setItem(LAST_CREATED_KEY, JSON.stringify(receipt))
  } catch {
    // Abaikan jika sessionStorage dibatasi
  }
}

function getFieldErrorText(code, isEn) {
  switch (code) {
    case 'buyer_name':
      return isEn
        ? 'Enter your name (at least 2 characters).'
        : 'Isi nama pemesan minimal 2 karakter.'
    case 'buyer_whatsapp':
      return isEn
        ? 'Enter a valid WhatsApp number (9-15 digits, e.g. 081234567890).'
        : 'Masukkan nomor WhatsApp aktif (9-15 digit, contoh 081234567890).'
    case 'event_name':
      return isEn
        ? 'Enter your event or project name (at least 2 characters).'
        : 'Isi nama acara atau judul proyek minimal 2 karakter.'
    case 'deadline_date':
      return isEn
        ? 'Target delivery deadline is required so we can check studio availability.'
        : 'Target deadline bumper jadi wajib diisi agar kami cek ketersediaan slot.'
    default:
      return ''
  }
}

function FormField({ label, required = false, example, errorMsg, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-akv-navy/80">
        <span>{label}</span>
        {required && <span className="text-akv-blue">*</span>}
      </span>
      {children}
      {errorMsg ? (
        <span role="alert" className="mt-1.5 block text-[11px] font-bold leading-snug text-akv-blue">
          {errorMsg}
        </span>
      ) : (
        example && (
          <span className="mt-1.5 block text-[11px] leading-snug text-akv-navy/55">
            {example}
          </span>
        )
      )}
    </label>
  )
}

export default function OrderBumperPage() {
  useContent() // Re-render bila nomor WA admin diperbarui
  const locale = useLocale()
  const isEn = locale === 'en'
  const [searchParams] = useSearchParams()
  const refInspiration = (searchParams.get('ref') || '').trim().slice(0, 140)
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://akv.zakariamp.id').replace(/\/$/, '')

  usePageSeo({
    title: isEn
      ? 'Bumper Design Order Form | AKV - Arah Karya Visual'
      : 'Form Order Jasa Desain Bumper Acara | AKV - Arah Karya Visual',
    description: isEn
      ? 'Submit your event bumper design brief, reference links, storyboard flow, and questions to receive a trackable AKV order code.'
      : 'Isi formulir brief khusus jasa desain bumper acara mulai Rp 30rb, kirim link referensi dan aset Google Drive, serta dapatkan kode lacak order.',
    canonical: isEn ? `${siteUrl}/order-bumper?locale=en` : `${siteUrl}/order-bumper`,
    alternates: { id: `${siteUrl}/order-bumper`, en: `${siteUrl}/order-bumper?locale=en` },
    locale,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${siteUrl}/order-bumper#webpage`,
      url: `${siteUrl}/order-bumper`,
      name: isEn ? 'Bumper Design Order Form' : 'Form Order Jasa Desain Bumper Acara',
      inLanguage: isEn ? 'en-US' : 'id-ID',
      isPartOf: { '@id': `${siteUrl}/#website` },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: isEn ? 'Order Bumper' : 'Order Bumper', item: `${siteUrl}/order-bumper` },
        ],
      },
    },
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const [form, setForm] = useState(loadDraftForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [errorCode, setErrorCode] = useState('')
  const [serverError, setServerError] = useState('')
  const [receipt, setReceipt] = useState(loadSessionReceipt)
  const [copiedKey, setCopiedKey] = useState('')

  const buyerNameRef = useRef(null)
  const buyerWaRef = useRef(null)
  const eventNameRef = useRef(null)
  const deadlineRef = useRef(null)
  const formStartedAtRef = useRef(Date.now())

  // Jika buyer datang dari kartu portofolio (?ref=...), siapkan inspirasi di catatan bila masih kosong
  useEffect(() => {
    if (!refInspiration) return
    setForm((prev) => {
      if (prev.buyer_questions.includes(refInspiration)) return prev
      const prefix = isEn
        ? `Style reference from AKV portfolio: ${refInspiration}`
        : `Referensi gaya dari portofolio AKV: ${refInspiration}`
      return {
        ...prev,
        buyer_questions: prev.buyer_questions.trim()
          ? `${prefix}\n${prev.buyer_questions}`
          : prefix,
      }
    })
  }, [refInspiration, isEn])

  // Simpan draft otomatis ke sessionStorage agar buyer di HP tidak kehilangan isian saat pindah ke Google Drive
  useEffect(() => {
    if (receipt?.order) return
    saveDraftForm(form)
  }, [form, receipt])

  const createdOrder = receipt?.order || null
  const submittedBrief = receipt?.brief || null
  const orderSource = receipt?.source || 'supabase'

  const hasDraftData = [
    form.buyer_name,
    form.buyer_whatsapp,
    form.organization,
    form.event_name,
    form.deadline_date,
    form.must_include_text,
    form.storyboard_flow,
    form.reference_link,
    form.assets_drive_link,
    form.buyer_questions,
  ].some((v) => String(v || '').trim().length > 0)

  const isCustomRatio = /custom/i.test(form.screen_ratio)
  const isCustomDuration = /custom/i.test(form.duration)

  const patch = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errorCode) setErrorCode('')
    if (serverError) setServerError('')
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleResetDraft = () => {
    clearDraftForm()
    setForm(initialForm())
    setFieldErrors({})
    setErrorCode('')
    setServerError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.buyer_name.trim().length < 2) errs.buyer_name = 'buyer_name'
    if (!isValidWhatsapp(form.buyer_whatsapp)) errs.buyer_whatsapp = 'buyer_whatsapp'
    if (form.event_name.trim().length < 2) errs.event_name = 'event_name'
    if (!form.deadline_date.trim()) errs.deadline_date = 'deadline_date'

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setErrorCode('validation')
      setServerError('')
      const firstRef = errs.buyer_name
        ? buyerNameRef
        : errs.buyer_whatsapp
          ? buyerWaRef
          : errs.event_name
            ? eventNameRef
            : deadlineRef
      firstRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstRef.current?.focus()
      return
    }

    setSubmitting(true)
    setErrorCode('')
    setServerError('')
    try {
      const mergedRatio =
        isCustomRatio && form.custom_screen_ratio.trim()
          ? `Custom LED (${form.custom_screen_ratio.trim()})`
          : form.screen_ratio
      const mergedDuration =
        isCustomDuration && form.custom_duration.trim()
          ? `Custom (${form.custom_duration.trim()})`
          : form.duration

      const briefSnapshot = {
        ...form,
        screen_ratio: mergedRatio,
        duration: mergedDuration,
        _started_at: formStartedAtRef.current,
      }
      const res = await createPublicBumperOrder(briefSnapshot)
      if (!res.ok || !res.order) {
        throw new Error(
          res.error || (isEn ? 'Unable to submit brief right now.' : 'Gagal menyimpan formulir brief.')
        )
      }
      const nextReceipt = {
        order: res.order,
        brief: briefSnapshot,
        source: res.source || 'supabase',
      }
      setReceipt(nextReceipt)
      saveSessionReceipt(nextReceipt)
      clearDraftForm()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setServerError(
        err?.message || (isEn ? 'Submission failed. Please try again.' : 'Pengiriman gagal. Coba ulangi.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  const trackingPath = createdOrder
    ? `/lacak-order/${encodeURIComponent(createdOrder.order_code)}${isEn ? '?locale=en' : ''}`
    : '/lacak-order'
  const trackingAbsoluteUrl = createdOrder
    ? `${window.location.origin}/lacak-order/${encodeURIComponent(createdOrder.order_code)}`
    : ''

  const handleCopy = async (key, text) => {
    if (!text) return
    const ok = await copyTextReliable(text)
    if (ok) {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(''), 2200)
    } else {
      window.prompt(
        isEn ? 'Copy manually (Ctrl+C / long press):' : 'Salin manual teks di bawah ini:',
        text
      )
    }
  }

  const handleNewOrder = () => {
    setReceipt(null)
    saveSessionReceipt(null)
    clearDraftForm()
    setForm(initialForm())
    formStartedAtRef.current = Date.now()
    setFieldErrors({})
    setErrorCode('')
    setServerError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const alertMessage =
    serverError ||
    (errorCode === 'validation'
      ? isEn
        ? 'Please review the highlighted fields before submitting.'
        : 'Mohon lengkapi kolom wajib yang ditandai di atas sebelum mengirim.'
      : '')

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
              to={isEn ? '/lacak-order?locale=en' : '/lacak-order'}
              className="inline-flex min-h-[42px] items-center rounded-full bg-akv-light px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'Track Order' : 'Lacak Order'}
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

      <main className="container-akv py-10 sm:py-14">
        {createdOrder ? (
          /* Success view with Order Code, Copy Code/Link/Brief & Safe WA Confirmation */
          <div className="mx-auto max-w-2xl">
            <div className="rounded-2xl bg-white p-7 sm:p-9">
              <p className="text-sm font-bold text-akv-royal">
                {isEn ? 'Bumper Brief Received' : 'Brief Order Bumper Berhasil Dicatat'}
              </p>

              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-akv-navy sm:text-3xl">
                {isEn ? 'Save Your Order Code Below' : 'Simpan Kode Orderan Kamu'}
              </h1>
              <p className="mt-2.5 text-base leading-relaxed text-akv-navy/75">
                {isEn
                  ? 'Use this code anytime on the Track Order page to monitor all 6 production milestones, finish estimates, and team notes.'
                  : 'Gunakan kode ini kapan saja di halaman Lacak Order untuk memantau 6 tahap pengerjaan, estimasi selesai, dan catatan dari tim AKV.'}
              </p>

              {/* Big Order Code Box */}
              <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-akv-pale p-5">
                <div>
                  <p className="text-sm font-semibold text-akv-navy/65">
                    {isEn ? 'Your Order Code' : 'Kode Orderan AKV'}
                  </p>
                  <p
                    data-testid="created-order-code"
                    className="mt-1 whitespace-nowrap text-2xl font-extrabold tabular-nums tracking-wider text-akv-blue sm:text-3xl"
                  >
                    {createdOrder.order_code}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('code', createdOrder.order_code)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-akv-blue px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-akv-blue-dark"
                  >
                    <Icon name={copiedKey === 'code' ? 'check' : 'file'} size={15} />
                    {copiedKey === 'code'
                      ? isEn
                        ? 'Code Copied'
                        : 'Kode Disalin'
                      : isEn
                        ? 'Copy Code'
                        : 'Salin Kode'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('link', trackingAbsoluteUrl)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal"
                  >
                    <Icon name={copiedKey === 'link' ? 'check' : 'externalLink'} size={14} />
                    {copiedKey === 'link'
                      ? isEn
                        ? 'Link Copied'
                        : 'Link Disalin'
                      : isEn
                        ? 'Copy Link'
                        : 'Salin Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'brief',
                        buildFullBriefPlainText(createdOrder, trackingAbsoluteUrl, submittedBrief, isEn)
                      )
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal"
                  >
                    <Icon name={copiedKey === 'brief' ? 'check' : 'list'} size={14} />
                    {copiedKey === 'brief'
                      ? isEn
                        ? 'Brief Copied'
                        : 'Brief Disalin'
                      : isEn
                        ? 'Copy Full Brief'
                        : 'Salin Brief'}
                  </button>
                </div>
              </div>

              {/* Next Step Instruction */}
              <div className="mt-4 rounded-2xl bg-akv-light px-4 py-3.5 text-sm leading-relaxed text-akv-navy">
                <span className="font-extrabold text-akv-royal">
                  {orderSource === 'local'
                    ? isEn
                      ? 'Important step: '
                      : 'Langkah penting: '
                    : isEn
                      ? 'Next step: '
                      : 'Langkah lanjut ke antrean: '}
                </span>
                {orderSource === 'local'
                  ? isEn
                    ? 'Tap the WhatsApp button below so your complete brief, references, and Drive asset link go straight to the AKV team.'
                    : 'Klik tombol WhatsApp di bawah ini agar seluruh detail brief, link referensi, dan folder Drive aset langsung masuk ke chat admin AKV.'
                  : isEn
                    ? 'Send the prefilled confirmation message on WhatsApp below so our team can confirm your final quote, slot availability, and 50% DP details.'
                    : 'Klik tombol WhatsApp di bawah untuk mengirim kode order ke admin AKV agar kami langsung kirim estimasi final, kepastian slot, dan info DP 50%.'}
              </div>

              {/* Compact Brief Summary */}
              <div className="mt-5 grid gap-3 rounded-2xl bg-akv-pale p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Event / Project' : 'Acara / Proyek'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.event_name}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Bumper Type' : 'Jenis Bumper'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.bumper_type}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Deadline' : 'Target Deadline'}</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-akv-navy">{createdOrder.deadline_date || '-'}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Current Stage' : 'Status Awal'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-royal">
                    {isEn ? '1/6 · Brief Received' : '1/6 · Brief Diterima'}
                  </p>
                </div>
              </div>

              {/* Next Actions */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={waLink(buildBuyerWaOrderMessage(createdOrder, trackingAbsoluteUrl, submittedBrief, isEn))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex-1 justify-center text-center !py-3 !text-sm"
                >
                  <Icon name="whatsapp" size={17} />
                  {isEn ? 'Send Brief & DP on WA' : 'Kirim Brief & DP via WA'}
                </a>
                <Link
                  to={trackingPath}
                  className="btn-secondary flex-1 justify-center !py-3 !text-sm"
                >
                  <Icon name="clock" size={16} />
                  {isEn ? 'View Order Progress' : 'Lihat Alur & Lacak Order'}
                </Link>
              </div>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={handleNewOrder}
                  className="text-xs font-bold text-akv-navy/65 hover:text-akv-blue hover:underline"
                >
                  {isEn ? 'Submit another bumper order' : 'Buat pesanan bumper lainnya'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Full 1-Page Structured 3-Card Form with Pre-Form Buying Clarity & Draft Autosave */
          <div className="mx-auto max-w-3xl">
            <div>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-5xl">
                {isEn ? 'Event & Brand Bumper Order Form' : 'Formulir Brief Order Desain Bumper'}
              </h1>
              <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-akv-navy/80">
                {isEn
                  ? 'Fill in your bumper brief below to get an instant AKV order code. Only 4 fields marked with * are required; references and Google Drive links can follow on WhatsApp.'
                  : 'Lengkapi brief di bawah ini untuk langsung mendapat Kode Orderan AKV. Hanya 4 kolom bertanda * yang wajib diisi; link referensi dan folder Drive boleh menyusul via WhatsApp.'}
              </p>

              {/* Transparent Buying Info Strip */}
              <dl className="mt-6 grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-4">
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Starting Rate' : 'Kisaran Harga'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-royal">
                    {isEn ? 'Promo from IDR 30k' : 'Promo mulai Rp 30rb'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Payment Flow' : 'Pembayaran'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-navy">
                    {isEn ? 'No charge here (50% DP)' : 'Gratis di form (DP 50%)'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Turnaround' : 'Estimasi Selesai'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-navy">
                    {isEn ? '1-3 business days' : '1-3 hari kerja'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Revisions' : 'Revisi & Output'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-navy">
                    {isEn ? '2-3x · MP4 1080p/4K' : '2-3x · MP4 1080p/4K'}
                  </dd>
                </div>
              </dl>

              {refInspiration && (
                <div className="mt-4 rounded-2xl bg-akv-light px-4 py-3 text-sm text-akv-navy">
                  <span className="font-extrabold text-akv-royal">
                    {isEn ? 'Selected portfolio reference: ' : 'Referensi karya pilihanmu: '}
                  </span>
                  <span className="font-semibold">{refInspiration}</span>
                </div>
              )}

              {hasDraftData && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-akv-navy/65">
                  <span>
                    {isEn
                      ? 'Draft auto-saved in this browser tab so your progress stays safe if you switch apps.'
                      : 'Draft tersimpan otomatis di tab ini agar aman saat kamu pindah ke Google Drive.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="font-bold text-akv-royal hover:text-akv-blue hover:underline"
                  >
                    {isEn ? 'Clear draft' : 'Kosongkan draft'}
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-6" noValidate>
              {/* Kolom jebakan anti-bot (honeypot): selalu kosong bagi pengguna asli */}
              <div aria-hidden="true" className="sr-only">
                <label htmlFor="company-website-hp">Company Website</label>
                <input
                  id="company-website-hp"
                  name="company_website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.company_website}
                  onChange={(e) => patch('company_website', e.target.value)}
                />
              </div>

              {/* BLOK 1: IDENTITAS BUYER & INFO ACARA */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="mb-6">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn ? 'Buyer & Event Details' : 'Identitas Pemesan & Info Acara'}
                  </h2>
                  <p className="mt-1 text-sm text-akv-navy/70">
                    {isEn
                      ? 'Used for quick WhatsApp coordination and timeline scheduling.'
                      : 'Dipakai untuk konfirmasi estimasi di WhatsApp dan penjadwalan slot produksi.'}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={isEn ? 'Your Name / PIC' : 'Nama Pemesan / PIC'}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.buyer_name, isEn)}
                    example={isEn ? 'Example: Raka Pratama (Event Committee)' : 'Contoh: Raka Pratama (Sie Acara BEM)'}
                  >
                    <input
                      ref={buyerNameRef}
                      type="text"
                      required
                      className={fieldErrors.buyer_name ? inputErrorCls : inputCls}
                      value={form.buyer_name}
                      onChange={(e) => patch('buyer_name', e.target.value)}
                      placeholder={isEn ? 'e.g. Raka Pratama' : 'Contoh: Raka Pratama'}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Active WhatsApp Number' : 'Nomor WhatsApp Aktif'}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.buyer_whatsapp, isEn)}
                    example={
                      isEn
                        ? 'Example: 0881081772005 (automatically masked on public tracker)'
                        : 'Contoh: 0881081772005 (disamarkan otomatis di halaman lacak publik)'
                    }
                  >
                    <input
                      ref={buyerWaRef}
                      type="tel"
                      inputMode="tel"
                      required
                      className={fieldErrors.buyer_whatsapp ? inputErrorCls : inputCls}
                      value={form.buyer_whatsapp}
                      onChange={(e) => patch('buyer_whatsapp', e.target.value)}
                      placeholder={isEn ? 'e.g. 081234567890' : 'Contoh: 081234567890'}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Organization / Company / Brand' : 'Instansi / Organisasi / Brand'}
                    example={
                      isEn
                        ? 'Example: PT Smelting / Udayana University / Student Union'
                        : 'Contoh: PT Smelting Gresik / FK Univ. Udayana / Himpunan Mahasiswa'
                    }
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.organization}
                      onChange={(e) => patch('organization', e.target.value)}
                      placeholder={isEn ? 'e.g. Faculty of Medicine, Udayana' : 'Contoh: Fakultas Kedokteran Univ. Udayana'}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Event or Bumper Title' : 'Nama Acara / Judul Proyek'}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.event_name, isEn)}
                    example={
                      isEn
                        ? 'Example: BIOSYNC 2026 National Seminar / Annual Gathering'
                        : 'Contoh: Seminar Nasional BIOSYNC 2026 / Gathering Tahunan'
                    }
                  >
                    <input
                      ref={eventNameRef}
                      type="text"
                      required
                      className={fieldErrors.event_name ? inputErrorCls : inputCls}
                      value={form.event_name}
                      onChange={(e) => patch('event_name', e.target.value)}
                      placeholder={isEn ? 'e.g. BIOSYNC 2026 National Seminar' : 'Contoh: Seminar Nasional BIOSYNC 2026'}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Event Date (Optional)' : 'Tanggal Pelaksanaan Acara (Opsional)'}
                    example={
                      isEn
                        ? 'Example: 20 Dec 2026 (leave blank for non-event content)'
                        : 'Contoh: 20 Desember 2026 (boleh dikosongkan jika konten non-event)'
                    }
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.event_date}
                      onChange={(e) => patch('event_date', e.target.value)}
                      placeholder={isEn ? 'e.g. 20 Dec 2026' : 'Contoh: 20 Desember 2026'}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Target Delivery Deadline' : 'Target Deadline Bumper Jadi'}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.deadline_date, isEn)}
                    example={
                      isEn
                        ? 'Example: 17 Dec 2026, 18:00 WIB (at least 2 days before event)'
                        : 'Contoh: 17 Desember 2026 jam 18.00 WIB (minimal H-2 sebelum acara)'
                    }
                  >
                    <input
                      ref={deadlineRef}
                      type="text"
                      required
                      className={fieldErrors.deadline_date ? inputErrorCls : inputCls}
                      value={form.deadline_date}
                      onChange={(e) => patch('deadline_date', e.target.value)}
                      placeholder={isEn ? 'e.g. 17 Dec 2026 (D-3)' : 'Contoh: 17 Desember 2026 (H-3 acara)'}
                    />
                  </FormField>
                </div>
              </section>

              {/* BLOK 2: SPESIFIKASI TEKNIS BUMPER */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="mb-6">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn ? 'Technical Bumper Specs' : 'Spesifikasi Teknis Bumper'}
                  </h2>
                  <p className="mt-1 text-sm text-akv-navy/70">
                    {isEn
                      ? 'Ensure resolution, aspect ratio, duration, and mood fit your venue screen.'
                      : 'Pastikan jenis, rasio layar, durasi, dan gaya sesuai layar LED/proyektor acaramu.'}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={isEn ? 'Bumper Type' : 'Jenis Bumper Yang Dibutuhkan'}
                    example={
                      isEn
                        ? 'Example: Stage Opening Bumper or Looping Holding Screen'
                        : 'Contoh: Opening Bumper untuk pembukaan panggung atau Holding Screen Loop'
                    }
                  >
                    <select
                      className={inputCls}
                      value={form.bumper_type}
                      onChange={(e) => patch('bumper_type', e.target.value)}
                    >
                      {BUMPER_TYPE_OPTIONS.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? BUMPER_TYPE_OPTIONS_EN[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    label={isEn ? 'Screen Ratio & Output' : 'Rasio & Media Layar Tayang'}
                    example={
                      isEn
                        ? 'Example: 16:9 Full HD for LED stage, or 9:16 for Reels/TikTok'
                        : 'Contoh: 16:9 Full HD untuk LED panggung, atau 9:16 untuk Reels/TikTok'
                    }
                  >
                    <select
                      className={inputCls}
                      value={form.screen_ratio}
                      onChange={(e) => patch('screen_ratio', e.target.value)}
                    >
                      {SCREEN_RATIO_OPTIONS.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? SCREEN_RATIO_OPTIONS_EN[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  {isCustomRatio && (
                    <div className="sm:col-span-2">
                      <FormField
                        label={isEn ? 'Custom LED / Pixel Resolution' : 'Ukuran LED / Resolusi Piksel Custom'}
                        example={
                          isEn
                            ? 'Example: 3840x1080 px (ultrawide stage) or 6m x 3m videotron'
                            : 'Contoh: 3840x1080 px (panggung ultrawide) atau videotron 6m x 3m'
                        }
                      >
                        <input
                          type="text"
                          className={inputCls}
                          value={form.custom_screen_ratio}
                          onChange={(e) => patch('custom_screen_ratio', e.target.value)}
                          placeholder={isEn ? 'e.g. 3840x1080 px / 6m x 3m LED' : 'Contoh: 3840x1080 px / LED 6m x 3m'}
                        />
                      </FormField>
                    </div>
                  )}

                  <FormField
                    label={isEn ? 'Estimated Duration' : 'Perkiraan Durasi Video'}
                    example={
                      isEn
                        ? 'Example: 15-30s works best for opening bumpers or holding loops'
                        : 'Contoh: 15-30 detik ideal untuk opening bumper atau holding screen berulang'
                    }
                  >
                    <select
                      className={inputCls}
                      value={form.duration}
                      onChange={(e) => patch('duration', e.target.value)}
                    >
                      {DURATION_OPTIONS.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? DURATION_OPTIONS_EN[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    label={isEn ? 'Visual Style / Mood' : 'Gaya & Nuansa Visual'}
                    example={
                      isEn
                        ? 'Example: Corporate Modern, Formal Academic, Energetic, or Cultural'
                        : 'Contoh: Korporat Elegan, Akademik Formal, Enerjik, atau Budaya'
                    }
                  >
                    <select
                      className={inputCls}
                      value={form.visual_style}
                      onChange={(e) => patch('visual_style', e.target.value)}
                    >
                      {VISUAL_STYLE_OPTIONS.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? VISUAL_STYLE_OPTIONS_EN[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  {isCustomDuration && (
                    <div className="sm:col-span-2">
                      <FormField
                        label={isEn ? 'Target Custom Duration' : 'Detail Durasi Custom yang Diinginkan'}
                        example={isEn ? 'Example: 45 seconds with 10-second countdown at the end' : 'Contoh: 45 detik dengan countdown 10 detik di akhir'}
                      >
                        <input
                          type="text"
                          className={inputCls}
                          value={form.custom_duration}
                          onChange={(e) => patch('custom_duration', e.target.value)}
                          placeholder={isEn ? 'e.g. 45 seconds + 10s countdown' : 'Contoh: 45 detik + countdown 10 detik'}
                        />
                      </FormField>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <FormField
                      label={isEn ? 'Dominant Color Palette' : 'Palet Warna Utama'}
                      example={
                        isEn
                          ? 'Example: Navy (#0D1B3D), electric blue (#0B5CFF), white accents matching event poster'
                          : 'Contoh: Biru navy (#0D1B3D), biru elektrik (#0B5CFF), aksen putih dan biru muda sesuai poster acara'
                      }
                    >
                      <input
                        type="text"
                        className={inputCls}
                        value={form.color_palette}
                        onChange={(e) => patch('color_palette', e.target.value)}
                        placeholder={
                          isEn
                            ? 'e.g. Deep navy, bright blue, and crisp white'
                            : 'Contoh: Dominan biru navy, biru cerah, dan aksen putih bersih'
                        }
                      />
                    </FormField>
                  </div>
                </div>
              </section>

              {/* BLOK 3: REFERENSI, ALUR ADEGAN, ASET DRIVE & PERTANYAAN BUYER */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="mb-6">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn
                      ? 'References, Bumper Flow, Drive Assets & Buyer Questions'
                      : 'Referensi, Alur Bumper, Aset Drive & Pertanyaan Buyer'}
                  </h2>
                  <p className="mt-1 text-sm text-akv-navy/70">
                    {isEn
                      ? 'Optional right now: attach sample links, scene flow, asset folders, and any question for our team.'
                      : 'Bagian ini fleksibel: kirim link referensi, alur adegan, folder aset logo, dan pertanyaanmu (boleh menyusul di WA jika belum siap).'}
                  </p>
                </div>

                <div className="space-y-4">
                  <FormField
                    label={isEn ? 'Mandatory On-Screen Text' : 'Teks Wajib Muncul di Layar Bumper'}
                    example={
                      isEn
                        ? 'Example: Title "BIOSYNC 2026" | Subtitle "National Seminar" | Date "14 Dec 2026, Bali"'
                        : 'Contoh: Judul "BIOSYNC 2026" | Subjudul "National Medical Seminar" | Tanggal "14 Des 2026, Bali" | Tagline "Innovating Future Care"'
                    }
                  >
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={form.must_include_text}
                      onChange={(e) => patch('must_include_text', e.target.value)}
                      placeholder={
                        isEn
                          ? 'Event title, theme/subtitle, date, venue, and organizer names...'
                          : 'Contoh: Judul acara, tema/subjudul, tanggal, lokasi, dan daftar instansi penyelenggara...'
                      }
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Bumper Scene Flow / Storyboard Reference' : 'Alur / Urutan Adegan Bumper (Storyboard Singkat)'}
                    example={
                      isEn
                        ? 'Example: 0-3s logos appear -> 3-8s event theme -> 8-12s bold main title + tagline -> 12-15s smooth transition to standby'
                        : 'Contoh: Detik 0-3 logo kampus & sponsor muncul -> Detik 3-8 teks tema acara -> Detik 8-12 judul utama besar + tagline -> Detik 12-15 transisi halus ke layar standby'
                    }
                  >
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={form.storyboard_flow}
                      onChange={(e) => patch('storyboard_flow', e.target.value)}
                      placeholder={
                        isEn
                          ? 'e.g. 0-3s: Organizer logos -> 3-8s: Theme & speakers -> 8-12s: 3-2-1 countdown...'
                          : 'Contoh: 0-3 dtk: Logo instansi muncul -> 3-8 dtk: Judul acara & tema -> 8-12 dtk: Countdown 3-2-1 atau tulisan Selamat Datang...'
                      }
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Reference Video / Content Links' : 'Link Referensi Video / Konten (YouTube, TikTok, IG, atau Drive)'}
                    example={
                      isEn
                        ? 'Example: https://youtu.be/xxxx (you can enter multiple links on separate lines)'
                        : 'Contoh: https://youtu.be/xxxx atau https://www.tiktok.com/@akun/video/... (boleh lebih dari 1 link dipisah baris)'
                    }
                  >
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={form.reference_link}
                      onChange={(e) => patch('reference_link', e.target.value)}
                      placeholder={
                        isEn
                          ? 'https://youtu.be/... (one link per line if multiple)'
                          : 'Contoh: https://youtu.be/... (tulis 1 link per baris jika lebih dari satu)'
                      }
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Google Drive Assets Folder Link (Logos, Sponsors, Audio)' : 'Link Folder Google Drive Aset (Logo PNG/SVG, Sponsor, Musik/BGM)'}
                    example={
                      isEn
                        ? 'Example: https://drive.google.com/drive/folders/... (set sharing to "Anyone with the link")'
                        : 'Contoh: https://drive.google.com/drive/folders/1AbCdEf... (ubah akses ke "Siapa saja yang memiliki link" agar tim langsung bisa unduh)'
                    }
                  >
                    <input
                      type="url"
                      className={inputCls}
                      value={form.assets_drive_link}
                      onChange={(e) => patch('assets_drive_link', e.target.value)}
                      placeholder="https://drive.google.com/drive/folders/..."
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Buyer Questions & Special Notes' : 'Pertanyaan Buyer & Catatan Khusus untuk Tim AKV'}
                    example={
                      isEn
                        ? 'Example: Can we also get a silent loop version for our standby screen? Does 20s qualify for the 30K promo?'
                        : 'Contoh: Apakah bisa sekalian dibuatkan versi tanpa suara untuk layar tunggu? Apakah durasi 20 detik masuk harga promo mulai 30K?'
                    }
                  >
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={form.buyer_questions}
                      onChange={(e) => patch('buyer_questions', e.target.value)}
                      placeholder={
                        isEn
                          ? 'Write your questions here (our team reply will also appear on the Track Order page)...'
                          : 'Tulis pertanyaanmu di sini (jawaban admin juga akan tampil di halaman Lacak Order)...'
                      }
                    />
                  </FormField>
                </div>
              </section>

              {alertMessage && (
                <div
                  role="alert"
                  className="rounded-2xl border-2 border-akv-royal/30 bg-akv-light/70 px-4 py-3 text-sm font-bold text-akv-navy"
                >
                  {alertMessage}
                </div>
              )}

              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-white p-6 sm:flex-row sm:items-center">
                <div className="text-center sm:text-left">
                  <p className="text-sm font-extrabold text-akv-navy">
                    {isEn ? 'Instant Order Code & Live Tracking' : 'Otomatis Dapat Kode Orderan & Link Lacak'}
                  </p>
                  <p className="mt-0.5 text-xs text-akv-navy/65">
                    {isEn
                      ? 'No payment is charged here. Final quote & DP confirmation happen via WhatsApp.'
                      : 'Belum ada pembayaran di form ini. Estimasi final & konfirmasi DP dilanjutkan via WhatsApp.'}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full shrink-0 justify-center !px-7 !py-3.5 !text-sm disabled:opacity-60 sm:w-auto"
                >
                  <Icon name="film" size={17} />
                  {submitting
                    ? isEn
                      ? 'Creating Order Code...'
                      : 'Membuat Kode Order...'
                    : isEn
                      ? 'Submit Brief & Get Order Code'
                      : 'Kirim Brief & Ambil Kode Order'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
