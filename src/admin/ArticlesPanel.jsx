import { useEffect, useRef, useState } from 'react'
import {
  ARTICLE_CATEGORIES,
  parseBodyToSections,
  sectionsToBodyText,
  slugifyArticle,
} from '../data/articles.js'
import { SERVICE_PAGES } from '../data/servicePages.js'
import { saveContent, useContent, useContentSyncVersion } from '../data/store.js'
import { uploadImageToR2 } from '../utils/r2Upload.js'
import { formatBytes } from '../utils/imageWebp.js'
import Icon from '../components/ui/Icon.jsx'

const inputCls =
  'w-full rounded-xl border-2 border-akv-navy/10 bg-white px-3.5 py-2 text-sm font-medium text-akv-navy transition-colors focus:border-akv-blue focus:outline-none'

function makeNewArticle(nextIndex) {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: Date.now(),
    slug: `panduan-baru-${nextIndex}`,
    category: ARTICLE_CATEGORIES[0],
    cover_image: '/assets/og-akv.webp',
    read_minutes: 4,
    author: 'Zakaria Mujur Prasetyo',
    published_at: today,
    updated_at: today,
    sort_order: nextIndex,
    published: true,
    cta_service_slug: 'jasa-desain-bumper-acara',
    cta_route: '/order-bumper',
    cta_label_id: 'Isi Form Order Bumper',
    cta_label_en: 'Open Bumper Order Form',
    wa_message_id: 'Halo AKV! Saya baru baca panduan di website AKV dan mau konsultasi proyek.',
    wa_message_en: 'Hi AKV! I just read your guide and would like to discuss my project.',
    title_id: 'Judul Panduan Baru AKV',
    title_en: '',
    excerpt_id: 'Ringkasan singkat isi panduan ini untuk pratinjau kartu dan hasil pencarian Google.',
    excerpt_en: '',
    seo_title_id: '',
    seo_desc_id: '',
    sections_id: [
      {
        heading: '1. Poin Utama Pertama',
        paragraphs: ['Tulis penjelasan praktis untuk calon klien di sini.'],
        bullets: ['Checklist poin pertama', 'Checklist poin kedua'],
      },
    ],
    sections_en: [],
    faqs_id: [
      {
        q: 'Pertanyaan yang sering ditanyakan calon klien?',
        a: 'Jawaban lugas dan membantu dari tim AKV.',
      },
    ],
    faqs_en: [],
  }
}

function cloneArticles(list = []) {
  return list.map((a) => ({
    ...a,
    sections_id: (a.sections_id || []).map((s) => ({
      ...s,
      paragraphs: [...(s.paragraphs || [])],
      bullets: [...(s.bullets || [])],
    })),
    sections_en: (a.sections_en || []).map((s) => ({
      ...s,
      paragraphs: [...(s.paragraphs || [])],
      bullets: [...(s.bullets || [])],
    })),
    faqs_id: (a.faqs_id || []).map((f) => ({ ...f })),
    faqs_en: (a.faqs_en || []).map((f) => ({ ...f })),
  }))
}

export default function ArticlesPanel() {
  const { articles: storeArticles = [] } = useContent()
  const syncVersion = useContentSyncVersion()
  const [items, setItems] = useState(() => cloneArticles(storeArticles))
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [bodyDraftId, setBodyDraftId] = useState(() =>
    sectionsToBodyText(storeArticles[0]?.sections_id || [])
  )
  const [bodyDraftEn, setBodyDraftEn] = useState(() =>
    sectionsToBodyText(storeArticles[0]?.sections_en || [])
  )
  const [saved, setSaved] = useState(false)
  const [warning, setWarning] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')
  const dirtyRef = useRef(false)

  useEffect(() => {
    if (!dirtyRef.current) {
      const cloned = cloneArticles(storeArticles)
      setItems(cloned)
      const safeIdx = Math.min(selectedIdx, Math.max(0, cloned.length - 1))
      setSelectedIdx(safeIdx)
      setBodyDraftId(sectionsToBodyText(cloned[safeIdx]?.sections_id || []))
      setBodyDraftEn(sectionsToBodyText(cloned[safeIdx]?.sections_en || []))
    }
  }, [syncVersion, storeArticles]) // eslint-disable-line react-hooks/exhaustive-deps

  const active = items[selectedIdx] || null

  const selectArticle = (idx) => {
    const next = items[idx]
    if (!next) return
    setSelectedIdx(idx)
    setBodyDraftId(sectionsToBodyText(next.sections_id || []))
    setBodyDraftEn(sectionsToBodyText(next.sections_en || []))
    setUploadMsg('')
  }

  const patchActive = (patch) => {
    dirtyRef.current = true
    setSaved(false)
    setItems((prev) => prev.map((it, idx) => (idx === selectedIdx ? { ...it, ...patch } : it)))
  }

  const handleAdd = () => {
    dirtyRef.current = true
    setSaved(false)
    const created = makeNewArticle(items.length + 1)
    const nextList = [created, ...items]
    setItems(nextList)
    setSelectedIdx(0)
    setBodyDraftId(sectionsToBodyText(created.sections_id))
    setBodyDraftEn(sectionsToBodyText(created.sections_en))
  }

  const handleMove = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= items.length) return
    dirtyRef.current = true
    setSaved(false)
    const copy = [...items]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    setItems(copy)
    if (selectedIdx === idx) setSelectedIdx(target)
    else if (selectedIdx === target) setSelectedIdx(idx)
  }

  const handleDelete = (idx) => {
    const target = items[idx]
    if (!target) return
    if (!window.confirm(`Hapus artikel "${target.title_id || target.slug}"?`)) return
    dirtyRef.current = true
    setSaved(false)
    const nextList = items.filter((_, i) => i !== idx)
    setItems(nextList)
    const nextIdx = Math.min(selectedIdx, Math.max(0, nextList.length - 1))
    setSelectedIdx(nextIdx)
    setBodyDraftId(sectionsToBodyText(nextList[nextIdx]?.sections_id || []))
    setBodyDraftEn(sectionsToBodyText(nextList[nextIdx]?.sections_en || []))
  }

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !active) return
    setUploading(true)
    setUploadMsg('')
    try {
      const res = await uploadImageToR2(file, {
        folder: 'articles',
        maxWidth: 1280,
        quality: 0.84,
      })
      patchActive({ cover_image: res.url })
      setUploadMsg(`Terunggah (${formatBytes(res.bytes)} WebP). Klik Simpan untuk mempublikasikan.`)
    } catch (err) {
      setUploadMsg(err?.message || 'Gagal mengunggah gambar cover ke R2.')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveAll = async () => {
    // Pastikan slug unik dan tidak kosong
    const usedSlugs = new Set()
    const cleaned = items.map((art, i) => {
      let baseSlug = slugifyArticle(art.slug || art.title_id || `panduan-${i + 1}`) || `panduan-${i + 1}`
      let uniqueSlug = baseSlug
      let n = 2
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${n}`
        n += 1
      }
      usedSlugs.add(uniqueSlug)
      return {
        ...art,
        slug: uniqueSlug,
        sort_order: i + 1,
        updated_at: new Date().toISOString().slice(0, 10),
      }
    })
    setItems(cleaned)
    const res = await saveContent({ articles: cleaned })
    dirtyRef.current = false
    setWarning(res?.warning || '')
    setSaved(true)
    setTimeout(() => setSaved(false), 2600)
  }

  return (
    <section aria-label="Panduan & Artikel SEO">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-akv-navy">Panduan & Artikel SEO</h1>
          <p className="mt-1 text-xs text-akv-navy/60">
            Kelola artikel dinamis di <code className="rounded bg-white px-1.5 py-0.5">/panduan</code>. Artikel baru langsung tayang di website tanpa perlu deploy ulang.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {saved && (
            <span className="text-xs font-bold text-akv-blue" role="status">
              Tersimpan & cache disegarkan
            </span>
          )}
          <button type="button" onClick={handleAdd} className="btn-secondary !px-4 !py-2 !text-xs">
            + Tambah Artikel
          </button>
          <button type="button" onClick={handleSaveAll} className="btn-primary !px-5 !py-2 !text-sm">
            Simpan Semua
          </button>
        </div>
      </div>

      {warning && (
        <p role="status" className="mb-4 rounded-xl border border-akv-blue/25 bg-akv-light/70 px-4 py-2.5 text-xs font-semibold text-akv-navy">
          {warning}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Daftar Artikel Kiri */}
        <div className="space-y-2 lg:col-span-4">
          {items.map((art, idx) => {
            const isSel = idx === selectedIdx
            return (
              <div
                key={`${art.slug}-${idx}`}
                className={`rounded-2xl border-2 p-3.5 transition-colors ${
                  isSel ? 'border-akv-blue bg-white' : 'border-transparent bg-white/80 hover:bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectArticle(idx)}
                  className="block w-full text-left"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-akv-blue">{art.category}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        art.published ? 'bg-akv-light text-akv-royal' : 'bg-akv-pale text-akv-navy/55'
                      }`}
                    >
                      {art.published ? 'Tayang' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-extrabold text-akv-navy">
                    {art.title_id || '(Tanpa Judul)'}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-akv-navy/50">/panduan/{art.slug}</p>
                </button>

                <div className="mt-2.5 flex items-center justify-between border-t border-akv-navy/8 pt-2 text-[11px] font-bold">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      className="text-akv-navy/60 hover:text-akv-blue disabled:opacity-30"
                    >
                      Naik
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="text-akv-navy/60 hover:text-akv-blue disabled:opacity-30"
                    >
                      Turun
                    </button>
                    <a
                      href={`/panduan/${art.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-akv-blue hover:underline"
                    >
                      Buka
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(idx)}
                    className="text-akv-navy/45 hover:text-akv-royal"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Editor Artikel Kanan */}
        {active && (
          <div className="space-y-4 rounded-2xl bg-white p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-akv-navy/10 pb-4">
              <div>
                <p className="text-sm font-extrabold text-akv-navy">Edit Artikel Panduan</p>
                <p className="text-xs text-akv-navy/55">
                  Format isi: awali baris dengan <code>## </code> untuk subjudul, <code>- </code> untuk daftar checklist.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-akv-pale px-3.5 py-1.5 text-xs font-extrabold text-akv-navy">
                <input
                  type="checkbox"
                  checked={Boolean(active.published)}
                  onChange={(e) => patchActive({ published: e.target.checked })}
                  className="h-4 w-4 accent-akv-blue"
                />
                <span>Tayang di /panduan</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Judul Artikel (ID)</span>
                <input
                  className={inputCls}
                  value={active.title_id || ''}
                  onChange={(e) => patchActive({ title_id: e.target.value })}
                  placeholder="Contoh: Panduan Ukuran Layar LED Bumper Acara"
                />
              </label>

              <label className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-bold text-akv-navy/70">
                  <span>Slug URL (/panduan/...)</span>
                  <button
                    type="button"
                    onClick={() => patchActive({ slug: slugifyArticle(active.title_id) })}
                    className="text-[11px] text-akv-blue hover:underline"
                  >
                    Buat dari judul
                  </button>
                </span>
                <input
                  className={inputCls}
                  value={active.slug || ''}
                  onChange={(e) => patchActive({ slug: slugifyArticle(e.target.value) })}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Kategori</span>
                <select
                  className={inputCls}
                  value={active.category || ARTICLE_CATEGORIES[0]}
                  onChange={(e) => patchActive({ category: e.target.value })}
                >
                  {ARTICLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Penulis</span>
                <input
                  className={inputCls}
                  value={active.author || ''}
                  onChange={(e) => patchActive({ author: e.target.value })}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Estimasi Baca (menit)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className={inputCls}
                  value={active.read_minutes || 4}
                  onChange={(e) => patchActive({ read_minutes: Number(e.target.value) || 4 })}
                />
              </label>

              {/* Cover Image */}
              <div className="sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Gambar Cover (WebP / Upload R2)</span>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <input
                    className={inputCls}
                    value={active.cover_image || ''}
                    onChange={(e) => patchActive({ cover_image: e.target.value })}
                    placeholder="/assets/portfolio/... atau https://..."
                  />
                  <label className="btn-secondary shrink-0 cursor-pointer !px-4 !py-2 !text-xs">
                    <Icon name="image" size={14} />
                    {uploading ? 'Mengunggah...' : 'Upload WebP'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploadMsg && <p className="mt-1 text-[11px] font-semibold text-akv-blue">{uploadMsg}</p>}
              </div>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Ringkasan Singkat (ID)</span>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={active.excerpt_id || ''}
                  onChange={(e) => patchActive({ excerpt_id: e.target.value })}
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">
                  Isi Panduan (ID: pakai ## Subjudul dan - Poin)
                </span>
                <textarea
                  rows={10}
                  className={`${inputCls} font-mono text-xs leading-relaxed`}
                  value={bodyDraftId}
                  onChange={(e) => {
                    const val = e.target.value
                    setBodyDraftId(val)
                    patchActive({ sections_id: parseBodyToSections(val) })
                  }}
                />
              </label>

              {/* CTA Konversi */}
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Layanan Terkait (Sidebar CTA)</span>
                <select
                  className={inputCls}
                  value={active.cta_service_slug || ''}
                  onChange={(e) => {
                    const slug = e.target.value
                    const svc = SERVICE_PAGES.find((s) => s.slug === slug)
                    patchActive({
                      cta_service_slug: slug,
                      cta_route: svc?.primaryRoute || (slug ? `/layanan/${slug}` : '/order-bumper'),
                      cta_label_id: svc?.primaryCtaId || (svc ? `Lihat ${svc.id.navLabel}` : 'Konsultasi Sekarang'),
                      cta_label_en: svc?.primaryCtaEn || (svc ? `Explore ${svc.en.navLabel}` : 'Consult Now'),
                    })
                  }}
                >
                  <option value="">Umum / Form Bumper</option>
                  {SERVICE_PAGES.map((s) => (
                    <option key={s.slug} value={s.slug}>{s.id.navLabel}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Teks Tombol CTA Utama</span>
                <input
                  className={inputCls}
                  value={active.cta_label_id || ''}
                  onChange={(e) => patchActive({ cta_label_id: e.target.value })}
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-akv-navy/70">Pesan Prefill WhatsApp (ID)</span>
                <input
                  className={inputCls}
                  value={active.wa_message_id || ''}
                  onChange={(e) => patchActive({ wa_message_id: e.target.value })}
                />
              </label>

              {/* FAQ Artikel */}
              <div className="sm:col-span-2 rounded-2xl bg-akv-pale/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-akv-navy">FAQ Artikel (Schema Google FAQPage)</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchActive({
                        faqs_id: [...(active.faqs_id || []), { q: '', a: '' }],
                      })
                    }
                    className="text-xs font-bold text-akv-blue hover:underline"
                  >
                    + Tambah FAQ
                  </button>
                </div>
                <div className="mt-3 space-y-2.5">
                  {(active.faqs_id || []).map((faq, fIdx) => (
                    <div key={fIdx} className="space-y-1.5 rounded-xl bg-white p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-akv-navy/55">FAQ #{fIdx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            patchActive({
                              faqs_id: (active.faqs_id || []).filter((_, i) => i !== fIdx),
                            })
                          }
                          className="text-[11px] font-bold text-akv-navy/45 hover:text-akv-royal"
                        >
                          Hapus
                        </button>
                      </div>
                      <input
                        className={inputCls}
                        value={faq.q || ''}
                        placeholder="Pertanyaan..."
                        onChange={(e) => {
                          const next = (active.faqs_id || []).map((item, i) =>
                            i === fIdx ? { ...item, q: e.target.value } : item
                          )
                          patchActive({ faqs_id: next })
                        }}
                      />
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={faq.a || ''}
                        placeholder="Jawaban..."
                        onChange={(e) => {
                          const next = (active.faqs_id || []).map((item, i) =>
                            i === fIdx ? { ...item, a: e.target.value } : item
                          )
                          patchActive({ faqs_id: next })
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Versi EN opsional */}
              <details className="sm:col-span-2 rounded-2xl bg-akv-pale/55 p-4">
                <summary className="cursor-pointer text-xs font-extrabold text-akv-navy">
                  Terjemahan Bahasa Inggris & SEO Meta (Opsional)
                </summary>
                <div className="mt-3 space-y-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-akv-navy/70">SEO Title Override (ID)</span>
                    <input
                      className={inputCls}
                      value={active.seo_title_id || ''}
                      onChange={(e) => patchActive({ seo_title_id: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-akv-navy/70">SEO Meta Description Override (ID)</span>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={active.seo_desc_id || ''}
                      onChange={(e) => patchActive({ seo_desc_id: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-akv-navy/70">English Title (EN)</span>
                    <input
                      className={inputCls}
                      value={active.title_en || ''}
                      onChange={(e) => patchActive({ title_en: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-akv-navy/70">English Excerpt (EN)</span>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={active.excerpt_en || ''}
                      onChange={(e) => patchActive({ excerpt_en: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-akv-navy/70">English Body (## Heading, - Bullet)</span>
                    <textarea
                      rows={6}
                      className={`${inputCls} font-mono text-xs leading-relaxed`}
                      value={bodyDraftEn}
                      onChange={(e) => {
                        const val = e.target.value
                        setBodyDraftEn(val)
                        patchActive({ sections_en: parseBodyToSections(val) })
                      }}
                    />
                  </label>
                </div>
              </details>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
