import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import Icon from './ui/Icon.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'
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
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-akv-navy/75 p-4"
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            /* taste-skill-ignore */
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-panel"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t(locale, 'portfolio.modalClose')}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white"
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
              <div className="relative bg-akv-pale">
                <img
                  src={item.image}
                  alt={item.title}
                  width={800}
                  height={600}
                  className="aspect-[4/3] w-full object-cover"
                />
                {proof?.embedUrl && (
                  <button
                    type="button"
                    onClick={() => setEmbedActive(true)}
                    className="absolute inset-0 flex items-center justify-center bg-akv-navy/30 transition-colors hover:bg-akv-navy/45"
                    aria-label={
                      item.mediaType === 'video'
                        ? t(locale, 'portfolio.modalPlayVideo')
                        : t(locale, 'portfolio.modalPreviewDoc')
                    }
                  >
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-akv-navy">
                      <Icon name={item.mediaType === 'video' ? 'play' : 'file'} size={16} className="text-akv-blue" />
                      {item.mediaType === 'video'
                        ? t(locale, 'portfolio.modalPlayVideo')
                        : t(locale, 'portfolio.modalPreviewDoc')}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-akv-navy px-6 text-center text-white">
                <Icon name="image" size={32} />
                <p className="max-w-sm text-sm text-white/80">
                  {t(locale, 'portfolio.modalPlaceholderNote')}
                </p>
              </div>
            )}

            <div className="p-6 sm:p-8">
              <p className="text-sm font-semibold text-akv-blue">
                {[item.folder || item.category, badge?.label, item.year].filter(Boolean).join(' · ')}
              </p>
              <h3 id="portfolio-modal-title" className="mt-2 text-2xl font-extrabold leading-snug text-akv-navy">
                {item.title}
              </h3>
              {item.description && (
                <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-akv-navy/80">
                  {item.description}
                </p>
              )}

              {!proof && (
                <p className="mt-4 rounded-xl bg-akv-pale px-4 py-3 text-sm text-akv-navy/75">
                  {t(locale, 'portfolio.modalProofHint')}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={waLink(
                    `${waMsgPrefix} "${item.title}" (${item.category}). ${
                      locale === 'en' ? 'Can you share details and an estimate?' : 'Boleh lihat detail dan estimasinya?'
                    }`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <Icon name="whatsapp" size={17} />
                  {t(locale, 'portfolio.modalOrder')}
                </a>

                {(item.folderId === 'Video & Bumper' || /bumper/i.test(String(item.title || ''))) && (
                  <Link
                    to={`/order-bumper?ref=${encodeURIComponent(item.title)}${locale === 'en' ? '&locale=en' : ''}`}
                    onClick={onClose}
                    className="btn-secondary"
                  >
                    <Icon name="film" size={16} />
                    {locale === 'en' ? 'Order via Bumper Form' : 'Pesan via Form Bumper'}
                  </Link>
                )}

                {proof?.embedUrl && (
                  <button
                    type="button"
                    onClick={() => setEmbedActive((prev) => !prev)}
                    className="btn-secondary"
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
                    className="btn-secondary"
                  >
                    <Icon name="externalLink" size={15} />
                    {proof.label === 'Live Preview'
                      ? t(locale, 'portfolio.modalOpenExternal')
                      : `${t(locale, 'portfolio.modalOpenOn')} ${proof.label}`}
                  </a>
                )}

                <button type="button" onClick={onClose} className="btn-secondary">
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

  const MAX_VISIBLE = 8
  const visibleItems = items.slice(0, MAX_VISIBLE)
  const portfolioRoute = locale === 'en' ? '/portofolio?locale=en' : '/portofolio'
  const showFeaturedPair = active === filterAll && visibleItems.length >= 2

  return (
    <section
      id="portofolio"
      className="bg-white py-20 sm:py-28 lg:py-32"
      aria-labelledby="portofolio-heading"
    >
      <div className="container-akv">
        {/* Header + inline category filters */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            title={<span id="portofolio-heading">{t(locale, 'portfolio.title')}</span>}
            desc={t(locale, 'portfolio.desc')}
          />

          <div
            role="tablist"
            aria-label={t(locale, 'portfolio.filterAriaLabel')}
            className="flex flex-wrap gap-2"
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
                  className={`min-h-[42px] rounded-full px-4 py-2 text-sm font-bold transition-colors duration-150 active:scale-[0.97] ${
                    selected
                      ? 'bg-akv-navy text-white'
                      : 'bg-akv-pale text-akv-navy hover:bg-akv-light hover:text-akv-blue'
                  }`}
                >
                  {filter}
                </button>
              )
            })}
          </div>
        </div>

        {/* Asymmetric editorial showcase: 2 wide lead pieces + clean 3-column gallery */}
        <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:mt-14 lg:grid-cols-6">
          {visibleItems.map((item, i) => {
            const isLead = showFeaturedPair && i < 2
            const spanCls = isLead ? 'sm:col-span-1 lg:col-span-3' : 'sm:col-span-1 lg:col-span-2'
            const aspectCls = isLead ? 'aspect-[16/10]' : 'aspect-[4/3]'
            return (
              <motion.li
                key={item.id}
                initial={reduce ? false : { opacity: 0.25, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0 }}
                transition={{ duration: 0.36, delay: reduce ? 0 : (i % 3) * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className={spanCls}
              >
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group block w-full text-left focus-visible:outline-none"
                >
                  <div className="overflow-hidden rounded-xl bg-akv-pale">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        width={800}
                        height={600}
                        loading="lazy"
                        className={`${aspectCls} w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]`}
                      />
                    ) : (
                      <div className={`flex ${aspectCls} w-full items-center justify-center bg-akv-navy text-white`}>
                        <Icon name="image" size={28} />
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5">
                    <h3 className="text-xl font-extrabold leading-snug text-akv-navy transition-colors duration-150 group-hover:text-akv-blue">
                      <span className="sr-only">{t(locale, 'portfolio.viewDetailAria')} </span>
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-akv-navy/65">
                      {item.folder || item.category} · {item.year}
                    </p>
                  </div>
                </button>
              </motion.li>
            )
          })}
        </ul>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-akv-pale px-6 py-5 sm:px-8">
          <p className="max-w-[48ch] text-base font-semibold text-akv-navy">
            {locale === 'en'
              ? `Browse all ${portfolioItems.length} works organized by discipline folder or full project list.`
              : `Lihat seluruh ${portfolioItems.length} karya AKV yang tersusun per folder bidang maupun daftar rincian proyek.`}
          </p>
          <Link to={portfolioRoute} className="btn-primary shrink-0">
            <span>
              {portfolioItems.length > MAX_VISIBLE
                ? `${t(locale, 'portfolio.showAll')} (${portfolioItems.length})`
                : t(locale, 'portfolio.openFullPage')}
            </span>
            <Icon name="arrowRight" size={16} />
          </Link>
        </div>
      </div>

      <PortfolioModal item={selectedItem} locale={locale} onClose={() => setSelectedItem(null)} />
    </section>
  )
}
