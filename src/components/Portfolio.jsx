import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import Icon from './ui/Icon.jsx'
import EdgeAsset from './ui/EdgeAsset.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'
import { useInfiniteHorizontalScroll } from '../hooks/useInfiniteHorizontalScroll.js'
import useMediaQuery from '../hooks/useMediaQuery.js'
import { parseProofMedia, MEDIA_TYPE_LABELS } from '../utils/mediaLinks.js'

const CATEGORY_EN_MAP = {
  'Video & Bumper': 'Video & Bumper',
  'Desain & UI/UX': 'Design & UI/UX',
  'Dokumen & PPT': 'Documents & Decks',
}

const FOLDER_EN_MAP = {
  'Video & Bumper': 'Video & Bumper',
  'Logo & Identitas': 'Logos & Brand Marks',
  'Desain Grafis & Poster': 'Graphic Design & Posters',
  'UI/UX & Website': 'UI/UX & Websites',
  'Dokumen, Buku & Riset': 'Documents, Books & Research',
  'CV ATS & Kreatif': 'ATS & Creative CVs',
}

const MEDIA_BADGE_ICONS = {
  video: 'play',
  document: 'file',
  website: 'globe',
  image: 'image',
}

export function getMediaBadge(locale, mediaType = 'image') {
  const type = MEDIA_BADGE_ICONS[mediaType] ? mediaType : 'image'
  const labels = MEDIA_TYPE_LABELS[locale] || MEDIA_TYPE_LABELS.id
  return {
    icon: MEDIA_BADGE_ICONS[type],
    label: labels[type] || labels.image,
  }
}

export function useLocalizedPortfolio(locale) {
  const { portfolioItems: adminItems } = useContent()
  const i18nItems = t(locale, 'portfolio.items')
  const i18nById = new Map(i18nItems.map((item) => [item.id, item]))

  return adminItems.map((adminItem, idx) => {
    const tr = i18nById.get(adminItem.id) || i18nItems[idx]
    const rawFolder = adminItem.folder || tr?.folder || 'Desain Grafis & Poster'
    return {
      ...adminItem,
      folderId: rawFolder,
      folder:
        locale === 'en'
          ? (tr?.folder ?? FOLDER_EN_MAP[rawFolder] ?? rawFolder)
          : rawFolder,
      year: adminItem.year || '2026',
      mediaType: adminItem.mediaType || 'image',
      proofUrl: adminItem.proofUrl || '',
      title: locale === 'en' ? (tr?.title ?? adminItem.title) : adminItem.title,
      category:
        locale === 'en'
          ? (tr?.category ?? CATEGORY_EN_MAP[adminItem.category] ?? adminItem.category)
          : adminItem.category,
      description:
        locale === 'en'
          ? (tr?.description ?? adminItem.description ?? '')
          : (adminItem.description ?? ''),
    }
  })
}

export function PortfolioModal({ item, locale, onClose }) {
  const reduce = useReducedMotion()
  const [embedActive, setEmbedActive] = useState(false)

  useEffect(() => {
    setEmbedActive(false)
    if (!item) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, onClose])

  const waMsgPrefix = t(locale, 'portfolio.waMsg')
  const proof = item ? parseProofMedia(item.proofUrl) : null
  const badge = item ? getMediaBadge(locale, item.mediaType) : null

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-modal-title"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-akv-navy/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 0.65, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-feature border-2 border-akv-navy/15 bg-white shadow-panel"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t(locale, 'portfolio.modalClose')}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-akv-navy shadow-card transition-colors hover:bg-akv-blue hover:text-white"
            >
              <Icon name="close" size={18} />
            </button>

            {embedActive && proof?.embedUrl ? (
              <div className="aspect-[16/9] w-full bg-akv-navy">
                <iframe
                  src={proof.embedUrl}
                  title={item.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            ) : item.image ? (
              <div className="relative">
                <img
                  src={item.image}
                  alt={item.title}
                  width={800}
                  height={600}
                  className="aspect-[4/3] w-full bg-akv-pale object-cover"
                />
                {proof?.embedUrl && (
                  <button
                    type="button"
                    onClick={() => setEmbedActive(true)}
                    className="absolute inset-0 flex items-center justify-center bg-akv-navy/25 transition-colors hover:bg-akv-navy/40"
                    aria-label={
                      item.mediaType === 'video'
                        ? t(locale, 'portfolio.modalPlayVideo')
                        : t(locale, 'portfolio.modalPreviewDoc')
                    }
                  >
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-2.5 text-xs font-extrabold text-akv-navy shadow-panel">
                      <Icon name={item.mediaType === 'video' ? 'play' : 'file'} size={16} className="text-akv-blue" />
                      {item.mediaType === 'video'
                        ? t(locale, 'portfolio.modalPlayVideo')
                        : t(locale, 'portfolio.modalPreviewDoc')}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div
                className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br ${item.tone} px-6 text-center text-white/85`}
              >
                <Icon name="image" size={32} />
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  Placeholder
                </span>
                <p className="max-w-sm text-xs text-white/80">
                  {t(locale, 'portfolio.modalPlaceholderNote')}
                </p>
              </div>
            )}

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold text-akv-blue">
                  {item.category}
                </p>
                {item.folder && item.folder !== item.category && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-akv-blue/10 px-2.5 py-0.5 text-[10px] font-bold text-akv-blue">
                    <Icon name="folder" size={11} />
                    {item.folder}
                  </span>
                )}
                {item.year && (
                  <span className="inline-flex items-center rounded-full border border-akv-navy/10 bg-white px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums text-akv-navy/70">
                    {item.year}
                  </span>
                )}
                {badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-akv-pale px-2.5 py-0.5 text-[10px] font-bold text-akv-navy/75">
                    <Icon name={badge.icon} size={11} className="text-akv-blue" />
                    {badge.label}
                  </span>
                )}
              </div>
              <h3 id="portfolio-modal-title" className="mt-1 text-xl font-extrabold text-akv-navy">
                {item.title}
              </h3>
              {item.description && (
                <p className="mt-2 text-sm leading-relaxed text-akv-navy/70">
                  {item.description}
                </p>
              )}

              {!proof && (
                <p className="mt-3 rounded-lg bg-akv-pale/80 px-3 py-2 text-[11px] font-medium text-akv-navy/65">
                  {t(locale, 'portfolio.modalProofHint')}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <a
                  href={waLink(
                    `${waMsgPrefix} "${item.title}" (${item.category}). ${
                      locale === 'en' ? 'Can you share details and an estimate?' : 'Boleh lihat detail dan estimasinya?'
                    }`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary !py-2.5 !text-sm"
                >
                  <Icon name="whatsapp" size={16} />
                  {t(locale, 'portfolio.modalOrder')}
                </a>

                {(item.folderId === 'Video & Bumper' || /bumper/i.test(String(item.title || ''))) && (
                  <Link
                    to={`/order-bumper?ref=${encodeURIComponent(item.title)}${locale === 'en' ? '&locale=en' : ''}`}
                    onClick={onClose}
                    className="btn-secondary !py-2.5 !text-sm"
                  >
                    <Icon name="film" size={16} />
                    {locale === 'en' ? 'Order via Bumper Form' : 'Pesan via Form Bumper'}
                  </Link>
                )}

                {proof?.embedUrl && (
                  <button
                    type="button"
                    onClick={() => setEmbedActive((prev) => !prev)}
                    className="btn-secondary !py-2.5 !text-sm"
                  >
                    <Icon name={embedActive ? 'image' : item.mediaType === 'video' ? 'play' : 'file'} size={16} />
                    {embedActive
                      ? t(locale, 'portfolio.modalHideEmbed')
                      : item.mediaType === 'video'
                        ? t(locale, 'portfolio.modalPlayVideo')
                        : t(locale, 'portfolio.modalPreviewDoc')}
                  </button>
                )}

                {proof?.openUrl && (
                  <a
                    href={proof.openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary !py-2.5 !text-sm"
                  >
                    <Icon name="externalLink" size={15} />
                    {proof.label === 'Live Preview'
                      ? t(locale, 'portfolio.modalOpenExternal')
                      : `${t(locale, 'portfolio.modalOpenOn')} ${proof.label}`}
                  </a>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary !py-2.5 !text-sm"
                >
                  {t(locale, 'portfolio.modalClose')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function Portfolio({ onModalChange }) {
  const locale = useLocale()
  const reduce = useReducedMotion()
  const isMobile = useMediaQuery('(max-width: 639px)')
  const portfolioItems = useLocalizedPortfolio(locale)

  const filters = t(locale, 'portfolio.filters')
  const filterAll = filters[0]
  const [active, setActive] = useState(filterAll)
  const [selectedItem, setSelectedItem] = useState(null)

  useEffect(() => {
    onModalChange?.(Boolean(selectedItem))
  }, [selectedItem, onModalChange])

  useEffect(() => {
    setActive(filterAll)
  }, [filterAll])

  const items =
    active === filterAll
      ? portfolioItems
      : portfolioItems.filter((item) => item.category === active)

  const MAX_VISIBLE = 12
  const visibleItems = items.slice(0, MAX_VISIBLE)
  const tripleItems = [...visibleItems, ...visibleItems, ...visibleItems]
  const scrollRef = useInfiniteHorizontalScroll([active, visibleItems.length])
  const portfolioRoute = locale === 'en' ? '/portofolio?locale=en' : '/portofolio'

  return (
    <section id="portofolio" className="relative overflow-hidden bg-akv-pale/60 py-14 sm:py-20 md:py-28" aria-labelledby="portofolio-heading">
      <EdgeAsset src="/assets/deco-tool-flyout.webp" side="left" top="8%" width={225} speed={52} rotate={-2} />
      <EdgeAsset src="/assets/deco-tape.webp" side="right" bottom="12%" width={250} speed={44} rotate={0} />
      <div className="container-akv relative z-10">
        <SectionHeading
          eyebrow={t(locale, 'portfolio.eyebrow')}
          title={<span id="portofolio-heading">{t(locale, 'portfolio.title')}</span>}
          desc={t(locale, 'portfolio.desc')}
        />

        {/* Filter buttons */}
        <div
          role="tablist"
          aria-label={t(locale, 'portfolio.filterAriaLabel')}
          data-lenis-prevent
          className="mb-6 flex overflow-x-auto whitespace-nowrap no-scrollbar gap-2 pb-2 touch-pan-x overscroll-x-contain sm:flex-wrap sm:justify-center sm:overflow-visible sm:whitespace-normal sm:touch-auto sm:overscroll-auto"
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
                className={`relative shrink-0 overflow-hidden rounded-full border px-3.5 py-2 text-xs font-bold transition-colors duration-200 sm:border-2 sm:px-5 sm:py-2.5 sm:text-sm ${
                  selected
                    ? 'border-akv-blue text-white shadow-card'
                    : 'border-akv-navy/10 bg-white text-akv-navy/70 hover:border-akv-blue/50 hover:text-akv-blue'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId={reduce ? undefined : 'portfolioFilterPill'}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-akv-blue"
                  />
                )}
                <span className="relative z-10">{filter}</span>
              </button>
            )
          })}
        </div>

        {isMobile ? (
        /* Mobile: Infinite Bi-Directional Horizontal Carousel (maks 12 item) */
        <ul
          ref={scrollRef}
          data-lenis-prevent
          className="flex overflow-x-auto snap-x snap-mandatory gap-3 px-5 -mx-5 pb-4 pt-1 no-scrollbar touch-pan-x overscroll-x-contain"
        >
          {tripleItems.map((item, i) => {
            const badge = getMediaBadge(locale, item.mediaType)
            return (
              <motion.li
                key={`${item.id}-${i}`}
                initial={reduce ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 0.65, 0.3, 1] }}
                className="group relative overflow-hidden rounded-xl border border-akv-navy/10 bg-white shadow-card w-[220px] shrink-0 snap-start"
              >
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="relative block w-full text-left"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      width={800}
                      height={600}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br ${item.tone} text-white/80 p-2 text-center`}
                    >
                      <Icon name="image" size={20} />
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                        Placeholder
                      </span>
                    </div>
                  )}

                  <span aria-hidden="true" className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-akv-navy/85 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
                    <Icon name={badge.icon} size={10} />
                    {badge.label}
                  </span>

                  <div className="flex items-center justify-between px-3 py-2.5">
                    <div className="min-w-0 pr-1">
                      <p aria-hidden="true" className="text-[11px] font-bold text-akv-blue">
                        {item.category}
                      </p>
                      <h3 className="text-sm font-extrabold text-akv-navy truncate">
                        <span className="sr-only">{t(locale, 'portfolio.viewDetailAria')} </span>
                        {item.title}
                      </h3>
                    </div>
                    <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-akv-light text-akv-blue shrink-0">
                      <Icon name="eye" size={14} />
                    </span>
                  </div>
                </button>
              </motion.li>
            )
          })}
        </ul>
        ) : (
        /* Desktop: Standard Grid (maks 12 gambar di halaman beranda) */
        <motion.ul layout={!reduce} className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <AnimatePresence mode="popLayout">
            {visibleItems.map((item) => {
              const badge = getMediaBadge(locale, item.mediaType)
              return (
                <motion.li
                  layout={!reduce}
                  key={item.id}
                  initial={reduce ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                  whileHover={reduce ? undefined : { y: -6 }}
                  transition={{ duration: 0.35, ease: [0.22, 0.65, 0.3, 1] }}
                  className="group relative overflow-hidden rounded-feature border-2 border-akv-navy/10 bg-white shadow-card transition-colors duration-200 hover:border-akv-blue/45 hover:shadow-card-hover"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      width={800}
                      height={600}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div
                      className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br ${item.tone} text-white/80 p-2 text-center`}
                    >
                      <Icon name="image" size={24} />
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider">
                        Placeholder
                      </span>
                    </div>
                  )}

                  <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-akv-navy/85 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-0">
                    <Icon name={badge.icon} size={11} />
                    {badge.label}
                  </span>

                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-akv-navy/95 via-akv-navy/45 to-transparent p-5 opacity-0 transition-all duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
                    <div className="translate-y-2 transition-transform duration-300 group-hover:translate-y-0 group-focus-within:translate-y-0">
                      <p className="text-xs font-bold text-akv-sky">
                        {item.category}
                      </p>
                      <h3 className="mt-1 text-lg font-extrabold leading-snug text-white">{item.title}</h3>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="pointer-events-auto mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-akv-navy transition-colors hover:bg-akv-light"
                      >
                        {t(locale, 'portfolio.viewDetail')}
                        <Icon name="eye" size={14} />
                      </button>
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
        )}

        {/* Link ke halaman /portofolio penuh */}
        <div className="mt-8 flex justify-center">
          <Link to={portfolioRoute} className="btn-secondary !gap-2 !px-6 !py-3 !text-sm">
            <Icon name="layers" size={16} className="text-akv-blue" />
            <span>
              {portfolioItems.length > MAX_VISIBLE
                ? `${t(locale, 'portfolio.showAll')} (${portfolioItems.length})`
                : t(locale, 'portfolio.openFullPage')}
            </span>
            <Icon name="arrowRight" size={15} />
          </Link>
        </div>
      </div>

      <PortfolioModal item={selectedItem} locale={locale} onClose={() => setSelectedItem(null)} />
    </section>
  )
}
