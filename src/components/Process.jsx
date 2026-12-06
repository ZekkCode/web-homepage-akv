import { motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import { useLocale, t } from '../data/i18n.js'

export default function Process() {
  const locale = useLocale()
  const reduce = useReducedMotion()
  const processSteps = t(locale, 'process.steps')

  return (
    <section
      id="proses"
      className="bg-akv-navy py-20 text-white sm:py-28 lg:py-32"
      aria-labelledby="proses-heading"
    >
      <div className="container-akv">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          <div className="lg:col-span-5">
            <SectionHeading
              dark
              title={<span id="proses-heading">{t(locale, 'process.title')}</span>}
              desc={t(locale, 'process.desc')}
            />
          </div>

          <ol className="space-y-7 lg:col-span-7">
            {processSteps.map((step, i) => (
              <motion.li
                key={step.title}
                initial={reduce ? false : { opacity: 0.25, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0 }}
                transition={{
                  duration: 0.35,
                  delay: reduce ? 0 : i * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="grid gap-2 sm:grid-cols-12 sm:items-baseline sm:gap-6"
              >
                <h3 className="text-xl font-extrabold leading-snug text-white sm:col-span-5">
                  {step.title}
                </h3>
                <p className="max-w-[46ch] text-base leading-relaxed text-white/80 sm:col-span-7">
                  {step.desc}
                </p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
