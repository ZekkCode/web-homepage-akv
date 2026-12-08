import SectionHeading from './ui/SectionHeading.jsx'
import EdgeAsset from './ui/EdgeAsset.jsx'
import AnimatedTestimonials from './ui/AnimatedTestimonials.jsx'
import { useContent } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function Testimonials() {
  const { testimonials: adminTestimonials } = useContent()
  const locale = useLocale()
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
    <section id="testimoni" className="relative overflow-hidden bg-akv-pale py-14 sm:py-20 md:py-28" aria-labelledby="testimoni-heading">
      <EdgeAsset src="/assets/deco-nib-swash.webp" side="right" top="14%" width={150} speed={46} rotate={4} />
      <div className="container-akv relative z-10">
        <SectionHeading
          eyebrow={t(locale, 'testimonials.eyebrow')}
          title={<span id="testimoni-heading">{t(locale, 'testimonials.title')}</span>}
          desc={t(locale, 'testimonials.desc')}
        />
      </div>

      {/* marquee dibiarkan full-width supaya gulirannya terasa lega */}
      <div className="relative z-10">
        <AnimatedTestimonials data={testimonials} />
      </div>
    </section>
  )
}
