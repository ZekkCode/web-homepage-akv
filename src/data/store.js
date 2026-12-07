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
} from './site.js'

const STORAGE_KEY = 'akv-content'
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()

const defaults = () => ({
  contact: { ...defaultContact },
  services: defaultServices.map((s) => ({ ...s })),
  pricingPackages: defaultPackages.map((p) => ({ ...p, features: [...p.features] })),
  portfolioItems: defaultPortfolio.map((p) => ({ ...p })),
  testimonials: defaultTestimonials.map((t) => ({ ...t })),
  faqs: defaultFaqs.map((f) => ({ ...f })),
  teamMembers: defaultTeam.map((m) => ({ ...m })),
  promoPopups: defaultPromoPopups.map((p) => ({ ...p })),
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

function mergeServiceDefaults(items) {
  if (isLegacyDefaultServices(items)) return defaultServices.map((s) => ({ ...s }))
  return items.map((item, idx) => {
    const fallback =
      defaultServices.find((d) => d.title.toLowerCase() === String(item.title || '').toLowerCase()) ||
      defaultServices[idx]
    const isBumperEntry =
      item.icon === 'video' || /bumper/i.test(String(item.title || ''))
    const rawPrice = item.price ?? fallback?.price ?? ''
    // Samakan harga seed lama bumper (Mulai Rp 75rb) dengan harga promo resmi (Mulai Rp 30rb)
    const normalizedPrice =
      isBumperEntry && String(rawPrice).trim().toLowerCase() === 'mulai rp 75rb'
        ? 'Mulai Rp 30rb'
        : rawPrice
    return {
      ...item,
      price: normalizedPrice,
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

function hasCustomPortfolioData(items) {
  if (!hasRealPortfolioMedia(items)) return false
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
    return {
      ...item,
      folder:
        item.folder || fallback?.folder || FOLDER_BY_CATEGORY[item.category] || 'Desain Grafis & Poster',
      year: item.year || fallback?.year || '2026',
      description: item.description ?? fallback?.description ?? '',
      mediaType: item.media_type ?? item.mediaType ?? fallback?.mediaType ?? 'image',
      proofUrl: item.proof_url ?? item.proofUrl ?? fallback?.proofUrl ?? '',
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

function normalizePackages(items) {
  return items.map((p) => ({
    name: p.name || '',
    badge: p.badge || '',
    price: p.price || '',
    unit: p.unit || 'per proyek',
    desc: p.desc || '',
    featured: Boolean(p.featured),
    ctaLabel: p.cta_label ?? p.ctaLabel ?? 'Pilih Paket',
    features: Array.isArray(p.features)
      ? p.features
      : typeof p.features === 'string'
        ? p.features.split('\n').map((s) => s.trim()).filter(Boolean)
        : [],
  }))
}

function normalizePromoPopups(items) {
  return items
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
      pricingPackages:
        Array.isArray(saved.pricingPackages) && saved.pricingPackages.length > 0
          ? normalizePackages(saved.pricingPackages)
          : base.pricingPackages,
      faqs: Array.isArray(saved.faqs) && saved.faqs.length > 0 ? saved.faqs : base.faqs,
      promoPopups: Array.isArray(saved.promoPopups)
        ? normalizePromoPopups(saved.promoPopups)
        : base.promoPopups,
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
    if (promoPopups) promoHydrateAttempted = true
  } else {
    ;[contact, services, portfolioItems, testimonials, teamMembers, pricingPackages, faqs] =
      await Promise.all([
        fetchContactSafe(),
        fetchTableSafe('services'),
        fetchTableSafe('portfolio_items'),
        fetchTableSafe('testimonials'),
        fetchTableSafe('team_members'),
        fetchTableSafe('pricing_packages'),
        fetchTableSafe('faqs'),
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
    next.teamMembers = teamMembers
    changed = true
  }
  if (pricingPackages) {
    next.pricingPackages = normalizePackages(pricingPackages)
    changed = true
  }
  if (faqs) {
    next.faqs = faqs.map(({ question, answer }) => ({ question, answer }))
    changed = true
  }
  if (promoPopups) {
    next.promoPopups = normalizePromoPopups(promoPopups)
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
      const baseRows = partial.portfolioItems.map((p, i) => ({
        id: i + 1,
        title: p.title || '',
        category: p.category || '',
        image: p.image || null,
        tone: p.tone || 'from-akv-blue to-akv-royal',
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

/** Link WhatsApp berdasarkan kontak terkini. */
export const waLink = (text = 'Halo AKV! Saya ingin mulai project.') =>
  `https://wa.me/${normalizeWaNumber(cache.contact.whatsapp)}?text=${encodeURIComponent(text)}`
