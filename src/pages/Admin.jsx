import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAdminSession, logout } from '../admin/auth.js'
import { usePageSeo } from '../utils/seo.js'
import { uploadImageToR2, uploadVideoToR2, deleteImageFromR2 } from '../utils/r2Upload.js'
import { formatBytes } from '../utils/imageWebp.js'
import { getPortfolioSlug, normalizeDeliverables } from '../data/caseStudies.js'
import LoginForm from '../admin/LoginForm.jsx'
import Sidebar from '../admin/Sidebar.jsx'
import ArticlesPanel from '../admin/ArticlesPanel.jsx'
import AdminToast from '../admin/AdminToast.jsx'
import SystemOpsPanel from '../admin/SystemOpsPanel.jsx'
import Icon from '../components/ui/Icon.jsx'
import PromoPopup from '../components/PromoPopup.jsx'
import { portfolioFilters, portfolioFolders } from '../data/site.js'
import { ORDER_SERVICES, getOrderService } from '../data/orderServices.js'
import {
  adminDeleteVoucher,
  adminFetchRecapSettings,
  adminFetchVouchers,
  adminIncrementVoucherUsage,
  adminSaveRecapSettings,
  adminSaveVoucher,
  adminTestGoogleSheetSync,
  computeVoucherDiscount,
  normalizeVoucherCode,
} from '../utils/vouchers.js'
import { hydrateAdminArticles, hydratePromoPopups, resetContent, saveContent, useContent, useContentSyncVersion, waLink } from '../data/store.js'
import {
  BUMPER_STAGES,
  BUMPER_TYPE_OPTIONS,
  DURATION_OPTIONS,
  PAYMENT_STATUS_META,
  SCREEN_RATIO_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  adminClaimVoucherAtomic,
  adminCreateManualOrder,
  adminDeleteBumperOrder,
  adminFetchBumperOrders,
  adminReleaseVoucherAtomic,
  adminResyncPendingSheets,
  adminTestOrderNotifications,
  adminUpdateBumperOrder,
  adminVerifyManualTransfer,
  buildAdminWaInvoiceLink,
  buildAdminWaUpdateLink,
  copyTextReliable,
  exportOrdersToCsv,
  formatInvoiceNumber,
  formatRupiah,
  generateInvoiceToken,
  getPaymentStatusMeta,
  parseExternalUrls,
  parseRupiahInput,
} from '../utils/bumperOrders.js'

const ICON_OPTIONS = [
  'palette', 'badge', 'file', 'globe', 'sparkles', 'film', 'video', 'megaphone',
  'compass', 'gem', 'chat', 'zap',
]

export default function Admin() {
  const [authed, setAuthed] = useState(false)
  const [mfaState, setMfaState] = useState(null)
  const [checking, setChecking] = useState(true)

  usePageSeo({
    title: 'Admin Dashboard | AKV',
    robots: 'noindex, nofollow, noarchive',
  })

  useEffect(() => {
    getAdminSession().then((session) => {
      const ok = Boolean(session?.authenticated && !session?.needsMfaStep)
      setAuthed(ok)
      setMfaState(session?.authenticated && session?.needsMfaStep ? session : null)
      setChecking(false)
      if (ok) {
        hydratePromoPopups(true)
        hydrateAdminArticles()
      }
    })
  }, [])

  if (checking) {
    return (
      <main className="flex min-h-[100svh] items-center justify-center bg-akv-pale">
        <p className="text-sm font-bold text-akv-navy/50">Memeriksa sesi...</p>
      </main>
    )
  }

  if (!authed) {
    return (
      <main className="flex min-h-[100svh] items-center justify-center bg-gradient-to-b from-white via-akv-pale to-akv-light px-5">
        <LoginForm
          initialMfaState={mfaState}
          onSuccess={() => {
            setAuthed(true)
            setMfaState(null)
            hydratePromoPopups(true)
            hydrateAdminArticles()
          }}
        />
      </main>
    )
  }
  return <Dashboard onLogout={() => { setAuthed(false); setMfaState(null) }} />
}

function Dashboard({ onLogout }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('kontak')
  const [resetTick, setResetTick] = useState(0)
  const [toastState, setToastState] = useState(null)
  const toastTimerRef = useRef(null)

  const showToast = (state, message, duration = 2800) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToastState({ state, message })
    if (state !== 'loading' && duration > 0) {
      toastTimerRef.current = setTimeout(() => setToastState(null), duration)
    }
  }

  const toast = {
    loading: (msg) => showToast('loading', msg, 0),
    success: (msg) => showToast('success', msg, 2800),
    error: (msg) => showToast('error', msg, 4500),
    dismiss: () => setToastState(null),
  }

  const handleLogout = async () => {
    await logout()
    onLogout()
    navigate('/')
  }

  return (
    <div className="flex min-h-[100svh] flex-col bg-akv-pale lg:h-[100svh] lg:flex-row lg:overflow-hidden">
      <Sidebar tab={tab} setTab={setTab} onLogout={handleLogout} />

      {/* Panel konten */}
      <main className="flex-1 px-4 py-6 sm:px-6 lg:overflow-y-auto lg:px-10 lg:py-8">
        {tab === 'kontak' && <ContactPanel key={`kontak-${resetTick}`} />}
        {tab === 'layanan' && <ServicesPanel key={`layanan-${resetTick}`} />}
        {tab === 'paket' && <PricingPanel key={`paket-${resetTick}`} />}
        {tab === 'portofolio' && <PortfolioPanel key={`portofolio-${resetTick}`} />}
        {tab === 'promo' && <PromoPopupPanel key={`promo-${resetTick}`} />}
        {tab === 'orders' && <BumperOrdersPanel key={`orders-${resetTick}`} toast={toast} />}
        {tab === 'sistem' && <SystemOpsPanel key={`sistem-${resetTick}`} toast={toast} />}
        {tab === 'artikel' && <ArticlesPanel key={`artikel-${resetTick}`} />}
        {tab === 'testimoni' && <TestimonialsPanel key={`testimoni-${resetTick}`} />}
        {tab === 'faq' && <FaqPanel key={`faq-${resetTick}`} />}
        {tab === 'tim' && <TeamPanel key={`tim-${resetTick}`} />}

        <div className="mt-10 border-t border-akv-navy/10 pt-5">
          <button
            type="button"
            onClick={async () => {
              if (window.confirm('Kembalikan SEMUA konten ke bawaan? Perubahan tersimpan akan dihapus.')) {
                toast.loading('Mereset konten ke bawaan...')
                await resetContent()
                setResetTick((n) => n + 1)
                toast.success('Semua konten dikembalikan ke bawaan.')
              }
            }}
            className="text-xs font-bold text-akv-navy/45 underline-offset-2 transition-colors hover:text-akv-navy hover:underline"
          >
            Reset semua konten ke bawaan
          </button>
        </div>
      </main>
      <AdminToast toast={toastState} onDismiss={toast.dismiss} />
    </div>
  )
}

/* ---------- kerangka panel ---------- */

function PanelShell({ title, hint, onSave, saved, warning, children }) {
  return (
    <section aria-label={title}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-akv-navy">{title}</h1>
          {hint && <p className="mt-1 text-xs text-akv-navy/55">{hint}</p>}
        </div>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="text-xs font-bold text-akv-blue" role="status">
              Tersimpan
            </span>
          )}
          <button type="button" onClick={onSave} className="btn-primary !px-5 !py-2 !text-sm">
            Simpan
          </button>
        </div>
      </div>
      {warning && (
        <p role="status" className="mb-4 rounded-xl border border-akv-blue/25 bg-akv-light/70 px-4 py-2.5 text-xs font-semibold text-akv-navy">
          {warning}
        </p>
      )}
      {children}
    </section>
  )
}

function useSyncedDraft(source, clone) {
  const syncVersion = useContentSyncVersion()
  const [draft, setDraft] = useState(() => clone(source))
  const dirtyRef = useRef(false)
  const cloneRef = useRef(clone)
  cloneRef.current = clone

  useEffect(() => {
    if (!dirtyRef.current) {
      setDraft(cloneRef.current(source))
    }
  }, [syncVersion, source])

  const updateDraft = (next) => {
    dirtyRef.current = true
    setDraft(next)
  }

  const markClean = () => {
    dirtyRef.current = false
  }

  return [draft, updateDraft, markClean]
}

function useSaveState(onSaved) {
  const [saved, setSaved] = useState(false)
  const [warning, setWarning] = useState('')
  const timerRef = useRef(null)

  const handleSave = async (partial) => {
    setWarning('')
    const res = await saveContent(partial)
    if (res?.warning) setWarning(res.warning)
    onSaved?.()
    setSaved(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setSaved(false), 2400)
  }

  useEffect(() => () => clearTimeout(timerRef.current), [])
  return { saved, warning, handleSave }
}

const inputCls =
  'w-full rounded-xl border-2 border-akv-navy/10 bg-white px-3.5 py-2 text-sm font-semibold text-akv-navy outline-none transition-colors placeholder:text-akv-navy/30 focus:border-akv-blue'

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-akv-navy/45">
        {label}
      </span>
      {children}
    </label>
  )
}

/* ---------- panel kontak ---------- */

function ContactPanel() {
  const { contact } = useContent()
  const [draft, setDraft, markClean] = useSyncedDraft(contact, (c) => ({ ...c }))
  const { saved, warning, handleSave } = useSaveState(markClean)
  const set = (k) => (e) => setDraft({ ...draft, [k]: e.target.value })

  return (
    <PanelShell
      title="Kontak & Sosial"
      hint="Nomor WhatsApp format internasional tanpa tanda plus, contoh 62881081772005."
      saved={saved}
      warning={warning}
      onSave={() => handleSave({ contact: draft })}
    >
      <div className="grid max-w-2xl gap-4 rounded-feature border-2 border-akv-navy/10 bg-white p-5 shadow-card sm:grid-cols-2">
        <Field label="WhatsApp">
          <input className={inputCls} value={draft.whatsapp} onChange={set('whatsapp')} />
        </Field>
        <Field label="Email">
          <input className={inputCls} type="email" value={draft.email} onChange={set('email')} />
        </Field>
        <Field label="Instagram (URL)">
          <input className={inputCls} value={draft.instagram} onChange={set('instagram')} />
        </Field>
        <Field label="TikTok (URL)">
          <input className={inputCls} value={draft.tiktok} onChange={set('tiktok')} />
        </Field>
      </div>
    </PanelShell>
  )
}

/* ---------- panel daftar generik ---------- */

function CrudList({ items, setItems, renderFields, addLabel, makeNew }) {
  return (
    <div className="grid gap-4">
      {items.map((item, i) => (
        <div
          key={i}
          className="rounded-feature border-2 border-akv-navy/10 bg-white p-5 shadow-card"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-akv-navy/35">
              Item {i + 1}
            </span>
            <button
              type="button"
              onClick={() => setItems(items.filter((_, j) => j !== i))}
              className="text-xs font-bold text-akv-navy/45 transition-colors hover:text-akv-navy hover:underline"
            >
              Hapus
            </button>
          </div>
          {renderFields(item, (patch) =>
            setItems(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => setItems([...items, makeNew()])}
        className="rounded-feature border-2 border-dashed border-akv-navy/20 bg-white/60 px-5 py-4 text-sm font-bold text-akv-navy/60 transition-colors hover:border-akv-blue hover:text-akv-blue"
      >
        + {addLabel}
      </button>
    </div>
  )
}

/* ---------- panel layanan ---------- */

function ServicesPanel() {
  const { services } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(services, (list) => list.map((s) => ({ ...s })))
  const { saved, warning, handleSave } = useSaveState(markClean)

  return (
    <PanelShell
      title="Layanan"
      hint="Kartu layanan di section Layanan lengkap dengan estimasi harga, durasi, dan tombol pesan langsung."
      saved={saved}
      warning={warning}
      onSave={() => handleSave({ services: items })}
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah layanan"
        makeNew={() => ({ icon: 'layers', title: '', desc: '', price: '', duration: '' })}
        renderFields={(item, patch) => (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <Field label="Nama layanan">
                <input className={inputCls} value={item.title} onChange={(e) => patch({ title: e.target.value })} />
              </Field>
            </div>
            <Field label="Estimasi harga">
              <input
                className={inputCls}
                value={item.price || ''}
                placeholder="Mulai Rp 50rb"
                onChange={(e) => patch({ price: e.target.value })}
              />
            </Field>
            <Field label="Estimasi waktu">
              <input
                className={inputCls}
                value={item.duration || ''}
                placeholder="1-3 hari"
                onChange={(e) => patch({ duration: e.target.value })}
              />
            </Field>
            <Field label="Ikon">
              <select
                className={inputCls}
                value={item.icon}
                onChange={(e) => patch({ icon: e.target.value })}
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Deskripsi singkat">
                <textarea
                  rows={2}
                  className={inputCls}
                  value={item.desc}
                  onChange={(e) => patch({ desc: e.target.value })}
                />
              </Field>
            </div>
          </div>
        )}
      />
    </PanelShell>
  )
}

/* ---------- panel paket harga ---------- */

function PricingPanel() {
  const { pricingPackages } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(pricingPackages, (list) =>
    list.map((p) => ({
      ...p,
      featuresText: Array.isArray(p.features) ? p.features.join('\n') : '',
    }))
  )
  const { saved, warning, handleSave } = useSaveState(markClean)

  return (
    <PanelShell
      title="Paket & Harga"
      hint="Tampil di section Paket & Harga. Tulis daftar fitur 1 poin per baris."
      saved={saved}
      warning={warning}
      onSave={() =>
        handleSave({
          pricingPackages: items.map(({ featuresText, ...rest }) => ({
            ...rest,
            features: featuresText
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean),
          })),
        })
      }
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah paket"
        makeNew={() => ({
          name: '',
          badge: '',
          price: 'Mulai Rp ',
          unit: 'per proyek',
          desc: '',
          featured: false,
          ctaLabel: 'Pilih Paket',
          featuresText: '',
        })}
        renderFields={(item, patch) => (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Nama paket">
              <input className={inputCls} value={item.name} onChange={(e) => patch({ name: e.target.value })} />
            </Field>
            <Field label="Label / Badge">
              <input
                className={inputCls}
                value={item.badge}
                placeholder="Paling Diminati"
                onChange={(e) => patch({ badge: e.target.value })}
              />
            </Field>
            <Field label="Harga">
              <input
                className={inputCls}
                value={item.price}
                placeholder="Mulai Rp 250rb"
                onChange={(e) => patch({ price: e.target.value })}
              />
            </Field>
            <Field label="Satuan">
              <input
                className={inputCls}
                value={item.unit}
                placeholder="per paket"
                onChange={(e) => patch({ unit: e.target.value })}
              />
            </Field>
            <Field label="Teks tombol CTA">
              <input
                className={inputCls}
                value={item.ctaLabel}
                placeholder="Pilih Paket"
                onChange={(e) => patch({ ctaLabel: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2.5 self-end rounded-xl border-2 border-akv-navy/10 bg-akv-pale/60 px-3.5 py-2.5 text-xs font-bold text-akv-navy">
              <input
                type="checkbox"
                checked={Boolean(item.featured)}
                onChange={(e) => patch({ featured: e.target.checked })}
                className="h-4 w-4 accent-akv-blue"
              />
              Sorot sebagai paket utama (Populer)
            </label>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Deskripsi singkat">
                <input className={inputCls} value={item.desc} onChange={(e) => patch({ desc: e.target.value })} />
              </Field>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Daftar fitur (1 poin per baris)">
                <textarea
                  rows={4}
                  className={inputCls}
                  value={item.featuresText}
                  onChange={(e) => patch({ featuresText: e.target.value })}
                />
              </Field>
            </div>
          </div>
        )}
      />
    </PanelShell>
  )
}

/* ---------- uploader Cloudflare R2 + kompres WebP ---------- */

function R2ImageField({
  value,
  onChange,
  folder = 'portfolio',
  defaultWatermark = true,
  previewClass = 'h-24 w-32',
  placeholder = 'https://cdn.akv.zakariamp.id/portfolio/...',
  label = 'URL gambar thumbnail (terisi otomatis dari R2 atau tempel manual)',
}) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [watermark, setWatermark] = useState(defaultWatermark)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)

  const handleFile = async (file) => {
    if (!file) return
    setError('')
    setStats(null)
    setBusy(true)
    const previousUrl = value
    try {
      const result = await uploadImageToR2(file, {
        folder,
        watermark,
        onStatus: (msg) => setStatus(msg),
      })
      onChange(result.url)
      setStats(result.stats)
      setStatus('Berhasil diunggah ke Cloudflare R2 (WebP). Klik Simpan untuk menyimpan ke database.')
      if (previousUrl && previousUrl !== result.url) {
        deleteImageFromR2(previousUrl)
      }
    } catch (err) {
      setError(err?.message || 'Gagal mengunggah gambar ke Cloudflare R2.')
      setStatus('')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const handleClear = () => {
    if (value) deleteImageFromR2(value)
    onChange('')
    setStats(null)
    setStatus('')
    setError('')
  }

  return (
    <div className="space-y-3 rounded-xl border-2 border-akv-navy/10 bg-akv-pale/50 p-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {value ? (
          <img
            src={value}
            alt="Pratinjau gambar"
            className={`${previewClass} shrink-0 rounded-lg border border-akv-navy/10 bg-white object-cover`}
          />
        ) : (
          <div className={`flex ${previewClass} shrink-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-akv-navy/15 bg-white text-akv-navy/35`}>
            <Icon name="image" size={20} />
            <span className="mt-1 text-[10px] font-bold uppercase">Kosong</span>
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full bg-akv-blue px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-akv-blue-dark disabled:opacity-60"
            >
              <Icon name="upload" size={14} />
              {busy ? 'Memproses…' : 'Upload & Kompres WebP ke R2'}
            </button>
            {value && (
              <button
                type="button"
                disabled={busy}
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-full border border-akv-navy/15 bg-white px-3 py-2 text-xs font-bold text-akv-navy/70 transition-colors hover:border-akv-navy hover:text-akv-navy disabled:opacity-60"
              >
                <Icon name="trash" size={13} />
                Hapus gambar
              </button>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-akv-navy/80">
            <input
              type="checkbox"
              checked={watermark}
              onChange={(e) => setWatermark(e.target.checked)}
              className="h-3.5 w-3.5 accent-akv-blue"
            />
            Tempel watermark logo AKV otomatis (pojok kiri-atas)
          </label>
          <p className="text-[11px] leading-snug text-akv-navy/55">
            PNG/JPG/WebP otomatis di-resize (maks 1000px), dikompres super-ringan target ≤ 90 KB, dan dikonversi ke WebP sebelum diunggah ke Cloudflare R2.
          </p>
        </div>
      </div>

      {status && (
        <p className="text-xs font-bold text-akv-blue">{status}</p>
      )}
      {stats && (
        <p className="text-[11px] font-semibold text-akv-navy/70">
          Ukuran: {formatBytes(stats.originalSize)} → {formatBytes(stats.compressedSize)} (hemat {stats.savingsPercent}%) · {stats.width}×{stats.height}px WebP
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-bold text-akv-royal">
          {error}
        </p>
      )}

      <Field label={label}>
        <input
          className={inputCls}
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
    </div>
  )
}

/* ---------- uploader video preview ringan (<= 4 MB) ke Cloudflare R2 ---------- */

function R2VideoProofField({ value, onChange, onUploadedVideo }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const handleVideoFile = async (file) => {
    if (!file) return
    setError('')
    setStatus('')
    setBusy(true)
    const previousUrl = value
    try {
      const result = await uploadVideoToR2(file, {
        folder: 'videos',
        onStatus: (msg) => setStatus(msg),
      })
      onChange(result.url)
      onUploadedVideo?.(result.url)
      setStatus(`Video preview (${formatBytes(result.size)}) terunggah ke Cloudflare R2. Klik Simpan untuk menerbitkan.`)
      if (previousUrl && previousUrl !== result.url && /\.(mp4|webm)$/i.test(previousUrl)) {
        deleteImageFromR2(previousUrl)
      }
    } catch (err) {
      setError(err?.message || 'Gagal mengunggah video ke Cloudflare R2.')
      setStatus('')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-akv-blue/20 bg-akv-pale/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-akv-navy">
          Link Bukti Karya / Video Preview (YouTube, Google Drive, atau MP4/WebM R2)
        </span>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/webm"
            onChange={(e) => handleVideoFile(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-akv-navy px-3.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-akv-blue disabled:opacity-60"
          >
            <Icon name="video" size={13} />
            {busy ? 'Mengunggah...' : 'Upload Klip MP4/WebM (<= 4 MB)'}
          </button>
        </div>
      </div>

      <input
        className={inputCls}
        value={value ?? ''}
        placeholder="https://youtu.be/... , https://drive.google.com/file/d/.../view , atau URL .mp4 R2"
        onChange={(e) => onChange(e.target.value)}
      />

      <p className="text-[11px] leading-snug text-akv-navy/60">
        Unggah klip preview ringan MP4/WebM (&lt;= 4 MB) langsung ke Cloudflare R2 untuk pemutaran native tanpa iklan, atau tempel link YouTube Unlisted / Google Drive untuk video durasi panjang.
      </p>

      {status && <p className="text-xs font-bold text-akv-blue">{status}</p>}
      {error && (
        <p role="alert" className="text-xs font-bold text-akv-royal">
          {error}
        </p>
      )}
    </div>
  )
}

/* ---------- panel portofolio ---------- */

const MEDIA_TYPE_OPTIONS = [
  { value: 'image', label: 'Desain / Foto (Gambar)' },
  { value: 'video', label: 'Video / Bumper (YouTube / R2 MP4)' },
  { value: 'document', label: 'Dokumen / PPT (Google Drive)' },
  { value: 'website', label: 'Website / UI Sistem' },
]

function PortfolioPanel() {
  const { portfolioItems } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(portfolioItems, (list) =>
    list.map((p) => ({
      ...p,
      deliverablesText: normalizeDeliverables(p.deliverables).join('\n'),
    }))
  )
  const { saved, warning, handleSave } = useSaveState(markClean)
  const categories = portfolioFilters.filter((f) => f !== 'Semua')
  const folderOptions = portfolioFolders.map((f) => f.id)

  return (
    <PanelShell
      title="Portofolio & Studi Kasus"
      hint="Upload thumbnail WebP atau klip video MP4/WebM (<= 4 MB) ke Cloudflare R2, tempel link YouTube/Drive, dan isi studi kasus (Masalah -> Solusi -> Hasil) untuk halaman /portofolio/:slug."
      saved={saved}
      warning={warning}
      onSave={() =>
        handleSave({
          portfolioItems: items.map((it, i) => {
            const { deliverablesText, ...rest } = it
            const parsedDeliverables =
              deliverablesText !== undefined
                ? normalizeDeliverables(deliverablesText)
                : normalizeDeliverables(it.deliverables)
            return {
              tone: 'from-akv-blue to-akv-royal',
              ...rest,
              id: i + 1,
              slug: getPortfolioSlug({ ...rest, id: i + 1 }),
              folder: it.folder || folderOptions[0],
              year: it.year?.trim() || '2026',
              mediaType: it.mediaType || 'image',
              proofUrl: it.proofUrl?.trim() || '',
              image: it.image?.trim() ? it.image.trim() : null,
              description: it.description?.trim() || '',
              client: it.client?.trim() || '',
              duration: it.duration?.trim() || '',
              deliverables: parsedDeliverables,
              problem: it.problem?.trim() || '',
              solution: it.solution?.trim() || '',
              result: it.result?.trim() || '',
            }
          }),
        })
      }
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah project"
        makeNew={() => ({
          slug: '',
          title: '',
          category: categories[0],
          folder: folderOptions[0],
          year: '2026',
          mediaType: 'image',
          proofUrl: '',
          image: '',
          description: '',
          client: '',
          duration: '',
          deliverables: [],
          deliverablesText: '',
          problem: '',
          solution: '',
          result: '',
          tone: 'from-akv-blue to-akv-royal',
        })}
        renderFields={(item, patch) => {
          const previewSlug = getPortfolioSlug(item)
          const hasCs = Boolean(item.problem?.trim() || item.solution?.trim() || item.result?.trim())
          return (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Judul project">
                <input className={inputCls} value={item.title} onChange={(e) => patch({ title: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Kategori">
                  <select
                    className={inputCls}
                    value={item.category}
                    onChange={(e) => patch({ category: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Tipe Media">
                  <select
                    className={inputCls}
                    value={item.mediaType || 'image'}
                    onChange={(e) => patch({ mediaType: e.target.value })}
                  >
                    {MEDIA_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Folder (untuk View Folder di /portofolio)">
                <select
                  className={inputCls}
                  value={item.folder || folderOptions[0]}
                  onChange={(e) => patch({ folder: e.target.value })}
                >
                  {folderOptions.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tahun Pengerjaan">
                <input
                  className={inputCls}
                  value={item.year || '2026'}
                  placeholder="2026"
                  onChange={(e) => patch({ year: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <R2VideoProofField
                  value={item.proofUrl || ''}
                  onChange={(url) => patch({ proofUrl: url })}
                  onUploadedVideo={() => patch({ mediaType: 'video' })}
                />
              </div>
              <div className="sm:col-span-2">
                <Field label="Deskripsi singkat (tampil di kartu & modal detail)">
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={item.description || ''}
                    placeholder="Ringkasan hasil dan konsep desain yang dikerjakan..."
                    onChange={(e) => patch({ description: e.target.value })}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <R2ImageField
                  value={item.image || ''}
                  onChange={(url) => patch({ image: url })}
                />
              </div>

              {/* Detail Studi Kasus (Masalah -> Solusi -> Hasil) */}
              <div className="sm:col-span-2 rounded-xl border border-akv-navy/12 bg-akv-pale/55 p-3.5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-akv-navy">
                      Studi Kasus: Masalah -&gt; Solusi -&gt; Hasil {hasCs ? '(Aktif)' : '(Opsional)'}
                    </p>
                    <p className="text-[11px] text-akv-navy/60">
                      Jika diisi, muncul tab Studi Kasus di modal dan halaman SEO /portofolio/{previewSlug}
                    </p>
                  </div>
                  {previewSlug && (
                    <a
                      href={`/portofolio/${encodeURIComponent(previewSlug)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-akv-navy/15 bg-white px-3 py-1 text-[11px] font-extrabold text-akv-navy hover:border-akv-blue hover:text-akv-blue"
                    >
                      <Icon name="externalLink" size={12} />
                      Lihat Halaman
                    </a>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Slug URL (otomatis jika kosong)">
                    <input
                      className={inputCls}
                      value={item.slug || ''}
                      placeholder={previewSlug}
                      onChange={(e) => patch({ slug: e.target.value })}
                    />
                  </Field>
                  <Field label="Klien / Instansi">
                    <input
                      className={inputCls}
                      value={item.client || ''}
                      placeholder="Contoh: PT Smelting Gresik"
                      onChange={(e) => patch({ client: e.target.value })}
                    />
                  </Field>
                  <Field label="Durasi Pengerjaan">
                    <input
                      className={inputCls}
                      value={item.duration || ''}
                      placeholder="Contoh: 2 hari kerja"
                      onChange={(e) => patch({ duration: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-3">
                    <Field label="01. Masalah / Tantangan Awal">
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={item.problem || ''}
                        placeholder="Apa kebutuhan atau kendala utama klien sebelum dikerjakan AKV?"
                        onChange={(e) => patch({ problem: e.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="02. Solusi & Eksekusi AKV">
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={item.solution || ''}
                        placeholder="Pendekatan desain, teknis rasio/warna/motion, dan eksekusi tim AKV..."
                        onChange={(e) => patch({ solution: e.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="03. Hasil & Output Final (faktual)">
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={item.result || ''}
                        placeholder="Hasil nyata proyek (mis. lolos uji tayang LED 16:9 sebelum gladi bersih)..."
                        onChange={(e) => patch({ result: e.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="Daftar Output / Deliverables (1 poin per baris)">
                      <textarea
                        rows={3}
                        className={inputCls}
                        value={item.deliverablesText ?? normalizeDeliverables(item.deliverables).join('\n')}
                        placeholder={'Bumper Opening 16:9 Full HD\nHolding Screen Loop 30 Detik\nFile Master MP4 + Versi Tanpa Audio'}
                        onChange={(e) => patch({ deliverablesText: e.target.value })}
                      />
                    </Field>
                  </div>
                </div>
              </div>
            </div>
          )
        }}
      />
    </PanelShell>
  )
}

/* ---------- panel testimoni ---------- */

function TestimonialsPanel() {
  const { testimonials } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(testimonials, (list) => list.map((t) => ({ ...t })))
  const { saved, warning, handleSave } = useSaveState(markClean)

  return (
    <PanelShell
      title="Testimoni"
      hint="Singkat nama klien demi privasi, contoh: Sam*** · Sertakan label proyek agar sesuai portofolio."
      saved={saved}
      warning={warning}
      onSave={() => handleSave({ testimonials: items })}
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah testimoni"
        makeNew={() => ({ name: '', role: '', project: '', quote: '' })}
        renderFields={(item, patch) => (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Nama (disensor)">
              <input className={inputCls} value={item.name} onChange={(e) => patch({ name: e.target.value })} />
            </Field>
            <Field label="Peran">
              <input className={inputCls} value={item.role} onChange={(e) => patch({ role: e.target.value })} />
            </Field>
            <Field label="Proyek / Layanan">
              <input
                className={inputCls}
                placeholder="Bumper & Holding Screen"
                value={item.project || ''}
                onChange={(e) => patch({ project: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-3">
              <Field label="Isi testimoni">
                <textarea
                  rows={2}
                  className={inputCls}
                  value={item.quote}
                  onChange={(e) => patch({ quote: e.target.value })}
                />
              </Field>
            </div>
          </div>
        )}
      />
    </PanelShell>
  )
}

/* ---------- panel FAQ ---------- */

function FaqPanel() {
  const { faqs } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(faqs, (list) => list.map((f) => ({ ...f })))
  const { saved, warning, handleSave } = useSaveState(markClean)

  return (
    <PanelShell
      title="FAQ Pembelian"
      hint="Tampil di section FAQ untuk menjawab keraguan calon pembeli sebelum pesan."
      saved={saved}
      warning={warning}
      onSave={() => handleSave({ faqs: items })}
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah pertanyaan FAQ"
        makeNew={() => ({ question: '', answer: '' })}
        renderFields={(item, patch) => (
          <div className="grid gap-3">
            <Field label="Pertanyaan">
              <input
                className={inputCls}
                value={item.question}
                onChange={(e) => patch({ question: e.target.value })}
              />
            </Field>
            <Field label="Jawaban">
              <textarea
                rows={3}
                className={inputCls}
                value={item.answer}
                onChange={(e) => patch({ answer: e.target.value })}
              />
            </Field>
          </div>
        )}
      />
    </PanelShell>
  )
}

/* ---------- panel promo popup 4:5 ---------- */

function PromoPopupPanel() {
  const { promoPopups } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(promoPopups, (list) =>
    (Array.isArray(list) ? list : []).map((p) => ({ ...p }))
  )
  const { saved, warning, handleSave } = useSaveState(markClean)
  const [previewPromo, setPreviewPromo] = useState(null)

  return (
    <>
      <PanelShell
        title="Promo Popup (4:5)"
        hint="Kelola poster promo vertikal rasio 4:5 yang tampil bergantian di Beranda dan /portofolio. Uji langsung lewat tombol Preview Popup atau buka /?preview_promo=1."
        saved={saved}
        warning={warning}
        onSave={() =>
          handleSave({
            promoPopups: items.map((it, i) => ({
              ...it,
              id: i + 1,
              sort_order: i + 1,
              badge_id: it.badge_id?.trim() || 'Promo AKV',
              badge_en: it.badge_en?.trim() || 'AKV Promo',
              title_id: it.title_id?.trim() || `Promo AKV #${i + 1}`,
              title_en: it.title_en?.trim() || `AKV Promo #${i + 1}`,
              cta_href: it.cta_href?.trim() || waLink('Halo AKV! Saya mau klaim promo mulai 30K.'),
              image_url: it.image_url?.trim() || '/assets/promo-bumper.webp',
              interval_minutes: Math.min(1440, Math.max(1, Math.round(Number(it.interval_minutes) || 5))),
              open_in_new_tab: it.open_in_new_tab !== false,
              published: it.published !== false,
            })),
          })
        }
      >
        <CrudList
          items={items}
          setItems={setItems}
          addLabel="Tambah poster promo"
          makeNew={() => ({
            badge_id: 'Promo AKV',
            badge_en: 'AKV Promo',
            title_id: '',
            title_en: '',
            cta_href: waLink('Halo AKV! Saya mau klaim promo jasa desain & video mulai 30K.'),
            image_url: '/assets/promo-bumper.webp',
            interval_minutes: 5,
            open_in_new_tab: true,
            published: true,
          })}
          renderFields={(item, patch) => (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-akv-pale/70 px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-akv-navy">
                    <input
                      type="checkbox"
                      checked={item.published !== false}
                      onChange={(e) => patch({ published: e.target.checked })}
                      className="h-4 w-4 accent-akv-blue"
                    />
                    Aktif (Tampil di situs)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-akv-navy/75">
                    <input
                      type="checkbox"
                      checked={item.open_in_new_tab !== false}
                      onChange={(e) => patch({ open_in_new_tab: e.target.checked })}
                      className="h-4 w-4 accent-akv-blue"
                    />
                    Buka link di tab baru
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewPromo({ ...item })}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-akv-blue/25 bg-white px-3.5 py-1.5 text-xs font-extrabold text-akv-blue transition-colors hover:border-akv-blue hover:bg-akv-blue hover:text-white"
                >
                  <Icon name="eye" size={14} />
                  Preview Popup 4:5
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Judul / Alt Poster (ID)">
                  <input
                    className={inputCls}
                    value={item.title_id || ''}
                    placeholder="Promo Jasa Desain Bumper Acara Mulai 30K"
                    onChange={(e) => patch({ title_id: e.target.value })}
                  />
                </Field>
                <Field label="Judul / Alt Poster (EN)">
                  <input
                    className={inputCls}
                    value={item.title_en || ''}
                    placeholder="Event Bumper Design Promo Starting From 30K"
                    onChange={(e) => patch({ title_en: e.target.value })}
                  />
                </Field>
                <Field label="Label Singkat (ID)">
                  <input
                    className={inputCls}
                    value={item.badge_id || ''}
                    placeholder="Promo Desain Bumper"
                    onChange={(e) => patch({ badge_id: e.target.value })}
                  />
                </Field>
                <Field label="Interval Rotasi (menit)">
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    className={inputCls}
                    value={item.interval_minutes ?? 5}
                    onChange={(e) => patch({ interval_minutes: Number(e.target.value) || 5 })}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Link Tujuan Saat Poster Diklik (WhatsApp / URL)">
                    <input
                      className={inputCls}
                      value={item.cta_href || ''}
                      placeholder="https://wa.me/62881081772005?text=..."
                      onChange={(e) => patch({ cta_href: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <R2ImageField
                    value={item.image_url || ''}
                    onChange={(url) => patch({ image_url: url })}
                    folder="promos"
                    defaultWatermark={false}
                    previewClass="h-32 w-[102px]"
                    placeholder="https://cdn.akv.zakariamp.id/promos/..."
                    label="URL Poster 4:5 (disarankan rasio 4:5 mis. 880x1100 atau 1080x1350 WebP)"
                  />
                </div>
              </div>
            </div>
          )}
        />
      </PanelShell>

      <PromoPopup
        promo={previewPromo}
        locale="id"
        forceOpen={Boolean(previewPromo)}
        onClosePreview={() => setPreviewPromo(null)}
      />
    </>
  )
}

/* ---------- panel order bumper & lacak kode ---------- */

function BumperOrdersPanel({ toast }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [warning, setWarning] = useState('')
  const [filterStage, setFilterStage] = useState('all')
  const [filterService, setFilterService] = useState('all')
  const [filterPayment, setFilterPayment] = useState('all')
  const [query, setQuery] = useState('')
  const [showManualForm, setShowManualForm] = useState(false)
  const [savingCode, setSavingCode] = useState('')
  const [verifyingCode, setVerifyingCode] = useState('')
  const [resyncingSheets, setResyncingSheets] = useState(false)
  const [copiedCode, setCopiedCode] = useState('')
  const [copiedInvoiceCode, setCopiedInvoiceCode] = useState('')
  const [testingNotify, setTestingNotify] = useState(false)
  const [notifyResult, setNotifyResult] = useState(null)
  const [showRecapPanel, setShowRecapPanel] = useState(false)
  const [recap, setRecap] = useState({
    google_sheet_url: '',
    google_form_buyer_url: '',
    google_form_edit_url: '',
    google_apps_script_url: '',
    show_gform_on_order: false,
  })
  const [savingRecap, setSavingRecap] = useState(false)
  const [testingSheet, setTestingSheet] = useState(false)
  const [sheetTestResult, setSheetTestResult] = useState(null)
  const [copiedRecapKey, setCopiedRecapKey] = useState('')

  const [showVoucherPanel, setShowVoucherPanel] = useState(false)
  const [vouchers, setVouchers] = useState([])
  const [voucherForm, setVoucherForm] = useState({
    code: '',
    discount_type: 'percent',
    discount_value: '10',
    min_amount: '0',
    max_uses: '0',
    service_scope: 'all',
    expires_at: '',
    active: true,
  })
  const [savingVoucher, setSavingVoucher] = useState(false)
  const [savedVoucherByOrder, setSavedVoucherByOrder] = useState({})
  const [savedStageByOrder, setSavedStageByOrder] = useState({})

  const [manual, setManual] = useState({
    service_type: 'bumper',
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
    stage_step: 2,
    estimated_finish: '',
    admin_notes: 'Order masuk dari WhatsApp, DP terkonfirmasi dan masuk antrean produksi.',
    admin_reply: '',
    quote_amount: '',
    dp_amount: '',
    payment_status: 'dp_paid',
    invoice_note: '',
    invoice_public: false,
  })

  const reload = async () => {
    setLoading(true)
    const [res, vRes, rRes] = await Promise.all([
      adminFetchBumperOrders(),
      adminFetchVouchers(),
      adminFetchRecapSettings(),
    ])
    const list = res.orders || []
    setOrders(list)
    setSavedVoucherByOrder(
      Object.fromEntries(list.map((o) => [o.order_code, String(o.voucher_code || '').trim().toUpperCase()]))
    )
    setSavedStageByOrder(
      Object.fromEntries(list.map((o) => [o.order_code, Math.min(6, Math.max(1, Number(o.stage_step) || 1))]))
    )
    setVouchers(vRes.vouchers || [])
    if (rRes.settings) setRecap(rRes.settings)
    setWarning(res.warning || '')
    setLoading(false)
  }

  useEffect(() => {
    reload()
  }, [])

  const patchOrderLocal = (orderCode, patch) => {
    setOrders((prev) => prev.map((it) => (it.order_code === orderCode ? { ...it, ...patch } : it)))
  }

  const handleSaveOrder = async (order) => {
    const prevStage = savedStageByOrder[order.order_code] || Number(order.stage_step) || 1
    const nextStage = Math.min(6, Math.max(1, Number(order.stage_step) || 1))
    // Order FSM Guard: cegah reset mundur > 1 tahap secara tidak sengaja
    if (nextStage < prevStage - 1) {
      const msg = `Order FSM menolak lompat mundur dari Tahap ${prevStage} ke Tahap ${nextStage} (maksimal mundur 1 tahap).`
      setWarning(msg)
      toast?.error(msg)
      return
    }

    setSavingCode(order.order_code)
    setNotice('')
    setWarning('')
    toast?.loading(`Menyimpan progres ${order.order_code}...`)

    const prevVoucher = savedVoucherByOrder[order.order_code] || ''
    const nextVoucher = String(order.voucher_code || '').trim().toUpperCase()
    let claimedAtomically = false
    let orderToSave = order

    // Atomic Voucher CAS (anti race-condition) bila menerapkan voucher baru
    if (nextVoucher && nextVoucher !== prevVoucher && parseRupiahInput(order.discount_amount) > 0) {
      const claimRes = await adminClaimVoucherAtomic(
        nextVoucher,
        parseRupiahInput(order.quote_amount),
        order.service_type || 'all'
      )
      if (claimRes.conflict) {
        setWarning(claimRes.error || 'Kuota voucher sudah habis.')
        toast?.error(claimRes.error || 'Kuota voucher sudah habis.')
        setSavingCode('')
        return
      }
      if (claimRes.ok && claimRes.result) {
        claimedAtomically = true
        if (typeof claimRes.result.discount === 'number') {
          orderToSave = { ...order, discount_amount: claimRes.result.discount }
        }
      }
    }

    const res = await adminUpdateBumperOrder(orderToSave)
    if (!res.ok) {
      // Compensating Saga: lepas slot voucher jika simpan order gagal
      if (claimedAtomically && nextVoucher) {
        await adminReleaseVoucherAtomic(nextVoucher)
      }
      setWarning(res.error || 'Gagal menyimpan perubahan order.')
      toast?.error(res.error || 'Gagal menyimpan perubahan order.')
      setSavingCode('')
      return
    }
    if (res.warning) setWarning(res.warning)
    if (res.order) {
      patchOrderLocal(order.order_code, res.order)
    }
    if (!claimedAtomically && nextVoucher && nextVoucher !== prevVoucher && parseRupiahInput(order.discount_amount) > 0) {
      await adminIncrementVoucherUsage(nextVoucher)
    }
    if (nextVoucher !== prevVoucher) {
      const vRefresh = await adminFetchVouchers()
      setVouchers(vRefresh.vouchers || [])
    }
    setSavedVoucherByOrder((prev) => ({ ...prev, [order.order_code]: nextVoucher }))
    setSavedStageByOrder((prev) => ({ ...prev, [order.order_code]: nextStage }))
    setNotice(`Progres ${order.order_code} tersimpan.`)
    toast?.success(`Progres ${order.order_code} tersimpan.`)
    setSavingCode('')
    setTimeout(() => setNotice(''), 2500)
  }

  const handleVerifyTransfer = async (ord, decision) => {
    const quoteVal = parseRupiahInput(ord.quote_amount)
    const discountVal = Math.min(quoteVal, parseRupiahInput(ord.discount_amount))
    const netVal = Math.max(0, quoteVal - discountVal)
    const suggestedDp =
      decision === 'paid'
        ? netVal
        : parseRupiahInput(ord.transfer_amount) || Math.round(netVal * 0.5)

    setVerifyingCode(ord.order_code)
    toast?.loading(`Memverifikasi transfer ${ord.order_code}...`)
    const res = await adminVerifyManualTransfer({
      order_code: ord.order_code,
      decision,
      dp_amount: suggestedDp,
      current_stage: ord.stage_step,
    })
    setVerifyingCode('')
    if (!res.ok) {
      setWarning(res.error || 'Gagal memverifikasi transfer.')
      toast?.error(res.error || 'Gagal memverifikasi transfer.')
      return
    }
    if (res.order) {
      patchOrderLocal(ord.order_code, res.order)
      setSavedStageByOrder((prev) => ({ ...prev, [ord.order_code]: Number(res.order.stage_step || ord.stage_step) }))
    }
    const label =
      decision === 'paid' ? 'Lunas 100%' : decision === 'dp_paid' ? 'DP Diterima' : 'Transfer Ditolak (Menunggu DP)'
    setNotice(`${ord.order_code}: ${label}.`)
    toast?.success(`${ord.order_code}: ${label}.`)
    setTimeout(() => setNotice(''), 2800)
  }

  const handleResyncPendingSheets = async () => {
    setResyncingSheets(true)
    toast?.loading('Menyinkronkan ulang order tertunda ke Google Sheet...')
    const res = await adminResyncPendingSheets()
    setResyncingSheets(false)
    if (!res.ok) {
      setWarning(res.error || 'Gagal sync ulang Google Sheet.')
      toast?.error(res.error || 'Gagal sync ulang Google Sheet.')
      return
    }
    const msg = `Sync Sheet selesai: ${res.synced} berhasil, ${res.failed} gagal dari ${res.processed} order tertunda.`
    setNotice(msg)
    toast?.success(msg)
    reload()
  }

  const handleSaveRecap = async (e) => {
    e.preventDefault()
    setSavingRecap(true)
    setWarning('')
    const res = await adminSaveRecapSettings(recap)
    setSavingRecap(false)
    if (!res.ok) {
      setWarning(res.error || 'Gagal menyimpan link rekapan.')
      return
    }
    if (res.warning) setWarning(res.warning)
    setNotice('Pengaturan Kartu Rekapan Orderan tersimpan.')
    setTimeout(() => setNotice(''), 2500)
  }

  const handleTestSheetSync = async () => {
    setTestingSheet(true)
    setSheetTestResult(null)
    setWarning('')
    const res = await adminTestGoogleSheetSync()
    setTestingSheet(false)
    if (!res.ok) {
      setWarning(res.error || 'Gagal menguji sinkronisasi Google Sheet.')
      return
    }
    setSheetTestResult(res.result || {})
  }

  const handleCopyRecapUrl = async (key, val) => {
    if (!val) return
    const ok = await copyTextReliable(val)
    if (ok) {
      setCopiedRecapKey(key)
      setTimeout(() => setCopiedRecapKey(''), 1800)
    }
  }

  const handleSaveVoucher = async (e) => {
    e.preventDefault()
    setSavingVoucher(true)
    setWarning('')
    const res = await adminSaveVoucher(voucherForm)
    setSavingVoucher(false)
    if (!res.ok) {
      setWarning(res.error || 'Gagal menyimpan voucher promo.')
      return
    }
    if (res.warning) setWarning(res.warning)
    setVouchers((prev) => [res.voucher, ...prev.filter((v) => v.code !== res.voucher.code)])
    setVoucherForm({
      code: '',
      discount_type: 'percent',
      discount_value: '10',
      min_amount: '0',
      max_uses: '0',
      service_scope: 'all',
      expires_at: '',
      active: true,
    })
    setNotice(`Voucher ${res.voucher.code} disimpan.`)
    setTimeout(() => setNotice(''), 2500)
  }

  const handleToggleVoucher = async (v) => {
    const res = await adminSaveVoucher({ ...v, active: !v.active })
    if (res.ok && res.voucher) {
      setVouchers((prev) => prev.map((it) => (it.code === v.code ? res.voucher : it)))
    }
  }

  const handleDeleteVoucher = async (code) => {
    if (!window.confirm(`Hapus voucher promo ${code}?`)) return
    const res = await adminDeleteVoucher(code)
    if (res.ok) {
      setVouchers((prev) => prev.filter((it) => it.code !== code))
      setNotice(`Voucher ${code} dihapus.`)
      setTimeout(() => setNotice(''), 2000)
    }
  }

  const handleDeleteOrder = async (orderCode) => {
    if (!window.confirm(`Hapus order bumper ${orderCode}?`)) return
    setWarning('')
    const res = await adminDeleteBumperOrder(orderCode)
    if (!res.ok) {
      setWarning(res.error || `Gagal menghapus order ${orderCode}.`)
      return
    }
    setOrders((prev) => prev.filter((it) => it.order_code !== orderCode))
    setNotice(`Order ${orderCode} dihapus.`)
    setTimeout(() => setNotice(''), 2200)
  }

  const handleCreateManual = async (e) => {
    e.preventDefault()
    if (manual.buyer_name.trim().length < 2 || manual.event_name.trim().length < 2) {
      setWarning('Nama pemesan dan nama acara wajib diisi minimal 2 karakter.')
      return
    }
    setWarning('')
    const res = await adminCreateManualOrder(manual)
    if (!res.ok) {
      setWarning(res.error || 'Gagal membuat order manual.')
      return
    }
    if (res.warning) setWarning(res.warning)
    if (res.order) {
      setOrders((prev) => [res.order, ...prev])
      setShowManualForm(false)
      setNotice(`Order manual dibuat: ${res.order.order_code}`)
      setManual((prev) => ({
        ...prev,
        buyer_name: '',
        buyer_whatsapp: '',
        organization: '',
        event_name: '',
        event_date: '',
        deadline_date: '',
        color_palette: '',
        must_include_text: '',
        storyboard_flow: '',
        reference_link: '',
        assets_drive_link: '',
        buyer_questions: '',
        stage_step: 2,
        estimated_finish: '',
        admin_notes: 'Order masuk dari WhatsApp, DP terkonfirmasi dan masuk antrean produksi.',
        admin_reply: '',
        quote_amount: '',
        dp_amount: '',
        payment_status: 'dp_paid',
        invoice_note: '',
        invoice_public: false,
      }))
      setTimeout(() => setNotice(''), 3000)
    }
  }

  const handleCopyTrackLink = async (orderCode) => {
    const url = `${window.location.origin}/lacak-order/${encodeURIComponent(orderCode)}`
    const ok = await copyTextReliable(url)
    if (ok) {
      setCopiedCode(orderCode)
      setTimeout(() => setCopiedCode(''), 2000)
    }
  }

  const getOrderInvoiceUrl = (ord) => {
    const tok = String(ord.invoice_token || '').trim()
    return `${window.location.origin}/invoice/${encodeURIComponent(ord.order_code)}${tok ? `?t=${encodeURIComponent(tok)}` : ''}`
  }

  const handleCopyInvoiceLink = async (ord) => {
    let targetOrd = ord
    if (!String(ord.invoice_token || '').trim()) {
      const freshToken = generateInvoiceToken()
      targetOrd = { ...ord, invoice_token: freshToken }
      patchOrderLocal(ord.order_code, { invoice_token: freshToken })
      await handleSaveOrder(targetOrd)
    }
    const url = getOrderInvoiceUrl(targetOrd)
    const ok = await copyTextReliable(url)
    if (ok) {
      setCopiedInvoiceCode(ord.order_code)
      setTimeout(() => setCopiedInvoiceCode(''), 2000)
    }
  }

  const handleTestNotifications = async () => {
    setTestingNotify(true)
    setNotifyResult(null)
    setWarning('')
    const res = await adminTestOrderNotifications()
    setTestingNotify(false)
    if (!res.ok) {
      setWarning(res.error || 'Gagal menjalankan tes notifikasi.')
      return
    }
    setNotifyResult(res.result || {})
  }

  const handleExportCsv = () => {
    if (orders.length === 0) return
    exportOrdersToCsv(orders)
    setNotice(`Arsip ${orders.length} order berhasil diunduh dalam format CSV Excel.`)
    setTimeout(() => setNotice(''), 2800)
  }

  const cleanQ = query.trim().toLowerCase()
  const filtered = orders.filter((ord) => {
    if (filterService !== 'all' && (ord.service_type || 'bumper') !== filterService) return false
    if (filterStage !== 'all' && Number(ord.stage_step) !== Number(filterStage)) return false
    if (filterPayment !== 'all' && (ord.payment_status || 'unpaid') !== filterPayment) return false
    if (!cleanQ) return true
    return (
      String(ord.order_code || '').toLowerCase().includes(cleanQ) ||
      String(ord.buyer_name || '').toLowerCase().includes(cleanQ) ||
      String(ord.event_name || '').toLowerCase().includes(cleanQ) ||
      String(ord.organization || '').toLowerCase().includes(cleanQ)
    )
  })

  const billingSummary = orders.reduce(
    (acc, ord) => {
      const quote = parseRupiahInput(ord.quote_amount)
      const discount = Math.min(quote, parseRupiahInput(ord.discount_amount))
      const net = Math.max(0, quote - discount)
      const paid = ord.payment_status === 'paid' && net > 0 ? net : parseRupiahInput(ord.dp_amount)
      acc.quote += net
      acc.paid += Math.min(paid, net > 0 ? net : paid)
      if (Number(ord.stage_step) >= 6) acc.done += 1
      return acc
    },
    { quote: 0, paid: 0, done: 0 }
  )
  const totalOutstanding = Math.max(0, billingSummary.quote - billingSummary.paid)

  return (
    <div className="max-w-4xl">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-akv-navy">Order Masuk &amp; Invoice (Semua Layanan)</h1>
          <p className="mt-1 text-sm text-akv-navy/60">
            Pantau brief buyer dari /order &amp; /order-bumper lintas 6 layanan AKV, atur tagihan DP/Lunas, cetak Invoice PDF A4, ekspor arsip CSV, dan tes notifikasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="btn-primary !py-2.5 !text-xs sm:!text-sm"
          >
            {showManualForm ? 'Tutup Form Manual' : '+ Buat Order Manual'}
          </button>
          <button
            type="button"
            onClick={() => setShowVoucherPanel((v) => !v)}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm"
          >
            <Icon name="tag" size={14} />
            Voucher ({vouchers.length})
          </button>
          <button
            type="button"
            onClick={() => setShowRecapPanel((v) => !v)}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm"
          >
            <Icon name="file" size={14} />
            Rekapan Sheet/Form
          </button>
          <button
            type="button"
            onClick={handleResyncPendingSheets}
            disabled={resyncingSheets}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm disabled:opacity-60"
          >
            <Icon name="check" size={14} />
            {resyncingSheets
              ? 'Sync Sheet...'
              : `Sync Sheet Tertunda (${orders.filter((o) => o.sheet_synced === false).length})`}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={orders.length === 0}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm disabled:opacity-50"
          >
            <Icon name="download" size={14} />
            Export CSV ({orders.length})
          </button>
          <button
            type="button"
            onClick={handleTestNotifications}
            disabled={testingNotify}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm disabled:opacity-60"
          >
            <Icon name="bell" size={14} />
            {testingNotify ? 'Mengirim Tes...' : 'Tes Notifikasi'}
          </button>
          <button
            type="button"
            onClick={reload}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Ringkasan Order & Tagihan */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-akv-navy/10 bg-white p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-akv-navy/55">
            Total Order Masuk
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-akv-navy">
            {orders.length}{' '}
            <span className="text-xs font-bold text-akv-navy/60">
              ({billingSummary.done} selesai · {Math.max(0, orders.length - billingSummary.done)} aktif)
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-akv-navy/10 bg-white p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-akv-navy/55">
            Total Nilai Tagihan
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-akv-navy">
            {formatRupiah(billingSummary.quote)}
          </p>
        </div>
        <div className="rounded-2xl border border-akv-blue/20 bg-akv-pale p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-akv-royal">
            Total DP / Terbayar
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-akv-blue">
            {formatRupiah(billingSummary.paid)}
          </p>
          <p className="mt-0.5 text-[11px] font-bold tabular-nums text-akv-navy/65">
            Sisa piutang: {formatRupiah(totalOutstanding)}
          </p>
        </div>
      </div>

      {/* Kartu Keterangan Rekapan Orderan (Admin-Only, Google Sheet & Form 2-Arah) */}
      {showRecapPanel && (
        <form
          onSubmit={handleSaveRecap}
          className="mb-5 rounded-2xl border-2 border-akv-blue/25 bg-white p-5 shadow-soft"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-akv-navy">
                Keterangan Rekapan Orderan (Google Sheet &amp; Form 2-Arah)
              </h2>
              <p className="mt-0.5 text-xs text-akv-navy/65">
                Khusus internal Admin (tidak pernah tampil ke publik kecuali URL Google Form Pembeli bila dicentang). Script setup 1-klik tersedia di <code className="font-mono font-bold text-akv-royal">scripts/google-apps-script/akv-order-sync.gs</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestSheetSync}
              disabled={testingSheet}
              className="btn-secondary !py-2 !text-xs disabled:opacity-60"
            >
              <Icon name="check" size={13} />
              {testingSheet ? 'Menguji Sinkron...' : 'Tes Sinkron Sheet'}
            </button>
          </div>

          {sheetTestResult && (
            <div className="mt-3 rounded-xl border border-akv-blue/20 bg-akv-pale p-3 text-xs font-semibold text-akv-navy">
              {sheetTestResult.ok
                ? `Sinkronisasi Google Sheet 2-Arah AKTIF! Sheet target: "${sheetTestResult.sheetName || 'Rekap Order AKV'}".`
                : sheetTestResult.skipped
                  ? 'Sinkronisasi belum aktif. Tambahkan env GOOGLE_APPS_SCRIPT_URL dan GOOGLE_WEBHOOK_SECRET di Vercel.'
                  : `Gagal sinkron: ${sheetTestResult.error || 'cek URL /exec dan WEBHOOK_SECRET.'}`}
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { key: 'google_sheet_url', label: 'URL Google Spreadsheet Rekapan (Admin Only)', placeholder: 'https://docs.google.com/spreadsheets/d/...' },
              { key: 'google_form_buyer_url', label: 'URL Google Form Pembeli (Opsional Publik)', placeholder: 'https://docs.google.com/forms/d/e/.../viewform' },
              { key: 'google_form_edit_url', label: 'URL Google Form Edit (Admin Only)', placeholder: 'https://docs.google.com/forms/d/.../edit' },
              { key: 'google_apps_script_url', label: 'URL Google Apps Script /exec (Admin Only)', placeholder: 'https://script.google.com/macros/s/.../exec' },
            ].map((fld) => (
              <div key={fld.key}>
                <Field label={fld.label}>
                  <input
                    className={inputCls}
                    value={recap[fld.key] || ''}
                    placeholder={fld.placeholder}
                    onChange={(e) => setRecap((r) => ({ ...r, [fld.key]: e.target.value }))}
                  />
                </Field>
                {recap[fld.key] && (
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] font-bold">
                    <a
                      href={recap[fld.key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-akv-blue hover:underline"
                    >
                      Buka Link
                    </a>
                    <span className="text-akv-navy/30">·</span>
                    <button
                      type="button"
                      onClick={() => handleCopyRecapUrl(fld.key, recap[fld.key])}
                      className="text-akv-royal hover:underline"
                    >
                      {copiedRecapKey === fld.key ? 'Disalin!' : 'Salin URL'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-akv-navy/10 pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-akv-navy">
              <input
                type="checkbox"
                checked={Boolean(recap.show_gform_on_order)}
                onChange={(e) => setRecap((r) => ({ ...r, show_gform_on_order: e.target.checked }))}
                className="h-4 w-4 accent-akv-blue"
              />
              <span>Tampilkan tombol alternatif Google Form di halaman /order publik</span>
            </label>
            <button type="submit" disabled={savingRecap} className="btn-primary !py-2 !text-xs disabled:opacity-60">
              {savingRecap ? 'Menyimpan...' : 'Simpan Link Rekapan'}
            </button>
          </div>
        </form>
      )}

      {/* Panel Manajemen Voucher Promo (Admin-Only -> Potong Tagihan & Invoice PDF) */}
      {showVoucherPanel && (
        <div className="mb-5 rounded-2xl border-2 border-akv-blue/25 bg-white p-5 shadow-soft">
          <h2 className="text-base font-extrabold text-akv-navy">
            Voucher Promo (Khusus Admin &amp; Invoice PDF)
          </h2>
          <p className="mt-0.5 text-xs text-akv-navy/65">
            Buat kode promo di sini, lalu pilih langsung di bagian Tagihan &amp; Invoice tiap order agar potongan diskon dan Total Netto terhitung otomatis di PDF Invoice A4.
          </p>

          <form onSubmit={handleSaveVoucher} className="mt-4 grid gap-3 sm:grid-cols-3">
            <Field label="Kode Voucher *">
              <input
                required
                className={`${inputCls} uppercase font-mono`}
                value={voucherForm.code}
                placeholder="Contoh: HEMAT20"
                onChange={(e) => setVoucherForm((v) => ({ ...v, code: normalizeVoucherCode(e.target.value) }))}
              />
            </Field>
            <Field label="Tipe Potongan">
              <select
                className={inputCls}
                value={voucherForm.discount_type}
                onChange={(e) => setVoucherForm((v) => ({ ...v, discount_type: e.target.value }))}
              >
                <option value="percent">Persentase (%)</option>
                <option value="fixed">Nominal Tetap (Rp)</option>
              </select>
            </Field>
            <Field label={voucherForm.discount_type === 'percent' ? 'Persen Diskon (1-100)' : 'Nominal Diskon (Rp)'}>
              <input
                required
                inputMode="numeric"
                className={inputCls}
                value={voucherForm.discount_value}
                placeholder={voucherForm.discount_type === 'percent' ? '15' : '25000'}
                onChange={(e) => setVoucherForm((v) => ({ ...v, discount_value: e.target.value.replace(/\D/g, '') }))}
              />
            </Field>
            <Field label="Minimal Tagihan (Rp, 0 = bebas)">
              <input
                inputMode="numeric"
                className={inputCls}
                value={voucherForm.min_amount}
                placeholder="0"
                onChange={(e) => setVoucherForm((v) => ({ ...v, min_amount: e.target.value.replace(/\D/g, '') }))}
              />
            </Field>
            <Field label="Batas Kuota (0 = tanpa batas)">
              <input
                inputMode="numeric"
                className={inputCls}
                value={voucherForm.max_uses}
                placeholder="0"
                onChange={(e) => setVoucherForm((v) => ({ ...v, max_uses: e.target.value.replace(/\D/g, '') }))}
              />
            </Field>
            <Field label="Cakupan Layanan">
              <select
                className={inputCls}
                value={voucherForm.service_scope}
                onChange={(e) => setVoucherForm((v) => ({ ...v, service_scope: e.target.value }))}
              >
                <option value="all">Semua 6 Layanan</option>
                {ORDER_SERVICES.map((svc) => (
                  <option key={svc.key} value={svc.key}>{svc.shortId}</option>
                ))}
              </select>
            </Field>
            <Field label="Tanggal Kedaluwarsa (opsional)">
              <input
                type="date"
                className={inputCls}
                value={voucherForm.expires_at}
                onChange={(e) => setVoucherForm((v) => ({ ...v, expires_at: e.target.value }))}
              />
            </Field>
            <div className="flex items-end sm:col-span-2 justify-end">
              <button type="submit" disabled={savingVoucher} className="btn-primary !py-2.5 !text-xs disabled:opacity-60">
                {savingVoucher ? 'Menyimpan...' : '+ Simpan Voucher Promo'}
              </button>
            </div>
          </form>

          {vouchers.length > 0 && (
            <div className="mt-4 divide-y divide-akv-navy/10 rounded-xl border border-akv-navy/10 bg-akv-pale/50">
              {vouchers.map((v) => (
                <div key={v.code} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-akv-navy px-2.5 py-0.5 font-mono font-extrabold text-white">
                      {v.code}
                    </span>
                    <span className="font-extrabold text-akv-blue">
                      {v.discount_type === 'percent' ? `${v.discount_value}%` : formatRupiah(v.discount_value)}
                    </span>
                    <span className="text-akv-navy/65">
                      Scope: {v.service_scope === 'all' ? 'Semua' : v.service_scope}
                      {Number(v.min_amount) > 0 ? ` · Min ${formatRupiah(v.min_amount)}` : ''}
                      {Number(v.max_uses) > 0 ? ` · Kuota ${v.used_count || 0}/${v.max_uses}` : ` · Dipakai ${v.used_count || 0}x`}
                      {v.expires_at ? ` · Exp ${v.expires_at}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleVoucher(v)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        v.active ? 'bg-akv-light text-akv-royal' : 'bg-white text-akv-navy/50 border border-akv-navy/15'
                      }`}
                    >
                      {v.active ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVoucher(v.code)}
                      className="text-[11px] font-bold text-akv-navy/55 hover:text-akv-royal"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hasil Tes Notifikasi Telegram & Email */}
      {notifyResult && (
        <div className="mb-4 rounded-2xl border border-akv-blue/25 bg-white p-4 text-xs">
          <div className="flex items-start justify-between gap-3">
            <p className="font-extrabold text-akv-navy">Status Koneksi Notifikasi Order Otomatis</p>
            <button
              type="button"
              onClick={() => setNotifyResult(null)}
              className="font-bold text-akv-navy/50 hover:text-akv-navy"
              aria-label="Tutup status notifikasi"
            >
              Tutup
            </button>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-akv-pale p-3">
              <p className="font-extrabold text-akv-navy">Telegram Bot</p>
              <p className="mt-0.5 text-akv-navy/75">
                {notifyResult.telegram?.sent
                  ? 'Berhasil terkirim! Cek chat Telegram bot kamu.'
                  : notifyResult.telegram?.skipped
                    ? 'Belum aktif. Tambahkan env TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID di Vercel.'
                    : `Gagal (${notifyResult.telegram?.reason || 'cek token/chat ID'}).`}
              </p>
            </div>
            <div className="rounded-xl bg-akv-pale p-3">
              <p className="font-extrabold text-akv-navy">Email (Resend)</p>
              <p className="mt-0.5 text-akv-navy/75">
                {notifyResult.email?.sent
                  ? `Berhasil terkirim ke ${notifyResult.email.to || 'email admin'}!`
                  : notifyResult.email?.skipped
                    ? 'Belum aktif. Tambahkan env RESEND_API_KEY (dan opsional NOTIFY_EMAIL_TO) di Vercel.'
                    : `Gagal (${notifyResult.email?.reason || 'cek API key Resend'}).`}
              </p>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="mb-4 rounded-xl border border-akv-blue/25 bg-akv-light/70 px-4 py-2.5 text-xs font-extrabold text-akv-blue">
          {notice}
        </div>
      )}
      {warning && (
        <div className="mb-4 rounded-xl border border-akv-blue/20 bg-white px-4 py-2.5 text-xs font-semibold text-akv-royal">
          {warning}
        </div>
      )}

      {/* Form Tambah Order Manual (Hybrid WA Workflow) */}
      {showManualForm && (
        <form
          onSubmit={handleCreateManual}
          className="mb-6 rounded-2xl border-2 border-akv-blue/25 bg-white p-5 shadow-soft"
        >
          <h2 className="text-base font-extrabold text-akv-navy">
            Buat Order Manual (Klien Deal via WhatsApp)
          </h2>
          <p className="mt-0.5 text-xs text-akv-navy/60">
            Kode order format AKV-BLNNN-XXXX akan dibuat otomatis saat disimpan.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Nama Pemesan / PIC *">
              <input
                required
                className={inputCls}
                value={manual.buyer_name}
                placeholder="Contoh: Nadia Kusuma"
                onChange={(e) => setManual((m) => ({ ...m, buyer_name: e.target.value }))}
              />
            </Field>
            <Field label="No. WhatsApp Buyer">
              <input
                className={inputCls}
                value={manual.buyer_whatsapp}
                placeholder="Contoh: 081234567890"
                onChange={(e) => setManual((m) => ({ ...m, buyer_whatsapp: e.target.value }))}
              />
            </Field>
            <Field label="Instansi / Brand">
              <input
                className={inputCls}
                value={manual.organization}
                placeholder="Contoh: Poltekkes Tasikmalaya"
                onChange={(e) => setManual((m) => ({ ...m, organization: e.target.value }))}
              />
            </Field>
            <Field label="Nama Acara / Proyek *">
              <input
                required
                className={inputCls}
                value={manual.event_name}
                placeholder="Contoh: Kuliah Tamu Nasional Gizi 2026"
                onChange={(e) => setManual((m) => ({ ...m, event_name: e.target.value }))}
              />
            </Field>
            <Field label="Kategori Layanan">
              <select
                className={inputCls}
                value={manual.service_type || 'bumper'}
                onChange={(e) => {
                  const nextSvc = getOrderService(e.target.value)
                  setManual((m) => ({
                    ...m,
                    service_type: nextSvc.key,
                    bumper_type: nextSvc.subTypesId[0],
                    screen_ratio: nextSvc.formatsId[0],
                    duration: nextSvc.scopesId[0],
                  }))
                }}
              >
                {ORDER_SERVICES.map((svc) => (
                  <option key={svc.key} value={svc.key}>{svc.labelId}</option>
                ))}
              </select>
            </Field>
            <Field label="Jenis / Paket Layanan">
              <select
                className={inputCls}
                value={manual.bumper_type}
                onChange={(e) => setManual((m) => ({ ...m, bumper_type: e.target.value }))}
              >
                {getOrderService(manual.service_type).subTypesId.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </Field>
            <Field label="Target Deadline">
              <input
                className={inputCls}
                value={manual.deadline_date}
                placeholder="Contoh: 18 Des 2026"
                onChange={(e) => setManual((m) => ({ ...m, deadline_date: e.target.value }))}
              />
            </Field>
            <Field label="Tahap Awal">
              <select
                className={inputCls}
                value={manual.stage_step}
                onChange={(e) => setManual((m) => ({ ...m, stage_step: Number(e.target.value) }))}
              >
                {BUMPER_STAGES.map((st) => (
                  <option key={st.step} value={st.step}>{st.step}. {st.labelId}</option>
                ))}
              </select>
            </Field>
            <Field label="Estimasi Selesai">
              <input
                className={inputCls}
                value={manual.estimated_finish}
                placeholder="Contoh: 2 hari kerja (16 Des 2026)"
                onChange={(e) => setManual((m) => ({ ...m, estimated_finish: e.target.value }))}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Alur Adegan / Referensi / Catatan Singkat">
                <textarea
                  rows={2}
                  className={inputCls}
                  value={manual.storyboard_flow}
                  placeholder="Ringkasan alur atau permintaan klien dari chat WA..."
                  onChange={(e) => setManual((m) => ({ ...m, storyboard_flow: e.target.value }))}
                />
              </Field>
            </div>
            <Field label="Link Referensi (opsional)">
              <input
                className={inputCls}
                value={manual.reference_link}
                placeholder="https://youtu.be/..."
                onChange={(e) => setManual((m) => ({ ...m, reference_link: e.target.value }))}
              />
            </Field>
            <Field label="Link Drive Aset (opsional)">
              <input
                className={inputCls}
                value={manual.assets_drive_link}
                placeholder="https://drive.google.com/..."
                onChange={(e) => setManual((m) => ({ ...m, assets_drive_link: e.target.value }))}
              />
            </Field>
            <Field label="Total Harga Deal (Rp, opsional)">
              <input
                inputMode="numeric"
                className={inputCls}
                value={manual.quote_amount}
                placeholder="Contoh: 150000"
                onChange={(e) => setManual((m) => ({ ...m, quote_amount: e.target.value.replace(/\D/g, '') }))}
              />
            </Field>
            <Field label="DP / Terbayar (Rp, opsional)">
              <input
                inputMode="numeric"
                className={inputCls}
                value={manual.dp_amount}
                placeholder="Contoh: 75000"
                onChange={(e) => setManual((m) => ({ ...m, dp_amount: e.target.value.replace(/\D/g, '') }))}
              />
            </Field>
            <Field label="Status Pembayaran Awal">
              <select
                className={inputCls}
                value={manual.payment_status}
                onChange={(e) => setManual((m) => ({ ...m, payment_status: e.target.value }))}
              >
                {Object.values(PAYMENT_STATUS_META).map((pm) => (
                  <option key={pm.key} value={pm.key}>{pm.labelId}</option>
                ))}
              </select>
            </Field>
            <Field label="Catatan Invoice (opsional)">
              <input
                className={inputCls}
                value={manual.invoice_note}
                placeholder="Contoh: Termasuk revisi 2x dan versi loop"
                onChange={(e) => setManual((m) => ({ ...m, invoice_note: e.target.value }))}
              />
            </Field>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="btn-secondary !py-2 !text-xs"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary !py-2 !text-xs">
              Simpan & Buat Kode Order
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kode order, nama buyer, atau proyek..."
          className={`${inputCls} sm:min-w-[220px] sm:flex-1`}
        />
        <select
          className={`${inputCls} sm:w-44`}
          value={filterService}
          onChange={(e) => setFilterService(e.target.value)}
        >
          <option value="all">Semua Layanan ({orders.length})</option>
          {ORDER_SERVICES.map((svc) => (
            <option key={svc.key} value={svc.key}>{svc.shortId}</option>
          ))}
        </select>
        <select
          className={`${inputCls} sm:w-44`}
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value)}
        >
          <option value="all">Semua Tahap</option>
          {BUMPER_STAGES.map((st) => (
            <option key={st.step} value={st.step}>
              Tahap {st.step}: {st.labelId}
            </option>
          ))}
        </select>
        <select
          className={`${inputCls} sm:w-40`}
          value={filterPayment}
          onChange={(e) => setFilterPayment(e.target.value)}
        >
          <option value="all">Semua Pembayaran</option>
          {Object.values(PAYMENT_STATUS_META).map((pm) => (
            <option key={pm.key} value={pm.key}>{pm.labelId}</option>
          ))}
        </select>
      </div>

      {/* Order Cards */}
      {loading ? (
        <div className="rounded-2xl border border-akv-navy/10 bg-white p-8 text-center text-sm font-bold text-akv-navy/50">
          Memuat daftar order bumper...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-akv-navy/10 bg-white p-8 text-center text-sm text-akv-navy/60">
          Belum ada order bumper yang sesuai filter. Bagikan <span className="font-bold text-akv-blue">/order-bumper</span> ke buyer atau klik "+ Buat Order Manual".
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ord) => {
            const trackUrl = `${window.location.origin}/lacak-order/${encodeURIComponent(ord.order_code)}`
            const invoiceUrl = getOrderInvoiceUrl(ord)
            const svcObj = getOrderService(ord.service_type)
            const stageObj = BUMPER_STAGES.find((s) => s.step === Number(ord.stage_step)) || BUMPER_STAGES[0]
            const quoteVal = parseRupiahInput(ord.quote_amount)
            const discountVal = Math.min(quoteVal, parseRupiahInput(ord.discount_amount))
            const netVal = Math.max(0, quoteVal - discountVal)
            const payStatus = PAYMENT_STATUS_META[ord.payment_status] ? ord.payment_status : 'unpaid'
            const paidVal = payStatus === 'paid' && netVal > 0 ? netVal : parseRupiahInput(ord.dp_amount)
            const balanceVal = Math.max(0, netVal - paidVal)
            const payMeta = getPaymentStatusMeta(payStatus)
            const payPillCls =
              payStatus === 'paid'
                ? 'bg-akv-blue text-white'
                : payStatus === 'dp_paid'
                  ? 'bg-akv-light text-akv-royal'
                  : payStatus === 'pending_verification'
                    ? 'bg-akv-royal text-white'
                    : 'bg-akv-pale text-akv-navy border border-akv-navy/15'
            return (
              <div
                key={ord.order_code}
                className="rounded-2xl border border-akv-navy/10 bg-white p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-akv-navy/10 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-akv-blue/10 px-3 py-1 font-mono text-xs font-extrabold text-akv-blue">
                        {ord.order_code}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-akv-navy/12 bg-akv-pale px-2.5 py-0.5 text-[11px] font-extrabold text-akv-navy">
                        <Icon name={svcObj.icon} size={11} className="text-akv-blue" />
                        {svcObj.shortId}
                      </span>
                      <span className="rounded-full bg-akv-navy px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {stageObj.step}/6 · {stageObj.labelId}
                      </span>
                      {ord.sheet_synced === false && (
                        <span className="rounded-full border border-akv-royal/30 bg-akv-pale px-2.5 py-0.5 text-[10px] font-extrabold text-akv-royal">
                          Sheet Tertunda
                        </span>
                      )}
                      {(quoteVal > 0 || paidVal > 0 || payStatus === 'pending_verification') && (
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${payPillCls}`}>
                          {payMeta.labelId} · {formatRupiah(netVal)}
                          {discountVal > 0 ? ` (${ord.voucher_code})` : ''}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-akv-navy">{ord.event_name}</h3>
                    <p className="text-xs font-semibold text-akv-navy/65">
                      {ord.buyer_name} · WA: <span className="font-mono text-akv-navy">{ord.buyer_whatsapp || '-'}</span>
                      {ord.organization ? ` · ${ord.organization}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={trackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-akv-navy/15 bg-white px-3 py-1.5 text-[11px] font-bold text-akv-navy hover:border-akv-blue hover:text-akv-blue"
                    >
                      Buka Lacak
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyTrackLink(ord.order_code)}
                      className="rounded-full border border-akv-navy/15 bg-akv-pale/70 px-3 py-1.5 text-[11px] font-extrabold text-akv-navy hover:border-akv-blue hover:text-akv-blue"
                    >
                      {copiedCode === ord.order_code ? 'Link Disalin!' : 'Salin Link Lacak'}
                    </button>
                    <a
                      href={buildAdminWaUpdateLink(ord, trackUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-akv-blue px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-akv-blue-dark"
                    >
                      <Icon name="whatsapp" size={13} />
                      Kirim Update WA
                    </a>
                  </div>
                </div>

                {/* Banner Verifikasi Transfer Manual 1-Klik (muncul saat buyer sudah konfirmasi transfer) */}
                {payStatus === 'pending_verification' && (
                  <div className="mt-3.5 flex flex-col justify-between gap-3 rounded-xl border-2 border-akv-blue/35 bg-akv-light/70 p-4 sm:flex-row sm:items-center">
                    <div className="text-xs text-akv-navy">
                      <p className="font-extrabold text-akv-royal">
                        Konfirmasi Transfer Manual Masuk (Menunggu Verifikasi 1-Klik)
                      </p>
                      <p className="mt-1 font-semibold">
                        Pengirim: <span className="font-extrabold">{ord.transfer_sender_name || '-'}</span>
                        {' · '}Nominal: <span className="font-extrabold tabular-nums">{formatRupiah(ord.transfer_amount || 0)}</span>
                        {ord.transfer_reference ? ` · Ref: ${ord.transfer_reference}` : ''}
                      </p>
                      {ord.transfer_note && (
                        <p className="mt-0.5 text-akv-navy/75">Catatan buyer: {ord.transfer_note}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={verifyingCode === ord.order_code}
                        onClick={() => handleVerifyTransfer(ord, 'dp_paid')}
                        className="rounded-full bg-akv-blue px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-akv-blue-dark disabled:opacity-60"
                      >
                        Verifikasi DP
                      </button>
                      <button
                        type="button"
                        disabled={verifyingCode === ord.order_code}
                        onClick={() => handleVerifyTransfer(ord, 'paid')}
                        className="rounded-full bg-akv-navy px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-akv-royal disabled:opacity-60"
                      >
                        Verifikasi Lunas
                      </button>
                      <button
                        type="button"
                        disabled={verifyingCode === ord.order_code}
                        onClick={() => handleVerifyTransfer(ord, 'reject')}
                        className="rounded-full border border-akv-navy/20 bg-white px-3 py-1.5 text-[11px] font-bold text-akv-navy hover:border-akv-royal hover:text-akv-royal disabled:opacity-60"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                )}

                {/* Brief & Links Full View (Admin Only) */}
                <div className="mt-3.5 grid gap-2.5 rounded-xl bg-akv-pale/60 p-3.5 text-xs sm:grid-cols-2">
                  <div><span className="font-bold text-akv-navy/55">Jenis:</span> <span className="font-semibold text-akv-navy">{ord.bumper_type || '-'}</span></div>
                  <div><span className="font-bold text-akv-navy/55">Deadline:</span> <span className="font-semibold text-akv-navy">{ord.deadline_date || '-'}</span></div>
                  <div><span className="font-bold text-akv-navy/55">Rasio / Durasi:</span> <span className="font-semibold text-akv-navy">{[ord.screen_ratio, ord.duration].filter(Boolean).join(' · ') || '-'}</span></div>
                  <div><span className="font-bold text-akv-navy/55">Gaya / Warna:</span> <span className="font-semibold text-akv-navy">{[ord.visual_style, ord.color_palette].filter(Boolean).join(' · ') || '-'}</span></div>
                  {ord.must_include_text && (
                    <div className="sm:col-span-2">
                      <span className="font-bold text-akv-navy/55">Teks Wajib:</span>{' '}
                      <span className="whitespace-pre-line font-semibold text-akv-navy">{ord.must_include_text}</span>
                    </div>
                  )}
                  {ord.storyboard_flow && (
                    <div className="sm:col-span-2">
                      <span className="font-bold text-akv-navy/55">Alur Adegan:</span>{' '}
                      <span className="whitespace-pre-line font-semibold text-akv-navy">{ord.storyboard_flow}</span>
                    </div>
                  )}
                  <div>
                    <span className="font-bold text-akv-navy/55">Link Referensi: </span>
                    {(() => {
                      const urls = parseExternalUrls(ord.reference_link)
                      if (urls.length > 0) {
                        return (
                          <span className="inline-flex flex-wrap gap-1.5">
                            {urls.map((href, idx) => (
                              <a
                                key={href}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-akv-blue underline break-all"
                              >
                                {urls.length > 1 ? `Referensi #${idx + 1}` : href}
                              </a>
                            ))}
                          </span>
                        )
                      }
                      return ord.reference_link ? (
                        <span className="font-semibold text-akv-navy break-all">{ord.reference_link}</span>
                      ) : (
                        <span className="text-akv-navy/45">-</span>
                      )
                    })()}
                  </div>
                  <div>
                    <span className="font-bold text-akv-navy/55">Link Drive Aset: </span>
                    {(() => {
                      const urls = parseExternalUrls(ord.assets_drive_link)
                      if (urls.length > 0) {
                        return (
                          <span className="inline-flex flex-wrap gap-1.5">
                            {urls.map((href, idx) => (
                              <a
                                key={href}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-akv-blue underline break-all"
                              >
                                {urls.length > 1 ? `Drive #${idx + 1}` : href}
                              </a>
                            ))}
                          </span>
                        )
                      }
                      return ord.assets_drive_link ? (
                        <span className="font-semibold text-akv-navy break-all">{ord.assets_drive_link}</span>
                      ) : (
                        <span className="text-akv-navy/45">-</span>
                      )
                    })()}
                  </div>
                  {ord.buyer_questions && (
                    <div className="sm:col-span-2 rounded-lg border border-akv-blue/20 bg-white p-2.5">
                      <span className="font-extrabold text-akv-blue">Pertanyaan Buyer: </span>
                      <span className="whitespace-pre-line font-semibold text-akv-navy">{ord.buyer_questions}</span>
                    </div>
                  )}
                </div>

                {/* Progress Update Controls */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Tahap Progres (1-6)">
                    <select
                      className={inputCls}
                      value={ord.stage_step}
                      onChange={(e) => patchOrderLocal(ord.order_code, { stage_step: Number(e.target.value) })}
                    >
                      {BUMPER_STAGES.map((st) => (
                        <option key={st.step} value={st.step}>{st.step}. {st.labelId}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Estimasi Selesai">
                    <input
                      className={inputCls}
                      value={ord.estimated_finish || ''}
                      placeholder="Contoh: 18 Des 2026 sore / 2 hari kerja"
                      onChange={(e) => patchOrderLocal(ord.order_code, { estimated_finish: e.target.value })}
                    />
                  </Field>
                  <Field label="No. WA Buyer">
                    <input
                      className={inputCls}
                      value={ord.buyer_whatsapp || ''}
                      placeholder="081234567890"
                      onChange={(e) => patchOrderLocal(ord.order_code, { buyer_whatsapp: e.target.value })}
                    />
                  </Field>
                  <Field label="Target Deadline">
                    <input
                      className={inputCls}
                      value={ord.deadline_date || ''}
                      placeholder="Contoh: 18 Des 2026"
                      onChange={(e) => patchOrderLocal(ord.order_code, { deadline_date: e.target.value })}
                    />
                  </Field>
                  <Field label="Link Referensi (opsional)">
                    <input
                      className={inputCls}
                      value={ord.reference_link || ''}
                      placeholder="https://youtu.be/..."
                      onChange={(e) => patchOrderLocal(ord.order_code, { reference_link: e.target.value })}
                    />
                  </Field>
                  <Field label="Link Drive Aset (opsional)">
                    <input
                      className={inputCls}
                      value={ord.assets_drive_link || ''}
                      placeholder="https://drive.google.com/..."
                      onChange={(e) => patchOrderLocal(ord.order_code, { assets_drive_link: e.target.value })}
                    />
                  </Field>
                  <Field label="Catatan Progres Tim (tampil di halaman lacak)">
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={ord.admin_notes || ''}
                      placeholder="Contoh: Storyboard oke, sedang tahap render animasi intro..."
                      onChange={(e) => patchOrderLocal(ord.order_code, { admin_notes: e.target.value })}
                    />
                  </Field>
                  <Field label="Jawaban Pertanyaan Buyer (tampil di halaman lacak)">
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={ord.admin_reply || ''}
                      placeholder="Contoh: Bisa kak, versi loop tanpa suara sudah termasuk bonus paket..."
                      onChange={(e) => patchOrderLocal(ord.order_code, { admin_reply: e.target.value })}
                    />
                  </Field>
                </div>

                {/* Tagihan & Invoice PDF Controls */}
                <div className="mt-4 rounded-xl border border-akv-blue/20 bg-akv-pale/75 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <div>
                      <p className="text-xs font-extrabold text-akv-navy">
                        Tagihan &amp; Invoice ({formatInvoiceNumber(ord.order_code)})
                      </p>
                      <p className="text-[11px] text-akv-navy/65">
                        Rekening / QRIS tidak pernah tampil di PDF publik (tetap dikirim manual lewat WA).
                      </p>
                    </div>
                    <div className="rounded-full bg-white px-3 py-1 text-xs font-extrabold tabular-nums text-akv-royal border border-akv-blue/15">
                      Sisa: {formatRupiah(balanceVal)}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Subtotal Harga (Rp)">
                      <input
                        inputMode="numeric"
                        className={inputCls}
                        value={quoteVal > 0 ? String(quoteVal) : ''}
                        placeholder="Contoh: 150000"
                        onChange={(e) => {
                          const nextQuote = parseRupiahInput(e.target.value)
                          const appliedVoucher = vouchers.find((v) => v.code === ord.voucher_code)
                          const nextDiscount = appliedVoucher
                            ? computeVoucherDiscount(appliedVoucher, nextQuote, ord.service_type).discount
                            : Math.min(nextQuote, discountVal)
                          const nextNet = Math.max(0, nextQuote - nextDiscount)
                          const patch = { quote_amount: nextQuote, discount_amount: nextDiscount }
                          if (payStatus === 'paid') patch.dp_amount = nextNet
                          patchOrderLocal(ord.order_code, patch)
                        }}
                      />
                      <span className="mt-1 block text-[11px] font-semibold tabular-nums text-akv-navy/60">
                        {discountVal > 0
                          ? `Netto: ${formatRupiah(netVal)} (Diskon -${formatRupiah(discountVal)})`
                          : formatRupiah(quoteVal)}
                      </span>
                    </Field>

                    <Field label="DP / Terbayar (Rp)">
                      <input
                        inputMode="numeric"
                        className={inputCls}
                        value={paidVal > 0 ? String(paidVal) : ''}
                        placeholder="Contoh: 75000"
                        onChange={(e) => {
                          const nextDp = parseRupiahInput(e.target.value)
                          let nextStatus = payStatus
                          if (netVal > 0 && nextDp >= netVal) nextStatus = 'paid'
                          else if (nextDp > 0) nextStatus = 'dp_paid'
                          else nextStatus = 'unpaid'
                          patchOrderLocal(ord.order_code, { dp_amount: nextDp, payment_status: nextStatus })
                        }}
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={netVal <= 0}
                          onClick={() =>
                            patchOrderLocal(ord.order_code, {
                              dp_amount: Math.round(netVal * 0.5),
                              payment_status: 'dp_paid',
                            })
                          }
                          className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-akv-royal border border-akv-blue/20 hover:bg-akv-light disabled:opacity-40"
                        >
                          DP 50%
                        </button>
                        <button
                          type="button"
                          disabled={netVal <= 0}
                          onClick={() =>
                            patchOrderLocal(ord.order_code, {
                              dp_amount: netVal,
                              payment_status: 'paid',
                            })
                          }
                          className="rounded-full bg-akv-blue px-2.5 py-0.5 text-[10px] font-extrabold text-white hover:bg-akv-blue-dark disabled:opacity-40"
                        >
                          Lunas 100%
                        </button>
                      </div>
                    </Field>

                    <Field label="Status Pembayaran">
                      <select
                        className={inputCls}
                        value={payStatus}
                        onChange={(e) => {
                          const nextStatus = e.target.value
                          const patch = { payment_status: nextStatus }
                          if (nextStatus === 'paid' && netVal > 0) patch.dp_amount = netVal
                          if (nextStatus === 'unpaid') patch.dp_amount = 0
                          patchOrderLocal(ord.order_code, patch)
                        }}
                      >
                        {Object.values(PAYMENT_STATUS_META).map((pm) => (
                          <option key={pm.key} value={pm.key}>{pm.labelId}</option>
                        ))}
                      </select>
                    </Field>

                    <div className="sm:col-span-3 grid gap-3 sm:grid-cols-2">
                      <Field label="Voucher Promo (Admin-Only)">
                        <select
                          className={inputCls}
                          value={ord.voucher_code || ''}
                          onChange={(e) => {
                            const selectedCode = e.target.value
                            if (!selectedCode) {
                              const patch = { voucher_code: '', discount_amount: 0 }
                              if (payStatus === 'paid' && quoteVal > 0) patch.dp_amount = quoteVal
                              patchOrderLocal(ord.order_code, patch)
                              return
                            }
                            const vObj = vouchers.find((v) => v.code === selectedCode)
                            const calc = computeVoucherDiscount(vObj, quoteVal, ord.service_type)
                            if (!calc.valid) {
                              setWarning(calc.reason)
                              return
                            }
                            setWarning('')
                            const patch = { voucher_code: calc.code, discount_amount: calc.discount }
                            if (payStatus === 'paid' && calc.netTotal > 0) patch.dp_amount = calc.netTotal
                            patchOrderLocal(ord.order_code, patch)
                          }}
                        >
                          <option value="">Tanpa Voucher</option>
                          {vouchers
                            .filter((v) => v.active || v.code === ord.voucher_code)
                            .map((v) => (
                              <option key={v.code} value={v.code}>
                                {v.code} ({v.discount_type === 'percent' ? `${v.discount_value}%` : formatRupiah(v.discount_value)})
                              </option>
                            ))}
                        </select>
                      </Field>

                      <Field label="Catatan Tagihan / Invoice (opsional, tampil di PDF)">
                        <input
                          className={inputCls}
                          value={ord.invoice_note || ''}
                          placeholder="Contoh: Termasuk 2x revisi minor dan versi loop 16:9 siap LED."
                          onChange={(e) => patchOrderLocal(ord.order_code, { invoice_note: e.target.value })}
                        />
                      </Field>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col justify-between gap-3 border-t border-akv-navy/10 pt-3 sm:flex-row sm:items-center">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-akv-navy">
                      <input
                        type="checkbox"
                        checked={Boolean(ord.invoice_public)}
                        onChange={(e) =>
                          patchOrderLocal(ord.order_code, { invoice_public: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-akv-navy/25 accent-akv-blue"
                      />
                      <span>Tampilkan tombol Invoice di halaman Lacak Order buyer</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={invoiceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-akv-navy/15 bg-white px-3 py-1.5 text-[11px] font-extrabold text-akv-navy hover:border-akv-blue hover:text-akv-blue"
                      >
                        <Icon name="printer" size={13} />
                        Cetak PDF Invoice
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyInvoiceLink(ord)}
                        className="rounded-full border border-akv-navy/15 bg-white px-3 py-1.5 text-[11px] font-extrabold text-akv-navy hover:border-akv-blue hover:text-akv-blue"
                      >
                        {copiedInvoiceCode === ord.order_code ? 'Link Invoice Disalin!' : 'Salin Link Invoice'}
                      </button>
                      <a
                        href={buildAdminWaInvoiceLink(ord, invoiceUrl, trackUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-akv-navy px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-akv-blue"
                      >
                        <Icon name="whatsapp" size={13} />
                        Kirim Invoice via WA
                      </a>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-akv-navy/8 pt-3">
                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(ord.order_code)}
                    className="text-xs font-bold text-akv-navy/50 hover:text-akv-royal"
                  >
                    Hapus order
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    {Number(ord.stage_step) < 6 && (
                      <button
                        type="button"
                        disabled={savingCode === ord.order_code}
                        onClick={() => {
                          const nextStep = Math.min(6, Number(ord.stage_step) + 1)
                          const updated = { ...ord, stage_step: nextStep }
                          patchOrderLocal(ord.order_code, { stage_step: nextStep })
                          handleSaveOrder(updated)
                        }}
                        className="btn-secondary !px-4 !py-2 !text-xs disabled:opacity-60"
                      >
                        Lanjut Tahap {Math.min(6, Number(ord.stage_step) + 1)}/6
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingCode === ord.order_code}
                      onClick={() => handleSaveOrder(ord)}
                      className="btn-primary !px-5 !py-2 !text-xs disabled:opacity-60"
                    >
                      {savingCode === ord.order_code ? 'Menyimpan...' : 'Simpan Progres'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ---------- panel tim ---------- */

function TeamPanel() {
  const { teamMembers } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(teamMembers, (list) => list.map((m) => ({ ...m })))
  const { saved, warning, handleSave } = useSaveState(markClean)

  return (
    <PanelShell
      title="Tim"
      hint="Tampil di section Tentang Kami."
      saved={saved}
      warning={warning}
      onSave={() => handleSave({ teamMembers: items })}
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah anggota"
        makeNew={() => ({ name: '', role: '', url: '' })}
        renderFields={(item, patch) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama">
              <input className={inputCls} value={item.name} onChange={(e) => patch({ name: e.target.value })} />
            </Field>
            <Field label="Peran">
              <input className={inputCls} value={item.role} onChange={(e) => patch({ role: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="URL website (opsional)">
                <input className={inputCls} value={item.url || ''} placeholder="https://contoh.com" onChange={(e) => patch({ url: e.target.value })} />
              </Field>
            </div>
          </div>
        )}
      />
    </PanelShell>
  )
}
