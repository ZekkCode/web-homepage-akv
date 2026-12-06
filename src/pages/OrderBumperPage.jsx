import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { useLocale, setLocale } from '../data/i18n.js'
import { useContent, waLink } from '../data/store.js'
import { usePageSeo } from '../utils/seo.js'
import {
  BUMPER_TYPE_OPTIONS,
  DURATION_OPTIONS,
  SCREEN_RATIO_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  buildBuyerWaOrderMessage,
  copyTextReliable,
  createPublicBumperOrder,
  isValidWhatsapp,
} from '../utils/bumperOrders.js'

const LAST_CREATED_KEY = 'akv-last-bumper-order'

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
    duration: DURATION_OPTIONS[1],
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

  const [form, setForm] = useState(initialForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(loadSessionReceipt)
  const [copiedKey, setCopiedKey] = useState('')

  const buyerNameRef = useRef(null)
  const buyerWaRef = useRef(null)
  const eventNameRef = useRef(null)
  const deadlineRef = useRef(null)
  const formStartedAtRef = useRef(Date.now())

  const createdOrder = receipt?.order || null
  const submittedBrief = receipt?.brief || null
  const orderSource = receipt?.source || 'supabase'

  const patch = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (error) setError('')
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.buyer_name.trim().length < 2) {
      errs.buyer_name = isEn
        ? 'Enter your name (at least 2 characters).'
        : 'Isi nama pemesan minimal 2 karakter.'
    }
    if (!isValidWhatsapp(form.buyer_whatsapp)) {
      errs.buyer_whatsapp = isEn
        ? 'Enter a valid WhatsApp number (9-15 digits, e.g. 081234567890).'
        : 'Masukkan nomor WhatsApp aktif (9-15 digit, contoh 081234567890).'
    }
    if (form.event_name.trim().length < 2) {
      errs.event_name = isEn
        ? 'Enter your event or project name (at least 2 characters).'
        : 'Isi nama acara atau judul proyek minimal 2 karakter.'
    }
    if (!form.deadline_date.trim()) {
      errs.deadline_date = isEn
        ? 'Target delivery deadline is required so we can check studio availability.'
        : 'Target deadline bumper jadi wajib diisi agar kami cek ketersediaan slot.'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setError(
        isEn
          ? 'Please review the highlighted fields before submitting.'
          : 'Mohon lengkapi kolom wajib yang ditandai di atas sebelum mengirim.'
      )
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
    setError('')
    try {
      const briefSnapshot = { ...form, _started_at: formStartedAtRef.current }
      const res = await createPublicBumperOrder(briefSnapshot)
      if (!res.ok || !res.order) {
        throw new Error(res.error || (isEn ? 'Unable to submit brief right now.' : 'Gagal menyimpan formulir brief.'))
      }
      const nextReceipt = {
        order: res.order,
        brief: briefSnapshot,
        source: res.source || 'supabase',
      }
      setReceipt(nextReceipt)
      saveSessionReceipt(nextReceipt)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err?.message || (isEn ? 'Submission failed. Please try again.' : 'Pengiriman gagal. Coba ulangi.'))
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
    setForm(initialForm())
    formStartedAtRef.current = Date.now()
    setFieldErrors({})
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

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
              to={isEn ? '/lacak-order?locale=en' : '/lacak-order'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-akv-blue/25 bg-akv-light/70 px-3.5 py-1.5 text-xs font-extrabold text-akv-blue transition-colors hover:border-akv-blue hover:bg-akv-blue hover:text-white sm:px-4 sm:text-sm"
            >
              <Icon name="clock" size={15} />
              <span>{isEn ? 'Track Order' : 'Lacak Order'}</span>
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
        {createdOrder ? (
          /* Success view with Order Code, Copy Code/Link & Complete WA Brief Confirmation */
          <div className="mx-auto max-w-2xl">
            <div className="rounded-3xl border border-akv-blue/20 bg-white p-6 shadow-card sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-akv-blue/10 px-3.5 py-1.5 text-xs font-extrabold text-akv-blue">
                <Icon name="check" size={14} />
                <span>{isEn ? 'Bumper Brief Received' : 'Brief Order Bumper Berhasil Dicatat'}</span>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-akv-navy sm:text-3xl">
                {isEn ? 'Save Your Order Code Below' : 'Simpan Kode Orderan Kamu'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-akv-navy/70">
                {isEn
                  ? 'Use this code anytime on the Track Order page to monitor all 6 production milestones and team notes.'
                  : 'Gunakan kode ini kapan saja di halaman Lacak Order untuk memantau 6 tahap pengerjaan, estimasi selesai, dan catatan dari tim AKV.'}
              </p>

              {/* Big Order Code Box */}
              <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-akv-blue/25 bg-akv-pale/80 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-akv-navy/60">
                    {isEn ? 'Your Order Code' : 'Kode Orderan AKV'}
                  </p>
                  <p
                    data-testid="created-order-code"
                    className="mt-1 font-mono text-2xl font-extrabold tracking-wider text-akv-blue sm:text-3xl"
                  >
                    {createdOrder.order_code}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('code', createdOrder.order_code)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 border-akv-blue bg-white px-4 py-2 text-xs font-extrabold text-akv-blue transition-colors hover:bg-akv-blue hover:text-white"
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
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 border-akv-navy/15 bg-white px-3.5 py-2 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue"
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
                </div>
              </div>

              {orderSource === 'local' && (
                <div className="mt-4 rounded-2xl border border-akv-blue/25 bg-akv-light/55 px-4 py-3 text-xs leading-relaxed text-akv-navy/85">
                  <span className="font-extrabold text-akv-blue">
                    {isEn ? 'Important step: ' : 'Langkah penting: '}
                  </span>
                  {isEn
                    ? 'Tap the WhatsApp button below so your complete brief, references, and Drive asset link are sent straight to the AKV team.'
                    : 'Klik tombol WhatsApp di bawah ini agar seluruh detail brief, link referensi, dan folder Drive aset langsung masuk ke chat admin AKV.'}
                </div>
              )}

              {/* Compact Brief Summary */}
              <div className="mt-5 grid gap-3 rounded-2xl border border-akv-navy/10 bg-akv-pale/40 p-4 text-xs sm:grid-cols-2 sm:text-sm">
                <div>
                  <p className="font-bold text-akv-navy/55">{isEn ? 'Event / Project' : 'Acara / Proyek'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.event_name}</p>
                </div>
                <div>
                  <p className="font-bold text-akv-navy/55">{isEn ? 'Bumper Type' : 'Jenis Bumper'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.bumper_type}</p>
                </div>
                <div>
                  <p className="font-bold text-akv-navy/55">{isEn ? 'Deadline' : 'Target Deadline'}</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-akv-navy">{createdOrder.deadline_date || '-'}</p>
                </div>
                <div>
                  <p className="font-bold text-akv-navy/55">{isEn ? 'Current Stage' : 'Status Awal'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-blue">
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
                  className="btn-primary flex-1 justify-center !py-3 !text-sm"
                >
                  <Icon name="whatsapp" size={17} />
                  {isEn ? 'Send Brief & Confirm DP on WA' : 'Kirim Brief & Konfirmasi DP via WA'}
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
                  className="text-xs font-bold text-akv-navy/60 hover:text-akv-blue hover:underline"
                >
                  {isEn ? 'Submit another bumper order' : 'Buat pesanan bumper lainnya'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Full 1-Page Structured 3-Card Form with Bilingual Concrete Examples */
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <p className="eyebrow mb-3">
                {isEn ? 'Bumper Design Brief · Promo From 30K' : 'Form Khusus Bumper Design · Mulai 30K'}
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight text-akv-navy sm:text-4xl">
                {isEn ? 'Event & Brand Bumper Order Form' : 'Formulir Brief Order Desain Bumper'}
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-akv-navy/70 sm:text-base">
                {isEn
                  ? 'Fill in the brief below with your references, scene flow, Drive assets, and questions. You will instantly get a unique Order Code to track every production step.'
                  : 'Lengkapi brief di bawah ini lengkap dengan referensi, alur adegan, link aset Drive, dan pertanyaanmu. Setelah kirim, kamu langsung mendapat Kode Orderan untuk memantau progres pengerjaan.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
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
              <section className="rounded-3xl border border-akv-navy/10 bg-white p-5 shadow-soft sm:p-7">
                <div className="mb-5 flex items-center gap-3 border-b border-akv-navy/10 pb-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-akv-blue text-sm font-extrabold tabular-nums text-white">
                    01
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-akv-navy sm:text-lg">
                      {isEn ? 'Buyer & Event Details' : 'Identitas Pemesan & Info Acara'}
                    </h2>
                    <p className="text-xs text-akv-navy/60">
                      {isEn
                        ? 'Used for quick WhatsApp coordination and timeline scheduling.'
                        : 'Dipakai untuk konfirmasi estimasi di WhatsApp dan penjadwalan slot produksi.'}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={isEn ? 'Your Name / PIC' : 'Nama Pemesan / PIC'}
                    required
                    errorMsg={fieldErrors.buyer_name}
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
                    errorMsg={fieldErrors.buyer_whatsapp}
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
                    errorMsg={fieldErrors.event_name}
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
                    errorMsg={fieldErrors.deadline_date}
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
              <section className="rounded-3xl border border-akv-navy/10 bg-white p-5 shadow-soft sm:p-7">
                <div className="mb-5 flex items-center gap-3 border-b border-akv-navy/10 pb-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-akv-blue text-sm font-extrabold tabular-nums text-white">
                    02
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-akv-navy sm:text-lg">
                      {isEn ? 'Technical Bumper Specs' : 'Spesifikasi Teknis Bumper'}
                    </h2>
                    <p className="text-xs text-akv-navy/60">
                      {isEn
                        ? 'Ensure resolution, aspect ratio, duration, and mood fit your venue screen.'
                        : 'Pastikan jenis, rasio layar, durasi, dan gaya sesuai layar LED/proyektor acaramu.'}
                    </p>
                  </div>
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
                      {BUMPER_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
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
                      {SCREEN_RATIO_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </FormField>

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
                      {DURATION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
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
                      {VISUAL_STYLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </FormField>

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
              <section className="rounded-3xl border border-akv-navy/10 bg-white p-5 shadow-soft sm:p-7">
                <div className="mb-5 flex items-center gap-3 border-b border-akv-navy/10 pb-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-akv-blue text-sm font-extrabold tabular-nums text-white">
                    03
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-akv-navy sm:text-lg">
                      {isEn
                        ? 'References, Bumper Flow, Drive Assets & Buyer Questions'
                        : 'Referensi, Alur Bumper, Aset Drive & Pertanyaan Buyer'}
                    </h2>
                    <p className="text-xs text-akv-navy/60">
                      {isEn
                        ? 'Attach sample links, scene flow, asset folders, and any question you want our team to answer.'
                        : 'Kirim link video referensi, urutan adegan bumper, folder aset logo, dan pertanyaan yang ingin ditanyakan ke tim AKV.'}
                    </p>
                  </div>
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

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border-2 border-akv-royal/30 bg-akv-light/70 px-4 py-3 text-sm font-bold text-akv-navy"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-akv-blue/20 bg-white p-5 shadow-soft sm:flex-row sm:p-6">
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
