import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { isAuthed, logout } from '../admin/auth.js'
import { usePageSeo } from '../utils/seo.js'
import { uploadImageToR2, deleteImageFromR2 } from '../utils/r2Upload.js'
import { formatBytes } from '../utils/imageWebp.js'
import LoginForm from '../admin/LoginForm.jsx'
import Sidebar from '../admin/Sidebar.jsx'
import ArticlesPanel from '../admin/ArticlesPanel.jsx'
import Icon from '../components/ui/Icon.jsx'
import PromoPopup from '../components/PromoPopup.jsx'
import { portfolioFilters, portfolioFolders } from '../data/site.js'
import { hydrateAdminArticles, hydratePromoPopups, resetContent, saveContent, useContent, useContentSyncVersion, waLink } from '../data/store.js'
import {
  BUMPER_STAGES,
  BUMPER_TYPE_OPTIONS,
  DURATION_OPTIONS,
  SCREEN_RATIO_OPTIONS,
  VISUAL_STYLE_OPTIONS,
  adminCreateManualOrder,
  adminDeleteBumperOrder,
  adminFetchBumperOrders,
  adminUpdateBumperOrder,
  buildAdminWaUpdateLink,
  copyTextReliable,
  parseExternalUrls,
} from '../utils/bumperOrders.js'

const ICON_OPTIONS = [
  'palette', 'badge', 'file', 'globe', 'sparkles', 'film', 'video', 'megaphone',
  'compass', 'gem', 'chat', 'zap',
]

export default function Admin() {
  const [authed, setAuthed] = useState(false)
  const [checking, setChecking] = useState(true)

  usePageSeo({
    title: 'Admin Dashboard | AKV',
    robots: 'noindex, nofollow, noarchive',
  })

  useEffect(() => {
    isAuthed().then((ok) => {
      setAuthed(ok)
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
        <p className="text-sm font-bold text-akv-navy/50">Memeriksa sesi…</p>
      </main>
    )
  }

  if (!authed) {
    return (
      <main className="flex min-h-[100svh] items-center justify-center bg-gradient-to-b from-white via-akv-pale to-akv-light px-5">
        <LoginForm onSuccess={() => setAuthed(true)} />
      </main>
    )
  }
  return <Dashboard onLogout={() => setAuthed(false)} />
}

function Dashboard({ onLogout }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('kontak')
  const [resetTick, setResetTick] = useState(0)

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
        {tab === 'orders' && <BumperOrdersPanel key={`orders-${resetTick}`} />}
        {tab === 'artikel' && <ArticlesPanel key={`artikel-${resetTick}`} />}
        {tab === 'testimoni' && <TestimonialsPanel key={`testimoni-${resetTick}`} />}
        {tab === 'faq' && <FaqPanel key={`faq-${resetTick}`} />}
        {tab === 'tim' && <TeamPanel key={`tim-${resetTick}`} />}

        <div className="mt-10 border-t border-akv-navy/10 pt-5">
          <button
            type="button"
            onClick={async () => {
              if (window.confirm('Kembalikan SEMUA konten ke bawaan? Perubahan tersimpan akan dihapus.')) {
                await resetContent()
                setResetTick((n) => n + 1)
              }
            }}
            className="text-xs font-bold text-akv-navy/45 underline-offset-2 transition-colors hover:text-akv-navy hover:underline"
          >
            Reset semua konten ke bawaan
          </button>
        </div>
      </main>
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

/* ---------- panel portofolio ---------- */

const MEDIA_TYPE_OPTIONS = [
  { value: 'image', label: 'Desain / Foto (Gambar)' },
  { value: 'video', label: 'Video / Bumper (YouTube)' },
  { value: 'document', label: 'Dokumen / PPT (Google Drive)' },
  { value: 'website', label: 'Website / UI Sistem' },
]

function PortfolioPanel() {
  const { portfolioItems } = useContent()
  const [items, setItems, markClean] = useSyncedDraft(portfolioItems, (list) => list.map((p) => ({ ...p })))
  const { saved, warning, handleSave } = useSaveState(markClean)
  const categories = portfolioFilters.filter((f) => f !== 'Semua')
  const folderOptions = portfolioFolders.map((f) => f.id)

  return (
    <PanelShell
      title="Portofolio"
      hint="Upload thumbnail WebP super-kompres ke Cloudflare R2, atur folder & tahun, lalu tempel link YouTube atau Google Drive."
      saved={saved}
      warning={warning}
      onSave={() =>
        handleSave({
          portfolioItems: items.map((it, i) => ({
            tone: 'from-akv-blue to-akv-royal',
            ...it,
            id: i + 1,
            folder: it.folder || folderOptions[0],
            year: it.year?.trim() || '2026',
            mediaType: it.mediaType || 'image',
            proofUrl: it.proofUrl?.trim() || '',
            image: it.image?.trim() ? it.image.trim() : null,
            description: it.description?.trim() || '',
          })),
        })
      }
    >
      <CrudList
        items={items}
        setItems={setItems}
        addLabel="Tambah project"
        makeNew={() => ({
          title: '',
          category: categories[0],
          folder: folderOptions[0],
          year: '2026',
          mediaType: 'image',
          proofUrl: '',
          image: '',
          description: '',
          tone: 'from-akv-blue to-akv-royal',
        })}
        renderFields={(item, patch) => (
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
              <Field label="Link Bukti Karya (YouTube / Google Drive / URL Live)">
                <input
                  className={inputCls}
                  value={item.proofUrl || ''}
                  placeholder="https://youtu.be/... atau https://drive.google.com/file/d/.../view"
                  onChange={(e) => patch({ proofUrl: e.target.value })}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Deskripsi singkat (tampil di modal detail)">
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
          </div>
        )}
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

function BumperOrdersPanel() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [warning, setWarning] = useState('')
  const [filterStage, setFilterStage] = useState('all')
  const [query, setQuery] = useState('')
  const [showManualForm, setShowManualForm] = useState(false)
  const [savingCode, setSavingCode] = useState('')
  const [copiedCode, setCopiedCode] = useState('')

  const [manual, setManual] = useState({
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
  })

  const reload = async () => {
    setLoading(true)
    const res = await adminFetchBumperOrders()
    setOrders(res.orders || [])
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
    setSavingCode(order.order_code)
    setNotice('')
    setWarning('')
    const res = await adminUpdateBumperOrder(order)
    if (!res.ok) {
      setWarning(res.error || 'Gagal menyimpan perubahan order.')
      setSavingCode('')
      return
    }
    if (res.warning) setWarning(res.warning)
    if (res.order) {
      patchOrderLocal(order.order_code, res.order)
    }
    setNotice(`Progres ${order.order_code} tersimpan.`)
    setSavingCode('')
    setTimeout(() => setNotice(''), 2500)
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

  const cleanQ = query.trim().toLowerCase()
  const filtered = orders.filter((ord) => {
    if (filterStage !== 'all' && Number(ord.stage_step) !== Number(filterStage)) return false
    if (!cleanQ) return true
    return (
      String(ord.order_code || '').toLowerCase().includes(cleanQ) ||
      String(ord.buyer_name || '').toLowerCase().includes(cleanQ) ||
      String(ord.event_name || '').toLowerCase().includes(cleanQ) ||
      String(ord.organization || '').toLowerCase().includes(cleanQ)
    )
  })

  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-akv-navy">Order Bumper Design</h1>
          <p className="mt-1 text-sm text-akv-navy/60">
            Pantau brief buyer dari /order-bumper, buat order manual untuk klien WhatsApp, perbarui 6 tahap progres, dan jawab pertanyaan buyer.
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
            onClick={reload}
            className="btn-secondary !py-2.5 !text-xs sm:!text-sm"
          >
            Muat Ulang
          </button>
        </div>
      </div>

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
            <Field label="Jenis Bumper">
              <select
                className={inputCls}
                value={manual.bumper_type}
                onChange={(e) => setManual((m) => ({ ...m, bumper_type: e.target.value }))}
              >
                {BUMPER_TYPE_OPTIONS.map((opt) => (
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
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kode order, nama buyer, atau acara..."
          className={`${inputCls} sm:flex-1`}
        />
        <select
          className={`${inputCls} sm:w-64`}
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value)}
        >
          <option value="all">Semua Tahap ({orders.length})</option>
          {BUMPER_STAGES.map((st) => (
            <option key={st.step} value={st.step}>
              Tahap {st.step}: {st.labelId}
            </option>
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
            const stageObj = BUMPER_STAGES.find((s) => s.step === Number(ord.stage_step)) || BUMPER_STAGES[0]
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
                      <span className="rounded-full bg-akv-navy px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {stageObj.step}/6 · {stageObj.labelId}
                      </span>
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
