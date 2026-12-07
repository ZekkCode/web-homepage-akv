import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import SectionHeading from './ui/SectionHeading.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'

export default function Pricing() {
  const { pricingPackages: adminPackages } = useContent()
  const locale = useLocale()
  const isEn = locale === 'en'
  const reduce = useReducedMotion()

  const packages = isEn ? t(locale, 'pricing.items') : adminPackages
  const waPrefix = t(locale, 'pricing.waPrefix')

  return (
    <section
      id="paket"
      className="bg-white py-20 sm:py-28 lg:py-32"
      aria-labelledby="paket-heading"
    >
      <div className="container-akv">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            title={<span id="paket-heading">{t(locale, 'pricing.title')}</span>}
            desc={t(locale, 'pricing.desc')}
          />

          <div className="max-w-[40ch] lg:text-right">
            <p className="text-sm leading-relaxed text-akv-navy/75">
              {t(locale, 'pricing.note')}{' '}
              <Link
                to={isEn ? '/syarat-ketentuan?locale=en' : '/syarat-ketentuan'}
                className="font-bold text-akv-royal underline-offset-4 hover:text-akv-blue hover:underline"
              >
                {isEn ? 'Terms of Order' : 'Syarat & Ketentuan'}
              </Link>
              .
            </p>
            <a
              href={waLink(t(locale, 'pricing.waCustom'))}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-extrabold text-akv-navy transition-colors duration-150 hover:text-akv-blue hover:underline"
            >
              {t(locale, 'pricing.customBtn')}
            </a>
          </div>
        </div>

        {/* 3-band horizontal studio tier comparison (distinct from vertical card grids) */}
        <div className="mt-10 space-y-4 lg:mt-14">
          {packages.map((pkg, i) => {
            const featured = Boolean(pkg.featured)
            const suffix = isEn
              ? 'Can we discuss my project requirements?'
              : 'Boleh diskusi kebutuhan proyek saya?'
            const msg = `${waPrefix} "${pkg.name}" (${pkg.price}). ${suffix}`
            const leadDesc = pkg.badge ? `${pkg.badge}. ${pkg.desc}` : pkg.desc

            return (
              <motion.article
                key={`${pkg.name}-${i}`}
                initial={reduce ? false : { opacity: 0.25, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0 }}
                transition={{
                  duration: 0.36,
                  delay: reduce ? 0 : i * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`grid gap-6 rounded-2xl p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-8 ${
                  featured ? 'bg-akv-navy text-white' : 'bg-akv-pale text-akv-navy'
                }`}
              >
                {/* Left: tier name + audience/scope */}
                <div className="lg:col-span-4">
                  <h3 className={`text-xl font-extrabold leading-snug ${featured ? 'text-white' : 'text-akv-navy'}`}>
                    {pkg.name}
                  </h3>
                  <p className={`mt-2 max-w-[38ch] text-base leading-relaxed ${featured ? 'text-white/85' : 'text-akv-navy/80'}`}>
                    {leadDesc}
                  </p>
                </div>

                {/* Center: plain typographic deliverables (zero repeated check SVGs) */}
                <ul
                  className={`grid list-disc gap-x-6 gap-y-2 pl-5 text-base leading-snug sm:grid-cols-2 lg:col-span-5 ${
                    featured
                      ? 'text-white/90 marker:text-akv-sky'
                      : 'text-akv-navy/85 marker:text-akv-royal'
                  }`}
                >
                  {(pkg.features || []).map((feat, idx) => (
                    <li key={idx}>{feat}</li>
                  ))}
                </ul>

                {/* Right: price + primary action */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:col-span-3 lg:flex-col lg:items-end lg:text-right">
                  <div>
                    <p
                      className={`text-xl font-extrabold tabular-nums ${
                        featured ? 'text-white' : 'text-akv-royal'
                      }`}
                    >
                      {pkg.price}
                    </p>
                    {pkg.unit && (
                      <p className={`mt-0.5 text-sm font-medium ${featured ? 'text-white/75' : 'text-akv-navy/65'}`}>
                        / {pkg.unit}
                      </p>
                    )}
                  </div>

                  <a
                    href={waLink(msg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[46px] items-center justify-center rounded-full px-6 py-3 text-base font-bold transition-colors transition-transform duration-150 active:scale-[0.97] ${
                      featured
                        ? 'bg-akv-blue text-white hover:bg-white hover:text-akv-navy'
                        : 'bg-akv-navy text-white hover:bg-akv-blue'
                    }`}
                  >
                    {pkg.ctaLabel || (isEn ? 'Choose Package' : 'Pilih Paket')}
                  </a>
                </div>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
