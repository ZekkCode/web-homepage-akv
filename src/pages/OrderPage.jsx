import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import TurnstileWidget, { isTurnstileClientEnabled } from '../components/TurnstileWidget.jsx'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { useContent, orderWaLink, waLink } from '../data/store.js'
import { orderAdmin } from '../data/site.js'
import { bumperPaymentText, describeBumperOrder, estimateBumperPrice, getBumperPackage } from '../data/bumperPackages.js'
import { BumperPackagePicker, BumperTerms } from '../components/BumperPackagePicker.jsx'
import {
  ORDER_SERVICES,
  getOrderService,
  resolveOrderServiceKey,
} from '../data/orderServices.js'
import { usePageSeo } from '../utils/seo.js'
import {
  VISUAL_STYLE_OPTIONS,
  VISUAL_STYLE_OPTIONS_EN,
  buildBuyerWaOrderMessage,
  buildFullBriefPlainText,
  copyTextReliable,
  createPublicBumperOrder,
  isValidWhatsapp,
} from '../utils/bumperOrders.js'
import { fetchPublicOrderConfig } from '../utils/vouchers.js'
import { validateOrderBriefAntiSpam } from '../utils/orderValidation.js'

const LAST_CREATED_KEY = 'akv-last-order-receipt-v2'
const DRAFT_KEY = 'akv-order-draft-v2'
const IDEM_KEY_STORAGE = 'akv-order-idem-key-v1'

function createIdempotencyKey() {
  try {
    const bytes = new Uint8Array(12)
    window.crypto.getRandomValues(bytes)
    return `akv-${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`
  } catch {
    return `akv-${Date.now().toString(16)}-${Math.floor(Math.random() * 1e6).toString(16)}`
  }
}

function getOrCreateDraftIdempotencyKey() {
  try {
    const existing = window.sessionStorage.getItem(IDEM_KEY_STORAGE)
    if (existing && existing.length >= 12) return existing
    const fresh = createIdempotencyKey()
    window.sessionStorage.setItem(IDEM_KEY_STORAGE, fresh)
    return fresh
  } catch {
    return createIdempotencyKey()
  }
}

function resetDraftIdempotencyKey() {
  const fresh = createIdempotencyKey()
  try {
    window.sessionStorage.setItem(IDEM_KEY_STORAGE, fresh)
  } catch {
    // Ignore storage restriction
  }
  return fresh
}

const inputCls =
  'w-full rounded-xl border-2 border-akv-navy/12 bg-white px-4 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/40 transition-colors focus:border-akv-blue focus:outline-none'

const inputErrorCls =
  'w-full rounded-xl border-2 border-akv-blue bg-akv-pale/40 px-4 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/40 transition-colors focus:border-akv-blue focus:outline-none'

function initialForm(serviceKey = 'bumper') {
  const svc = getOrderService(serviceKey)
  return {
    service_type: svc.key,
    buyer_name: '',
    buyer_whatsapp: '',
    organization: '',
    event_name: '',
    event_date: '',
    deadline_date: '',
    bumper_type: svc.subTypesId[0],
    screen_ratio: svc.formatsId[0],
    custom_screen_ratio: '',
    duration: svc.scopesId[1] || svc.scopesId[0],
    custom_duration: '',
    bumper_package: '',
    addon_express: false,
    addon_voice_over: false,
    agree_terms: false,
    visual_style: VISUAL_STYLE_OPTIONS[0],
    color_palette: '',
    must_include_text: '',
    storyboard_flow: '',
    reference_link: '',
    assets_drive_link: '',
    buyer_questions: '',
    company_website: '', // Honeypot anti-bot
  }
}

function loadDraftForm(preferredServiceKey) {
  const base = initialForm(preferredServiceKey)
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base
    const mergedService = preferredServiceKey || resolveOrderServiceKey(parsed.service_type)
    const svc = getOrderService(mergedService)
    const serviceChanged = parsed.service_type && parsed.service_type !== svc.key
    return {
      ...base,
      ...parsed,
      service_type: svc.key,
      bumper_type: serviceChanged ? svc.subTypesId[0] : parsed.bumper_type || svc.subTypesId[0],
      screen_ratio: serviceChanged ? svc.formatsId[0] : parsed.screen_ratio || svc.formatsId[0],
      duration: serviceChanged ? (svc.scopesId[1] || svc.scopesId[0]) : parsed.duration || svc.scopesId[0],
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
  if (!code) return ''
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
        ? 'Enter your project or event title (at least 2 characters).'
        : 'Isi judul proyek atau nama acara minimal 2 karakter.'
    case 'deadline_date':
      return isEn
        ? 'Target delivery deadline is required so we can check studio availability.'
        : 'Target deadline wajib diisi agar tim AKV bisa mengecek ketersediaan slot.'
    default:
      return String(code)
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

export default function OrderPage({ defaultService = 'bumper', seoMode = 'universal' }) {
  const { pricingPackages } = useContent()
  const locale = useLocale()
  const isEn = locale === 'en'
  const [searchParams] = useSearchParams()
  const queryServiceParam = (searchParams.get('service') || '').trim()
  const initialServiceKey = queryServiceParam
    ? resolveOrderServiceKey(queryServiceParam)
    : resolveOrderServiceKey(defaultService)
  // Nama paket harga dari beranda (?minat=...), ikut masuk ke brief
  const packageInterest = (searchParams.get('minat') || '').trim().slice(0, 80)
  const refInspiration = (searchParams.get('ref') || '').trim().slice(0, 140)
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  const isBumperSeo = seoMode === 'bumper'
  const canonicalPath = isBumperSeo ? '/order-bumper' : '/order'

  usePageSeo({
    title: isBumperSeo
      ? isEn
        ? 'Bumper Design Order Form | AKV - Arah Karya Visual'
        : 'Form Order Jasa Desain Bumper Acara | AKV - Arah Karya Visual'
      : isEn
        ? 'Order Creative Services (6 Services) | AKV - Arah Karya Visual'
        : 'Form Order Semua Layanan Kreatif AKV | AKV - Arah Karya Visual',
    description: isBumperSeo
      ? isEn
        ? 'Submit your event bumper design brief, reference links, storyboard flow, and questions to receive a trackable AKV order code.'
        : 'Isi formulir brief khusus jasa desain bumper acara paket Basic, Medium, dan Premium mulai Rp 50rb, kirim link referensi dan aset Google Drive, serta dapatkan kode lacak order.'
      : isEn
        ? 'Submit one structured brief for AKV event bumpers, video reels, graphic design, logos, documents, or websites and receive an instant tracking code.'
        : 'Isi 1 formulir brief online untuk pesan bumper acara, editing video, desain grafis, logo, dokumen, atau website AKV dan langsung dapat kode lacak order.',
    canonical: isEn ? `${siteUrl}${canonicalPath}?locale=en` : `${siteUrl}${canonicalPath}`,
    alternates: { id: `${siteUrl}${canonicalPath}`, en: `${siteUrl}${canonicalPath}?locale=en` },
    locale,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${siteUrl}${canonicalPath}#webpage`,
      url: `${siteUrl}${canonicalPath}`,
      name: isBumperSeo
        ? isEn
          ? 'Bumper Design Order Form'
          : 'Form Order Jasa Desain Bumper Acara'
        : isEn
          ? 'AKV Universal Order Form'
          : 'Form Order Semua Layanan AKV',
      inLanguage: isEn ? 'en-US' : 'id-ID',
      isPartOf: { '@id': `${siteUrl}/#website` },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: isBumperSeo ? (isEn ? 'Order Bumper' : 'Order Bumper') : isEn ? 'Order Form' : 'Form Order',
            item: `${siteUrl}${canonicalPath}`,
          },
        ],
      },
    },
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const [form, setForm] = useState(() => loadDraftForm(queryServiceParam ? initialServiceKey : defaultService))
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [errorCode, setErrorCode] = useState('')
  const [serverError, setServerError] = useState('')
  const [receipt, setReceipt] = useState(loadSessionReceipt)
  const [copiedKey, setCopiedKey] = useState('')
  const [googleFormUrl, setGoogleFormUrl] = useState('')
  const [orderFormOpen, setOrderFormOpen] = useState(true)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)
  const idempotencyKeyRef = useRef('')

  useEffect(() => {
    idempotencyKeyRef.current = getOrCreateDraftIdempotencyKey()
  }, [])

  useEffect(() => {
    let active = true
    fetchPublicOrderConfig().then((cfg) => {
      if (!active || !cfg) return
      if (cfg.google_form_url) setGoogleFormUrl(cfg.google_form_url)
      if (cfg.order_form_open === false) setOrderFormOpen(false)
    })
    return () => {
      active = false
    }
  }, [])

  const packageRef = useRef(null)
  const termsRef = useRef(null)
  const buyerNameRef = useRef(null)
  const buyerWaRef = useRef(null)
  const eventNameRef = useRef(null)
  const deadlineRef = useRef(null)
  const formStartedAtRef = useRef(Date.now())

  const activeService = getOrderService(form.service_type)
  const isBumper = activeService.key === 'bumper'
  // Harga paket yang dipilih dari beranda, supaya form tidak menampilkan harga layanan satuan
  const packageList = isEn ? t('en', 'pricing.items') : pricingPackages
  const chosenPackage =
    packageInterest && Array.isArray(packageList)
      ? packageList.find((p) => p.name === packageInterest)
      : null
  const priceEstimate = isBumper ? estimateBumperPrice(form, isEn) : ''

  // Link siap kirim per paket: /order-bumper?paket=medium
  const packageParam = (searchParams.get('paket') || '').trim().toLowerCase()
  useEffect(() => {
    if (!getBumperPackage(packageParam)) return
    setForm((prev) => ({ ...prev, bumper_package: packageParam }))
  }, [packageParam])

  // Sinkronkan ?service=... bila buyer navigasi antar layanan
  useEffect(() => {
    if (!queryServiceParam) return
    const targetKey = resolveOrderServiceKey(queryServiceParam)
    setForm((prev) => {
      if (prev.service_type === targetKey) return prev
      const svc = getOrderService(targetKey)
      return {
        ...prev,
        service_type: svc.key,
        bumper_type: svc.subTypesId[0],
        screen_ratio: svc.formatsId[0],
        custom_screen_ratio: '',
        duration: svc.scopesId[1] || svc.scopesId[0],
        custom_duration: '',
      }
    })
  }, [queryServiceParam])

  // Pre-fill referensi karya bila buyer datang dari kartu portofolio (?ref=...)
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

  useEffect(() => {
    const note = packageInterest
      ? `${isEn ? 'Package of interest' : 'Paket yang diminati'}: ${packageInterest}`
      : ''
    setForm((prev) => {
      // Catatan paket dari kunjungan sebelumnya dibuang supaya tidak menempel ke pesanan lain
      const lines = prev.buyer_questions.split('\n')
      const rest = lines.filter((line) => !/^(Paket yang diminati|Package of interest): /.test(line))
      if (!note && rest.length === lines.length) return prev
      return { ...prev, buyer_questions: [note, rest.join('\n').trim()].filter(Boolean).join('\n') }
    })
  }, [packageInterest, isEn])

  // Auto-save draft ke sessionStorage
  useEffect(() => {
    if (receipt?.order) return
    saveDraftForm(form)
  }, [form, receipt])

  const createdOrder = receipt?.order || null
  const submittedBrief = receipt?.brief || null
  const orderSource = receipt?.source || 'supabase'
  const createdService = createdOrder ? getOrderService(createdOrder.service_type) : activeService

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

  const handleSelectService = (serviceKey) => {
    const svc = getOrderService(serviceKey)
    setForm((prev) => ({
      ...prev,
      service_type: svc.key,
      bumper_type: svc.subTypesId[0],
      screen_ratio: svc.formatsId[0],
      custom_screen_ratio: '',
      duration: svc.scopesId[1] || svc.scopesId[0],
      custom_duration: '',
    }))
    if (errorCode) setErrorCode('')
    if (serverError) setServerError('')
  }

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
    idempotencyKeyRef.current = resetDraftIdempotencyKey()
    setForm(initialForm(activeService.key))
    setFieldErrors({})
    setErrorCode('')
    setServerError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!orderFormOpen) {
      setServerError(
        isEn
          ? 'Online order intake is temporarily paused due to high queue volume. Please reach us directly on WhatsApp.'
          : 'Antrean form order sedang penuh sementara. Silakan hubungi admin AKV langsung lewat WhatsApp.'
      )
      return
    }
    const errs = {}
    if (isBumper && !getBumperPackage(form.bumper_package)) errs.bumper_package = 'bumper_package'
    if (isBumper && !form.agree_terms) errs.agree_terms = 'agree_terms'
    if (form.buyer_name.trim().length < 2) errs.buyer_name = 'buyer_name'
    if (!isValidWhatsapp(form.buyer_whatsapp)) errs.buyer_whatsapp = 'buyer_whatsapp'
    if (form.event_name.trim().length < 2) errs.event_name = 'event_name'
    if (!form.deadline_date.trim()) errs.deadline_date = 'deadline_date'

    // Validasi anti-asal (nama, nomor WA palsu, judul acak, deadline, URL tidak valid)
    const antiSpam = validateOrderBriefAntiSpam({
      buyer_name: form.buyer_name,
      buyer_whatsapp: form.buyer_whatsapp,
      event_name: form.event_name,
      deadline_date: form.deadline_date,
      reference_link: form.reference_link,
      assets_drive_link: form.assets_drive_link,
    })
    if (!antiSpam.ok && antiSpam.field && !errs[antiSpam.field]) {
      errs[antiSpam.field] = antiSpam.error
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setErrorCode('validation')
      setServerError(!antiSpam.ok && !errs.buyer_name && !errs.buyer_whatsapp && !errs.event_name && !errs.deadline_date ? antiSpam.error : '')
      const firstRef = errs.bumper_package
        ? packageRef
        : errs.buyer_name
        ? buyerNameRef
        : errs.buyer_whatsapp
          ? buyerWaRef
          : errs.event_name
            ? eventNameRef
            : errs.agree_terms && !errs.deadline_date
              ? termsRef
              : deadlineRef
      firstRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstRef.current?.focus()
      return
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setServerError(
        isEn
          ? 'Please complete the Cloudflare security verification before submitting.'
          : 'Selesaikan verifikasi keamanan Cloudflare terlebih dahulu sebelum mengirim.'
      )
      return
    }

    setSubmitting(true)
    setErrorCode('')
    setServerError('')
    try {
      const mergedRatio =
        isCustomRatio && form.custom_screen_ratio.trim()
          ? `Custom (${form.custom_screen_ratio.trim()})`
          : form.screen_ratio
      const mergedDuration =
        isCustomDuration && form.custom_duration.trim()
          ? `Custom (${form.custom_duration.trim()})`
          : form.duration

      const briefSnapshot = {
        ...form,
        service_type: activeService.key,
        bumper_type: isBumper ? describeBumperOrder(form) : form.bumper_type,
        price_estimate: priceEstimate,
        payment_text: isBumper ? bumperPaymentText(form.bumper_package, isEn) : '',
        screen_ratio: mergedRatio,
        duration: mergedDuration,
        _started_at: formStartedAtRef.current,
        idempotency_key: idempotencyKeyRef.current || getOrCreateDraftIdempotencyKey(),
        turnstile_token: turnstileToken,
      }
      const res = await createPublicBumperOrder(briefSnapshot)
      if (!res.ok || !res.order) {
        if (res.field) {
          setFieldErrors((prev) => ({ ...prev, [res.field]: res.error || res.field }))
        }
        setTurnstileResetKey((k) => k + 1)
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
      idempotencyKeyRef.current = resetDraftIdempotencyKey()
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
    idempotencyKeyRef.current = resetDraftIdempotencyKey()
    setForm(initialForm(activeService.key))
    formStartedAtRef.current = Date.now()
    setTurnstileToken('')
    setTurnstileResetKey((k) => k + 1)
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
      <header className="sticky top-0 z-40 border-b border-akv-navy/8 bg-white">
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
          /* Success view with Order Code, Service Summary, Copy & Safe WA Confirmation */
          <div className="mx-auto max-w-2xl">
            <div className="rounded-2xl bg-white p-7 sm:p-9">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-akv-light px-3 py-1 text-xs font-extrabold text-akv-royal">
                  <Icon name={createdService.icon} size={13} />
                  {isEn ? createdService.labelEn : createdService.labelId}
                </span>
                <span className="text-xs font-bold text-akv-navy/60">
                  {isEn ? 'Brief Received' : 'Brief Order Berhasil Dicatat'}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-akv-navy sm:text-3xl">
                {isEn ? 'Save Your Order Code Below' : 'Simpan Kode Orderan Kamu'}
              </h1>
              <p className="mt-2.5 text-base leading-relaxed text-akv-navy/75">
                {isEn
                  ? 'Use this code anytime on the Track Order page to monitor all 6 production milestones, finish estimates, invoice status, and team notes.'
                  : 'Gunakan kode ini kapan saja di halaman Lacak Order untuk memantau 6 tahap pengerjaan, estimasi selesai, status invoice, dan catatan dari tim AKV.'}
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
                    ? 'Send the prefilled confirmation message on WhatsApp below so our team can confirm your final quote, slot availability, and payment details.'
                    : 'Klik tombol WhatsApp di bawah untuk mengirim kode order ke admin AKV agar kami langsung kirim estimasi final, kepastian slot, dan info pembayaran.'}
              </div>

              {/* Compact Brief Summary */}
              <div className="mt-5 grid gap-3 rounded-2xl bg-akv-pale p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Service' : 'Kategori Layanan'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-royal">
                    {isEn ? createdService.labelEn : createdService.labelId}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Project / Event' : 'Proyek / Acara'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.event_name}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Selected Package' : 'Jenis / Paket'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.bumper_type}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">{isEn ? 'Deadline & Stage' : 'Deadline & Status'}</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-akv-navy">
                    {createdOrder.deadline_date || '-'} · {isEn ? 'Stage 1/6' : 'Tahap 1/6'}
                  </p>
                </div>
                {submittedBrief?.price_estimate && (
                  <div className="sm:col-span-2">
                    <p className="text-xs font-bold text-akv-navy/60">
                      {isEn ? 'Estimate (final price confirmed on WhatsApp)' : 'Estimasi (harga final dikonfirmasi di WhatsApp)'}
                    </p>
                    <p className="mt-0.5 font-extrabold tabular-nums text-akv-navy">{submittedBrief.price_estimate}</p>
                  </div>
                )}
              </div>

              {/* Next Actions */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={(createdService.key === 'bumper' ? orderWaLink : waLink)(
                    buildBuyerWaOrderMessage(createdOrder, trackingAbsoluteUrl, submittedBrief, isEn)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex-1 justify-center text-center !py-3 !text-sm"
                >
                  <Icon name="whatsapp" size={17} />
                  {createdService.key === 'bumper'
                    ? isEn
                      ? `Send Order to ${orderAdmin.name || 'AKV'} on WA`
                      : `Kirim Order ke WA ${orderAdmin.name || 'AKV'}`
                    : isEn
                      ? 'Send Brief & Confirm on WA'
                      : 'Kirim Brief & Konfirmasi via WA'}
                </a>
                <Link
                  to={trackingPath}
                  data-testid="goto-tracker-btn"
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
                  {isEn ? 'Submit another order brief' : 'Buat pesanan layanan lainnya'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Universal 6-Service Order Form */
          <div className="mx-auto max-w-3xl">
            <div>
              <p className="eyebrow mb-3">
                {isBumperSeo
                  ? isEn
                    ? 'Event Motion Brief · Instant Tracking Code'
                    : 'Brief Bumper Acara · Kode Lacak Otomatis'
                  : isEn
                    ? 'All 6 AKV Services · Instant Tracking Code'
                    : 'Semua 6 Layanan AKV · Kode Lacak Otomatis'}
              </p>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-5xl">
                {isBumperSeo
                  ? isEn
                    ? 'Event & Brand Bumper Order Form'
                    : 'Formulir Brief Order Desain Bumper'
                  : isEn
                    ? 'Order AKV Creative Services'
                    : 'Formulir Order Semua Layanan AKV'}
              </h1>
              <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-akv-navy/80">
                {isEn
                  ? isBumperSeo && isBumper
                    ? `Choose a package, fill in the brief, then send it to ${orderAdmin.name || 'AKV'} on WhatsApp. The final price and payment are confirmed there.`
                    : 'Pick your service below and fill in 4 required fields (*) to get an instant AKV order code. Final quote and 50% DP are confirmed transparently on WhatsApp.'
                  : isBumperSeo && isBumper
                    ? `Pilih paket, isi brief, lalu kirim ke WhatsApp ${orderAdmin.name || 'AKV'}. Harga final dan pembayaran dikonfirmasi di sana.`
                    : 'Pilih kategori layanan di bawah dan lengkapi 4 kolom wajib (*) untuk langsung mendapat Kode Orderan AKV. Estimasi final dan DP 50% dikonfirmasi transparan lewat WhatsApp.'}
              </p>

              {packageInterest && (
                <div
                  data-testid="order-package-interest"
                  className="mt-5 rounded-2xl bg-akv-light px-4 py-3 text-sm text-akv-navy"
                >
                  <p>
                    <span className="font-extrabold text-akv-royal">
                      {isEn ? 'Package you chose: ' : 'Paket pilihanmu: '}
                    </span>
                    <span className="font-semibold">{packageInterest}</span>
                    {chosenPackage?.price && (
                      <span className="font-extrabold">{`, ${chosenPackage.price}`}</span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-akv-navy/75">
                    {isEn
                      ? 'Now pick the main thing you need. The package stays attached to your order.'
                      : 'Sekarang pilih kebutuhan utamamu. Paketnya tetap ikut tercatat di pesanan.'}
                  </p>
                </div>
              )}

              {/* 6-Service Interactive Selector (disembunyikan di halaman khusus bumper) */}
              {!(isBumperSeo && isBumper) && (
              <div className="mt-6">
                <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-akv-navy/60">
                  {isEn ? '1. Choose Service Category' : '1. Pilih Kategori Layanan'}
                </p>
                <div
                  role="group"
                  aria-label={isEn ? 'Choose AKV service category' : 'Pilih kategori layanan AKV'}
                  className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                >
                  {ORDER_SERVICES.map((svc) => {
                    const selected = activeService.key === svc.key
                    return (
                      <button
                        key={svc.key}
                        type="button"
                        data-testid={`order-service-${svc.key}`}
                        aria-pressed={selected}
                        onClick={() => handleSelectService(svc.key)}
                        className={`flex items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition-all duration-150 ${
                          selected
                            ? 'border-akv-blue bg-akv-blue text-white shadow-card'
                            : 'border-akv-navy/10 bg-white text-akv-navy hover:border-akv-blue/45 hover:bg-akv-pale/60'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            selected ? 'bg-white/15 text-white' : 'bg-akv-light text-akv-blue'
                          }`}
                        >
                          <Icon name={svc.icon} size={16} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-extrabold leading-snug sm:text-[13px]">
                            {isEn ? svc.shortEn : svc.shortId}
                          </span>
                          <span
                            className={`mt-0.5 block text-[11px] font-bold ${
                              selected ? 'text-akv-light' : 'text-akv-royal'
                            }`}
                          >
                            {isEn ? svc.priceEn : svc.priceId}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
              )}

              {/* Transparent Buying Info Strip (NO Price Calculator) */}
              <dl
                data-testid="order-service-summary"
                className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-akv-navy/10 bg-white p-5 sm:grid-cols-4"
              >
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Starting Rate' : 'Kisaran Awal'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-royal">
                    {chosenPackage?.price || (isEn ? activeService.priceEn : activeService.priceId)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Payment Flow' : 'Pembayaran'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-navy">
                    {isBumper
                      ? bumperPaymentText(form.bumper_package, isEn)
                      : isEn
                        ? 'Quoted via WA (50% DP)'
                        : 'Konfirmasi WA (DP 50%)'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Turnaround' : 'Estimasi Selesai'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-navy">
                    {isEn ? activeService.turnaroundEn : activeService.turnaroundId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Output & Revisions' : 'Output & Revisi'}
                  </dt>
                  <dd className="mt-1 text-sm font-extrabold text-akv-navy">
                    {isEn ? activeService.outputEn : activeService.outputId}
                  </dd>
                </div>
              </dl>

              {!orderFormOpen && (
                <div
                  role="alert"
                  className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border-2 border-akv-blue/30 bg-akv-light/80 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-extrabold text-akv-navy">
                      {isEn ? 'Order Form Queue Temporarily Paused' : 'Antrean Form Order Sedang Penuh Sementara'}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-akv-navy/80">
                      {isEn
                        ? 'Our studio is handling peak capacity right now. Message us directly on WhatsApp to check the next available slot.'
                        : 'Antrean produksi studio sedang padat sementara. Chat admin AKV langsung lewat WhatsApp untuk cek jadwal slot terdekat.'}
                    </p>
                  </div>
                  <a
                    href={waLink(
                      isEn
                        ? 'Hi AKV! I want to check the next available production slot.'
                        : 'Halo AKV! Saya mau cek slot antrean produksi terdekat ya kak.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary shrink-0 justify-center !py-2.5 !text-xs"
                  >
                    <Icon name="whatsapp" size={15} />
                    {isEn ? 'Chat on WhatsApp' : 'Tanya Slot via WA'}
                  </a>
                </div>
              )}

              {refInspiration && (
                <div className="mt-4 rounded-2xl bg-akv-light px-4 py-3 text-sm text-akv-navy">
                  <span className="font-extrabold text-akv-royal">
                    {isEn ? 'Selected portfolio reference: ' : 'Referensi karya pilihanmu: '}
                  </span>
                  <span className="font-semibold">{refInspiration}</span>
                </div>
              )}

              {googleFormUrl && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-akv-navy/10 bg-white px-4 py-3 text-xs text-akv-navy/80">
                  <span>
                    {isEn
                      ? 'Prefer filling out via Google Forms? Your submission still syncs into AKV tracking.'
                      : 'Lebih nyaman mengisi lewat Google Form? Isianmu tetap otomatis tersinkron ke sistem lacak AKV.'}
                  </span>
                  <a
                    href={googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold text-akv-blue hover:underline"
                  >
                    <Icon name="externalLink" size={13} />
                    {isEn ? 'Open Google Form' : 'Buka Google Form'}
                  </a>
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
              {/* Kolom jebakan anti-bot (honeypot) */}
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

              {activeService.key === 'dokumen' && (
                <p className="rounded-2xl bg-akv-light px-5 py-4 text-sm leading-relaxed text-akv-navy">
                  {isEn
                    ? 'Need a CV, cover letter, or LinkedIn profile? Order it at '
                    : 'Butuh CV, surat lamaran, atau profil LinkedIn? Pesan di '}
                  <a
                    href="https://karier.arahin.biz.id"
                    target="_blank"
                    rel="noopener"
                    className="font-extrabold text-akv-royal underline underline-offset-2 hover:text-akv-blue"
                  >
                    Arahin Karier
                  </a>
                  .
                </p>
              )}

              {isBumper && (
                <BumperPackagePicker
                  form={form}
                  onChange={patch}
                  isEn={isEn}
                  error={Boolean(fieldErrors.bumper_package)}
                  firstInputRef={packageRef}
                />
              )}

              {/* BLOK 1: IDENTITAS BUYER & INFO PROYEK */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="mb-6">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn ? 'Buyer & Project Details' : 'Identitas Pemesan & Info Proyek'}
                  </h2>
                  <p className="mt-1 text-sm text-akv-navy/70">
                    {isEn
                      ? 'Used for quick WhatsApp quote confirmation and production slot scheduling.'
                      : 'Dipakai untuk konfirmasi estimasi di WhatsApp dan penjadwalan slot produksi.'}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={isEn ? 'Your Name / PIC' : 'Nama Pemesan / PIC'}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.buyer_name, isEn)}
                    example={isEn ? 'Example: Raka Pratama' : 'Contoh: Raka Pratama'}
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
                        ? 'Example: 0881081772005 (masked automatically on public tracker)'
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
                    label={isEn ? 'Organization / Company / Brand (Optional)' : 'Instansi / Brand / Kampus (Opsional)'}
                    example={
                      isEn
                        ? 'Example: PT Smelting / Udayana University / Personal'
                        : 'Contoh: PT Smelting Gresik / Univ. Udayana / Pribadi'
                    }
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.organization}
                      onChange={(e) => patch('organization', e.target.value)}
                      placeholder={isEn ? 'e.g. Organization, SME, or Personal' : 'Contoh: Nama perusahaan, kampus, UMKM, atau pribadi'}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? activeService.projectTitleLabelEn : activeService.projectTitleLabelId}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.event_name, isEn)}
                    example={isEn ? activeService.projectTitlePlaceholderEn : activeService.projectTitlePlaceholderId}
                  >
                    <input
                      ref={eventNameRef}
                      type="text"
                      required
                      className={fieldErrors.event_name ? inputErrorCls : inputCls}
                      value={form.event_name}
                      onChange={(e) => patch('event_name', e.target.value)}
                      placeholder={isEn ? activeService.projectTitlePlaceholderEn : activeService.projectTitlePlaceholderId}
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Event / Launch Date (Optional)' : 'Tanggal Acara / Peluncuran (Opsional)'}
                    example={
                      isEn
                        ? 'Leave blank if there is no fixed launch date'
                        : 'Boleh dikosongkan jika tidak terikat tanggal acara khusus'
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
                    label={isEn ? 'Target Delivery Deadline' : 'Target Deadline Proyek Jadi'}
                    required
                    errorMsg={getFieldErrorText(fieldErrors.deadline_date, isEn)}
                    example={
                      isEn
                        ? 'Example: 17 Dec 2026, 18:00 WIB (ideally 2 days before launch)'
                        : 'Contoh: 17 Desember 2026 jam 18.00 WIB'
                    }
                  >
                    <input
                      ref={deadlineRef}
                      type="text"
                      required
                      className={fieldErrors.deadline_date ? inputErrorCls : inputCls}
                      value={form.deadline_date}
                      onChange={(e) => patch('deadline_date', e.target.value)}
                      placeholder={isEn ? 'e.g. 17 Dec 2026' : 'Contoh: 17 Desember 2026'}
                    />
                  </FormField>
                </div>
              </section>

              {/* BLOK 2: SPESIFIKASI TEKNIS LAYANAN */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="mb-6">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn
                      ? `Technical Specs · ${activeService.shortEn}`
                      : `Spesifikasi Teknis · ${activeService.shortId}`}
                  </h2>
                  <p className="mt-1 text-sm text-akv-navy/70">
                    {isEn
                      ? 'Choose the package type, format, scope, and visual style that best fit your brief.'
                      : 'Pilih jenis paket, format output, lingkup pekerjaan, dan nuansa visual yang diinginkan.'}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={isEn ? activeService.subTypeLabelEn : activeService.subTypeLabelId}
                  >
                    <select
                      className={inputCls}
                      value={form.bumper_type}
                      onChange={(e) => patch('bumper_type', e.target.value)}
                    >
                      {activeService.subTypesId.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? activeService.subTypesEn[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    label={isEn ? activeService.formatLabelEn : activeService.formatLabelId}
                  >
                    <select
                      className={inputCls}
                      value={form.screen_ratio}
                      onChange={(e) => patch('screen_ratio', e.target.value)}
                    >
                      {activeService.formatsId.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? activeService.formatsEn[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  {isCustomRatio && (
                    <div className="sm:col-span-2">
                      <FormField
                        label={isEn ? 'Custom Size / Output Details' : 'Detail Ukuran / Format Custom'}
                        example={
                          isEn
                            ? 'Example: 3840x1080 px ultrawide LED, 4m x 2m print banner, or Next.js + Supabase'
                            : 'Contoh: 3840x1080 px LED panggung, spanduk 4m x 2m, atau kebutuhan teknis khusus'
                        }
                      >
                        <input
                          type="text"
                          className={inputCls}
                          value={form.custom_screen_ratio}
                          onChange={(e) => patch('custom_screen_ratio', e.target.value)}
                          placeholder={isEn ? 'Specify exact dimensions or format...' : 'Tulis ukuran piksel / cm / format spesifik...'}
                        />
                      </FormField>
                    </div>
                  )}

                  <FormField
                    label={isEn ? activeService.scopeLabelEn : activeService.scopeLabelId}
                  >
                    <select
                      className={inputCls}
                      value={form.duration}
                      onChange={(e) => patch('duration', e.target.value)}
                    >
                      {activeService.scopesId.map((opt, idx) => (
                        <option key={opt} value={opt}>
                          {isEn ? activeService.scopesEn[idx] || opt : opt}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    label={isEn ? 'Visual Style / Mood' : 'Gaya & Nuansa Visual'}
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
                        label={isEn ? 'Custom Scope / Duration Notes' : 'Detail Lingkup / Durasi Custom'}
                      >
                        <input
                          type="text"
                          className={inputCls}
                          value={form.custom_duration}
                          onChange={(e) => patch('custom_duration', e.target.value)}
                          placeholder={isEn ? 'e.g. 45 seconds + countdown or 15 pages...' : 'Contoh: 45 detik + countdown atau 15 halaman...'}
                        />
                      </FormField>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <FormField
                      label={isEn ? 'Dominant Color Palette (Optional)' : 'Palet Warna Utama (Opsional)'}
                      example={
                        isEn
                          ? 'Example: Navy (#0D1B3D), electric blue (#0B5CFF), crisp white'
                          : 'Contoh: Biru navy (#0D1B3D), biru cerah (#0B5CFF), aksen putih bersih'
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

              {/* BLOK 3: DETAIL BRIEF, REFERENSI, ASET DRIVE & PERTANYAAN BUYER */}
              <section className="rounded-2xl bg-white p-6 sm:p-8">
                <div className="mb-6">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn
                      ? 'Content Brief, References, Drive Assets & Questions'
                      : 'Detail Konten, Referensi, Aset Drive & Pertanyaan'}
                  </h2>
                  <p className="mt-1 text-sm text-akv-navy/70">
                    {isEn
                      ? 'Optional right now: attach sample links, brief flow, Drive asset folders, and questions (can also follow on WhatsApp).'
                      : 'Bagian ini fleksibel: kirim teks wajib, referensi, folder aset logo/bahan, dan pertanyaanmu (boleh menyusul di WA).'}
                  </p>
                </div>

                <div className="space-y-4">
                  <FormField
                    label={isEn ? 'Mandatory Text / Key Content' : 'Teks / Konten Wajib Dimuat'}
                  >
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={form.must_include_text}
                      onChange={(e) => patch('must_include_text', e.target.value)}
                      placeholder={
                        isEn
                          ? activeService.mustIncludePlaceholderEn
                          : activeService.mustIncludePlaceholderId
                      }
                    />
                  </FormField>

                  <FormField
                    label={isEn ? activeService.briefFlowLabelEn : activeService.briefFlowLabelId}
                  >
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={form.storyboard_flow}
                      onChange={(e) => patch('storyboard_flow', e.target.value)}
                      placeholder={
                        isEn
                          ? activeService.briefFlowPlaceholderEn
                          : activeService.briefFlowPlaceholderId
                      }
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Reference Links (YouTube, Behance, Dribbble, IG, or Drive)' : 'Link Referensi Gaya (YouTube, Pinterest, IG, Web, atau Drive)'}
                    example={
                      isEn
                        ? 'You can enter multiple links separated by new lines'
                        : 'Boleh lebih dari 1 link dipisah baris baru'
                    }
                  >
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={form.reference_link}
                      onChange={(e) => patch('reference_link', e.target.value)}
                      placeholder="https://..."
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Google Drive Assets Folder Link (Logos, Drafts, Photos, Audio)' : 'Link Folder Google Drive Aset (Logo, Foto, Draf Teks, Audio)'}
                    example={
                      isEn
                        ? 'Set sharing to "Anyone with the link" so our team can download right away'
                        : 'Ubah akses ke "Siapa saja yang memiliki link" agar tim langsung bisa mengunduh'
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

              {isBumper && (
                <BumperTerms
                  checked={form.agree_terms}
                  onChange={(value) => patch('agree_terms', value)}
                  isEn={isEn}
                  error={Boolean(fieldErrors.agree_terms)}
                  inputRef={termsRef}
                />
              )}

              {alertMessage && (
                <div
                  role="alert"
                  className="rounded-2xl border-2 border-akv-royal/30 bg-akv-light/70 px-4 py-3 text-sm font-bold text-akv-navy"
                >
                  {alertMessage}
                </div>
              )}

              {isTurnstileClientEnabled() && (
                <div className="rounded-2xl bg-white p-5">
                  <p className="mb-2 text-xs font-extrabold text-akv-navy/75">
                    {isEn ? 'Security Verification' : 'Verifikasi Keamanan'}
                  </p>
                  <TurnstileWidget
                    resetKey={turnstileResetKey}
                    onToken={setTurnstileToken}
                    onExpire={() => setTurnstileToken('')}
                  />
                </div>
              )}

              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-white p-6 sm:flex-row sm:items-center">
                <div className="text-center sm:text-left">
                  <p className="text-sm font-extrabold text-akv-navy">
                    {priceEstimate
                      ? isEn
                        ? 'Estimated total'
                        : 'Estimasi total'
                      : isEn
                        ? 'Instant Order Code & Live Tracking'
                        : 'Otomatis Dapat Kode Orderan & Link Lacak'}
                  </p>
                  {priceEstimate && (
                    <p data-testid="bumper-estimate" aria-live="polite" className="text-xl font-extrabold tabular-nums text-akv-blue">
                      {priceEstimate}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-akv-navy/65">
                    {isEn
                      ? 'No payment is charged here. Final quote and payment are confirmed on WhatsApp.'
                      : 'Belum ada pembayaran di form ini. Harga final dan pembayaran dikonfirmasi di WhatsApp.'}
                  </p>
                </div>
                <button
                  type="submit"
                  data-testid="submit-order-btn"
                  disabled={submitting || !orderFormOpen}
                  className="btn-primary w-full shrink-0 justify-center !px-7 !py-3.5 !text-sm disabled:opacity-60 sm:w-auto"
                >
                  <Icon name={activeService.icon} size={17} />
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
