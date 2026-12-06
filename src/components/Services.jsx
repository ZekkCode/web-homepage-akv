import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import Icon from './ui/Icon.jsx'
import { useContent, waLink } from '../data/store.js'
import { getServicePageSlug } from '../data/servicePages.js'
import { useLocale, t } from '../data/i18n.js'

export default function Services() {
  const { services: adminServices } = useContent()
  const locale = useLocale()
  const isEn = locale === 'en'
  const reduce = useReducedMotion()

  const services = isEn ? t(locale, 'services.items') : adminServices
  const waPrefix = t(locale, 'services.waPrefix')
  const orderBtn = t(locale, 'services.orderBtn')

  const buildOrderUrl = (service) => {
    const pricePart = service.price ? ` (${service.price})` : ''
    const suffix = isEn ? 'Can we discuss my brief?' : 'Boleh diskusi brief?'
    return waLink(`${waPrefix} ${service.title}${pricePart}. ${suffix}`)
  }

  const isBumperService = (service) =>
    service.icon === 'video' || /bumper/i.test(String(service.title || ''))
  const qSuffix = isEn ? '?locale=en' : ''
  const bumperFormPath = `/order-bumper${qSuffix}`
  const serviceDetailPath = (service) => `/layanan/${getServicePageSlug(service)}${qSuffix}`

  return (
    <section
      id="layanan"
      className="bg-akv-pale py-20 sm:py-28 lg:py-32"
      aria-labelledby="layanan-heading"
    >
      <div className="container-akv">
        {/* Top split: Studio Intro + Dedicated Bumper Form Callout */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <SectionHeading
              title={<span id="layanan-heading">{t(locale, 'services.title')}</span>}
              desc={t(locale, 'services.desc')}
            />
          </div>

          <div className="rounded-2xl bg-akv-light p-6 lg:col-span-5">
            <p className="text-base font-extrabold text-akv-navy">
              {isEn ? 'Ordering an event bumper?' : 'Sedang butuh bumper acara?'}
            </p>
            <p className="mt-1.5 max-w-[44ch] text-sm leading-relaxed text-akv-navy/80">
              {isEn
                ? 'Submit your screen specs, references, and questions in our dedicated form to get a trackable order code.'
                : 'Kirim rasio layar, referensi, dan pertanyaanmu lewat form khusus untuk langsung dapat kode lacak order.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to={bumperFormPath} className="btn-primary !min-h-[42px] !px-5 !py-2 !text-sm">
                <span>{isEn ? 'Open Bumper Form' : 'Isi Form Bumper'}</span>
                <Icon name="arrowRight" size={15} />
              </Link>
              <Link
                to={`/lacak-order${qSuffix}`}
                className="text-sm font-bold text-akv-royal transition-colors duration-150 hover:text-akv-blue hover:underline"
              >
                {isEn ? 'Track Order' : 'Lacak Order'}
              </Link>
            </div>
          </div>
        </div>

        {/* Unified Editorial Studio Rate-Card Directory (2 columns, zero boxed cards per item) */}
        <div className="mt-10 rounded-2xl bg-white p-6 sm:p-10 lg:mt-14">
          <ul className="grid gap-x-12 gap-y-9 md:grid-cols-2">
            {services.map((service, i) => (
              <motion.li
                key={service.title}
                initial={reduce ? false : { opacity: 0.25, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0 }}
                transition={{
                  duration: 0.34,
                  delay: reduce ? 0 : Math.min((i % 2) * 0.05, 0.12),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-xl font-extrabold leading-snug text-akv-navy">
                      <Link
                        to={serviceDetailPath(service)}
                        className="transition-colors duration-150 hover:text-akv-blue"
                      >
                        {service.title}
                      </Link>
                    </h3>
                    {service.price && (
                      <span className="shrink-0 text-base font-extrabold tabular-nums text-akv-royal">
                        {service.price}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 max-w-[46ch] text-base leading-relaxed text-akv-navy/80">
                    {service.desc}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm">
                  {service.duration && (
                    <span className="font-medium tabular-nums text-akv-navy/65">
                      {service.duration}
                    </span>
                  )}
                  <Link
                    to={serviceDetailPath(service)}
                    className="font-bold text-akv-navy transition-colors duration-150 hover:text-akv-blue hover:underline"
                  >
                    {isEn ? 'Details' : 'Lihat Detail'}
                  </Link>
                  {isBumperService(service) && (
                    <Link
                      to={bumperFormPath}
                      className="font-bold text-akv-royal transition-colors duration-150 hover:text-akv-blue hover:underline"
                    >
                      {isEn ? 'Bumper Form' : 'Form Bumper'}
                    </Link>
                  )}
                  <a
                    href={buildOrderUrl(service)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-extrabold text-akv-royal transition-colors duration-150 hover:text-akv-blue hover:underline"
                  >
                    {orderBtn}
                  </a>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
