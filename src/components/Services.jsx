import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import Icon from './ui/Icon.jsx'
import EdgeAsset from './ui/EdgeAsset.jsx'
import { useContent, waLink } from '../data/store.js'
import { getServicePageSlug } from '../data/servicePages.js'
import { useLocale, t } from '../data/i18n.js'
import { useInfiniteHorizontalScroll } from '../hooks/useInfiniteHorizontalScroll.js'
import useMediaQuery from '../hooks/useMediaQuery.js'

export default function Services() {
  const { services: adminServices } = useContent()
  const locale = useLocale()
  const reduce = useReducedMotion()
  const isMobile = useMediaQuery('(max-width: 639px)')

  const services = locale === 'id' ? adminServices : t(locale, 'services.items')
  const tripleServices = [...services, ...services, ...services]
  const scrollRef = useInfiniteHorizontalScroll([services.length])
  const waPrefix = t(locale, 'services.waPrefix')
  const orderBtn = t(locale, 'services.orderBtn')

  const buildOrderUrl = (service) => {
    const pricePart = service.price ? ` (${service.price})` : ''
    const suffix = locale === 'en' ? 'Can we discuss my brief?' : 'Boleh diskusi brief?'
    return waLink(`${waPrefix} ${service.title}${pricePart}. ${suffix}`)
  }

  const isBumperService = (service) =>
    service.icon === 'video' || /bumper/i.test(String(service.title || ''))
  const qSuffix = locale === 'en' ? '?locale=en' : ''
  const bumperFormPath = `/order-bumper${qSuffix}`
  const serviceDetailPath = (service) => `/layanan/${getServicePageSlug(service)}${qSuffix}`

  return (
    <section id="layanan" className="relative overflow-hidden bg-akv-pale py-14 sm:py-20 md:py-28" aria-labelledby="layanan-heading">
      <EdgeAsset src="/assets/deco-toolbar.webp" side="right" top="12%" width={60} speed={60} rotate={0} />
      <EdgeAsset src="/assets/deco-nib-swash.webp" side="left" bottom="10%" width={165} speed={42} rotate={-3} />
      <div className="container-akv relative z-10">
        <SectionHeading
          eyebrow={t(locale, 'services.eyebrow')}
          title={<span id="layanan-heading">{t(locale, 'services.title')}</span>}
          desc={t(locale, 'services.desc')}
        />

        {isMobile ? (
        /* Mobile View: Bi-Directional Infinite Horizontal Carousel */
        <ul
          ref={scrollRef}
          data-lenis-prevent
          className="flex overflow-x-auto snap-x snap-mandatory gap-3 px-5 -mx-5 pb-4 pt-1 no-scrollbar touch-pan-x overscroll-x-contain"
        >
          {tripleServices.map((service, i) => (
            <motion.li
              key={`${service.title}-${i}`}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, margin: '-40px' }}
              transition={{ duration: 0.45, delay: reduce ? 0 : (i % 4) * 0.08, ease: [0.22, 0.65, 0.3, 1] }}
              className="group flex w-[228px] shrink-0 snap-start flex-col rounded-xl border border-akv-navy/10 bg-white p-4 shadow-card transition-all duration-200 hover:-translate-y-1.5 hover:border-akv-blue/40 hover:shadow-card-hover"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-akv-light text-akv-blue transition-colors duration-200 group-hover:bg-akv-blue group-hover:text-white">
                  <Icon name={service.icon} size={20} />
                </span>
                {service.duration && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-akv-pale px-2.5 py-1 text-[10px] font-bold text-akv-navy/65">
                    <Icon name="clock" size={11} />
                    {service.duration}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-extrabold text-akv-navy">
                <Link to={serviceDetailPath(service)} className="transition-colors hover:text-akv-blue">
                  {service.title}
                </Link>
              </h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-akv-navy/65">{service.desc}</p>
              <div className="mt-3.5 border-t border-akv-light pt-3">
                {service.price && (
                  <p className="text-xs font-extrabold tabular-nums text-akv-blue">{service.price}</p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <a
                    href={buildOrderUrl(service)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-akv-navy transition-colors hover:text-akv-blue"
                  >
                    {orderBtn}
                    <Icon name="arrowRight" size={13} />
                  </a>
                  {isBumperService(service) && (
                    <Link
                      to={bumperFormPath}
                      className="inline-flex items-center gap-1 rounded-full bg-akv-light px-2.5 py-0.5 text-[11px] font-extrabold text-akv-blue transition-colors hover:bg-akv-blue hover:text-white"
                    >
                      {locale === 'en' ? 'Brief Form' : 'Form Bumper'}
                    </Link>
                  )}
                </div>
              </div>
            </motion.li>
          ))}
        </ul>
        ) : (
        /* Desktop View: Standard Grid */
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((service, i) => (
            <motion.li
              key={service.title}
              initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: false, margin: '-40px' }}
              transition={{ duration: 0.45, delay: reduce ? 0 : (i % 4) * 0.08, ease: [0.22, 0.65, 0.3, 1] }}
              whileHover={reduce ? undefined : { y: -6 }}
              className="group relative flex flex-col overflow-hidden rounded-feature border-2 border-akv-navy/10 bg-white p-6 shadow-card transition-colors duration-200 hover:border-akv-blue/45 hover:shadow-card-hover"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-akv-blue to-akv-royal transition-transform duration-300 group-hover:scale-x-100"
              />
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-akv-light text-akv-blue transition-all duration-200 group-hover:scale-110 group-hover:rotate-[-6deg] group-hover:bg-akv-blue group-hover:text-white">
                  <Icon name={service.icon} size={22} />
                </span>
                {service.duration && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-akv-pale px-2.5 py-1 text-[11px] font-bold tabular-nums text-akv-navy/65">
                    <Icon name="clock" size={12} />
                    {service.duration}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-extrabold text-akv-navy transition-colors group-hover:text-akv-blue">
                <Link to={serviceDetailPath(service)} className="hover:underline">
                  {service.title}
                </Link>
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-akv-navy/65">{service.desc}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-akv-light pt-3.5">
                {service.price ? (
                  <span className="rounded-full bg-akv-pale px-2.5 py-1 text-xs font-extrabold tabular-nums text-akv-blue transition-colors group-hover:bg-akv-blue group-hover:text-white">
                    {service.price}
                  </span>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  {isBumperService(service) && (
                    <Link
                      to={bumperFormPath}
                      className="inline-flex items-center rounded-full border border-akv-blue/25 bg-akv-pale px-2.5 py-1 text-[11px] font-extrabold text-akv-blue transition-colors hover:border-akv-blue hover:bg-akv-blue hover:text-white"
                    >
                      {locale === 'en' ? 'Brief Form' : 'Form Bumper'}
                    </Link>
                  )}
                  <a
                    href={buildOrderUrl(service)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-akv-navy transition-colors hover:text-akv-blue"
                  >
                    {orderBtn}
                    <Icon name="arrowRight" size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </div>
            </motion.li>
          ))}
        </ul>
        )}
      </div>
    </section>
  )
}
