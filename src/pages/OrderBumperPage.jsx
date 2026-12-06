import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { useLocale, setLocale } from '../data/i18n.js'
import { waLink } from '../data/store.js'
import { usePageSeo } from '../utils/seo.js'
import {
  BUMPER_TYPE_OPTIONS,
  DURATION_OPTIONS,
  SCREEN_RATIO_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  buildBuyerWaOrderMessage,
  createPublicBumperOrder,
} from '../utils/bumperOrders.js'

const inputCls =
  'w-full rounded-xl border-2 border-akv-navy/12 bg-white px-4 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/40 transition-colors focus:border-akv-blue focus:outline-none'

function FormField({ label, required = false, example, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-akv-navy/80">
        <span>{label}</span>
        {required && <span className="text-akv-blue">*</span>}
      </span>
      {children}
      {example && (
        <span className="mt-1.5 block text-[11px] leading-snug text-akv-navy/55">
          {example}
        </span>
      )}
    </label>
  )
}

export default function OrderBumperPage() {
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

  const [form, setForm] = useState({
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
  })

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdOrder, setCreatedOrder] = useState(null)
  const [copiedCode, setCopiedCode] = useState(false)

  const patch = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (error) setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.buyer_name.trim() || !form.buyer_whatsapp.trim() || !form.event_name.trim()) {
      setError(
        isEn
          ? 'Please complete your Name, active WhatsApp number, and Event / Project Name.'
          : 'Mohon lengkapi Nama Pemesan, Nomor WhatsApp aktif, dan Nama Acara / Proyek.'
      )
      return
    }
    if (!form.deadline_date.trim()) {
      setError(
        isEn
          ? 'Please fill in your target delivery deadline.'
          : 'Mohon isi target deadline pengiriman bumper agar kami cek ketersediaan slot.'
      )
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const res = await createPublicBumperOrder(form)
      if (!res.ok || !res.order) {
        throw new Error(isEn ? 'Unable to submit brief right now.' : 'Gagal menyimpan formulir brief.')
      }
      setCreatedOrder(res.order)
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

  const handleCopyCode = async () => {
    if (!createdOrder?.order_code) return
    try {
      await navigator.clipboard.writeText(createdOrder.order_code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2200)
    } catch {
      // Abaikan jika clipboard tidak tersedia
    }
  }

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-akv-light bg-white/90 backdrop-blur-xl">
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
          /* Success view with Order Code & WA confirmation */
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
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 border-akv-blue bg-white px-4 py-2 text-xs font-extrabold text-akv-blue transition-colors hover:bg-akv-blue hover:text-white"
                >
                  <Icon name={copiedCode ? 'check' : 'file'} size={15} />
                  {copiedCode
                    ? isEn
                      ? 'Code Copied'
                      : 'Kode Disalin'
                    : isEn
                      ? 'Copy Code'
                      : 'Salin Kode'}
                </button>
              </div>

              {/* Compact Brief Summary */}
              <div className="mt-5 grid gap-3 rounded-2xl border border-akv-navy/10 bg-akv-pale/40 p-4 text-xs sm:grid-cols-2 sm:text-sm">
                <div>
                  <p className="font-bold text-akv-navy/50">{isEn ? 'Event / Project' : 'Acara / Proyek'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.event_name}</p>
                </div>
                <div>
                  <p className="font-bold text-akv-navy/50">{isEn ? 'Bumper Type' : 'Jenis Bumper'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.bumper_type}</p>
                </div>
                <div>
                  <p className="font-bold text-akv-navy/50">{isEn ? 'Deadline' : 'Target Deadline'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-navy">{createdOrder.deadline_date || '-'}</p>
                </div>
                <div>
                  <p className="font-bold text-akv-navy/50">{isEn ? 'Current Stage' : 'Status Awal'}</p>
                  <p className="mt-0.5 font-extrabold text-akv-blue">
                    {isEn ? '1/6 · Brief Received' : '1/6 · Brief Diterima'}
                  </p>
                </div>
              </div>

              {/* Next Actions */}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={waLink(buildBuyerWaOrderMessage(createdOrder, trackingAbsoluteUrl))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex-1 justify-center !py-3 !text-sm"
                >
                  <Icon name="whatsapp" size={17} />
                  {isEn ? 'Confirm Deposit on WhatsApp' : 'Kirim & Konfirmasi DP via WhatsApp'}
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
                  onClick={() => setCreatedOrder(null)}
                  className="text-xs font-bold text-akv-navy/55 hover:text-akv-blue hover:underline"
                >
                  {isEn ? 'Submit another bumper order' : 'Buat pesanan bumper lainnya'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Full 1-Page Structured 3-Card Form with Concrete Examples on Every Field */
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
                    example="Contoh: Raka Pratama (Sie Acara BEM)"
                  >
                    <input
                      type="text"
                      required
                      className={inputCls}
                      value={form.buyer_name}
                      onChange={(e) => patch('buyer_name', e.target.value)}
                      placeholder="Contoh: Raka Pratama"
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Active WhatsApp Number' : 'Nomor WhatsApp Aktif'}
                    required
                    example="Contoh: 0881081772005 (disamarkan di halaman lacak publik)"
                  >
                    <input
                      type="tel"
                      required
                      className={inputCls}
                      value={form.buyer_whatsapp}
                      onChange={(e) => patch('buyer_whatsapp', e.target.value)}
                      placeholder="Contoh: 081234567890"
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Organization / Company / Brand' : 'Instansi / Organisasi / Brand'}
                    example="Contoh: PT Smelting Gresik / FK Univ. Udayana / Himpunan Mahasiswa"
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.organization}
                      onChange={(e) => patch('organization', e.target.value)}
                      placeholder="Contoh: Fakultas Kedokteran Univ. Udayana"
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Event or Bumper Title' : 'Nama Acara / Judul Proyek'}
                    required
                    example="Contoh: Seminar Nasional BIOSYNC 2026 / Gathering Tahunan"
                  >
                    <input
                      type="text"
                      required
                      className={inputCls}
                      value={form.event_name}
                      onChange={(e) => patch('event_name', e.target.value)}
                      placeholder="Contoh: Seminar Nasional BIOSYNC 2026"
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Event Date (Optional)' : 'Tanggal Pelaksanaan Acara (Opsional)'}
                    example="Contoh: 20 Desember 2026 (boleh dikosongkan jika konten non-event)"
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.event_date}
                      onChange={(e) => patch('event_date', e.target.value)}
                      placeholder="Contoh: 20 Desember 2026"
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Target Delivery Deadline' : 'Target Deadline Bumper Jadi'}
                    required
                    example="Contoh: 17 Desember 2026 jam 18.00 WIB (minimal H-2 sebelum acara)"
                  >
                    <input
                      type="text"
                      required
                      className={inputCls}
                      value={form.deadline_date}
                      onChange={(e) => patch('deadline_date', e.target.value)}
                      placeholder="Contoh: 17 Desember 2026 (H-3 acara)"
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
                    example="Contoh: Opening Bumper untuk pembukaan panggung atau Holding Screen Loop"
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
                    example="Contoh: 16:9 Full HD untuk LED panggung, atau 9:16 untuk Reels/TikTok"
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
                    example="Contoh: 15-30 detik ideal untuk opening bumper atau holding screen berulang"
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
                    example="Contoh: Korporat Elegan, Akademik Formal, Enerjik, atau Budaya"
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
                      example="Contoh: Biru navy (#0D1B3D), biru elektrik (#0B5CFF), aksen putih dan biru muda sesuai poster acara"
                    >
                      <input
                        type="text"
                        className={inputCls}
                        value={form.color_palette}
                        onChange={(e) => patch('color_palette', e.target.value)}
                        placeholder="Contoh: Dominan biru navy, biru cerah, dan aksen putih bersih"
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
                    example='Contoh: Judul "BIOSYNC 2026" | Subjudul "National Medical Seminar" | Tanggal "14 Des 2026, Bali" | Tagline "Innovating Future Care"'
                  >
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={form.must_include_text}
                      onChange={(e) => patch('must_include_text', e.target.value)}
                      placeholder='Contoh: Judul acara, tema/subjudul, tanggal, lokasi, dan daftar instansi penyelenggara...'
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Bumper Scene Flow / Storyboard Reference' : 'Alur / Urutan Adegan Bumper (Storyboard Singkat)'}
                    example="Contoh: Detik 0-3 logo kampus & sponsor muncul -> Detik 3-8 teks tema acara + partikel cahaya -> Detik 8-12 judul utama besar + tagline -> Detik 12-15 transisi halus ke layar standby"
                  >
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={form.storyboard_flow}
                      onChange={(e) => patch('storyboard_flow', e.target.value)}
                      placeholder="Contoh: 0-3 dtk: Logo instansi muncul -> 3-8 dtk: Judul acara & tema -> 8-12 dtk: Countdown 3-2-1 atau tulisan Selamat Datang..."
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Reference Video / Content Link' : 'Link Referensi Video / Konten (YouTube, TikTok, IG, atau Drive)'}
                    example="Contoh: https://youtu.be/xxxx atau https://www.tiktok.com/@akun/video/... (boleh lebih dari 1 link dipisah baris)"
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.reference_link}
                      onChange={(e) => patch('reference_link', e.target.value)}
                      placeholder="Contoh: https://youtu.be/... atau link Drive video referensi gaya motion"
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Google Drive Assets Folder Link (Logos, Sponsors, Audio)' : 'Link Folder Google Drive Aset (Logo PNG/SVG, Sponsor, Musik/BGM)'}
                    example='Contoh: https://drive.google.com/drive/folders/1AbCdEf... (ubah akses ke "Siapa saja yang memiliki link" agar tim langsung bisa unduh)'
                  >
                    <input
                      type="text"
                      className={inputCls}
                      value={form.assets_drive_link}
                      onChange={(e) => patch('assets_drive_link', e.target.value)}
                      placeholder="Contoh: https://drive.google.com/drive/folders/..."
                    />
                  </FormField>

                  <FormField
                    label={isEn ? 'Buyer Questions & Special Notes' : 'Pertanyaan Buyer & Catatan Khusus untuk Tim AKV'}
                    example="Contoh: Apakah bisa sekalian dibuatkan versi tanpa suara untuk layar tunggu? Apakah durasi 20 detik masuk harga promo mulai 30K?"
                  >
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={form.buyer_questions}
                      onChange={(e) => patch('buyer_questions', e.target.value)}
                      placeholder="Tulis pertanyaanmu di sini (jawaban admin juga akan tampil di halaman Lacak Order)..."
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
