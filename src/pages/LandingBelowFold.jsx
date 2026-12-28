import { useEffect } from 'react'
import useLenis from '../hooks/useLenis.js'
import LogoSequence from '../components/LogoSequence.jsx'
import About from '../components/About.jsx'
import Services from '../components/Services.jsx'
import TapeDivider from '../components/ui/TapeDivider.jsx'
import Pricing from '../components/Pricing.jsx'
import Portfolio from '../components/Portfolio.jsx'
import Process from '../components/Process.jsx'
import WhyAkv from '../components/WhyAkv.jsx'
import VideoProof from '../components/VideoProof.jsx'
import Testimonials from '../components/Testimonials.jsx'
import Faq from '../components/Faq.jsx'
import CtaSection from '../components/CtaSection.jsx'
import { showTestimonials } from '../data/site.js'

export default function LandingBelowFold({ onModalChange }) {
  // Lenis smooth scroll + GSAP ScrollTrigger sync (desktop only)
  useLenis()

  // Jika pengunjung membuka link hash langsung (misal /#portofolio atau /#layanan)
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
      <LogoSequence />
      <About />
      <Services />
      <TapeDivider />
      <Pricing />
      <Portfolio onModalChange={onModalChange} />
      <Process />
      <WhyAkv />
      <VideoProof onModalChange={onModalChange} />
      {showTestimonials && <Testimonials />}
      <Faq />
      <CtaSection />
    </>
  )
}
