import { Link } from 'react-router-dom'
import Reveal from './ui/Reveal.jsx'
import Icon from './ui/Icon.jsx'
import EdgeAsset from './ui/EdgeAsset.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function CtaSection() {
  const { contact } = useContent()
  const locale = useLocale()
  return (
    <section
      id="kontak"
      className="relative overflow-hidden bg-white py-14 sm:py-20 md:py-28"
      aria-labelledby="cta-heading"
    >
      <EdgeAsset src="/assets/deco-pen-tool.webp" side="left" top="16%" width={150} speed={48} rotate={-6} />
      <div className="container-akv relative z-10">
        <Reveal>
          {/* Panel tanpa overflow-hidden supaya Pegi bisa "keluar" dari kartu */}
          <div className="relative rounded-[32px] border border-white/10 bg-gradient-to-br from-akv-navy via-akv-navy-soft to-akv-royal px-5 py-8 text-white sm:px-12 md:px-16 md:py-16">
            {/* crisp hairline drafting grid inside dark surface (zero AI blur blobs) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[32px]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(220,235,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(220,235,255,0.06) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />

            <div className="relative z-10 grid grid-cols-12 items-center gap-4 pr-20 sm:pr-56 lg:pr-80">
              <div className="col-span-12 text-left">
                <h2 id="cta-heading" className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                  {t(locale, 'cta.title')}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/70 sm:mt-4 sm:text-lg">
                  {t(locale, 'cta.desc')}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
                  <a
                    href={waLink(t(locale, 'wa.default'))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-akv-navy shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:bg-akv-light active:translate-y-0 active:scale-[0.98] sm:min-h-[48px] sm:px-7 sm:py-3.5 sm:text-base"
                  >
                    {t(locale, 'cta.btn1')}
                    <Icon name="arrowRight" size={14} />
                  </a>
                  <Link
                    to={locale === 'en' ? '/order-bumper?locale=en' : '/order-bumper'}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/20 active:translate-y-0 active:scale-[0.98] sm:min-h-[48px] sm:border-2 sm:px-6 sm:py-3.5 sm:text-base"
                  >
                    <Icon name="film" size={15} />
                    {locale === 'en' ? 'Bumper Order Form' : 'Form Order Bumper'}
                  </Link>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 px-4 py-2 text-xs font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/10 active:translate-y-0 active:scale-[0.98] sm:min-h-[48px] sm:border-2 sm:px-7 sm:py-3.5 sm:text-base"
                  >
                    {t(locale, 'cta.btn2')}
                  </a>
                </div>
              </div>
            </div>

            {/* Pegi illustration */}
            <img
              src="/assets/pegi-megaphone.webp"
              alt={t(locale, 'cta.pegiAlt')}
              loading="lazy"
              width="512"
              height="700"
              draggable="false"
              className="pointer-events-none absolute -bottom-2 right-3 z-20 w-24 select-none drop-shadow-2xl sm:bottom-0 sm:right-8 sm:w-56 lg:right-10 lg:w-64 xl:right-14 xl:w-72"
            />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
