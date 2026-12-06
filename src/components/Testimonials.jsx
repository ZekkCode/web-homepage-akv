import { motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import { useContent } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function Testimonials() {
  const { testimonials: adminTestimonials } = useContent()
  const locale = useLocale()
  const reduce = useReducedMotion()
  const i18nItems = t(locale, 'testimonials.items')
  const testimonials =
    locale === 'en' && Array.isArray(i18nItems)
      ? adminTestimonials.map((item, idx) => ({
          ...item,
          role: i18nItems[idx]?.role ?? item.role,
          project: i18nItems[idx]?.project ?? item.project,
          quote: i18nItems[idx]?.quote ?? item.quote,
        }))
      : adminTestimonials

  return (
    <section
      id="testimoni"
      className="bg-akv-pale py-20 sm:py-28 lg:py-32"
      aria-labelledby="testimoni-heading"
    >
      <div className="container-akv">
        <SectionHeading
          title={<span id="testimoni-heading">{t(locale, 'testimonials.title')}</span>}
          desc={t(locale, 'testimonials.desc')}
        />

        <ul className="mt-10 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
          {testimonials.map((item, idx) => (
            <motion.li
              key={`${item.name}-${idx}`}
              initial={reduce ? false : { opacity: 0.25, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0 }}
              transition={{ duration: 0.35, delay: reduce ? 0 : (idx % 3) * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col justify-between"
            >
              <blockquote className="max-w-[42ch] text-base leading-relaxed text-akv-navy">
                “{item.quote}”
              </blockquote>

              <div className="mt-6">
                <p className="text-base font-extrabold text-akv-navy">
                  {item.name}
                </p>
                <p className="mt-0.5 text-sm font-medium text-akv-navy/65">
                  {[item.role, item.project].filter(Boolean).join(' · ')}
                </p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}
