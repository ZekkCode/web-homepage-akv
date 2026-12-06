import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { PortfolioModal, getMediaBadge, useLocalizedPortfolio } from '../components/Portfolio.jsx'
import { SERVICE_PAGES, SERVICE_PAGE_BY_SLUG } from '../data/servicePages.js'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { waLink } from '../data/store.js'
import { usePageSeo } from '../utils/seo.js'
import NotFound from './NotFound.jsx'

export default function ServiceLandingPage() {
  const { slug } = useParams()
  const service = SERVICE_PAGE_BY_SLUG.get(slug)
  const locale = useLocale()
  const isEn = locale === 'en'
  const qSuffix = isEn ? '?locale=en' : ''
  const portfolioItems = useLocalizedPortfolio(locale)
  const [selectedItem, setSelectedItem] = useState(null)
  const [openFaq, setOpenFaq] = useState(0)

  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const copy = service ? (isEn ? service.en : service.id) : null
  const pagePath = service ? `/layanan/${service.slug}` : ''

  useEffect(() => {
    window.scrollTo(0, 0)
    setOpenFaq(0)
  }, [slug])

  const relatedPortfolio = useMemo(() => {
    if (!service) return []
    return portfolioItems.filter((item) => service.portfolioFolders.includes(item.folderId))
  }, [portfolioItems, service])

  const siblingServices = useMemo(
    () => SERVICE_PAGES.filter((s) => s.slug !== slug),
    [slug]
  )

  const jsonLd = useMemo(() => {
    if (!service || !copy) return null
    const canonicalBase = `${siteUrl}${pagePath}`
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${canonicalBase}#webpage`,
          url: canonicalBase,
          name: copy.seoTitle,
          description: copy.seoDesc,
          inLanguage: isEn ? 'en-US' : 'id-ID',
          isPartOf: { '@id': `${siteUrl}/#website` },
          breadcrumb: { '@id': `${canonicalBase}#breadcrumb` },
        },
        {
          '@type': 'Service',
          '@id': `${canonicalBase}#service`,
          name: copy.h1,
          description: copy.lead,
          provider: { '@id': `${siteUrl}/#organization` },
          areaServed: { '@type': 'Country', name: 'Indonesia' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'IDR',
            price: service.priceNumeric,
            url: canonicalBase,
            availability: 'https://schema.org/InStock',
          },
        },
        {
          '@type': 'FAQPage',
          '@id': `${canonicalBase}#faq`,
          mainEntity: copy.faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonicalBase}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
            { '@type': 'ListItem', position: 2, name: isEn ? 'Services' : 'Layanan', item: `${siteUrl}/#layanan` },
            { '@type': 'ListItem', position: 3, name: copy.navLabel, item: canonicalBase },
          ],
        },
      ],
    }
  }, [service, copy, siteUrl, pagePath, isEn])

  usePageSeo({
    title: copy?.seoTitle,
    description: copy?.seoDesc,
    canonical: service ? `${siteUrl}${pagePath}${qSuffix}` : undefined,
    alternates: service
      ? { id: `${siteUrl}${pagePath}`, en: `${siteUrl}${pagePath}?locale=en` }
      : undefined,
    locale,
    jsonLd,
  })

  if (!service || !copy) {
    return <NotFound />
  }

  const priceLabel = isEn ? service.priceEn : service.priceId
  const durationLabel = isEn ? service.durationEn : service.durationId
  const waMsg = isEn
    ? `Hi AKV! I want to inquire about ${copy.navLabel} (${priceLabel}). Can we discuss my brief?`
    : `Halo AKV! Saya mau tanya layanan ${copy.navLabel} (${priceLabel}). Boleh diskusi brief?`

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white">
        <div className="container-akv flex h-16 items-center justify-between gap-4">
          <Link to={`/${qSuffix}`} className="flex shrink-0 items-center" aria-label="AKV Beranda">
            <img
              src="/assets/logo-akv-sm.webp"
              alt="Logo AKV, Arah Karya Visual"
              className="h-8 w-auto select-none md:h-9"
              width="120"
              height="71"
              decoding="async"
              draggable="false"
            />
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full bg-akv-light/80 px-3 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to={`/portofolio${qSuffix}`}
              className="hidden sm:inline-flex min-h-[42px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors duration-150 hover:bg-akv-light hover:text-akv-blue"
            >
              {isEn ? 'All Portfolio' : 'Semua Portofolio'}
            </Link>
            <a
              href={waLink(waMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary !min-h-[42px] !px-5 !py-2 !text-sm"
            >
              {isEn ? 'Order via WA' : 'Pesan via WA'}
              <Icon name="arrowRight" size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="container-akv py-12 sm:py-16">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-akv-navy/65"
        >
          <Link to={`/${qSuffix}`} className="transition-colors hover:text-akv-blue">
            {isEn ? 'Home' : 'Beranda'}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={`/${qSuffix}#layanan`} className="transition-colors hover:text-akv-blue">
            {isEn ? 'Services' : 'Layanan'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-akv-navy">{copy.navLabel}</span>
        </nav>

        {/* Hero Block */}
        <section className="rounded-2xl bg-white p-7 sm:p-10">
          <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-5xl">
            {copy.h1}
          </h1>
          <p className="mt-3 text-base font-bold tabular-nums text-akv-blue">
            {priceLabel} · {durationLabel}
          </p>
          <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-akv-navy/80">
            {copy.lead}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            {service.primaryRoute ? (
              <>
                <Link to={`${service.primaryRoute}${qSuffix}`} className="btn-primary">
                  <Icon name="film" size={16} />
                  {isEn ? service.primaryCtaEn : service.primaryCtaId}
                </Link>
                <a
                  href={waLink(waMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  <Icon name="whatsapp" size={16} />
                  {isEn ? 'Discuss on WhatsApp' : 'Diskusi Brief via WA'}
                </a>
                <Link
                  to={`/lacak-order${qSuffix}`}
                  className="inline-flex min-h-[46px] items-center gap-1.5 px-2 text-sm font-bold text-akv-navy transition-colors hover:text-akv-blue"
                >
                  {isEn ? 'Track Bumper Order' : 'Lacak Order'}
                </Link>
              </>
            ) : (
              <>
                <a
                  href={waLink(waMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <Icon name="whatsapp" size={16} />
                  {isEn ? `Order Now (${priceLabel})` : `Pesan Sekarang (${priceLabel})`}
                </a>
                <Link to={`/portofolio${qSuffix}`} className="btn-secondary">
                  {isEn ? 'Browse All 33+ Works' : 'Lihat 33+ Portofolio'}
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Deliverables + Ideal Use Cases */}
        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-7">
            <h2 className="text-xl font-extrabold text-akv-navy">
              {isEn ? 'What You Receive' : 'Yang Kamu Dapatkan'}
            </h2>
            <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-akv-navy/85">
              {copy.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Icon name="check" size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-akv-blue" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-white p-7">
            <h2 className="text-xl font-extrabold text-akv-navy">
              {isEn ? 'Built For These Needs' : 'Cocok Untuk Kebutuhan Ini'}
            </h2>
            <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-akv-navy/85">
              {copy.useCases.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-akv-blue" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Filtered Real AKV Portfolio Samples */}
        {relatedPortfolio.length > 0 && (
          <section className="mt-10" aria-labelledby="service-portfolio-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="service-portfolio-heading" className="text-2xl font-extrabold text-akv-navy">
                  {isEn ? `Real AKV ${copy.navLabel} Samples` : `Contoh Hasil ${copy.navLabel} AKV`}
                </h2>
                <p className="mt-1 text-sm text-akv-navy/70">
                  {isEn
                    ? 'Click any deliverable below to inspect full details or request a similar output.'
                    : 'Klik kartu karya di bawah untuk melihat rincian hasil atau pesan gaya yang serupa.'}
                </p>
              </div>
              <Link
                to={`/portofolio${qSuffix}`}
                className="inline-flex items-center gap-1 text-sm font-extrabold text-akv-blue hover:underline"
              >
                {isEn ? 'See full 33+ archive' : 'Lihat seluruh 33+ karya'}
                <Icon name="arrowRight" size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPortfolio.slice(0, 6).map((item) => {
                const badge = getMediaBadge(locale, item.mediaType)
                return (
                  <button
                    key={item.id ?? item.title}
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white text-left transition-colors duration-150 hover:bg-akv-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-akv-pale">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={`${item.title} (${item.folder || item.category})`}
                          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                          loading="lazy"
                          width="800"
                          height="600"
                        />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-sm font-semibold text-akv-blue">
                        {[item.folder, badge.label, item.year].filter(Boolean).join(' · ')}
                      </p>
                      <h3 className="mt-1.5 text-base font-extrabold leading-snug text-akv-navy group-hover:text-akv-blue">
                        <span className="sr-only">{t(locale, 'portfolio.viewDetailAria')} </span>
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-akv-navy/75">
                        {item.description}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* Service-Specific FAQ */}
        <section className="mt-12 rounded-2xl bg-white p-7 sm:p-9" aria-labelledby="service-faq-heading">
          <h2 id="service-faq-heading" className="text-xl font-extrabold text-akv-navy sm:text-2xl">
            {isEn ? `Frequently Asked Questions: ${copy.navLabel}` : `Pertanyaan Umum ${copy.navLabel}`}
          </h2>
          <div className="mt-6 space-y-3">
            {copy.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={faq.q}
                  className={`rounded-2xl transition-colors duration-150 ${
                    isOpen ? 'bg-akv-light/70' : 'bg-akv-pale'
                  }`}
                >
                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-base font-extrabold text-akv-navy">{faq.q}</span>
                      <Icon
                        name="chevronDown"
                        size={17}
                        className={`shrink-0 text-akv-blue transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <p className="max-w-[62ch] px-5 pb-5 text-[15px] leading-relaxed text-akv-navy/85">
                      {faq.a}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Sibling Services Internal Link Cluster */}
        <section className="mt-12" aria-labelledby="other-services-heading">
          <h2 id="other-services-heading" className="text-xl font-extrabold text-akv-navy">
            {isEn ? 'Explore Other AKV Services' : 'Layanan Kreatif AKV Lainnya'}
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {siblingServices.map((sib) => {
              const sc = isEn ? sib.en : sib.id
              return (
                <Link
                  key={sib.slug}
                  to={`/layanan/${sib.slug}${qSuffix}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl bg-white p-5 transition-colors duration-150 hover:bg-akv-light/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold text-akv-navy group-hover:text-akv-blue">
                      {sc.navLabel}
                    </p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-akv-navy/65">
                      {isEn ? sib.priceEn : sib.priceId}
                    </p>
                  </div>
                  <Icon name="arrowRight" size={16} className="shrink-0 text-akv-blue" />
                </Link>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="mt-16 bg-akv-navy py-10 text-white">
        <div className="container-akv flex flex-col items-center justify-between gap-4 text-sm font-medium text-white/75 sm:flex-row">
          <p>© {new Date().getFullYear()} AKV - Arah Karya Visual (Mojokerto, Jawa Timur)</p>
          <nav className="flex flex-wrap items-center gap-5">
            <Link to={`/${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Home' : 'Beranda'}</Link>
            <Link to={`/portofolio${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Portfolio' : 'Portofolio'}</Link>
            <Link to={`/order-bumper${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Order Bumper' : 'Order Bumper'}</Link>
            <Link to={`/syarat-ketentuan${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Terms' : 'Syarat & Ketentuan'}</Link>
            <Link to={`/privasi${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Privacy' : 'Kebijakan Privasi'}</Link>
          </nav>
        </div>
      </footer>

      <PortfolioModal item={selectedItem} locale={locale} onClose={() => setSelectedItem(null)} />
    </div>
  )
}
