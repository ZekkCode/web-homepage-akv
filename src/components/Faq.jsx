import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import Icon from './ui/Icon.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function Faq() {
  const { faqs: adminFaqs } = useContent()
  const locale = useLocale()
  const reduce = useReducedMotion()
  const [openIndex, setOpenIndex] = useState(0)

  const items = locale === 'id' ? adminFaqs : t(locale, 'faq.items')

  return (
    <section
      id="faq"
      className="bg-white py-20 sm:py-28 lg:py-32"
      aria-labelledby="faq-heading"
    >
      <div className="container-akv">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:col-span-4">
            <SectionHeading
              title={<span id="faq-heading">{t(locale, 'faq.title')}</span>}
              desc={t(locale, 'faq.desc')}
            />

            <div className="mt-8">
              <p className="text-sm font-semibold text-akv-navy/70">
                {t(locale, 'faq.ctaText')}
              </p>
              <a
                href={waLink(t(locale, 'wa.default'))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary mt-3"
              >
                <Icon name="whatsapp" size={16} />
                <span>{t(locale, 'faq.ctaBtn')}</span>
              </a>
            </div>
          </div>

          <div className="space-y-2 lg:col-span-8">
            {items.map((item, idx) => {
              const open = openIndex === idx
              const panelId = `faq-panel-${idx}`
              return (
                <div
                  key={`${item.question}-${idx}`}
                  className={`rounded-2xl transition-colors duration-150 ${
                    open ? 'bg-akv-pale' : 'bg-transparent hover:bg-akv-pale/60'
                  }`}
                >
                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(open ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                    >
                      <span className="text-base font-extrabold leading-snug text-akv-navy">
                        {item.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-xl font-bold leading-none text-akv-royal"
                      >
                        {open ? '−' : '+'}
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        id={panelId}
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[50ch] px-5 pb-5 text-base leading-relaxed text-akv-navy/85 sm:px-6 sm:pb-6">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
