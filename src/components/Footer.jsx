import { Link } from 'react-router-dom'
import { useContent, waLink } from '../data/store.js'
import { SERVICE_PAGES } from '../data/servicePages.js'
import { useLocale, t } from '../data/i18n.js'
import Icon from './ui/Icon.jsx'

export default function Footer() {
  const { contact } = useContent()
  const locale = useLocale()
  const isEn = locale === 'en'
  const year = new Date().getFullYear()
  const navLinks = t(locale, 'navLinks')
  const qSuffix = isEn ? '?locale=en' : ''

  return (
    <footer className="overflow-hidden bg-akv-navy text-white" aria-label="Footer AKV">
      <div className="container-akv pb-12 pt-16 sm:pt-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand summary */}
          <div className="lg:col-span-4">
            <p className="text-xl font-extrabold tracking-tight text-white">
              AKV
            </p>
            <p className="mt-3 max-w-[34ch] text-base leading-relaxed text-white/75">
              {t(locale, 'footer.brandDesc')}
            </p>
            <p className="mt-4 text-sm font-bold text-akv-sky">
              {t(locale, 'footer.tagline')}
            </p>
          </div>

          {/* Navigation */}
          <nav
            className="lg:col-span-2"
            aria-label={isEn ? 'Footer navigation' : 'Navigasi footer'}
          >
            <p className="text-sm font-extrabold text-white">
              {t(locale, 'footer.navCol')}
            </p>
            <ul className="mt-4 space-y-2.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm font-medium text-white/75 transition-colors duration-150 hover:text-akv-sky"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to={`/order-bumper${qSuffix}`}
                  className="text-sm font-bold text-akv-light transition-colors duration-150 hover:text-white"
                >
                  {isEn ? 'Bumper Order Form' : 'Form Order Bumper'}
                </Link>
              </li>
              <li>
                <Link
                  to={`/lacak-order${qSuffix}`}
                  className="text-sm font-bold text-akv-light transition-colors duration-150 hover:text-white"
                >
                  {isEn ? 'Track Order' : 'Lacak Order'}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Commercial Service Pages */}
          <div className="lg:col-span-3">
            <p className="text-sm font-extrabold text-white">
              {t(locale, 'footer.servicesCol')}
            </p>
            <ul className="mt-4 space-y-2.5">
              {SERVICE_PAGES.map((svc) => (
                <li key={svc.slug}>
                  <Link
                    to={`/layanan/${svc.slug}${qSuffix}`}
                    className="text-sm font-medium text-white/75 transition-colors duration-150 hover:text-akv-sky"
                  >
                    {isEn ? svc.en.navLabel : svc.id.navLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct contact & social */}
          <div className="lg:col-span-3">
            <p className="text-sm font-extrabold text-white">
              {t(locale, 'footer.socialCol')}
            </p>
            <p className="mt-4 text-sm text-white/75">
              <a
                href={`mailto:${contact.email}`}
                className="break-words transition-colors duration-150 hover:text-akv-sky"
              >
                {contact.email}
              </a>
            </p>
            <ul className="mt-4 flex flex-wrap items-center gap-2.5" aria-label={isEn ? 'AKV social media' : 'Media sosial AKV'}>
              <SocialLink href={contact.instagram} icon="instagram" label="Instagram AKV" />
              <SocialLink href={contact.tiktok} icon="tiktok" label="TikTok AKV" />
              <SocialLink href={waLink(t(locale, 'wa.default'))} icon="whatsapp" label="WhatsApp AKV" />
              <SocialLink href={`mailto:${contact.email}`} icon="mail" label="Email AKV" />
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/70">
            © {year} AKV Arah Karya Visual. {t(locale, 'footer.copyright')}
          </p>
          <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-white/75">
            <Link to={`/syarat-ketentuan${qSuffix}`} className="transition-colors duration-150 hover:text-akv-sky">
              {isEn ? 'Terms of Order' : 'Syarat & Ketentuan'}
            </Link>
            <Link to={`/privasi${qSuffix}`} className="transition-colors duration-150 hover:text-akv-sky">
              {isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}
            </Link>
          </div>
        </div>
      </div>

      {/* Full-width solid studio mark (zero gradient-clipped text) */}
      <div className="container-akv">
        <p
          aria-hidden="true"
          className="pointer-events-none -mb-[0.18em] select-none font-extrabold leading-none tracking-[-0.04em] text-akv-navy-soft"
          style={{ fontSize: 'clamp(4.5rem, 16vw, 13rem)' }}
        >
          AKV
        </p>
      </div>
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
        className="flex h-11 w-11 items-center justify-center rounded-full bg-akv-navy-soft text-white/85 transition-colors duration-150 hover:bg-akv-blue hover:text-white active:scale-[0.97]"
      >
        <Icon name={icon} size={18} />
      </a>
    </li>
  )
}
