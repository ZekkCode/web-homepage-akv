import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useContent } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'
import Navbar from '../components/Navbar.jsx'
import Hero from '../components/Hero.jsx'

const LandingBelowFold = lazy(() => import('./LandingBelowFold.jsx'))
const Footer = lazy(() => import('../components/Footer.jsx'))
const FloatingWa = lazy(() => import('../components/FloatingWa.jsx'))
const PromoPopup = lazy(() => import('../components/PromoPopup.jsx'))

export default function Landing() {
  const locale = useLocale()
  const { promoPopups } = useContent()
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  usePageSeo({
    title: t(locale, 'seo.title'),
    description: t(locale, 'seo.description'),
    canonical: locale === 'en' ? `${siteUrl}/?locale=en` : `${siteUrl}/`,
    alternates: { id: `${siteUrl}/`, en: `${siteUrl}/?locale=en` },
    locale,
  })

  // Navbar & Hero langsung tampil di paint pertama; section bawah-lipatan di-stream segera setelah Hero tergambar
  const [navVisible, setNavVisible] = useState(true)
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false)
  const [mountBelowFold, setMountBelowFold] = useState(() => Boolean(window.location.hash))

  const handleHeroPhase = useCallback((phase) => {
    if (phase >= 2) setNavVisible(true)
  }, [])

  useEffect(() => {
    if (mountBelowFold) return
    let done = false
    const trigger = () => {
      if (done) return
      done = true
      setMountBelowFold(true)
    }
    const raf = window.requestAnimationFrame(() => {
      window.setTimeout(trigger, 250)
    })
    window.addEventListener('scroll', trigger, { passive: true, once: true })
    window.addEventListener('pointerdown', trigger, { passive: true, once: true })
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', trigger)
      window.removeEventListener('pointerdown', trigger)
    }
  }, [mountBelowFold])

  return (
    <>
      <a
        href="#beranda"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-akv-blue focus:px-5 focus:py-2.5 focus:font-bold focus:text-white"
      >
        {locale === 'en' ? 'Skip to main content' : 'Lewati ke konten utama'}
      </a>
      <Navbar visible={navVisible} />
      <main>
        <Hero onPhase={handleHeroPhase} />
        {mountBelowFold && (
          <Suspense fallback={<div className="min-h-[100svh] bg-white" aria-hidden="true" />}>
            <LandingBelowFold onModalChange={setPortfolioModalOpen} />
          </Suspense>
        )}
      </main>
      {mountBelowFold && (
        <Suspense fallback={null}>
          <Footer />
          <FloatingWa />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <PromoPopup
          promos={promoPopups}
          locale={locale}
          firstVisitDelayMs={18000}
          suppressed={!navVisible || portfolioModalOpen}
        />
      </Suspense>
    </>
  )
}
