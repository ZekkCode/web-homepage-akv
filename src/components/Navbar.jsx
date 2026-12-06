import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t, setLocale } from '../data/i18n.js'
import Icon from './ui/Icon.jsx'

export default function Navbar({ visible = true }) {
  useContent()
  const locale = useLocale()
  const navLinks = t(locale, 'navLinks')
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const toggleLocale = () => setLocale(locale === 'id' ? 'en' : 'id')
  const qSuffix = locale === 'en' ? '?locale=en' : ''

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-transform duration-200 ease-out ${
        visible ? 'translate-y-0' : '-translate-y-20'
      } ${scrolled ? 'bg-white' : 'bg-akv-pale'}`}
    >
      <nav
        className="container-akv flex h-16 items-center justify-between gap-6"
        aria-label={locale === 'id' ? 'Navigasi utama' : 'Main navigation'}
      >
        <a href="#beranda" className="flex shrink-0 items-center" aria-label="AKV">
          <img
            src="/assets/logo-akv-sm.webp"
            alt="Logo AKV, Arah Karya Visual"
            className="h-8 w-auto select-none md:h-9"
            width="120"
            height="71"
            decoding="async"
            draggable="false"
          />
        </a>

        <ul className="hidden items-center gap-7 lg:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="whitespace-nowrap py-2 text-base font-semibold text-akv-navy/80 transition-colors duration-150 hover:text-akv-blue"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            to={`/lacak-order${qSuffix}`}
            className="hidden whitespace-nowrap text-base font-semibold text-akv-navy/80 transition-colors duration-150 hover:text-akv-blue lg:inline-flex"
          >
            {locale === 'en' ? 'Track Order' : 'Lacak Order'}
          </Link>

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === 'id' ? 'EN: Switch to English' : 'ID: Ganti ke Bahasa Indonesia'}
            className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full bg-akv-light/80 px-3 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white active:scale-[0.97]"
          >
            {t(locale, 'lang.switch')}
          </button>

          <a
            href={waLink(t(locale, 'wa.default'))}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary hidden whitespace-nowrap !min-h-[42px] !px-5 !py-2 !text-sm lg:inline-flex"
          >
            {t(locale, 'nav.startProject')}
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? t(locale, 'nav.closeMenu') : t(locale, 'nav.openMenu')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-akv-light text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white lg:hidden"
          >
            <Icon name={open ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </nav>

      {open && (
        <div id="menu-mobile" className="bg-white lg:hidden">
          <ul className="container-akv flex flex-col gap-1 py-5">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base font-semibold text-akv-navy transition-colors hover:bg-akv-pale hover:text-akv-blue"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="mt-2 grid grid-cols-2 gap-2.5">
              <Link
                to={`/order-bumper${qSuffix}`}
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors hover:bg-akv-light"
              >
                {locale === 'en' ? 'Order Bumper' : 'Form Bumper'}
              </Link>
              <Link
                to={`/lacak-order${qSuffix}`}
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors hover:bg-akv-light"
              >
                {locale === 'en' ? 'Track Order' : 'Lacak Order'}
              </Link>
            </li>
            <li className="mt-3">
              <a
                href={waLink(t(locale, 'wa.default'))}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="btn-primary w-full"
              >
                {t(locale, 'nav.startProject')}
              </a>
            </li>
          </ul>
        </div>
      )}
    </header>
  )
}
