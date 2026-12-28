/**
 * Store konten AKV.
 *
 * Sumber data utama: Supabase REST (fetch ringan, TANPA membundel @supabase/supabase-js
 * ke landing page publik!). Fallback: static data dari site.js + cache localStorage.
 *
 * SDK @supabase/supabase-js hanya di-lazy-import saat saveContent() dipanggil dari
 * Dashboard Admin (/admin-akv).
 */
import { useSyncExternalStore } from 'react'
import {
  contact as defaultContact,
  services as defaultServices,
  pricingPackages as defaultPackages,
  portfolioItems as defaultPortfolio,
  testimonials as defaultTestimonials,
  faqs as defaultFaqs,
  teamMembers as defaultTeam,
  promoPopups as defaultPromoPopups,
  orderAdmin,
} from './site.js'
import { defaultArticles, slugifyArticle } from './articles.js'
import { refreshLegacyCopy } from './legacyCopy.js'
import { getCaseStudyDefaults, getPortfolioSlug, normalizeDeliverables } from './caseStudies.js'

const STORAGE_KEY = 'akv-content'
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()

const defaults = () => ({
  contact: { ...defaultContact },
  services: defaultServices.map((s) => ({ ...s })),
  pricingPackages: defaultPackages.map((p) => ({ ...p, features: [...p.features] })),
  portfolioItems: defaultPortfolio.map((p) => {
    const cs = getCaseStudyDefaults(p.id)
    return {
      ...p,
      slug: getPortfolioSlug(p),
      client: p.client ?? cs?.client_id ?? '',
      duration: p.duration ?? cs?.duration_id ?? '',
      deliverables: Array.isArray(p.deliverables) ? [...p.deliverables] : [...(cs?.deliverables_id || [])],
      problem: p.problem ?? cs?.problem_id ?? '',
      solution: p.solution ?? cs?.solution_id ?? '',
      result: p.result ?? cs?.result_id ?? '',
    }
  }),
  testimonials: defaultTestimonials.map((t) => ({ ...t })),
  faqs: defaultFaqs.map((f) => ({ ...f })),
  teamMembers: defaultTeam.map((m) => ({ ...m })),
  promoPopups: defaultPromoPopups.map((p) => ({ ...p })),
  articles: defaultArticles.map((a) => ({
    ...a,
    sections_id: (a.sections_id || []).map((s) => ({ ...s, paragraphs: [...(s.paragraphs || [])], bullets: [...(s.bullets || [])] })),
    sections_en: (a.sections_en || []).map((s) => ({ ...s, paragraphs: [...(s.paragraphs || [])], bullets: [...(s.bullets || [])] })),
    faqs_id: (a.faqs_id || []).map((f) => ({ ...f })),
    faqs_en: (a.faqs_en || []).map((f) => ({ ...f })),
  })),
})

const LEGACY_SERVICE_TITLES = [
  'Desain Grafis',
  'Branding dan Logo',
  'CV dan Portofolio',
  'Website Portofolio',
  'AI Visual Branding',
  'Animasi AI',
  'Editing Video',
  'Konten Media Sosial',
]

const LEGACY_TESTIMONIAL_NAMES = ['Naj***', 'Az**', 'Ra***', 'Di**', 'Fa***', 'Sal**']

function isLegacyDefaultServices(items) {
  return (
    Array.isArray(items) &&
    items.length === LEGACY_SERVICE_TITLES.length &&
    items.every((it, idx) => String(it?.title || '').trim() === LEGACY_SERVICE_TITLES[idx])
  )
}

function isLegacyDefaultTestimonials(items) {
  return (
    Array.isArray(items) &&
    items.length === LEGACY_TESTIMONIAL_NAMES.length &&
    items.every((it, idx) => String(it?.name || '').trim() === LEGACY_TESTIMONIAL_NAMES[idx])
  )
}

/** Kartu gabungan lama di CMS dipecah dua karena bumper dan editing video beda harga awal. */
function splitLegacyBumperCard(items) {
  return items.flatMap((item) =>
    String(item?.title || '').trim() === 'Bumper & Editing Video'
      ? defaultServices
          .filter((d) => d.title === 'Bumper Acara' || d.title === 'Editing Video & Reels')
          .map((d) => ({ ...d }))
      : [item]
  )
}

/**
 * Jabatan pendiri tidak ditampilkan di halaman publik. CMS masih menyimpan peran lama,
 * jadi hanya nilai lama itu yang diganti; peran lain yang ditulis di admin tetap dipakai.
 */
const LEGACY_ROLES = new Map([
  ['Owner & Founder · Visual Designer', 'Visual Designer'],
  ['Owner · Visual Designer', 'Visual Designer'],
  ['Co-Founder · Creative Director', 'Creative Director'],
  ['Co-Founder & Creative Director', 'Creative Director'],
])

function normalizeTeam(items) {
  return items.map((m) => {
    const role = LEGACY_ROLES.get(String(m?.role || '').trim())
    return role ? { ...m, role } : m
  })
}

function mergeServiceDefaults(items) {
  if (isLegacyDefaultServices(items)) return defaultServices.map((s) => ({ ...s }))
  return splitLegacyBumperCard(items).map((item, idx) => {
    const fallback =
      defaultServices.find((d) => d.title.toLowerCase() === String(item.title || '').toLowerCase()) ||
      defaultServices[idx]
    return {
      ...item,
      desc: refreshLegacyCopy(item.desc),
      price: item.price ?? fallback?.price ?? '',
      duration: item.duration ?? fallback?.duration ?? '',
    }
  })
}

function hasRealPortfolioMedia(items) {
  return (
    Array.isArray(items) &&
    items.some((it) => Boolean(it?.image?.trim()) || Boolean((it?.proof_url ?? it?.proofUrl)?.trim()))
  )
}

const FOLDER_BY_CATEGORY = {
  'Video & Bumper': 'Video & Bumper',
  'Desain & UI/UX': 'Desain Grafis & Poster',
  'Dokumen & PPT': 'Dokumen, Buku & Riset',
}

/**
 * CMS masih berisi 33 karya bawaan lama tanpa suntingan, jadi daftar bawaan terbaru (dengan video) dipakai.
 * Begitu ada judul, deskripsi, gambar, atau tautan yang diubah di admin, isi CMS yang dipakai.
 */
function isUntouched33Seed(items) {
  return (
    items.length === 33 &&
    items.every((it) => {
      const seed = defaultPortfolio.find((d) => d.id === it?.id)
      return (
        seed &&
        !String(it.proof_url ?? it.proofUrl ?? '').trim() &&
        it.title === seed.title &&
        it.image === seed.image &&
        (it.description ?? '') === seed.description
      )
    })
  )
}

function hasCustomPortfolioData(items) {
  if (!hasRealPortfolioMedia(items) || isUntouched33Seed(items)) return false
  const isUntouchedBundledSeed =
    items.every(
      (it) =>
        !String(it?.proof_url ?? it?.proofUrl ?? '').trim() &&
        (!it?.image || it.image.startsWith('/assets/portfolio/'))
    ) &&
    (items.length === 12 ||
      (items.length === 20 &&
        items.some(
          (it) =>
            it?.image === '/assets/portfolio/desain-logo-organisasi.webp' ||
            it?.image === '/assets/portfolio/dokumen-buku-fishbone.webp'
        )))
  return !isUntouchedBundledSeed
}

function mergePortfolioDefaults(items) {
  return items.map((item, idx) => {
    const fallback = defaultPortfolio.find((d) => d.id === item.id) || defaultPortfolio[idx]
    const cs = getCaseStudyDefaults(item.id ?? fallback?.id)
    const rawDeliverables = normalizeDeliverables(item.deliverables)
    return {
      ...item,
      slug: getPortfolioSlug({ ...fallback, ...item, id: item.id ?? fallback?.id ?? idx + 1 }),
      folder:
        item.folder || fallback?.folder || FOLDER_BY_CATEGORY[item.category] || 'Desain Grafis & Poster',
      year: item.year || fallback?.year || '2026',
      description: item.description ?? fallback?.description ?? '',
      mediaType: item.media_type ?? item.mediaType ?? fallback?.mediaType ?? 'image',
      proofUrl: item.proof_url ?? item.proofUrl ?? fallback?.proofUrl ?? '',
      client: String(item.client ?? cs?.client_id ?? '').trim(),
      duration: String(item.duration ?? cs?.duration_id ?? '').trim(),
      deliverables: rawDeliverables.length > 0 ? rawDeliverables : (cs?.deliverables_id || []),
      problem: String(item.problem ?? cs?.problem_id ?? '').trim(),
      solution: String(item.solution ?? cs?.solution_id ?? '').trim(),
      result: String(item.result ?? cs?.result_id ?? '').trim(),
    }
  })
}

function mergeTestimonialDefaults(items) {
  if (isLegacyDefaultTestimonials(items)) return defaultTestimonials.map((t) => ({ ...t }))
  return items.map((item, idx) => {
    const fallback = defaultTestimonials[idx]
    return {
      ...item,
      project: item.project ?? fallback?.project ?? '',
    }
  })
}

function normalizeFaqs(items) {
  return items.map(({ question, answer }) => ({ question, answer: refreshLegacyCopy(answer) }))
}

function normalizePackages(items) {
  return items.map((p) => ({
    name: p.name || '',
    badge: p.badge || '',
    price: p.price || '',
    unit: p.unit || 'per proyek',
    desc: p.desc || '',
    featured: Boolean(p.featured),
    ctaLabel: p.cta_label ?? p.ctaLabel ?? 'Pilih Paket',
    features: (Array.isArray(p.features)
      ? p.features
      : typeof p.features === 'string'
        ? p.features.split('\n').map((s) => s.trim()).filter(Boolean)
        : []).map(refreshLegacyCopy),
  }))
}

/** Popup bumper 30K bawaan yang masih tersimpan di CMS diganti ke versi 50K. Teks buatan admin tidak disentuh. */
function isLegacyBumperPromo(p) {
  return String(p?.title_id ?? p?.titleId ?? '').trim() === 'Promo Jasa Desain Bumper Acara Mulai 30K'
}

const LEGACY_VIDEO_PROMO_HREF =
  'https://wa.me/62881081772005?text=Halo%20AKV!%20Saya%20mau%20klaim%20promo%20Jasa%20Editing%20Video%20mulai%2030K.'

function normalizePromoPopups(items) {
  return items
    .map((p) =>
      isLegacyBumperPromo(p)
        ? { ...defaultPromoPopups[0], id: p.id, sort_order: p.sort_order, interval_minutes: p.interval_minutes, published: p.published }
        : p
    )
    .map((p) =>
      // Popup video bawaan dulu membuka WhatsApp, sekarang langsung ke form layanannya
      String(p?.cta_href ?? p?.ctaHref ?? '').trim() === LEGACY_VIDEO_PROMO_HREF
        ? { ...p, cta_href: '/order?service=video', open_in_new_tab: false }
        : p
    )
    .map((p, idx) => {
      const fallback = defaultPromoPopups[idx] || defaultPromoPopups[0]
      const intervalNum = Number(p.interval_minutes ?? p.intervalMinutes ?? fallback?.interval_minutes ?? 5)
      const sortNum = Number(p.sort_order ?? p.sortOrder ?? idx + 1)
      return {
        id: p.id ?? idx + 1,
        badge_id: String(p.badge_id ?? p.badgeId ?? fallback?.badge_id ?? 'Promo AKV').trim(),
        badge_en: String(p.badge_en ?? p.badgeEn ?? fallback?.badge_en ?? 'AKV Promo').trim(),
        title_id: String(p.title_id ?? p.titleId ?? fallback?.title_id ?? 'Promo AKV').trim(),
        title_en: String(p.title_en ?? p.titleEn ?? fallback?.title_en ?? 'AKV Promo').trim(),
        cta_href: String(p.cta_href ?? p.ctaHref ?? fallback?.cta_href ?? '#kontak').trim(),
        image_url: String(p.image_url ?? p.imageUrl ?? fallback?.image_url ?? '/assets/promo-bumper.webp').trim(),
        interval_minutes: Number.isFinite(intervalNum) ? Math.min(1440, Math.max(1, Math.round(intervalNum))) : 5,
        open_in_new_tab: p.open_in_new_tab !== undefined ? Boolean(p.open_in_new_tab) : true,
        sort_order: Number.isFinite(sortNum) ? sortNum : idx + 1,
        published: p.published !== undefined ? Boolean(p.published) : true,
      }
    })
    .sort((a, b) => a.sort_order - b.sort_order)
}

function normalizeArticles(items) {
  if (!Array.isArray(items)) return []
  return items
    .map((a, idx) => {
      const fallback = defaultArticles.find((d) => d.slug === a.slug) || defaultArticles[idx]
      const cleanSlug = slugifyArticle(a.slug || a.title_id || a.title_en || `panduan-${idx + 1}`) || `panduan-${idx + 1}`
      const readMin = Number(a.read_minutes ?? a.readMinutes ?? fallback?.read_minutes ?? 4)
      const sortNum = Number(a.sort_order ?? a.sortOrder ?? idx + 1)
      const parseArr = (val, fb) => {
        if (Array.isArray(val)) return val
        if (typeof val === 'string') {
          try {
            const p = JSON.parse(val)
            if (Array.isArray(p)) return p
          } catch {
            // abaikan
          }
        }
        return fb || []
      }
      return {
        id: a.id ?? idx + 1,
        slug: cleanSlug,
        category: String(a.category || fallback?.category || 'Desain Grafis').trim(),
        cover_image: String(a.cover_image ?? a.coverImage ?? fallback?.cover_image ?? '/assets/og-akv.webp').trim(),
        read_minutes: Number.isFinite(readMin) ? Math.min(30, Math.max(1, Math.round(readMin))) : 4,
        author: String(a.author || fallback?.author || 'Tim AKV').trim(),
        published_at: String(a.published_at ?? a.publishedAt ?? fallback?.published_at ?? new Date().toISOString().slice(0, 10)).slice(0, 10),
        updated_at: String(a.updated_at ?? a.updatedAt ?? fallback?.updated_at ?? new Date().toISOString().slice(0, 10)).slice(0, 10),
        sort_order: Number.isFinite(sortNum) ? sortNum : idx + 1,
        published: a.published !== undefined ? Boolean(a.published) : true,
        cta_service_slug: String(a.cta_service_slug ?? a.ctaServiceSlug ?? fallback?.cta_service_slug ?? '').trim(),
        cta_route: String(a.cta_route ?? a.ctaRoute ?? fallback?.cta_route ?? '/order-bumper').trim(),
        cta_label_id: String(a.cta_label_id ?? a.ctaLabelId ?? fallback?.cta_label_id ?? 'Konsultasi Sekarang').trim(),
        cta_label_en: String(a.cta_label_en ?? a.ctaLabelEn ?? fallback?.cta_label_en ?? 'Consult Now').trim(),
        wa_message_id: String(a.wa_message_id ?? a.waMessageId ?? fallback?.wa_message_id ?? '').trim(),
        wa_message_en: String(a.wa_message_en ?? a.waMessageEn ?? fallback?.wa_message_en ?? '').trim(),
        title_id: String(a.title_id ?? a.titleId ?? fallback?.title_id ?? '').trim(),
        title_en: String(a.title_en ?? a.titleEn ?? a.title_id ?? fallback?.title_en ?? '').trim(),
        excerpt_id: String(a.excerpt_id ?? a.excerptId ?? fallback?.excerpt_id ?? '').trim(),
        excerpt_en: String(a.excerpt_en ?? a.excerptEn ?? a.excerpt_id ?? fallback?.excerpt_en ?? '').trim(),
        seo_title_id: String(a.seo_title_id ?? a.seoTitleId ?? fallback?.seo_title_id ?? '').trim(),
        seo_desc_id: String(a.seo_desc_id ?? a.seoDescId ?? fallback?.seo_desc_id ?? '').trim(),
        sections_id: parseArr(a.sections_id ?? a.sectionsId, fallback?.sections_id),
        sections_en: parseArr(a.sections_en ?? a.sectionsEn, fallback?.sections_en),
        faqs_id: parseArr(a.faqs_id ?? a.faqsId, fallback?.faqs_id),
        faqs_en: parseArr(a.faqs_en ?? a.faqsEn, fallback?.faqs_en),
      }
    })
    .filter((a) => a.slug && (a.title_id || a.title_en))
    .sort((a, b) => a.sort_order - b.sort_order)
}

/** Attempt load from localStorage (offline cache). */
function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults()
    const saved = JSON.parse(raw)
    const base = defaults()
    return {
      ...base,
      ...saved,
      services: Array.isArray(saved.services) ? mergeServiceDefaults(saved.services) : base.services,
      portfolioItems:
        Array.isArray(saved.portfolioItems) && hasCustomPortfolioData(saved.portfolioItems)
          ? mergePortfolioDefaults(saved.portfolioItems)
          : base.portfolioItems,
      testimonials: Array.isArray(saved.testimonials)
        ? mergeTestimonialDefaults(saved.testimonials)
        : base.testimonials,
      teamMembers:
        Array.isArray(saved.teamMembers) && saved.teamMembers.length > 0
          ? normalizeTeam(saved.teamMembers)
          : base.teamMembers,
      pricingPackages:
        Array.isArray(saved.pricingPackages) && saved.pricingPackages.length > 0
          ? normalizePackages(saved.pricingPackages)
          : base.pricingPackages,
      faqs: Array.isArray(saved.faqs) && saved.faqs.length > 0 ? normalizeFaqs(saved.faqs) : base.faqs,
      promoPopups: Array.isArray(saved.promoPopups)
        ? normalizePromoPopups(saved.promoPopups)
        : base.promoPopups,
      articles:
        Array.isArray(saved.articles) && saved.articles.length > 0
          ? normalizeArticles(saved.articles)
          : base.articles,
    }
  } catch {
    return defaults()
  }
}

let cache = loadLocal()
let syncVersion = 0
const listeners = new Set()

function emit() {
  listeners.forEach((fn) => fn())
}

function persistLocal(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    /* storage penuh/di-block */
  }
}

// --- Lightweight public REST fetch (tanpa SDK Supabase di landing) ---

async function fetchRest(path) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept: 'application/json',
      },
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

async function fetchTableSafe(table, order = 'id') {
  const data = await fetchRest(`${table}?select=*&order=${order}`)
  return Array.isArray(data) && data.length > 0 ? data : null
}

async function fetchContactSafe() {
  const data = await fetchRest('contact?select=*&limit=1')
  if (!Array.isArray(data) || !data[0]) return null
  const { id, ...rest } = data[0]
  return rest
}

async function fetchEdgePublicContent() {
  if (typeof window === 'undefined') return null
  try {
    const res = await fetch('/api/public-content', {
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const payload = await res.json()
    if (!payload?.ok || typeof payload.data !== 'object' || payload.data === null) return null
    return payload
  } catch {
    return null
  }
}

/**
 * Fetch semua data inti publik lewat Edge CDN shield (/api/public-content) agar trafik tinggi
 * & DDoS diserap CDN tanpa membanjiri Supabase; fallback ke Supabase REST langsung hanya bila
 * endpoint API lokal belum tersedia (mis. static preview murni).
 */
export async function hydrate() {
  let contact = null
  let services = null
  let portfolioItems = null
  let testimonials = null
  let teamMembers = null
  let pricingPackages = null
  let faqs = null
  let promoPopups = null
  let articles = null

  const edge = await fetchEdgePublicContent()
  if (edge) {
    const d = edge.data || {}
    contact = d.contact || null
    services = Array.isArray(d.services) && d.services.length > 0 ? d.services : null
    portfolioItems = Array.isArray(d.portfolioItems) && d.portfolioItems.length > 0 ? d.portfolioItems : null
    testimonials = Array.isArray(d.testimonials) && d.testimonials.length > 0 ? d.testimonials : null
    teamMembers = Array.isArray(d.teamMembers) && d.teamMembers.length > 0 ? d.teamMembers : null
    pricingPackages = Array.isArray(d.pricingPackages) && d.pricingPackages.length > 0 ? d.pricingPackages : null
    faqs = Array.isArray(d.faqs) && d.faqs.length > 0 ? d.faqs : null
    promoPopups = Array.isArray(d.promoPopups) && d.promoPopups.length > 0 ? d.promoPopups : null
    articles = Array.isArray(d.articles) && d.articles.length > 0 ? d.articles : null
    if (promoPopups) promoHydrateAttempted = true
  } else {
    ;[contact, services, portfolioItems, testimonials, teamMembers, pricingPackages, faqs, articles] =
      await Promise.all([
        fetchContactSafe(),
        fetchTableSafe('services'),
        fetchTableSafe('portfolio_items'),
        fetchTableSafe('testimonials'),
        fetchTableSafe('team_members'),
        fetchTableSafe('pricing_packages'),
        fetchTableSafe('faqs'),
        fetchTableSafe('articles', 'sort_order.asc,id.desc'),
      ])
  }

  const next = { ...cache }
  let changed = false

  if (contact) {
    next.contact = contact
    changed = true
  }
  if (services) {
    next.services = mergeServiceDefaults(services)
    changed = true
  }
  if (portfolioItems && hasCustomPortfolioData(portfolioItems)) {
    next.portfolioItems = mergePortfolioDefaults(portfolioItems)
    changed = true
  }
  if (testimonials) {
    next.testimonials = mergeTestimonialDefaults(testimonials)
    changed = true
  }
  if (teamMembers) {
    next.teamMembers = normalizeTeam(teamMembers)
    changed = true
  }
  if (pricingPackages) {
    next.pricingPackages = normalizePackages(pricingPackages)
    changed = true
  }
  if (faqs) {
    next.faqs = normalizeFaqs(faqs)
    changed = true
  }
  if (promoPopups) {
    next.promoPopups = normalizePromoPopups(promoPopups)
    changed = true
  }
  if (articles) {
    next.articles = normalizeArticles(articles)
    changed = true
  }

  if (changed) {
    cache = next
    syncVersion += 1
    persistLocal(cache)
    emit()
  }
}

let promoHydrateAttempted = false

/** Lazy-hydrate promo_popups saat popup dijadwalkan tampil atau saat admin membuka panel Promo. */
export async function hydratePromoPopups(force = false) {
  if (promoHydrateAttempted && !force) return
  promoHydrateAttempted = true
  const promoPopups = await fetchTableSafe('promo_popups', 'sort_order.asc,id.asc')
  if (promoPopups) {
    cache = { ...cache, promoPopups: normalizePromoPopups(promoPopups) }
    syncVersion += 1
    persistLocal(cache)
    emit()
  }
}

/** Muat semua artikel (termasuk draft) memakai sesi auth Supabase khusus Admin. */
export async function hydrateAdminArticles() {
  try {
    const { supabase } = await import('../utils/supabase.js')
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: false })
    if (!error && Array.isArray(data) && data.length > 0) {
      cache = { ...cache, articles: normalizeArticles(data) }
      syncVersion += 1
      persistLocal(cache)
      emit()
    }
  } catch {
    // Abaikan jika tabel articles belum dibuat; tetap gunakan 6 artikel bawaan
  }
}

// Hydrate saat browser idle setelah first paint agar tidak menghambat LCP mobile
if (typeof window !== 'undefined') {
  const runHydrate = () => {
    hydrate()
  }
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(runHydrate, { timeout: 1500 })
  } else {
    window.setTimeout(runHydrate, 900)
  }
}

// --- Public API ---

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const getContent = () => cache
export const getSyncVersion = () => syncVersion

/** Helper simpan tabel dengan retry kolom inti jika kolom baru belum dimigrasi di Supabase. */
async function replaceTable(supabase, table, fullRows, fallbackRows = null) {
  const del = await supabase.from(table).delete().gt('id', 0)
  if (del.error) return { ok: false, error: del.error.message }

  if (fullRows.length === 0) return { ok: true }
  const ins = await supabase.from(table).insert(fullRows)
  if (!ins.error) return { ok: true }

  if (fallbackRows) {
    const retry = await supabase.from(table).insert(fallbackRows)
    if (!retry.error) {
      return {
        ok: true,
        warning: `Sebagian kolom baru di tabel "${table}" belum ada di Supabase. Jalankan ulang supabase/setup.sql.`,
      }
    }
  }
  return { ok: false, error: ins.error.message }
}

/**
 * Simpan konten. Lazy-load Supabase client agar landing publik tetap ramping.
 * @param {Partial<typeof cache>} partial
 * @returns {Promise<{ok: boolean, warning?: string}>}
 */
export async function saveContent(partial) {
  cache = { ...cache, ...partial }
  persistLocal(cache)
  emit()

  const warnings = []

  try {
    const { supabase } = await import('../utils/supabase.js')

    if (partial.contact) {
      const r = await supabase
        .from('contact')
        .upsert({ id: 1, ...partial.contact }, { onConflict: 'id' })
      if (r.error) warnings.push(r.error.message)
    }

    if (partial.services) {
      const fullRows = partial.services.map((s, i) => ({
        id: i + 1,
        icon: s.icon || 'layers',
        title: s.title || '',
        desc: s.desc || '',
        price: s.price || '',
        duration: s.duration || '',
      }))
      const baseRows = partial.services.map((s, i) => ({
        id: i + 1,
        icon: s.icon || 'layers',
        title: s.title || '',
        desc: s.desc || '',
      }))
      const r = await replaceTable(supabase, 'services', fullRows, baseRows)
      if (r.warning) warnings.push(r.warning)
      else if (!r.ok) warnings.push(r.error)
    }

    if (partial.portfolioItems) {
      const fullRows = partial.portfolioItems.map((p, i) => ({
        id: i + 1,
        slug: getPortfolioSlug({ ...p, id: i + 1 }),
        title: p.title || '',
        category: p.category || '',
        folder: p.folder || '',
        year: p.year || '',
        image: p.image || null,
        tone: p.tone || 'from-akv-blue to-akv-royal',
        description: p.description || '',
        media_type: p.mediaType || 'image',
        proof_url: p.proofUrl || '',
        client: String(p.client || '').trim(),
        duration: String(p.duration || '').trim(),
        deliverables: normalizeDeliverables(p.deliverables),
        problem: String(p.problem || '').trim(),
        solution: String(p.solution || '').trim(),
        result: String(p.result || '').trim(),
      }))
      const baseRows = partial.portfolioItems.map((p, i) => ({
        id: i + 1,
        title: p.title || '',
        category: p.category || '',
        folder: p.folder || '',
        year: p.year || '',
        image: p.image || null,
        tone: p.tone || 'from-akv-blue to-akv-royal',
        description: p.description || '',
        media_type: p.mediaType || 'image',
        proof_url: p.proofUrl || '',
      }))
      const r = await replaceTable(supabase, 'portfolio_items', fullRows, baseRows)
      if (r.warning) warnings.push(r.warning)
      else if (!r.ok) warnings.push(r.error)
    }

    if (partial.testimonials) {
      const fullRows = partial.testimonials.map((t, i) => ({
        id: i + 1,
        name: t.name || '',
        role: t.role || '',
        project: t.project || '',
        quote: t.quote || '',
      }))
      const baseRows = partial.testimonials.map((t, i) => ({
        id: i + 1,
        name: t.name || '',
        role: t.role || '',
        quote: t.quote || '',
      }))
      const r = await replaceTable(supabase, 'testimonials', fullRows, baseRows)
      if (r.warning) warnings.push(r.warning)
      else if (!r.ok) warnings.push(r.error)
    }

    if (partial.teamMembers) {
      const rows = partial.teamMembers.map((m, i) => ({
        id: i + 1,
        name: m.name || '',
        role: m.role || '',
        url: m.url || '',
      }))
      const r = await replaceTable(supabase, 'team_members', rows)
      if (!r.ok) warnings.push(r.error)
    }

    if (partial.pricingPackages) {
      const rows = partial.pricingPackages.map((p, i) => ({
        id: i + 1,
        name: p.name || '',
        badge: p.badge || '',
        price: p.price || '',
        unit: p.unit || 'per proyek',
        desc: p.desc || '',
        featured: Boolean(p.featured),
        cta_label: p.ctaLabel || 'Pilih Paket',
        features: Array.isArray(p.features) ? p.features : [],
      }))
      const r = await replaceTable(supabase, 'pricing_packages', rows)
      if (!r.ok) warnings.push('Tabel pricing_packages belum ada di Supabase (tersimpan di lokal). Jalankan supabase/setup.sql.')
    }

    if (partial.faqs) {
      const rows = partial.faqs.map((f, i) => ({
        id: i + 1,
        question: f.question || '',
        answer: f.answer || '',
      }))
      const r = await replaceTable(supabase, 'faqs', rows)
      if (!r.ok) warnings.push('Tabel faqs belum ada di Supabase (tersimpan di lokal). Jalankan supabase/setup.sql.')
    }

    if (partial.promoPopups) {
      const rows = partial.promoPopups.map((p, i) => ({
        id: i + 1,
        badge_id: p.badge_id || 'Promo AKV',
        badge_en: p.badge_en || 'AKV Promo',
        title_id: p.title_id || 'Promo AKV',
        title_en: p.title_en || 'AKV Promo',
        cta_href: p.cta_href || '#kontak',
        image_url: p.image_url || '/assets/promo-bumper.webp',
        interval_minutes: Math.min(1440, Math.max(1, Math.round(Number(p.interval_minutes) || 5))),
        open_in_new_tab: p.open_in_new_tab !== undefined ? Boolean(p.open_in_new_tab) : true,
        sort_order: i + 1,
        published: p.published !== undefined ? Boolean(p.published) : true,
      }))
      const r = await replaceTable(supabase, 'promo_popups', rows)
      if (!r.ok)
        warnings.push('Tabel promo_popups belum ada di Supabase (tersimpan di lokal). Jalankan supabase/setup.sql.')
    }

    if (partial.articles) {
      const normalized = normalizeArticles(partial.articles)
      const rows = normalized.map((a, i) => ({
        id: i + 1,
        slug: a.slug,
        category: a.category,
        cover_image: a.cover_image,
        read_minutes: a.read_minutes,
        author: a.author,
        published_at: a.published_at,
        updated_at: new Date().toISOString().slice(0, 10),
        sort_order: i + 1,
        published: Boolean(a.published),
        cta_service_slug: a.cta_service_slug,
        cta_route: a.cta_route,
        cta_label_id: a.cta_label_id,
        cta_label_en: a.cta_label_en,
        wa_message_id: a.wa_message_id,
        wa_message_en: a.wa_message_en,
        title_id: a.title_id,
        title_en: a.title_en,
        excerpt_id: a.excerpt_id,
        excerpt_en: a.excerpt_en,
        seo_title_id: a.seo_title_id,
        seo_desc_id: a.seo_desc_id,
        sections_id: a.sections_id,
        sections_en: a.sections_en,
        faqs_id: a.faqs_id,
        faqs_en: a.faqs_en,
      }))
      const r = await replaceTable(supabase, 'articles', rows)
      if (!r.ok)
        warnings.push('Tabel articles belum ada di Supabase (tersimpan di lokal). Jalankan supabase/setup.sql.')
    }

    // Best-effort: segarkan cache Edge CDN & Runtime Cache agar update admin langsung live
    if (typeof window !== 'undefined') {
      supabase.auth
        .getSession()
        .then(({ data: sessionData }) => {
          const token = sessionData?.session?.access_token
          if (!token) return
          fetch('/api/public-content', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {})
        })
        .catch(() => {})
    }
  } catch {
    warnings.push('Supabase sedang tidak terjangkau, perubahan tersimpan di browser lokal.')
  }

  return warnings.length > 0 ? { ok: true, warning: warnings[0] } : { ok: true }
}

export async function resetContent() {
  cache = defaults()
  syncVersion += 1
  persistLocal(cache)
  emit()
  return saveContent(cache).catch(() => ({ ok: false }))
}

/** Hook konten reaktif untuk komponen React. */
export function useContent() {
  return useSyncExternalStore(subscribe, getContent)
}

/** Hook versi sinkronisasi (bertambah saat hydrate atau resetContent selesai). */
export function useContentSyncVersion() {
  return useSyncExternalStore(subscribe, getSyncVersion)
}

/** Normalisasi nomor WA ke format internasional (tanpa +, awalan 0/8 -> 62). */
function normalizeWaNumber(raw = '') {
  const digits = String(raw).replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) return `62${digits}`
  return digits
}

/** Link WhatsApp per layanan: order bumper ke `orderAdmin` bila diisi, selain itu ke kontak utama. */
export const orderWaLink = (text = '', serviceKey = 'bumper') =>
  `https://wa.me/${normalizeWaNumber(
    (serviceKey === 'bumper' && orderAdmin.whatsapp) || cache.contact.whatsapp
  )}?text=${encodeURIComponent(text)}`

/** Link WhatsApp berdasarkan kontak terkini. */
export const waLink = (text = 'Halo AKV! Saya ingin mulai project.') =>
  `https://wa.me/${normalizeWaNumber(cache.contact.whatsapp)}?text=${encodeURIComponent(text)}`
