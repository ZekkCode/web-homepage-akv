import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { PortfolioModal, getMediaBadge, useLocalizedPortfolio } from '../components/Portfolio.jsx'
import { SERVICE_PAGES, SERVICE_PAGE_BY_SLUG } from '../data/servicePages.js'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { useContent, waLink } from '../data/store.js'
import { usePageSeo } from '../utils/seo.js'
import NotFound from './NotFound.jsx'

export default function ServiceLandingPage() {
  const { slug } = useParams()
  const service = SERVICE_PAGE_BY_SLUG.get(slug)
  const locale = useLocale()
  const isEn = locale === 'en'
  const qSuffix = isEn ? '?locale=en' : ''
  const portfolioItems = useLocalizedPortfolio(locale)
  const { articles = [] } = useContent()
  const [selectedItem, setSelectedItem] = useState(null)
  const [openFaq, setOpenFaq] = useState(0)

  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')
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

  const relatedGuides = useMemo(() => {
    const pub = articles.filter((a) => a && a.published !== false)
    const exact = pub.filter((a) => a.cta_service_slug === slug)
    return (exact.length > 0 ? exact : pub).slice(0, 2)
  }, [articles, slug])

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
      <header className="sticky top-0 z-40 border-b border-akv-light bg-white/95 backdrop-blur-md">
        <div className="container-akv flex h-14 items-center justify-between gap-3 md:h-16">
          <Link to={`/${qSuffix}`} className="flex shrink-0 items-center gap-2" aria-label="AKV Beranda">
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-akv-navy/10 bg-white text-[11px] font-extrabold text-akv-navy/75 transition-colors hover:border-akv-blue hover:text-akv-blue"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to={`/portofolio${qSuffix}`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-akv-navy/15 bg-white px-4 py-1.5 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue sm:text-sm"
            >
              {isEn ? 'All Portfolio' : 'Semua Portofolio'}
            </Link>
            <a
              href={waLink(waMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-blue px-4 py-1.5 text-xs font-extrabold text-white transition-colors hover:bg-akv-blue-dark sm:text-sm"
            >
              {isEn ? 'Order via WA' : 'Pesan via WA'}
              <Icon name="arrowRight" size={14} />
            </a>
          </div>
        </div>
      </header>

      <main className="container-akv py-10 sm:py-14">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-akv-navy/65"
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

        {/* Hero Card */}
        <section className="rounded-3xl border border-akv-navy/10 bg-white p-6 shadow-card sm:p-9">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-akv-light text-akv-blue">
              <Icon name={service.icon} size={20} />
            </span>
            <p className="eyebrow">{copy.eyebrow}</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-akv-pale px-3 py-1 text-xs font-bold tabular-nums text-akv-navy/75">
              <Icon name="clock" size={13} className="text-akv-blue" />
              {durationLabel}
            </span>
          </div>

          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-4xl">
            {copy.h1}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-akv-navy/75 sm:text-base">
            {copy.lead}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {service.primaryRoute ? (
              <>
                <Link
                  to={
                    isEn
                      ? `${service.primaryRoute}${service.primaryRoute.includes('?') ? '&' : '?'}locale=en`
                      : service.primaryRoute
                  }
                  className="btn-primary !py-3 !text-sm"
                >
                  <Icon name={service.icon || 'file'} size={16} />
                  {isEn ? service.primaryCtaEn : service.primaryCtaId}
                </Link>
                <a
                  href={waLink(waMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary !py-3 !text-sm"
                >
                  <Icon name="whatsapp" size={16} />
                  {isEn ? 'Discuss on WhatsApp' : 'Diskusi Brief via WA'}
                </a>
                <Link
                  to={`/lacak-order${qSuffix}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-akv-navy/15 bg-akv-pale px-4 py-2 text-xs font-bold text-akv-navy transition-colors hover:border-akv-blue hover:text-akv-blue sm:text-sm"
                >
                  <Icon name="clock" size={15} className="text-akv-blue" />
                  {isEn ? 'Track Order' : 'Lacak Order'}
                </Link>
              </>
            ) : (
              <>
                <a
                  href={waLink(waMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary !py-3 !text-sm"
                >
                  <Icon name="whatsapp" size={16} />
                  {isEn ? `Order Now (${priceLabel})` : `Pesan Sekarang (${priceLabel})`}
                </a>
                <Link to={`/portofolio${qSuffix}`} className="btn-secondary !py-3 !text-sm">
                  <Icon name="layers" size={16} className="text-akv-blue" />
                  {isEn ? 'Browse All 33+ Works' : 'Lihat 33+ Portofolio'}
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Deliverables + Ideal Use Cases */}
        <section className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-akv-navy/10 bg-white p-6 shadow-soft">
            <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
              {isEn ? 'What You Receive' : 'Yang Kamu Dapatkan'}
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-akv-navy/80">
              {copy.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-akv-light text-akv-blue"
                  >
                    <Icon name="check" size={12} strokeWidth={2.6} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-akv-navy/10 bg-white p-6 shadow-soft">
            <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
              {isEn ? 'Built For These Needs' : 'Cocok Untuk Kebutuhan Ini'}
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-akv-navy/80">
              {copy.useCases.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-akv-blue"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {service.partner && (
          <p className="mt-6 rounded-2xl bg-akv-light px-5 py-4 text-sm leading-relaxed text-akv-navy">
            {isEn ? service.partner.textEn : service.partner.textId}{' '}
            <a
              href={service.partner.url}
              target="_blank"
              rel="noopener"
              className="font-extrabold text-akv-royal underline underline-offset-2 hover:text-akv-blue"
            >
              {service.partner.name}
            </a>
            .
          </p>
        )}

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
                    className="group flex flex-col overflow-hidden rounded-2xl border border-akv-navy/10 bg-white text-left transition-all duration-200 hover:-translate-y-1 hover:border-akv-blue/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-akv-blue"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-akv-pale">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={`${item.title} (${item.folder || item.category})`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          loading="lazy"
                          width="800"
                          height="600"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-akv-navy shadow-sm"
                      >
                        <Icon name={badge.icon} size={11} className="text-akv-blue" />
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-akv-blue">{item.folder}</span>
                        <span className="rounded-full bg-akv-pale px-2 py-0.5 text-[10px] font-bold tabular-nums text-akv-navy/70">
                          {item.year}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-extrabold leading-snug text-akv-navy group-hover:text-akv-blue">
                        <span className="sr-only">{t(locale, 'portfolio.viewDetailAria')} </span>
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-akv-navy/70">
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
        <section className="mt-10 rounded-3xl border border-akv-navy/10 bg-white p-6 shadow-soft sm:p-8" aria-labelledby="service-faq-heading">
          <h2 id="service-faq-heading" className="text-xl font-extrabold text-akv-navy sm:text-2xl">
            {isEn ? `Frequently Asked Questions: ${copy.navLabel}` : `Pertanyaan Umum ${copy.navLabel}`}
          </h2>
          <div className="mt-5 space-y-3">
            {copy.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={faq.q}
                  className={`rounded-2xl border-2 transition-colors ${
                    isOpen ? 'border-akv-blue/35 bg-akv-pale/70' : 'border-akv-navy/10 bg-white'
                  }`}
                >
                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-sm font-extrabold text-akv-navy sm:text-base">{faq.q}</span>
                      <span
                        aria-hidden="true"
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform ${
                          isOpen ? 'rotate-180 bg-akv-blue text-white' : 'bg-akv-light text-akv-blue'
                        }`}
                      >
                        <Icon name="chevronDown" size={15} />
                      </span>
                    </button>
                  </h3>
                  {isOpen && (
                    <p className="px-5 pb-4 text-xs leading-relaxed text-akv-navy/80 sm:text-sm">
                      {faq.a}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Related Studio Guides (SEO internal linking) */}
        {relatedGuides.length > 0 && (
          <section className="mt-10" aria-labelledby="service-guides-heading">
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 id="service-guides-heading" className="text-lg font-extrabold text-akv-navy sm:text-xl">
                {isEn ? 'Helpful Guides Before Ordering' : 'Panduan Praktis Sebelum Order'}
              </h2>
              <Link
                to={`/panduan${qSuffix}`}
                className="text-xs font-extrabold text-akv-blue hover:underline sm:text-sm"
              >
                {isEn ? 'All guides' : 'Semua panduan'}
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {relatedGuides.map((guide) => (
                <Link
                  key={guide.slug}
                  to={`/panduan/${guide.slug}${qSuffix}`}
                  className="group rounded-2xl border border-akv-navy/10 bg-white p-5 transition-all hover:border-akv-blue/45 hover:shadow-soft"
                >
                  <p className="text-xs font-bold text-akv-blue">
                    {guide.category} · {guide.read_minutes} {isEn ? 'min read' : 'menit baca'}
                  </p>
                  <p className="mt-1.5 text-sm font-extrabold leading-snug text-akv-navy group-hover:text-akv-blue sm:text-base">
                    {isEn ? guide.title_en || guide.title_id : guide.title_id}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Sibling Services Internal Link Cluster */}
        <section className="mt-10" aria-labelledby="other-services-heading">
          <h2 id="other-services-heading" className="text-lg font-extrabold text-akv-navy sm:text-xl">
            {isEn ? 'Explore Other AKV Services' : 'Layanan Kreatif AKV Lainnya'}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {siblingServices.map((sib) => {
              const sc = isEn ? sib.en : sib.id
              return (
                <Link
                  key={sib.slug}
                  to={`/layanan/${sib.slug}${qSuffix}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-akv-navy/10 bg-white p-4 transition-all hover:border-akv-blue/45 hover:shadow-soft"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-akv-light text-akv-blue group-hover:bg-akv-blue group-hover:text-white">
                      <Icon name={sib.icon} size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-akv-navy group-hover:text-akv-blue">
                        {sc.navLabel}
                      </p>
                      <p className="text-xs font-bold tabular-nums text-akv-navy/65">
                        {isEn ? sib.priceEn : sib.priceId}
                      </p>
                    </div>
                  </div>
                  <Icon name="arrowRight" size={15} className="shrink-0 text-akv-blue" />
                </Link>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-akv-light bg-white py-8">
        <div className="container-akv flex flex-col items-center justify-between gap-4 text-xs font-semibold text-akv-navy/70 sm:flex-row">
          <p>© {new Date().getFullYear()} AKV - Arah Karya Visual (Mojokerto, Jawa Timur)</p>
          <nav className="flex flex-wrap items-center gap-4">
            <Link to={`/${qSuffix}`} className="hover:text-akv-blue">{isEn ? 'Home' : 'Beranda'}</Link>
            <Link to={`/portofolio${qSuffix}`} className="hover:text-akv-blue">{isEn ? 'Portfolio' : 'Portofolio'}</Link>
            <Link to={`/panduan${qSuffix}`} className="hover:text-akv-blue">{isEn ? 'Guides' : 'Panduan'}</Link>
            <Link to={`/order-bumper${qSuffix}`} className="hover:text-akv-blue">{isEn ? 'Order Bumper' : 'Order Bumper'}</Link>
            <Link to={`/syarat-ketentuan${qSuffix}`} className="hover:text-akv-blue">{isEn ? 'Terms' : 'Syarat & Ketentuan'}</Link>
            <Link to={`/privasi${qSuffix}`} className="hover:text-akv-blue">{isEn ? 'Privacy' : 'Kebijakan Privasi'}</Link>
          </nav>
        </div>
      </footer>

      <PortfolioModal item={selectedItem} locale={locale} onClose={() => setSelectedItem(null)} />
    </div>
  )
}
