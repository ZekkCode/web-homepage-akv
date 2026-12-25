import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useContent } from '../data/store.js'
import { withLocale } from '../data/servicePages.js'
import { useLocale, t } from '../data/i18n.js'
import Icon from './ui/Icon.jsx'

export default function Hero({ onPhase }) {
  useContent() // re-render saat kontak diubah dari dashboard admin
  const locale = useLocale()
  const isEn = locale === 'en'
  const sectionRef = useRef(null)

  useEffect(() => {
    onPhase?.(7)
  }, [onPhase])

  // Lightweight desktop-only mouse parallax via CSS custom properties (0 React re-renders, 0 library overhead)
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof window === 'undefined') return
    if (!window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let raf = 0
    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0

    const tick = () => {
      curX += (targetX - curX) * 0.1
      curY += (targetY - curY) * 0.1
      el.style.setProperty('--mx', curX.toFixed(3))
      el.style.setProperty('--my', curY.toFixed(3))
      if (Math.abs(targetX - curX) > 0.002 || Math.abs(targetY - curY) > 0.002) {
        raf = requestAnimationFrame(tick)
      } else {
        raf = 0
      }
    }

    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onLeave = () => {
      targetX = 0
      targetY = 0
      if (!raf) raf = requestAnimationFrame(tick)
    }

    el.addEventListener('mousemove', onMove, { passive: true })
    el.addEventListener('mouseleave', onLeave)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const qSuffix = isEn ? '?locale=en' : ''

  return (
    <section
      id="beranda"
      ref={sectionRef}
      style={{ '--mx': 0, '--my': 0 }}
      className="relative flex min-h-[100svh] flex-col overflow-hidden"
      aria-label={t(locale, 'hero.ariaLabel')}
    >
      {/* ===== Layer 1 - clean AKV pale canvas + crisp drafting grid ===== */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F8FF 62%, #DCEBFF 100%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-85"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(30,60,143,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,60,143,0.06) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* ===== Layer 2 - clean bottom wave divider ===== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          transform: 'translate3d(calc(var(--mx) * -6px), calc(var(--my) * -4px), 0)',
        }}
      >
        <svg
          className="absolute bottom-0 left-0 w-full text-akv-light"
          viewBox="0 0 1440 120"
          fill="currentColor"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 60 C 240 110 480 10 720 45 C 960 80 1200 110 1440 55 L 1440 120 L 0 120 Z" />
        </svg>
      </div>

      {/* ===== Layer 3 - drafting marks & studio vector elements (desktop/tablet) ===== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden text-akv-royal/30 sm:block"
        style={{
          transform: 'translate3d(calc(var(--mx) * -12px), calc(var(--my) * -8px), 0)',
        }}
      >
        <svg className="absolute left-[12%] top-[22%]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
        </svg>
        <svg className="absolute right-[14%] top-[18%]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 4v16M4 12h16" />
        </svg>
        <svg className="absolute right-[9%] top-[46%]" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
        </svg>
        <svg className="absolute left-[7%] top-[52%]" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 4 20 19 4 19 Z" />
        </svg>
        <svg className="absolute left-[15%] top-[68%]" width="90" height="60" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, c) => (
              <circle key={`${r}-${c}`} cx={8 + c * 18} cy={8 + r * 18} r="2" fill="currentColor" />
            ))
          )}
        </svg>
        <svg className="absolute right-[7%] bottom-[30%]" width="90" height="30" viewBox="0 0 90 30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 22 C 16 6 26 6 38 20 C 50 34 62 4 86 10" />
        </svg>
        <img src="/assets/deco-pen-tool.webp" alt="" className="absolute right-[3%] top-[24%] w-20 select-none opacity-90 xl:w-24" loading="lazy" width="96" height="87" draggable="false" />
        <img src="/assets/deco-nib-swash.webp" alt="" className="hidden xl:block absolute left-2 bottom-[2%] w-16 select-none opacity-75 2xl:left-[2.5%] 2xl:w-20" loading="lazy" width="80" height="70" draggable="false" />
      </div>

      {/* ===== Hero content grid ===== */}
      <div className="container-akv relative z-20 flex flex-1 flex-col justify-center pb-8 pt-20 md:pb-10 md:pt-24">
        <div className="grid items-center gap-7 lg:grid-cols-12 lg:gap-4">
          {/* --- Left: headline + copy (+ CTA on desktop) --- */}
          <div className="relative z-30 order-1 text-center lg:col-span-4 lg:text-left">
            <p className="eyebrow mb-4">{t(locale, 'hero.eyebrow')}</p>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-akv-navy sm:text-[2.6rem] xl:text-[2.85rem]">
              {t(locale, 'hero.headline1')}
              <br />
              <span className="text-akv-blue">{t(locale, 'hero.headline2')}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-[0.95rem] leading-relaxed text-akv-navy/75 sm:text-base lg:mx-0">
              {t(locale, 'hero.desc')}
            </p>
            <div className="mt-7 hidden flex-wrap gap-3 lg:flex lg:justify-start">
              <CtaButtons locale={locale} />
            </div>
            <TrustBar locale={locale} className="mt-5 hidden lg:flex lg:justify-start" />
          </div>

          {/* --- Mobile/tablet CTA - sits below Pegi --- */}
          <div className="order-3 flex flex-col items-center gap-4 lg:hidden">
            <div className="flex flex-wrap justify-center gap-3">
              <CtaButtons locale={locale} />
            </div>
            <TrustBar locale={locale} className="justify-center" />
          </div>

          {/* --- Center: Pegi + interface panels --- */}
          <div className="relative order-2 mx-auto flex w-full max-w-[460px] items-end justify-center lg:col-span-4">
            {/* Layer 4 - big design-canvas panel behind Pegi */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 z-0 w-full max-w-none sm:w-[108%]"
              style={{
                transform: 'translate3d(calc(-50% + var(--mx) * -16px), calc(-56% + var(--my) * -10px), 0)',
              }}
            >
              <BrowserPanel />
            </div>

            {/* Layer 6 - Pegi mascot (LCP image, eager + fetchPriority=high) */}
            <div
              className="relative z-10 w-[min(56vw,225px)] sm:w-[235px] lg:w-[205px] xl:w-[225px]"
              style={{
                transform: 'translate3d(calc(var(--mx) * 8px), calc(var(--my) * 4px), 0)',
              }}
            >
              <div className="akv-float-desktop relative">
                <img
                  src="/assets/pegi-present-sm.webp"
                  srcSet="/assets/pegi-present-sm.webp 480w, /assets/pegi-present.webp 900w"
                  sizes="(max-width: 640px) 225px, 235px"
                  alt={t(locale, 'hero.pegiPresentAlt')}
                  width="480"
                  height="901"
                  fetchPriority="high"
                  decoding="async"
                  draggable="false"
                  className="h-auto w-full select-none object-contain"
                />
              </div>
              <div
                aria-hidden="true"
                className="mx-auto mt-[-14px] h-5 w-3/5 rounded-[50%] bg-akv-navy/12"
              />
            </div>

            {/* Layer 5 - floating tool cards (desktop/tablet) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 hidden sm:block"
              style={{
                transform: 'translate3d(calc(var(--mx) * -24px), calc(var(--my) * -16px), 0)',
              }}
            >
              <div className="akv-float-slow absolute left-[-6%] top-[6%]">
                <ToolbarCard />
              </div>
              <div className="akv-float-desktop absolute right-[-8%] top-[16%]" style={{ animationDelay: '0.6s' }}>
                <PaletteCard locale={locale} />
              </div>
              <div className="akv-float-slow absolute bottom-[20%] left-[-5%]" style={{ animationDelay: '1.2s' }}>
                <VectorCard />
              </div>
              <div className="akv-float-desktop absolute bottom-[8%] right-[-7%]" style={{ animationDelay: '1.8s' }}>
                <ImageCard />
              </div>
            </div>
          </div>

          {/* --- Right: service highlight cards linking to commercial service pages --- */}
          <div className="relative z-30 order-3 hidden lg:col-span-4 lg:flex lg:flex-col lg:items-end lg:gap-4">
            <HighlightCard
              to={`/layanan/jasa-desain-grafis-poster${qSuffix}`}
              icon="palette"
              title={t(locale, 'hero.card1.title')}
              desc={t(locale, 'hero.card1.desc')}
            />
            <HighlightCard
              to={`/layanan/jasa-desain-bumper-acara${qSuffix}`}
              icon="film"
              title={t(locale, 'hero.card2.title')}
              desc={t(locale, 'hero.card2.desc')}
            />
            <HighlightCard
              to={`/layanan/jasa-website-ui-ux${qSuffix}`}
              icon="globe"
              title={t(locale, 'hero.card3.title')}
              desc={t(locale, 'hero.card3.desc')}
            />
            <a
              href="#layanan"
              className="mt-1 inline-flex items-center gap-2 rounded-full border-2 border-akv-navy/10 bg-white/90 px-5 py-2.5 text-sm font-bold text-akv-navy/75 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:border-akv-blue/40 hover:text-akv-blue"
            >
              <span>{t(locale, 'hero.serviceCount')}</span>
              <Icon name="arrowRight" size={14} />
            </a>
          </div>
        </div>

        {/* Center bottom CTA: Lihat Portofolio -> #portofolio */}
        <div className="relative z-30 mt-5 flex justify-center lg:mt-4">
          <a
            href="#portofolio"
            className="btn-secondary !gap-2 !border-akv-blue/30 !bg-white/95 !px-5 !py-2.5 !text-sm shadow-card hover:!border-akv-blue hover:!text-akv-blue"
          >
            <Icon name="layers" size={16} className="text-akv-blue" />
            <span>{t(locale, 'hero.viewPortfolio')}</span>
            <Icon name="chevronDown" size={15} />
          </a>
        </div>
      </div>
    </section>
  )
}

/* ---------- shared CTA buttons ---------- */

function CtaButtons({ locale }) {
  return (
    <>
      <Link to={withLocale('/order', locale)} className="btn-primary">
        {t(locale, 'hero.cta1')}
        <Icon name="arrowRight" size={18} />
      </Link>
      <a href="#paket" className="btn-secondary">
        {t(locale, 'hero.cta2')}
      </a>
    </>
  )
}

function TrustBar({ locale, className = '' }) {
  const items = t(locale, 'hero.trust')
  if (!Array.isArray(items)) return null
  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-akv-navy/70 ${className}`}>
      {items.map((text) => (
        <li key={text} className="inline-flex items-center gap-1.5">
          <Icon name="check" size={13} strokeWidth={2.6} className="text-akv-blue" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}

/* ---------- decorative sub-components ---------- */

function panelBase() {
  return 'rounded-2xl border-2 border-akv-navy/10 bg-white/95 shadow-panel'
}

function BrowserPanel() {
  return (
    <div className={`${panelBase()} overflow-hidden`}>
      <div className="flex items-center gap-2 border-b border-akv-light bg-akv-pale/80 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-akv-sky" />
        <span className="h-2.5 w-2.5 rounded-full bg-akv-blue/50" />
        <span className="h-2.5 w-2.5 rounded-full bg-akv-royal/40" />
        <div className="ml-3 flex h-6 flex-1 items-center rounded-full bg-white px-3 text-[10px] font-semibold tracking-wide text-akv-navy/55">
          karyavisual.arahin.biz.id
        </div>
      </div>
      <div className="relative grid grid-cols-[44px_1fr] gap-0">
        <div className="flex flex-col items-center gap-3 border-r border-akv-light py-4 text-akv-navy/55">
          <Icon name="pen" size={16} />
          <Icon name="type" size={16} />
          <Icon name="crop" size={16} />
          <Icon name="layers" size={16} />
          <Icon name="image" size={16} />
        </div>
        <div className="relative h-36 bg-[radial-gradient(circle,rgba(30,60,143,0.08)_1px,transparent_1px)] [background-size:14px_14px] md:h-[10.5rem]">
          <div className="absolute left-1/2 top-1/2 h-24 w-40 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-dashed border-akv-blue/70 bg-akv-light/40 md:h-32 md:w-52">
            <span className="absolute -left-1 -top-1 h-2 w-2 rounded-sm border border-akv-blue bg-white" />
            <span className="absolute -right-1 -top-1 h-2 w-2 rounded-sm border border-akv-blue bg-white" />
            <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-sm border border-akv-blue bg-white" />
            <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-sm border border-akv-blue bg-white" />
            <span className="absolute -top-3 left-2 rounded bg-akv-blue px-1.5 py-0.5 text-[8px] font-extrabold tracking-wider text-white">
              800×600
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function ToolbarCard() {
  return (
    <div className={`${panelBase()} flex items-center gap-2 px-3.5 py-2.5 text-akv-navy/70`}>
      <Icon name="pen" size={16} />
      <Icon name="crop" size={16} />
      <Icon name="type" size={16} />
      <span className="mx-1 h-5 w-px bg-akv-light" />
      <span className="rounded-md bg-akv-blue px-2 py-0.5 text-[10px] font-extrabold text-white">
        AKV
      </span>
    </div>
  )
}

function PaletteCard({ locale }) {
  return (
    <div className={`${panelBase()} px-3.5 py-3`}>
      <p className="mb-2 text-[11px] font-bold text-akv-navy/65">
        {t(locale, 'hero.paletteLabel')}
      </p>
      <div className="flex gap-1.5">
        <span className="h-5 w-5 rounded-md bg-akv-blue" />
        <span className="h-5 w-5 rounded-md bg-akv-royal" />
        <span className="h-5 w-5 rounded-md bg-akv-navy" />
        <span className="h-5 w-5 rounded-md bg-akv-sky" />
        <span className="h-5 w-5 rounded-md border border-akv-light bg-white" />
      </div>
    </div>
  )
}

function VectorCard() {
  return (
    <div className={`${panelBase()} px-3.5 py-3`}>
      <svg width="84" height="45" viewBox="0 0 104 56" fill="none" aria-hidden="true">
        <path
          d="M8 44 C 32 8 66 8 96 36"
          stroke="#0B5CFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line x1="8" y1="44" x2="30" y2="16" stroke="#7FAEE8" strokeWidth="1.5" strokeDasharray="3 3" />
        <line x1="96" y1="36" x2="70" y2="12" stroke="#7FAEE8" strokeWidth="1.5" strokeDasharray="3 3" />
        <rect x="4" y="40" width="8" height="8" rx="2" fill="white" stroke="#0D1B3D" strokeWidth="1.6" />
        <rect x="92" y="32" width="8" height="8" rx="2" fill="white" stroke="#0D1B3D" strokeWidth="1.6" />
        <circle cx="30" cy="16" r="4" fill="#0B5CFF" />
        <circle cx="70" cy="12" r="4" fill="#0B5CFF" />
      </svg>
    </div>
  )
}

function ImageCard() {
  return (
    <div className={`${panelBase()} w-28 overflow-hidden`}>
      <div className="flex h-14 items-center justify-center bg-gradient-to-br from-akv-light to-akv-sky/50 text-akv-royal">
        <Icon name="image" size={20} />
      </div>
      <div className="space-y-1.5 px-3 py-2.5">
        <div className="h-1.5 w-4/5 rounded-full bg-akv-light" />
        <div className="h-1.5 w-3/5 rounded-full bg-akv-light" />
      </div>
    </div>
  )
}

function HighlightCard({ to, icon, title, desc }) {
  return (
    <Link
      to={to}
      className="group flex w-64 items-center gap-3 rounded-card border-2 border-akv-navy/10 bg-white/95 p-3.5 shadow-card transition-all duration-150 hover:-translate-x-1 hover:-translate-y-0.5 hover:border-akv-blue/45 hover:shadow-card-hover"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-akv-light text-akv-blue transition-transform duration-150 group-hover:scale-105 group-hover:bg-akv-blue group-hover:text-white">
        <Icon name={icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-akv-navy transition-colors group-hover:text-akv-blue">{title}</span>
        <span className="block truncate text-xs font-medium text-akv-navy/65">{desc}</span>
      </span>
    </Link>
  )
}
