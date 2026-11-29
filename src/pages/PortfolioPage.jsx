import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Icon from '../components/ui/Icon.jsx'
import { waLink } from '../data/store.js'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'
import { getMediaBadge, PortfolioModal, useLocalizedPortfolio } from '../components/Portfolio.jsx'

export default function PortfolioPage() {
  const locale = useLocale()
  const isEn = locale === 'en'
  const reduce = useReducedMotion()
  const portfolioItems = useLocalizedPortfolio(locale)

  const filters = t(locale, 'portfolio.filters')
  const filterAll = filters[0]
  const [active, setActive] = useState(filterAll)
  const [query, setQuery] = useState('')
  const [selectedItem, setSelectedItem] = useState(null)

  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://akv.zakariamp.id').replace(/\/$/, '')

  usePageSeo({
    title: t(locale, 'portfolioPage.seoTitle'),
    description: t(locale, 'portfolioPage.seoDesc'),
    canonical: isEn ? `${siteUrl}/portofolio?locale=en` : `${siteUrl}/portofolio`,
    locale,
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    setActive(filterAll)
  }, [filterAll])

  const cleanQuery = query.trim().toLowerCase()
  const filtered = portfolioItems.filter((item) => {
    const matchCategory = active === filterAll || item.category === active
    if (!matchCategory) return false
    if (!cleanQuery) return true
    return (
      String(item.title || '').toLowerCase().includes(cleanQuery) ||
      String(item.category || '').toLowerCase().includes(cleanQuery) ||
      String(item.description || '').toLowerCase().includes(cleanQuery)
    )
  })

  const countForFilter = (filterName) =>
    filterName === filterAll
      ? portfolioItems.length
      : portfolioItems.filter((item) => item.category === filterName).length

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Sticky header */}
      <header className="sticky top-0 z-40 border-b border-akv-light bg-white/90 backdrop-blur-xl">
        <div className="container-akv flex h-14 items-center justify-between gap-3 md:h-16">
          <Link to={isEn ? '/?locale=en' : '/'} className="flex shrink-0 items-center gap-2" aria-label="AKV Beranda">
            <img
              src="/assets/logo-akv.webp"
              alt="Logo AKV, Arah Karya Visual"
              className="h-8 w-auto select-none md:h-9"
              width="120"
              height="40"
              draggable="false"
            />
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'Ganti ke Bahasa Indonesia' : 'Switch to English'}
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-akv-navy/10 bg-white text-[11px] font-extrabold text-akv-navy/70 transition-colors hover:border-akv-blue hover:text-akv-blue"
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
        </div>

        {/* Search + Filter bar */}
        <div className="mt-8 flex flex-col gap-4 sm:items-center">
          <div className="w-full max-w-md">
            <label htmlFor="portfolio-search" className="sr-only">
              {t(locale, 'portfolioPage.searchLabel')}
            </label>
            <input
              id="portfolio-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(locale, 'portfolioPage.searchPlaceholder')}
              className="w-full rounded-full border-2 border-akv-navy/10 bg-white px-5 py-2.5 text-sm font-medium text-akv-navy placeholder:text-akv-navy/40 focus:border-akv-blue focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label={t(locale, 'portfolio.filterAriaLabel')}
            className="flex flex-wrap justify-center gap-2"
          >
            {filters.map((filter) => {
              const selected = active === filter
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(filter)}
                  className={`relative overflow-hidden rounded-full border-2 px-4 py-2 text-xs font-bold transition-colors duration-200 sm:px-5 sm:py-2.5 sm:text-sm ${
                    selected
                      ? 'border-akv-blue text-white shadow-card'
                      : 'border-akv-navy/10 bg-white text-akv-navy/75 hover:border-akv-blue/50 hover:text-akv-blue'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId={reduce ? undefined : 'portfolioPageFilterPill'}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-akv-blue"
                    />
                  )}
                  <span className="relative z-10">
                    {filter} ({countForFilter(filter)})
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Portfolio Grid (semua karya tanpa batas 12) */}
        {filtered.length === 0 ? (
          <div className="mx-auto mt-10 max-w-md rounded-feature border-2 border-akv-navy/10 bg-white p-8 text-center shadow-card">
            <p className="text-base font-extrabold text-akv-navy">{t(locale, 'portfolioPage.emptyTitle')}</p>
            <p className="mt-1.5 text-sm text-akv-navy/65">{t(locale, 'portfolioPage.emptyDesc')}</p>
            <button
              type="button"
              onClick={() => {
                setActive(filterAll)
                setQuery('')
              }}
              className="btn-secondary mt-4 !py-2 !text-xs"
            >
              {t(locale, 'portfolioPage.resetFilter')}
            </button>
          </div>
        ) : (
          <motion.ul layout={!reduce} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
            <AnimatePresence mode="popLayout">
              {filtered.map((item) => {
                const badge = getMediaBadge(locale, item.mediaType)
                return (
                  <motion.li
                    layout={!reduce}
                    key={item.id}
                    initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    whileHover={reduce ? undefined : { y: -5 }}
                    transition={{ duration: 0.3, ease: [0.22, 0.65, 0.3, 1] }}
                    className="group flex flex-col overflow-hidden rounded-feature border-2 border-akv-navy/10 bg-white shadow-card transition-colors duration-200 hover:border-akv-blue/45 hover:shadow-card-hover"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="flex flex-1 flex-col text-left"
                      aria-label={`${t(locale, 'portfolio.viewDetailAria')} ${item.title}`}
                    >
                      <div className="relative w-full overflow-hidden">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            width={800}
                            height={600}
                            loading="lazy"
                            className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                          />
                        ) : (
                          <div
                            className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br ${item.tone} text-white/80 p-3 text-center`}
                          >
                            <Icon name="image" size={24} />
                            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider">
                              Placeholder
                            </span>
                          </div>
                        )}
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-akv-navy/85 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur-sm">
                          <Icon name={badge.icon} size={11} />
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <p className="text-[11px] font-extrabold uppercase tracking-widest text-akv-blue">
                          {item.category}
                        </p>
                        <h2 className="mt-1 text-base font-extrabold leading-snug text-akv-navy transition-colors group-hover:text-akv-blue">
                          {item.title}
                        </h2>
                        {item.description && (
                          <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-akv-navy/65">
                            {item.description}
                          </p>
                        )}
                        <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-akv-blue">
                          {t(locale, 'portfolio.viewDetail')}
                          <Icon name="arrowRight" size={13} className="transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </button>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </motion.ul>
        )}

        {/* Bottom CTA */}
        <div className="mt-12 rounded-feature bg-gradient-to-br from-akv-navy via-akv-navy-soft to-akv-royal p-7 text-center text-white shadow-panel sm:p-10">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t(locale, 'portfolioPage.ctaTitle')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/80 sm:text-base">
            {t(locale, 'portfolioPage.ctaDesc')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={waLink(t(locale, 'wa.default'))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-akv-navy shadow-card transition-colors hover:bg-akv-light"
            >
              <Icon name="whatsapp" size={16} className="text-akv-blue" />
              {t(locale, 'hero.cta1')}
            </a>
            <Link
              to={isEn ? '/?locale=en#paket' : '/#paket'}
              className="inline-flex items-center gap-2 rounded-full border-2 border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/20"
            >
              {t(locale, 'hero.cta2')}
            </Link>
          </div>
        </div>

        {/* Footer links */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-akv-navy/10 pt-6 text-xs text-akv-navy/60">
          <span>
            AKV, Arah Karya Visual. {t(locale, 'footer.copyright')}
          </span>
          <div className="flex flex-wrap gap-4 font-bold">
            <Link to={isEn ? '/?locale=en' : '/'} className="hover:text-akv-blue">
              {isEn ? 'Home' : 'Beranda'}
            </Link>
            <Link to="/syarat-ketentuan" className="hover:text-akv-blue">
              {isEn ? 'Terms of Order' : 'Syarat & Ketentuan'}
            </Link>
            <Link to="/privasi" className="hover:text-akv-blue">
              {isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}
            </Link>
          </div>
        </footer>
      </main>

      <PortfolioModal item={selectedItem} locale={locale} onClose={() => setSelectedItem(null)} />
    </div>
  )
}
