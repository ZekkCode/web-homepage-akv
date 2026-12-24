import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { useContent, waLink } from '../data/store.js'
import { SERVICE_PAGES } from '../data/servicePages.js'
import { useLocale, t } from '../data/i18n.js'
import Icon from './ui/Icon.jsx'

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
}

export default function Footer() {
  const { contact, services: adminServices } = useContent()
  const locale = useLocale()
  const reduce = useReducedMotion()
  const year = new Date().getFullYear()
  const navLinks = t(locale, 'navLinks')
  const services = locale === 'id' ? adminServices : t(locale, 'services.items')

  return (
    <footer className="relative w-full overflow-hidden border-t border-akv-light bg-white" aria-label="Footer AKV">
      <motion.div
        variants={reduce ? undefined : containerVariants}
        initial={reduce ? false : 'hidden'}
        whileInView={reduce ? undefined : 'visible'}
        viewport={{ once: false, margin: '-40px' }}
        className="container-akv relative z-10 pb-20 pt-12 sm:pb-10"
      >
        {/* Jargon brand */}
        <motion.p
          variants={itemVariants}
          className="mb-8 text-xs font-extrabold tracking-[0.06em] text-akv-blue"
        >
          {t(locale, 'footer.tagline')}
        </motion.p>

        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          {/* Brand */}
          <motion.div variants={itemVariants} className="max-w-xs">
            <img
              src="/assets/logo-akv-sm.webp"
              alt="Logo AKV, Arah Karya Visual"
              className="h-12 w-auto select-none"
              width="144"
              height="85"
              loading="lazy"
              decoding="async"
              draggable="false"
            />
            <p className="mt-4 text-[13px] leading-relaxed text-akv-navy/65 sm:text-sm">
              {t(locale, 'footer.brandDesc')}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-akv-navy/65 sm:text-sm">
              {locale === 'en' ? 'Need a CV or LinkedIn help? ' : 'Butuh CV atau LinkedIn? '}
              <a
                href="https://karier.arahin.biz.id"
                target="_blank"
                rel="noopener"
                className="font-bold text-akv-blue hover:underline"
              >
                Arahin Karier
              </a>
            </p>
          </motion.div>

          {/* Kolom link */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:gap-x-16">
            <motion.nav variants={itemVariants} aria-label={locale === 'id' ? 'Navigasi footer' : 'Footer navigation'}>
              <p className="mb-2.5 text-xs font-extrabold text-akv-navy/55">
                {t(locale, 'footer.navCol')}
              </p>
              <ul className="flex flex-col gap-1.5 sm:gap-2.5">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-xs sm:text-sm font-semibold text-akv-navy/70 transition-colors duration-200 hover:text-akv-blue"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link
                    to={locale === 'en' ? '/order?locale=en' : '/order'}
                    className="text-xs sm:text-sm font-bold text-akv-blue transition-colors duration-200 hover:underline"
                  >
                    {locale === 'en' ? 'Order All Services' : 'Form Order Layanan'}
                  </Link>
                </li>
                <li>
                  <Link
                    to={locale === 'en' ? '/order-bumper?locale=en' : '/order-bumper'}
                    className="text-xs sm:text-sm font-bold text-akv-blue transition-colors duration-200 hover:underline"
                  >
                    {locale === 'en' ? 'Bumper Order Form' : 'Form Order Bumper'}
                  </Link>
                </li>
                <li>
                  <Link
                    to={locale === 'en' ? '/lacak-order?locale=en' : '/lacak-order'}
                    className="text-xs sm:text-sm font-bold text-akv-blue transition-colors duration-200 hover:underline"
                  >
                    {locale === 'en' ? 'Track Order' : 'Lacak Order'}
                  </Link>
                </li>
                <li>
                  <Link
                    to={locale === 'en' ? '/panduan?locale=en' : '/panduan'}
                    className="text-xs sm:text-sm font-semibold text-akv-navy/75 transition-colors duration-200 hover:text-akv-blue"
                  >
                    {locale === 'en' ? 'Guides & Articles' : 'Panduan & Artikel'}
                  </Link>
                </li>
              </ul>
            </motion.nav>

            <motion.div variants={itemVariants}>
              <p className="mb-2.5 text-xs font-extrabold text-akv-navy/55">
                {t(locale, 'footer.servicesCol')}
              </p>
              <ul className="flex flex-col gap-1.5 sm:gap-2.5">
                {SERVICE_PAGES.map((svc) => (
                  <li key={svc.slug}>
                    <Link
                      to={`/layanan/${svc.slug}${locale === 'en' ? '?locale=en' : ''}`}
                      className="text-xs sm:text-sm font-semibold text-akv-navy/75 transition-colors duration-200 hover:text-akv-blue"
                    >
                      {locale === 'en' ? svc.en.navLabel : svc.id.navLabel}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>

          {/* Sosial */}
          <motion.div variants={itemVariants} className="md:text-right">
            <p className="mb-2.5 sm:mb-4 text-xs font-extrabold text-akv-navy/55">
              {t(locale, 'footer.socialCol')}
            </p>
            <ul className="flex items-center gap-3 md:justify-end" aria-label={locale === 'id' ? 'Media sosial AKV' : 'AKV social media'}>
              <SocialLink href={contact.instagram} icon="instagram" label="Instagram AKV" />
              <SocialLink href={contact.tiktok} icon="tiktok" label="TikTok AKV" />
              <SocialLink href={waLink(t(locale, 'wa.default'))} icon="whatsapp" label="WhatsApp AKV" />
              <SocialLink href={`mailto:${contact.email}`} icon="mail" label="Email AKV" />
            </ul>
          </motion.div>
        </div>

        <motion.div variants={itemVariants} className="mt-10 border-t border-akv-navy/10" />

        <motion.div
          variants={itemVariants}
          className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
        >
          <p className="text-xs font-medium text-akv-navy/70">
            © {year} AKV Arah Karya Visual. {t(locale, 'footer.copyright')}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-akv-navy/60">
            <Link
              to={locale === 'en' ? '/syarat-ketentuan?locale=en' : '/syarat-ketentuan'}
              className="transition-colors hover:text-akv-blue"
            >
              {locale === 'en' ? 'Terms of Order' : 'Syarat & Ketentuan'}
            </Link>
            <span aria-hidden="true" className="text-akv-navy/25">·</span>
            <Link
              to={locale === 'en' ? '/privasi?locale=en' : '/privasi'}
              className="transition-colors hover:text-akv-blue"
            >
              {locale === 'en' ? 'Privacy Policy' : 'Kebijakan Privasi'}
            </Link>
            <span aria-hidden="true" className="hidden text-akv-navy/25 sm:inline">·</span>
            <span className="font-extrabold tracking-wide text-akv-blue">
              {t(locale, 'footer.tagline')}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Tulisan brand raksasa memudar */}
      <motion.p
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        viewport={{ once: false }}
        className="pointer-events-none -mb-[0.22em] mt-4 select-none bg-gradient-to-b from-akv-light via-akv-light/60 to-white bg-clip-text text-center font-extrabold leading-none tracking-tight text-transparent"
        style={{ fontSize: 'clamp(3rem, 10vw, 8.5rem)' }}
      >
        AKV
      </motion.p>
    </footer>
  )
}

function SocialLink({ href, icon, label }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-akv-navy/10 bg-akv-pale text-akv-navy/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-akv-blue hover:text-akv-blue"
      >
        <Icon name={icon} size={18} />
      </a>
    </li>
  )
}
