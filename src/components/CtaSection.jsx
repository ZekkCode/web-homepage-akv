import { Link } from 'react-router-dom'
import Reveal from './ui/Reveal.jsx'
import Icon from './ui/Icon.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function CtaSection() {
  useContent()
  const locale = useLocale()
  const isEn = locale === 'en'

  return (
    <section
      id="kontak"
      className="overflow-hidden bg-akv-blue pt-16 text-white sm:pt-20 lg:pt-24"
      aria-labelledby="cta-heading"
    >
      <div className="container-akv">
        <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal className="pb-16 sm:pb-20 lg:col-span-7 lg:pb-24">
            <h2
              id="cta-heading"
              className="max-w-[18ch] text-[1.75rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-white sm:text-4xl"
            >
              {t(locale, 'cta.title')}
            </h2>
            <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-white/90">
              {t(locale, 'cta.desc')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href={waLink(t(locale, 'wa.default'))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-base font-extrabold text-akv-navy transition-colors transition-transform duration-150 hover:bg-akv-light active:scale-[0.97]"
              >
                <span>{t(locale, 'cta.btn1')}</span>
                <Icon name="arrowRight" size={16} />
              </a>

              <Link
                to={isEn ? '/order-bumper?locale=en' : '/order-bumper'}
                className="inline-flex min-h-[48px] items-center gap-2 text-base font-bold text-white underline-offset-4 transition-opacity duration-150 hover:underline"
              >
                <span>{isEn ? 'Open Bumper Order Form' : 'Isi Form Order Bumper'}</span>
                <Icon name="arrowRight" size={15} />
              </Link>
            </div>
          </Reveal>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <img
              src="/assets/pegi-megaphone.webp"
              alt={t(locale, 'cta.pegiAlt')}
              loading="lazy"
              width="512"
              height="700"
              draggable="false"
              className="w-[220px] select-none object-contain sm:w-[270px] lg:w-[300px]"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
