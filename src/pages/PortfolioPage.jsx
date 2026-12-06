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
      className="group flex flex-col overflow-hidden rounded-2xl bg-white text-left transition-colors duration-150 hover:bg-akv-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-akv-pale">
        {item.image ? (
          <img
            src={item.image}
            alt={`${item.title} (${item.folder || item.category})`}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading={idx < 8 ? 'eager' : 'lazy'}
            width="800"
            height="600"
          />
        ) : (
          <div className="h-full w-full bg-akv-navy" />
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm font-semibold text-akv-blue">
          {[item.folder || item.category, badge.label, item.year].filter(Boolean).join(' · ')}
        </p>
        <h3 className="mt-1.5 line-clamp-2 text-base font-extrabold leading-snug text-akv-navy transition-colors duration-150 group-hover:text-akv-blue">
          {item.title}
        </h3>
        {item.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-akv-navy/75">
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
      className="group flex w-full flex-col gap-5 rounded-2xl bg-white p-4 text-left transition-colors duration-150 hover:bg-akv-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue sm:flex-row sm:items-center sm:p-5"
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-akv-pale sm:w-44 md:w-52">
        {item.image ? (
          <img
            src={item.image}
            alt={`${item.title} (${item.folder || item.category})`}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading={idx < 6 ? 'eager' : 'lazy'}
            width="800"
            height="600"
          />
        ) : (
          <div className="h-full w-full bg-akv-navy" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-akv-blue">
          {[item.folder || item.category, badge.label, item.year].filter(Boolean).join(' · ')}
        </p>

        <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-akv-navy transition-colors duration-150 group-hover:text-akv-blue">
          {item.title}
        </h3>

        {item.description && (
          <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-akv-navy/75 sm:text-[15px]">
            {item.description}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end sm:pl-2">
        <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 group-hover:bg-akv-blue group-hover:text-white">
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
  const [openFolder, setOpenFolder] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)

  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://akv.zakariamp.id').replace(/\/$/, '')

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

  const filtered = useMemo(
    () =>
      portfolioItems.filter((item) => {
        const matchCategory = active === filterAll || item.category === active
        if (!matchCategory) return false
        if (!cleanQuery) return true
        return (
          String(item.title || '').toLowerCase().includes(cleanQuery) ||
          String(item.folder || '').toLowerCase().includes(cleanQuery) ||
          String(item.category || '').toLowerCase().includes(cleanQuery) ||
          String(item.year || '').toLowerCase().includes(cleanQuery) ||
          String(item.description || '').toLowerCase().includes(cleanQuery)
        )
      }),
    [portfolioItems, active, filterAll, cleanQuery]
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
    setOpenFolder(null)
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
              to={isEn ? '/?locale=en' : '/'}
              className="inline-flex min-h-[42px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-light hover:text-akv-blue"
            >
              {isEn ? 'Back to Home' : 'Ke Beranda'}
            </Link>
            <a
              href={waLink(t(locale, 'wa.default'))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary hidden !min-h-[42px] !px-5 !py-2 !text-sm sm:inline-flex"
            >
              {t(locale, 'nav.startProject')}
              <Icon name="arrowRight" size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="container-akv py-12 sm:py-16">
        {/* Intro header */}
        <div className="max-w-3xl">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-5xl">
            {t(locale, 'portfolioPage.title')}
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-akv-navy/80">
            {t(locale, 'portfolioPage.desc')}
          </p>
        </div>

        {/* Search + View Mode Switcher + Filter bar */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="flex w-full max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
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
                className="w-full rounded-full border border-akv-navy/15 bg-white px-5 py-3 text-[15px] font-medium text-akv-navy placeholder:text-akv-navy/50 focus:border-akv-blue focus:outline-none"
              />
            </div>

            {/* View Folder / View List segmented switcher */}
            <div
              role="group"
              aria-label={t(locale, 'portfolioPage.viewModeLabel')}
              className="inline-flex shrink-0 self-start rounded-full bg-white p-1 sm:self-auto"
            >
              <button
                type="button"
                data-view="folder"
                aria-pressed={viewMode === 'folder'}
                onClick={() => handleSwitchMode('folder')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold transition-colors duration-150 ${
                  viewMode === 'folder'
                    ? 'bg-akv-navy text-white'
                    : 'text-akv-navy/75 hover:text-akv-blue'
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
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold transition-colors duration-150 ${
                  viewMode === 'list'
                    ? 'bg-akv-navy text-white'
                    : 'text-akv-navy/75 hover:text-akv-blue'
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
            className="flex flex-wrap gap-2"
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
                  className={`min-h-[42px] rounded-full px-4 py-2 text-sm font-bold transition-colors duration-150 ${
                    selected
                      ? 'bg-akv-blue text-white'
                      : 'bg-white text-akv-navy hover:bg-akv-light hover:text-akv-blue'
                  }`}
                >
                  {filter} ({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* Content body: View Folder vs View List */}
        {filtered.length === 0 ? (
          <div className="mt-12 max-w-md rounded-2xl bg-white p-8">
            <p className="text-lg font-extrabold text-akv-navy">{t(locale, 'portfolioPage.emptyTitle')}</p>
            <p className="mt-2 text-sm text-akv-navy/75">{t(locale, 'portfolioPage.emptyDesc')}</p>
            <button type="button" onClick={resetAll} className="btn-primary mt-5">
              {t(locale, 'portfolioPage.resetFilter')}
            </button>
          </div>
        ) : viewMode === 'folder' ? (
          activeFolderGroup ? (
            /* Folder drilldown: showing separated individual items in this folder */
            <div className="mt-8">
              <div className="rounded-2xl bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setOpenFolder(null)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-light hover:text-akv-blue"
                    >
                      <Icon name="chevronLeft" size={15} />
                      {t(locale, 'portfolioPage.allFolders')}
                    </button>
                    <h2 className="text-xl font-extrabold text-akv-navy">
                      {activeFolderGroup.title}
                    </h2>
                    <span className="text-sm font-semibold tabular-nums text-akv-blue">
                      {activeFolderGroup.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                      {activeFolderGroup.yearSpan ? ` · ${activeFolderGroup.yearSpan}` : ''}
                    </span>
                  </div>

                  {/* Quick folder switcher */}
                  <div className="flex flex-wrap gap-2">
                    {folderGroups.map((group) => {
                      const isCurrent = group.id === activeFolderGroup.id
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => setOpenFolder(group.id)}
                          className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors duration-150 ${
                            isCurrent
                              ? 'bg-akv-navy text-white'
                              : 'bg-akv-pale text-akv-navy/75 hover:bg-akv-light hover:text-akv-blue'
                          }`}
                        >
                          {group.title} ({group.items.length})
                        </button>
                      )
                    })}
                  </div>
                </div>

                {activeFolderGroup.description && (
                  <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-akv-navy/75 sm:text-[15px]">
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
            <div className="mt-10 space-y-12">
              {folderGroups.map((group) => (
                <section key={group.id} aria-labelledby={`search-folder-${group.id}`}>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <h2 id={`search-folder-${group.id}`} className="text-xl font-extrabold text-akv-navy">
                        {group.title}
                      </h2>
                      <span className="text-sm font-semibold text-akv-blue">
                        {group.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenFolder(group.id)}
                      className="inline-flex items-center gap-1 text-sm font-bold text-akv-blue hover:underline"
                    >
                      {t(locale, 'portfolioPage.openFolderHint')}
                      <Icon name="arrowRight" size={14} />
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
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
                    className="group relative flex flex-col overflow-hidden rounded-2xl bg-white p-5 text-left transition-colors duration-150 hover:bg-akv-light/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue sm:p-6"
                  >
                    <div className="mb-4 flex items-center justify-between gap-2 text-sm font-semibold text-akv-navy/70">
                      <span className="text-akv-blue font-bold">
                        {group.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                      </span>
                      {group.yearSpan && (
                        <span className="tabular-nums">{group.yearSpan}</span>
                      )}
                    </div>

                    {/* Preview mosaic of separated covers inside this folder */}
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-akv-pale p-2">
                      {previews.map((prev, pIdx) => (
                        <div
                          key={prev.id ?? pIdx}
                          className="aspect-[4/3] overflow-hidden rounded-lg bg-white"
                        >
                          {prev.image ? (
                            <img
                              src={prev.image}
                              alt={prev.title}
                              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                              loading="lazy"
                              width="400"
                              height="300"
                            />
                          ) : (
                            <div className="h-full w-full bg-akv-navy" />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-1 flex-col">
                      <h2 className="text-xl font-extrabold text-akv-navy transition-colors duration-150 group-hover:text-akv-blue">
                        {group.title}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-akv-navy/75">
                        {group.description}
                      </p>

                      {/* Mini list preview of item titles inside this folder */}
                      <ul className="mt-4 space-y-1.5">
                        {previews.map((prev) => (
                          <li key={prev.id ?? prev.title} className="truncate text-sm font-medium text-akv-navy/80">
                            · {prev.title}
                          </li>
                        ))}
                        {group.items.length > 3 && (
                          <li className="text-sm font-bold text-akv-blue">
                            +{group.items.length - 3}{' '}
                            {isEn ? 'more deliverables' : 'karya lainnya'}
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="mt-5 flex items-center justify-between text-sm font-extrabold text-akv-blue">
                      <span>{t(locale, 'portfolioPage.openFolderHint')}</span>
                      <Icon
                        name="arrowRight"
                        size={16}
                        className="transition-transform duration-150 group-hover:translate-x-1"
                      />
                    </div>
                  </motion.button>
                )
              })}
            </div>
          )
        ) : (
          /* View List mode: every individual item unpacked cleanly with title + description under folder headers */
          <div className="mt-10 space-y-12">
            {folderGroups.map((group) => (
              <section key={group.id} aria-labelledby={`list-folder-${group.id}`}>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-3">
                      <h2 id={`list-folder-${group.id}`} className="text-xl font-extrabold text-akv-navy sm:text-2xl">
                        {group.title}
                      </h2>
                      <span className="text-sm font-bold tabular-nums text-akv-blue">
                        {group.items.length} {t(locale, 'portfolioPage.folderCountSuffix')}
                        {group.yearSpan ? ` · ${group.yearSpan}` : ''}
                      </span>
                    </div>
                    {group.description && (
                      <p className="mt-1 max-w-[62ch] text-sm text-akv-navy/75 sm:text-[15px]">
                        {group.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('folder')
                      setOpenFolder(group.id)
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-light hover:text-akv-blue"
                  >
                    <Icon name="folder" size={14} className="text-akv-blue" />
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
        <div className="mt-16 rounded-2xl bg-akv-navy p-8 text-white sm:p-12">
          <h2 className="max-w-[26ch] text-2xl font-extrabold sm:text-3xl">{t(locale, 'portfolioPage.ctaTitle')}</h2>
          <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-white/80">
            {t(locale, 'portfolioPage.ctaDesc')}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <a
              href={waLink(t(locale, 'wa.default'))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[15px] font-extrabold text-akv-navy transition-colors duration-150 hover:bg-akv-light"
            >
              <Icon name="whatsapp" size={17} className="text-akv-blue" />
              {t(locale, 'nav.startProject')}
            </a>
            <Link
              to={isEn ? '/?locale=en#layanan' : '/#layanan'}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-akv-navy-soft px-6 py-2.5 text-[15px] font-bold text-white transition-colors duration-150 hover:bg-akv-blue"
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
