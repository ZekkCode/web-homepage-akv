import { useEffect } from 'react'
import useLenis from '../hooks/useLenis.js'
import Portfolio from '../components/Portfolio.jsx'
import Services from '../components/Services.jsx'
import About from '../components/About.jsx'
import Process from '../components/Process.jsx'
import Pricing from '../components/Pricing.jsx'
import Testimonials from '../components/Testimonials.jsx'
import Faq from '../components/Faq.jsx'
import CtaSection from '../components/CtaSection.jsx'

export default function LandingBelowFold({ onModalChange }) {
  useLenis()

  useEffect(() => {
    const hash = window.location.hash
    if (!hash || hash.length < 2) return
    try {
      const target = document.querySelector(hash)
      if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' })
    } catch {
      // Abaikan selector tidak valid
    }
  }, [])

  return (
    <>
      <Portfolio onModalChange={onModalChange} />
      <Services />
      <About />
      <Process />
      <Pricing />
      <Testimonials />
      <Faq />
      <CtaSection />
    </>
  )
}
