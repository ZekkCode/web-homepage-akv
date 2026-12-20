import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import Icon from '../components/ui/Icon.jsx'
import { portfolioFolders as DEFAULT_FOLDERS } from '../data/site.js'
import { useContent, waLink } from '../data/store.js'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'
import { getMediaBadge, PortfolioModal, useLocalizedPortfolio } from '../components/Portfolio.jsx'

const PromoPopup = lazy(() => import('../components/PromoPopup.jsx'))

function computeYearSpan(items) {
  const years = [...new Set(items.map((it) => String(it.year || '').trim()).filter(Boolean))].sort()
  if (years.length === 0) return ''
  return years.length === 1 ? years[0] : `${years[0]}-${years[years.length - 1]}`
}

function DeliverableCard({ item, idx, locale, reduce, onSelect }) {
  const badge = getMediaBadge(locale, item.mediaType)
  return (
    <motion.button
      type="button"
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(idx * 0.025, 0.2) }}
      onClick={() => onSelect(item)}
      aria-label={`${t(locale, 'portfolio.viewDetailAria')} ${item.title}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-akv-navy/10 bg-white text-left transition-all duration-300 hover:-translate-y-1 hover:border-akv-blue/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-akv-pale">
        {item.image ? (
          <img
            src={item.image}
            alt={`${item.title} (${item.folder || item.category})`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            loading={idx < 8 ? 'eager' : 'lazy'}
            width="800"
            height="600"
          />
        ) : (
          <div className={`h-full w-full bg-gradient-to-br ${item.tone}`} />
        )}

        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-akv-navy/10 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-akv-navy shadow-sm">
          <Icon name={badge.icon} size={11} className="text-akv-blue" />
          <span>{badge.label}</span>
        </div>
        {item.hasCaseStudy && (
          <div className="absolute bottom-3 right-3 rounded-full bg-akv-blue px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm">
            {locale === 'en' ? 'Case Study' : 'Studi Kasus'}
          </div>
        )}

        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-akv-navy/60 via-akv-navy/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-akv-navy opacity-0 shadow-sm transition-all duration-300 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0">
          <Icon name="eye" size={13} className="text-akv-blue" />
          {t(locale, 'portfolio.viewDetail')}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-akv-blue">
            {item.folder || item.category}
          </span>
          {item.year && (
            <span className="rounded-full bg-akv-pale px-2 py-0.5 text-[10px] font-bold tabular-nums text-akv-navy/70">
              {item.year}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-extrabold leading-snug text-akv-navy transition-colors group-hover:text-akv-blue">
          {item.title}
        </h3>
        {item.description && (
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-akv-navy/65">
            {item.description}
          </p>
        )}
      </div>
    </motion.button>
  )
}

function DeliverableRow({ item, idx, locale, reduce, onSelect }) {
  const badge = getMediaBadge(locale, item.mediaType)
  return (
    <motion.button
      type="button"
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(idx * 0.02, 0.16) }}
      onClick={() => onSelect(item)}
      aria-label={`${t(locale, 'portfolio.viewDetailAria')} ${item.title}`}
      className="group flex w-full flex-col gap-4 rounded-2xl border border-akv-navy/10 bg-white p-3.5 text-left transition-all duration-200 hover:border-akv-blue/45 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue sm:flex-row sm:items-center sm:p-4"
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-akv-navy/10 bg-akv-pale sm:w-44 md:w-52">
        {item.image ? (
          <img
            src={item.image}
            alt={`${item.title} (${item.folder || item.category})`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            loading={idx < 6 ? 'eager' : 'lazy'}
            width="800"
            height="600"
          />
        ) : (
          <div className={`h-full w-full bg-gradient-to-br ${item.tone}`} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-akv-blue/10 px-2.5 py-0.5 text-[10px] font-extrabold text-akv-blue">
            <Icon name="folder" size={10} />
            {item.folder || item.category}
          </span>
          {item.year && (
            <span className="rounded-full bg-akv-pale px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums text-akv-navy/75">
              {item.year}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-akv-navy/10 bg-white px-2.5 py-0.5 text-[10px] font-bold text-akv-navy/75">
            <Icon name={badge.icon} size={10} className="text-akv-blue" />
            {badge.label}
          </span>
          {item.hasCaseStudy && (
            <span className="inline-flex items-center gap-1 rounded-full bg-akv-blue px-2.5 py-0.5 text-[10px] font-extrabold text-white">
              {locale === 'en' ? 'Case Study' : 'Studi Kasus'}
            </span>
          )}
        </div>

        <h3 className="mt-2 text-base font-extrabold leading-snug text-akv-navy transition-colors group-hover:text-akv-blue sm:text-[17px]">
          {item.title}
        </h3>

        {item.description && (
          <p className="mt-1.5 text-xs leading-relaxed text-akv-navy/70 sm:text-sm">
            {item.description}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end sm:pl-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-akv-navy/15 bg-akv-pale/70 px-3.5 py-2 text-xs font-extrabold text-akv-navy transition-colors group-hover:border-akv-blue group-hover:bg-akv-blue group-hover:text-white">
          <Icon name="eye" size={14} />
          {t(locale, 'portfolio.viewDetail')}
        </span>
      </div>
    </motion.button>
  )
}

export default function PortfolioPage() {
  const locale = useLocale()
  const isEn = locale === 'en'
  const reduce = useReducedMotion()
  const { promoPopups } = useContent()
  const portfolioItems = useLocalizedPortfolio(locale)

  const filters = t(locale, 'portfolio.filters')
  const filterAll = filters[0]
  const [active, setActive] = useState(filterAll)
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('q') || ''
  })
  const [viewMode, setViewMode] = useState('folder')
  const [onlyCaseStudies, setOnlyCaseStudies] = useState(false)
  const [openFolder, setOpenFolder] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)

  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  usePageSeo({
    title: t(locale, 'portfolioPage.seoTitle'),
    description: t(locale, 'portfolioPage.seoDesc'),
    canonical: isEn ? `${siteUrl}/portofolio?locale=en` : `${siteUrl}/portofolio`,
    alternates: { id: `${siteUrl}/portofolio`, en: `${siteUrl}/portofolio?locale=en` },
    locale,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${siteUrl}/portofolio#webpage`,
      url: `${siteUrl}/portofolio`,
      name: t(locale, 'portfolioPage.seoTitle'),
      description: t(locale, 'portfolioPage.seoDesc'),
      inLanguage: isEn ? 'en-US' : 'id-ID',
      isPartOf: { '@id': `${siteUrl}/#website` },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: isEn ? 'Portfolio' : 'Portofolio', item: `${siteUrl}/portofolio` },
        ],
      },
    },
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    setActive(filterAll)
  }, [filterAll])

  const cleanQuery = query.trim().toLowerCase()

  const caseStudyCount = useMemo(
    () => portfolioItems.filter((item) => item.hasCaseStudy).length,
    [portfolioItems]
  )

  const filtered = useMemo(
    () =>
      portfolioItems.filter((item) => {
        if (onlyCaseStudies && !item.hasCaseStudy) return false
        const matchCategory = active === filterAll || item.category === active
        if (!matchCategory) return false
        if (!cleanQuery) return true
        return (
          String(item.title || '').toLowerCase().includes(cleanQuery) ||
          String(item.folder || '').toLowerCase().includes(cleanQuery) ||
          String(item.category || '').toLowerCase().includes(cleanQuery) ||
          String(item.client || '').toLowerCase().includes(cleanQuery) ||
          String(item.year || '').toLowerCase().includes(cleanQuery) ||
          String(item.description || '').toLowerCase().includes(cleanQuery)
        )
      }),
    [portfolioItems, onlyCaseStudies, active, filterAll, cleanQuery]
  )

  const folderGroups = useMemo(() => {
    const folderI18n = t(locale, 'portfolio.folders')
    const i18nById = new Map(
      (Array.isArray(folderI18n) ? folderI18n : []).map((f) => [f.id, f])
    )
    const iconById = new Map(DEFAULT_FOLDERS.map((f) => [f.id, f.icon]))

    const order = [...DEFAULT_FOLDERS.map((f) => f.id)]
    filtered.forEach((item) => {
      if (item.folderId && !order.includes(item.folderId)) order.push(item.folderId)
    })

    return order
      .map((folderId) => {
        const items = filtered.filter((item) => item.folderId === folderId)
        if (items.length === 0) return null
        const meta = i18nById.get(folderId)
        const fallback = DEFAULT_FOLDERS.find((f) => f.id === folderId)
        return {
          id: folderId,
          title: meta?.title || items[0]?.folder || folderId,
          description: meta?.description || fallback?.description || '',
          icon: iconById.get(folderId) || 'folder',
          yearSpan: computeYearSpan(items),
          items,
        }
      })
      .filter(Boolean)
  }, [filtered, locale])

  const activeFolderGroup = useMemo(
    () => folderGroups.find((g) => g.id === openFolder) || null,
    [folderGroups, openFolder]
  )

  const countForFilter = (filterName) =>
    filterName === filterAll
      ? portfolioItems.length
      : portfolioItems.filter((item) => item.category === filterName).length

  const resetAll = () => {
    setQuery('')
    setActive(filterAll)
    setOnlyCaseStudies(false)
    setOpenFolder(null)
  }

  const handleToggleCaseStudies = () => {
    setOnlyCaseStudies((prev) => {
      const next = !prev
      if (next) {
        setViewMode('list')
        setOpenFolder(null)
      }
      return next
    })
  }

  const handleSelectCategory = (filterName) => {
    setActive(filterName)
    setOpenFolder(null)
  }

  const handleSwitchMode = (mode) => {
    setViewMode(mode)
    if (mode === 'list') setOpenFolder(null)
  }

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Sticky header */}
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
              to={isEn ? '/?locale=en' : '/'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-akv-navy/15 bg-white px-4 py-1.5 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue sm:text-sm"
            >
              {isEn ? 'Back to Home' : 'Ke Beranda'}
            </Link>
            <a
              href={waLink(t(locale, 'wa.default'))}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-blue px-4 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-akv-blue-dark sm:text-sm"
            >
              {t(locale, 'nav.startProject')}
              <Icon name="arrowRight" size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="container-akv py-10 sm:py-14 md:py-16">
        {/* Intro header */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow mb-3">{t(locale, 'portfolioPage.eyebrow')}</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-akv-navy sm:text-4xl md:text-[2.6rem]">
            {t(locale, 'portfolioPage.title')}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-akv-navy/70 sm:text-base">
            {t(locale, 'portfolioPage.desc')}
          </p>

          {/* Credibility Strip (1.000+ Proyek Selesai Sejak 2023) */}
          <dl
            data-testid="portfolio-credibility-strip"
            className="mx-auto mt-6 grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
          >
            {[
              { value: '1.000+', label: isEn ? 'Projects Delivered' : 'Proyek Selesai' },
              { value: isEn ? 'Since 2023' : 'Sejak 2023', label: isEn ? 'Active Studio' : 'Studio Aktif' },
              { value: isEn ? '6 Categories' : '6 Kategori', label: isEn ? 'Full Creative Scope' : 'Layanan Kreatif' },
              { value: `${caseStudyCount} ${isEn ? 'Featured' : 'Unggulan'}`, label: isEn ? 'Case Studies' : 'Studi Kasus' },
            ].map((stat) => (
              <div
                key={stat.value}
                className="rounded-2xl border border-akv-navy/10 bg-white px-3 py-3 text-center shadow-xs"
              >
                <dd className="text-base font-extrabold tabular-nums text-akv-blue sm:text-lg">
                  {stat.value}
                </dd>
                <dt className="mt-0.5 text-[11px] font-bold text-akv-navy/65">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        {/* Search + View Mode Switcher + Filter bar */}
        <div className="mt-8 flex flex-col gap-4 sm:items-center">
          <div className="flex w-full max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
            <div className="min-w-0 flex-1">
              <label htmlFor="portfolio-search" className="sr-only">
                {t(locale, 'portfolioPage.searchLabel')}
              </label>
              <input
                id="portfolio-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(locale, 'portfolioPage.searchPlaceholder')}
                className="w-full rounded-full border-2 border-akv-navy/12 bg-white px-5 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/45 focus:border-akv-blue focus:outline-none"
              />
            </div>

            {/* View Folder / View List segmented switcher */}
            <div
              role="group"
              aria-label={t(locale, 'portfolioPage.viewModeLabel')}
              className="inline-flex shrink-0 self-start rounded-full border-2 border-akv-navy/10 bg-white p-1 shadow-xs sm:self-auto"
            >
              <button
                type="button"
                data-view="folder"
                aria-pressed={viewMode === 'folder'}
                onClick={() => handleSwitchMode('folder')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors sm:px-4 sm:text-[13px] ${
                  viewMode === 'folder'
                    ? 'bg-akv-blue text-white shadow-soft'
                    : 'text-akv-navy/70 hover:text-akv-blue'
                }`}
              >
                <Icon name="folder" size={14} />
                {t(locale, 'portfolioPage.viewFolder')}
              </button>
              <button
                type="button"
                data-view="list"
                aria-pressed={viewMode === 'list'}
                onClick={() => handleSwitchMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors sm:px-4 sm:text-[13px] ${
                  viewMode === 'list'
                    ? 'bg-akv-blue text-white shadow-soft'
                    : 'text-akv-navy/70 hover:text-akv-blue'
                }`}
              >
                <Icon name="list" size={14} />
                {t(locale, 'portfolioPage.viewList')}
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label={t(locale, 'portfolio.filterAriaLabel')}
            data-lenis-prevent
            className="flex overflow-x-auto whitespace-nowrap no-scrollbar gap-2 pb-1 touch-pan-x overscroll-x-contain sm:flex-wrap sm:justify-center sm:overflow-visible sm:whitespace-normal sm:touch-auto"
          >
            {filters.map((filter) => {
              const selected = active === filter
              const count = countForFilter(filter)
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectCategory(filter)}
                  className={`relative shrink-0 overflow-hidden rounded-full border px-4 py-2 text-xs font-bold transition-colors duration-200 sm:border-2 sm:px-5 sm:py-2 sm:text-sm ${
                    selected
                      ? 'border-akv-blue bg-akv-blue text-white shadow-soft'
                      : 'border-akv-navy/10 bg-white text-akv-navy/75 hover:border-akv-blue/40 hover:text-akv-blue'
                  }`}
                >
                  {filter} ({count})
                </button>
              )
            })}
            {caseStudyCount > 0 && (
              <button
                type="button"
                data-testid="filter-case-studies-only"
                aria-pressed={onlyCaseStudies}
                onClick={handleToggleCaseStudies}
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition-colors duration-200 sm:border-2 sm:px-5 sm:py-2 sm:text-sm ${
                  onlyCaseStudies
                    ? 'border-akv-navy bg-akv-navy text-white shadow-soft'
                    : 'border-akv-blue/30 bg-akv-light/70 text-akv-royal hover:border-akv-blue hover:bg-akv-blue hover:text-white'
                }`}
              >
                <Icon name="file" size={13} />
                {isEn ? `Case Studies Only (${caseStudyCount})` : `Hanya Studi Kasus (${caseStudyCount})`}
              </button>
            )}
          </div>
        </div>

        {/* Content body: View Folder vs View List */}
        {filtered.length === 0 ? (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-akv-navy/10 bg-white p-8 text-center shadow-soft">
            <p className="text-base font-extrabold text-akv-navy">{t(locale, 'portfolioPage.emptyTitle')}</p>
            <p className="mt-1.5 text-sm text-akv-navy/65">{t(locale, 'portfolioPage.emptyDesc')}</p>
            <button type="button" onClick={resetAll} className="btn-primary mt-5 !py-2.5 !text-sm">
              {t(locale, 'portfolioPage.resetFilter')}
            </button>
          </div>
        ) : viewMode === 'folder' ? (
          activeFolderGroup ? (
            /* Folder drilldown: showing separated individual items in this folder */
            <div className="mt-8">
              <div className="rounded-2xl border border-akv-navy/10 bg-white p-4 shadow-soft sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setOpenFolder(null)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-2 border-akv-navy/12 bg-akv-pale/70 px-3.5 py-1.5 text-xs font-extrabold text-akv-navy transition-colors hover:border-akv-blue hover:bg-white hover:text-akv-blue sm:text-sm"
                    >
                      <Icon name="chevronLeft" size={15} />
                      {t(locale, 'portfolioPage.allFolders')}
                    </button>
                    <span className="text-akv-navy/35">/</span>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-akv-blue/10 text-akv-blue">
                        <Icon name={activeFolderGroup.icon} size={17} />
                      </span>
                      <h2 className="text-base font-extrabold text-akv-navy sm:text-lg">
                        {activeFolderGroup.title}
                      </h2>
                      <span className="rounded-full bg-akv-blue/10 px-2.5 py-0.5 text-[11px] font-extrabold text-akv-blue">
                        {activeFolderGroup.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                      </span>
                      {activeFolderGroup.yearSpan && (
                        <span className="rounded-full bg-akv-pale px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-akv-navy/70">
                          {activeFolderGroup.yearSpan}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick folder switcher pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {folderGroups.map((group) => {
                      const isCurrent = group.id === activeFolderGroup.id
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => setOpenFolder(group.id)}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                            isCurrent
                              ? 'bg-akv-navy text-white'
                              : 'bg-akv-pale text-akv-navy/70 hover:bg-akv-light hover:text-akv-blue'
                          }`}
                        >
                          {group.title} ({group.items.length})
                        </button>
                      )
                    })}
                  </div>
                </div>

                {activeFolderGroup.description && (
                  <p className="mt-2.5 text-xs leading-relaxed text-akv-navy/70 sm:text-sm">
                    {activeFolderGroup.description}
                  </p>
                )}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                {activeFolderGroup.items.map((item, idx) => (
                  <DeliverableCard
                    key={item.id ?? item.title}
                    item={item}
                    idx={idx}
                    locale={locale}
                    reduce={reduce}
                    onSelect={setSelectedItem}
                  />
                ))}
              </div>
            </div>
          ) : cleanQuery ? (
            /* Searching while at folder root: jump right to grouped separated cards */
            <div className="mt-8 space-y-10">
              {folderGroups.map((group) => (
                <section key={group.id} aria-labelledby={`search-folder-${group.id}`}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-akv-navy/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-akv-blue/10 text-akv-blue">
                        <Icon name={group.icon} size={17} />
                      </span>
                      <h2 id={`search-folder-${group.id}`} className="text-lg font-extrabold text-akv-navy">
                        {group.title}
                      </h2>
                      <span className="rounded-full bg-akv-blue/10 px-2.5 py-0.5 text-[11px] font-extrabold text-akv-blue">
                        {group.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenFolder(group.id)}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-akv-blue hover:underline"
                    >
                      {t(locale, 'portfolioPage.openFolderHint')}
                      <Icon name="arrowRight" size={13} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                    {group.items.map((item, idx) => (
                      <DeliverableCard
                        key={item.id ?? item.title}
                        item={item}
                        idx={idx}
                        locale={locale}
                        reduce={reduce}
                        onSelect={setSelectedItem}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            /* Folder Root: cleanly organized Folders Grid (2x3 desktop) */
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {folderGroups.map((group, idx) => {
                const previews = group.items.slice(0, 3)
                return (
                  <motion.button
                    key={group.id}
                    type="button"
                    data-folder-id={group.id}
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.2) }}
                    onClick={() => setOpenFolder(group.id)}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-akv-navy/10 bg-white p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-akv-blue/45 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue sm:p-5"
                  >
                    {/* Folder tab visual strip */}
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 rounded-full bg-akv-pale px-3 py-1 text-xs font-extrabold text-akv-navy">
                        <Icon name={group.icon} size={14} className="text-akv-blue" />
                        <span>
                          {group.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                        </span>
                      </div>
                      {group.yearSpan && (
                        <span className="rounded-full border border-akv-navy/10 bg-white px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-akv-navy/65">
                          {group.yearSpan}
                        </span>
                      )}
                    </div>

                    {/* Preview mosaic of separated covers inside this folder */}
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-akv-navy/10 bg-akv-pale/80 p-2">
                      {previews.map((prev, pIdx) => (
                        <div
                          key={prev.id ?? pIdx}
                          className="aspect-[4/3] overflow-hidden rounded-lg border border-white bg-white shadow-xs"
                        >
                          {prev.image ? (
                            <img
                              src={prev.image}
                              alt={prev.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              loading="lazy"
                              width="400"
                              height="300"
                            />
                          ) : (
                            <div className={`h-full w-full bg-gradient-to-br ${prev.tone}`} />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-1 flex-col">
                      <h2 className="text-lg font-extrabold text-akv-navy transition-colors group-hover:text-akv-blue">
                        {group.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-akv-navy/70 sm:text-sm">
                        {group.description}
                      </p>

                      {/* Mini list preview of item titles inside this folder */}
                      <ul className="mt-3 space-y-1 border-t border-akv-navy/8 pt-3">
                        {previews.map((prev) => (
                          <li key={prev.id ?? prev.title} className="truncate text-[11px] font-semibold text-akv-navy/75">
                            · {prev.title}
                          </li>
                        ))}
                        {group.items.length > 3 && (
                          <li className="text-[11px] font-bold text-akv-blue">
                            +{group.items.length - 3}{' '}
                            {isEn ? 'more deliverables' : 'karya lainnya'}
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-1 text-xs font-extrabold text-akv-blue">
                      <span>{t(locale, 'portfolioPage.openFolderHint')}</span>
                      <Icon
                        name="arrowRight"
                        size={15}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </div>
                  </motion.button>
                )
              })}
            </div>
          )
        ) : (
          /* View List mode: every individual item unpacked cleanly with title + description under folder headers */
          <div className="mt-8 space-y-10">
            {folderGroups.map((group) => (
              <section key={group.id} aria-labelledby={`list-folder-${group.id}`}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-akv-navy/10 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-akv-blue/10 text-akv-blue">
                      <Icon name={group.icon} size={18} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 id={`list-folder-${group.id}`} className="text-lg font-extrabold text-akv-navy sm:text-xl">
                          {group.title}
                        </h2>
                        <span className="rounded-full bg-akv-blue/10 px-2.5 py-0.5 text-[11px] font-extrabold text-akv-blue">
                          {group.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                        </span>
                        {group.yearSpan && (
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-akv-navy/70">
                            {group.yearSpan}
                          </span>
                        )}
                      </div>
                      {group.description && (
                        <p className="mt-0.5 text-xs text-akv-navy/65 sm:text-sm">
                          {group.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('folder')
                      setOpenFolder(group.id)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-akv-navy/12 bg-white px-3.5 py-1.5 text-xs font-extrabold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue"
                  >
                    <Icon name="folder" size={13} className="text-akv-blue" />
                    {t(locale, 'portfolioPage.openFolderHint')}
                  </button>
                </div>

                <div className="space-y-3">
                  {group.items.map((item, idx) => (
                    <DeliverableRow
                      key={item.id ?? item.title}
                      item={item}
                      idx={idx}
                      locale={locale}
                      reduce={reduce}
                      onSelect={setSelectedItem}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Bottom CTA */}
        <div className="mt-14 rounded-3xl bg-gradient-to-br from-akv-navy via-akv-royal to-akv-blue p-7 text-center text-white shadow-soft sm:p-10">
          <h2 className="text-xl font-extrabold sm:text-2xl">{t(locale, 'portfolioPage.ctaTitle')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/80 sm:text-base">
            {t(locale, 'portfolioPage.ctaDesc')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={waLink(t(locale, 'wa.default'))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-extrabold text-akv-navy shadow-soft transition-transform hover:-translate-y-0.5 hover:bg-akv-pale"
            >
              <Icon name="whatsapp" size={17} className="text-akv-blue" />
              {t(locale, 'nav.startProject')}
            </a>
            <Link
              to={isEn ? '/?locale=en#layanan' : '/#layanan'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-white/25 bg-white/10 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
            >
              {isEn ? 'View Services' : 'Lihat Layanan'}
            </Link>
          </div>
        </div>
      </main>

      <PortfolioModal item={selectedItem} locale={locale} onClose={() => setSelectedItem(null)} />
      <Suspense fallback={null}>
        <PromoPopup promos={promoPopups} locale={locale} suppressed={Boolean(selectedItem)} />
      </Suspense>
    </div>
  )
}
