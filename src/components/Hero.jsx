import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'
import Icon from './ui/Icon.jsx'

const HERO_SHOWCASES = {
  id: [
    {
      key: 'bumper',
      tab: 'Bumper Acara',
      image: '/assets/portfolio/bumper-pt-smelting.webp',
      alt: 'Bumper panggung korporat PT Smelting x PT Kussan karya AKV',
      title: 'Bumper Korporat PT Smelting x PT Kussan',
      meta: 'Opening & holding screen 16:9 LED panggung · Selesai 1-3 hari',
      price: 'Mulai Rp 30rb',
      actionLabel: 'Isi Form Bumper',
      to: '/order-bumper',
    },
    {
      key: 'grafis',
      tab: 'Peta 3D & Grafis',
      image: '/assets/portfolio/peta-3d-botani.webp',
      alt: 'Peta ilustrasi 3D isometrik Taman Botani Sukorambi karya AKV',
      title: 'Peta 3D Isometrik Taman Botani Sukorambi',
      meta: 'Poster, infografis, kemasan cetak & peta ilustrasi · 1-2 hari',
      price: 'Mulai Rp 35rb',
      actionLabel: 'Detail Layanan',
      to: '/layanan/jasa-desain-grafis-poster',
    },
    {
      key: 'web',
      tab: 'Web & UI/UX',
      image: '/assets/portfolio/uiux-dashboard-pemilik.webp',
      alt: 'Desain antarmuka dashboard pemilik usaha F&B karya AKV',
      title: 'Dashboard Analitik & Kasir POS Usaha F&B',
      meta: 'Landing page bisnis, portofolio & desain sistem Figma · 3-7 hari',
      price: 'Mulai Rp 350rb',
      actionLabel: 'Detail Layanan',
      to: '/layanan/jasa-website-ui-ux',
    },
  ],
  en: [
    {
      key: 'bumper',
      tab: 'Stage Bumpers',
      image: '/assets/portfolio/bumper-pt-smelting.webp',
      alt: 'PT Smelting x PT Kussan corporate stage bumper by AKV',
      title: 'PT Smelting x PT Kussan Stage Bumper',
      meta: '16:9 LED opening & holding loop · Delivered in 1-3 days',
      price: 'From IDR 30k',
      actionLabel: 'Bumper Form',
      to: '/order-bumper?locale=en',
    },
    {
      key: 'grafis',
      tab: '3D Maps & Print',
      image: '/assets/portfolio/peta-3d-botani.webp',
      alt: 'Taman Botani Sukorambi 3D isometric visitor map by AKV',
      title: 'Taman Botani Sukorambi 3D Isometric Map',
      meta: 'Posters, infographics, dieline packaging & maps · 1-2 days',
      price: 'From IDR 35k',
      actionLabel: 'Service Details',
      to: '/layanan/jasa-desain-grafis-poster?locale=en',
    },
    {
      key: 'web',
      tab: 'Web & UI/UX',
      image: '/assets/portfolio/uiux-dashboard-pemilik.webp',
      alt: 'F&B business owner analytics dashboard UI/UX by AKV',
      title: 'F&B Owner Analytics & POS Dashboard UI',
      meta: 'Business landing pages, portfolios & Figma systems · 3-7 days',
      price: 'From IDR 350k',
      actionLabel: 'Service Details',
      to: '/layanan/jasa-website-ui-ux?locale=en',
    },
  ],
}

export default function Hero({ onPhase }) {
  useContent()
  const locale = useLocale()
  const isEn = locale === 'en'
  const showcases = HERO_SHOWCASES[isEn ? 'en' : 'id']
  const [activeIdx, setActiveIdx] = useState(0)
  const current = showcases[activeIdx] || showcases[0]

  useEffect(() => {
    onPhase?.(7)
  }, [onPhase])

  return (
    <section
      id="beranda"
      className="bg-akv-pale pb-16 pt-24 sm:pb-24 sm:pt-28 lg:pb-28 lg:pt-32"
      aria-label={t(locale, 'hero.ariaLabel')}
    >
      <div className="container-akv">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left: display headline, direct studio offer, primary action, live discipline switcher */}
          <div className="lg:col-span-7">
            <h1 className="text-[2.25rem] font-extrabold leading-[1.03] tracking-[-0.03em] text-akv-navy sm:text-[3.5rem] lg:text-[3.75rem] xl:text-[5rem]">
              {t(locale, 'hero.headline1')}{' '}
              <br />
              {t(locale, 'hero.headline2')}
            </h1>

            <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-akv-navy/85">
              {t(locale, 'hero.desc')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href={waLink(t(locale, 'wa.default'))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                {t(locale, 'hero.cta1')}
                <Icon name="arrowRight" size={17} />
              </a>

              <a
                href="#portofolio"
                className="inline-flex min-h-[46px] items-center gap-2 text-base font-bold text-akv-navy transition-colors duration-150 hover:text-akv-blue"
              >
                <span>{t(locale, 'hero.cta2')}</span>
                <Icon name="arrowRight" size={16} />
              </a>
            </div>

            {/* Live interactive discipline selector switching real AKV studio deliverables */}
            <div className="mt-10 sm:mt-12">
              <p className="text-sm font-semibold text-akv-navy/65">
                {isEn ? 'Preview real studio output:' : 'Pilih bidang untuk lihat karya nyata:'}
              </p>
              <div
                role="tablist"
                aria-label={isEn ? 'Preview AKV studio disciplines' : 'Pratinjau bidang karya AKV'}
                className="mt-3 flex flex-wrap gap-2"
              >
                {showcases.map((item, idx) => {
                  const selected = idx === activeIdx
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveIdx(idx)}
                      className={`min-h-[42px] rounded-full px-4 py-2 text-sm font-bold transition-colors duration-150 active:scale-[0.97] ${
                        selected
                          ? 'bg-akv-navy text-white'
                          : 'bg-white text-akv-navy hover:bg-akv-light hover:text-akv-blue'
                      }`}
                    >
                      {item.tab}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right: dominant real AKV deliverable frame (zero fake UI mockups, zero shadows) */}
          <div className="lg:col-span-5">
            <figure className="overflow-hidden rounded-2xl bg-akv-light p-3 sm:p-4">
              <div className="overflow-hidden rounded-xl bg-akv-navy">
                <img
                  key={current.image}
                  src={current.image}
                  alt={current.alt}
                  width="800"
                  height="600"
                  fetchPriority="high"
                  decoding="async"
                  draggable="false"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              <figcaption className="mt-4 flex flex-col gap-3 px-1 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xl font-extrabold leading-snug text-akv-navy">
                    {current.title}
                  </p>
                  <p className="mt-1 max-w-[44ch] text-sm leading-snug text-akv-navy/75">
                    {current.meta}
                  </p>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                  <span className="text-sm font-extrabold tabular-nums text-akv-royal">
                    {current.price}
                  </span>
                  <Link
                    to={current.to}
                    className="inline-flex items-center gap-1 text-sm font-bold text-akv-navy transition-colors duration-150 hover:text-akv-royal"
                  >
                    <span>{current.actionLabel}</span>
                    <Icon name="arrowRight" size={14} />
                  </Link>
                </div>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  )
}
