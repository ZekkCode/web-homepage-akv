import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SectionHeading from './ui/SectionHeading.jsx'
import Reveal from './ui/Reveal.jsx'
import Icon from './ui/Icon.jsx'
import { PortfolioModal, useLocalizedPortfolio } from './Portfolio.jsx'
import { useLocale, t } from '../data/i18n.js'
import { parseProofMedia } from '../utils/mediaLinks.js'
import { featuredVideos, sortByPicks } from '../data/featured.js'

const MAX_VISIBLE = 8

/** Karya video yang bisa diputar di situs, pilihan lebih dulu. */
function getPlayableVideos(items) {
  const playable = items.filter((item) => {
    const proof = item.mediaType === 'video' ? parseProofMedia(item.proofUrl) : null
    return Boolean(item.image && (proof?.embedUrl || proof?.videoUrl))
  })
  return sortByPicks(playable, featuredVideos)
}

export default function VideoProof({ onModalChange }) {
  const locale = useLocale()
  const portfolioItems = useLocalizedPortfolio(locale)
  const videos = useMemo(() => getPlayableVideos(portfolioItems), [portfolioItems])
  const [selectedItem, setSelectedItem] = useState(null)
  const closeModal = useCallback(() => setSelectedItem(null), [])

  useEffect(() => {
    onModalChange?.(Boolean(selectedItem))
  }, [selectedItem, onModalChange])

  if (videos.length === 0) return null

  return (
    <section id="bukti-karya" className="relative overflow-hidden bg-akv-pale py-14 sm:py-20 md:py-28" aria-labelledby="bukti-karya-heading">
      <div className="container-akv relative z-10">
        <SectionHeading
          eyebrow={t(locale, 'videoProof.eyebrow')}
          title={<span id="bukti-karya-heading">{t(locale, 'videoProof.title')}</span>}
          desc={t(locale, 'videoProof.desc')}
        />

        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {videos.slice(0, MAX_VISIBLE).map((item, i) => (
            <Reveal as="li" key={item.id} delay={(i % 4) * 0.06}>
              <button
                type="button"
                onClick={() => setSelectedItem(item)}
                aria-label={`${t(locale, 'videoProof.playAria')} ${item.title}`}
                className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-akv-navy/10 bg-white text-left shadow-card transition-colors duration-200 hover:border-akv-blue/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue sm:rounded-feature sm:border-2"
              >
                <span className="relative block w-full overflow-hidden">
                  <img
                    src={item.image}
                    alt=""
                    width={800}
                    height={600}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-akv-blue shadow-card transition-colors group-hover:bg-akv-blue group-hover:text-white sm:bottom-3 sm:right-3 sm:h-11 sm:w-11">
                    <Icon name="play" size={16} />
                  </span>
                </span>
                <span className="block px-3 py-2.5 sm:px-4 sm:py-3.5">
                  <span className="line-clamp-3 text-xs font-extrabold leading-snug text-akv-navy sm:line-clamp-2 sm:text-sm">
                    {item.title}
                  </span>
                </span>
              </button>
            </Reveal>
          ))}
        </ul>

        {videos.length > MAX_VISIBLE && (
          <div className="mt-8 flex justify-center">
            <Link
              to={`/portofolio?q=bumper${locale === 'en' ? '&locale=en' : ''}`}
              className="btn-secondary !gap-2 !px-6 !py-3 !text-sm"
            >
              {t(locale, 'videoProof.showAll')}
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>
        )}
      </div>

      <PortfolioModal item={selectedItem} locale={locale} onClose={closeModal} autoPlay />
    </section>
  )
}
