import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { ARTICLE_CATEGORY_EN } from '../data/articles.js'
import { SERVICE_PAGE_BY_SLUG } from '../data/servicePages.js'
import { useContent, useContentSyncVersion, waLink } from '../data/store.js'
import { useLocale, setLocale } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'
import { copyTextReliable } from '../utils/bumperOrders.js'
import NotFound from './NotFound.jsx'

function formatArticleDate(iso, isEn) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${iso}T00:00:00`))
  } catch {
    return iso
  }
}

export default function GuideDetailPage() {
  const { slug } = useParams()
  const { articles: allArticles = [] } = useContent()
  const syncVersion = useContentSyncVersion()
  const locale = useLocale()
  const isEn = locale === 'en'
  const qSuffix = isEn ? '?locale=en' : ''
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  const [waitingHydrate, setWaitingHydrate] = useState(true)
  const [openFaq, setOpenFaq] = useState(0)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const publishedArticles = useMemo(
    () => allArticles.filter((a) => a && a.published !== false && a.slug),
    [allArticles]
  )

  const article = useMemo(
    () => publishedArticles.find((a) => a.slug === slug) || null,
    [publishedArticles, slug]
  )

  useEffect(() => {
    window.scrollTo(0, 0)
    setOpenFaq(0)
  }, [slug])

  // Tunggu sebentar jika artikel baru dinamis dari Supabase sedang diambil via hydrate()
  useEffect(() => {
    if (article || syncVersion > 0) {
      setWaitingHydrate(false)
      return
    }
    const timer = window.setTimeout(() => setWaitingHydrate(false), 1600)
    return () => window.clearTimeout(timer)
  }, [article, syncVersion])

  const relatedArticles = useMemo(() => {
    if (!article) return []
    const others = publishedArticles.filter((a) => a.slug !== article.slug)
    const sameCat = others.filter((a) => a.category === article.category)
    const diffCat = others.filter((a) => a.category !== article.category)
    return [...sameCat, ...diffCat].slice(0, 3)
  }, [publishedArticles, article])

  const title = article ? (isEn ? article.title_en || article.title_id : article.title_id) : ''
  const excerpt = article ? (isEn ? article.excerpt_en || article.excerpt_id : article.excerpt_id) : ''
  const sections = article
    ? isEn && Array.isArray(article.sections_en) && article.sections_en.length > 0
      ? article.sections_en
      : article.sections_id || []
    : []
  const faqs = article
    ? isEn && Array.isArray(article.faqs_en) && article.faqs_en.length > 0
      ? article.faqs_en
      : article.faqs_id || []
    : []
  const relatedService = article?.cta_service_slug
    ? SERVICE_PAGE_BY_SLUG.get(article.cta_service_slug) || null
    : null

  const canonicalBase = article ? `${siteUrl}/panduan/${article.slug}` : ''
  const jsonLd = useMemo(() => {
    if (!article) return null
    const graph = [
      {
        '@type': 'Article',
        '@id': `${canonicalBase}#article`,
        headline: title,
        description: excerpt,
        image: article.cover_image?.startsWith('http')
          ? article.cover_image
          : `${siteUrl}${article.cover_image || '/assets/og-akv.webp'}`,
        datePublished: article.published_at || '2026-12-01',
        dateModified: article.updated_at || article.published_at || '2026-12-08',
        inLanguage: isEn ? 'en-US' : 'id-ID',
        author: {
          '@type': 'Person',
          name: article.author || 'Zakaria Mujur Prasetyo',
        },
        publisher: { '@id': `${siteUrl}/#organization` },
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${canonicalBase}#webpage` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalBase}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: isEn ? 'Guides' : 'Panduan', item: `${siteUrl}/panduan` },
          { '@type': 'ListItem', position: 3, name: title, item: canonicalBase },
        ],
      },
    ]
    if (faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonicalBase}#faq`,
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      })
    }
    return { '@context': 'https://schema.org', '@graph': graph }
  }, [article, canonicalBase, title, excerpt, siteUrl, isEn, faqs])

  usePageSeo({
    title: article
      ? isEn
        ? `${title} | AKV Guides`
        : article.seo_title_id || `${title} | Panduan AKV`
      : undefined,
    description: article
      ? isEn
        ? excerpt
        : article.seo_desc_id || excerpt
      : undefined,
    canonical: article ? `${canonicalBase}${qSuffix}` : undefined,
    alternates: article
      ? { id: canonicalBase, en: `${canonicalBase}?locale=en` }
      : undefined,
    locale,
    jsonLd,
  })

  if (!article && waitingHydrate) {
    return (
      <div className="flex min-h-[100svh] items-center justify-center bg-akv-pale text-akv-navy">
        <p className="text-sm font-bold text-akv-navy/60">
          {isEn ? 'Loading guide...' : 'Memuat panduan...'}
        </p>
      </div>
    )
  }

  if (!article) {
    return <NotFound />
  }

  const catLabel = isEn ? ARTICLE_CATEGORY_EN[article.category] || article.category : article.category
  const isExternalCta = /^https:\/\//.test(article.cta_route || '')
  const CtaTag = isExternalCta ? 'a' : Link
  const ctaHref = article.cta_route
    ? `${article.cta_route}${isExternalCta ? '' : qSuffix}`
    : relatedService
      ? `/layanan/${relatedService.slug}${qSuffix}`
      : `/order-bumper${qSuffix}`
  const ctaLabel = isEn
    ? article.cta_label_en || article.cta_label_id || 'Explore Service'
    : article.cta_label_id || 'Lihat Layanan Terkait'
  const waMessage = isEn
    ? article.wa_message_en || `Hi AKV! I just read "${title}" and would like to discuss my project.`
    : article.wa_message_id || `Halo AKV! Saya baru membaca panduan "${title}" dan mau konsultasi proyek.`

  const handleCopyUrl = async () => {
    const ok = await copyTextReliable(window.location.href)
    if (ok) {
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    }
  }

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-akv-navy/10 bg-white/95 backdrop-blur-md">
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

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full border border-akv-navy/12 bg-akv-pale px-3 text-xs font-extrabold text-akv-navy transition-colors hover:border-akv-blue hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to={`/panduan${qSuffix}`}
              className="inline-flex min-h-[40px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-blue"
            >
              {isEn ? 'All Guides' : 'Semua Panduan'}
            </Link>
            {!isExternalCta && (
              <a
                href={waLink(waMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary hidden !min-h-[40px] !px-4 !py-2 !text-sm sm:inline-flex"
              >
                <Icon name="whatsapp" size={16} />
                {isEn ? 'Consult via WA' : 'Konsultasi WA'}
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="container-akv py-10 sm:py-14">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-akv-navy/60">
          <Link to={`/${qSuffix}`} className="transition-colors hover:text-akv-blue">
            {isEn ? 'Home' : 'Beranda'}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={`/panduan${qSuffix}`} className="transition-colors hover:text-akv-blue">
            {isEn ? 'Guides' : 'Panduan'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-akv-navy">{catLabel}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Main Article Column */}
          <article className="rounded-3xl bg-white p-6 sm:p-10 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
              <span className="rounded-full bg-akv-light px-3.5 py-1 text-akv-royal">{catLabel}</span>
              <span className="text-akv-navy/60">
                {article.read_minutes} {isEn ? 'min read' : 'menit baca'}
              </span>
              <span aria-hidden="true" className="text-akv-navy/25">·</span>
              <span className="text-akv-navy/60">
                {isEn ? 'Updated' : 'Diperbarui'} {formatArticleDate(article.updated_at || article.published_at, isEn)}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-4xl">
              {title}
            </h1>

            <p className="mt-4 max-w-[64ch] text-base leading-relaxed text-akv-navy/80">
              {excerpt}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-akv-navy/10 py-3.5 text-xs font-semibold text-akv-navy/65">
              <span>
                {isEn ? 'Written by' : 'Ditulis oleh'}{' '}
                <strong className="font-extrabold text-akv-navy">{article.author || 'Tim AKV'}</strong> · AKV Studio
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 rounded-full bg-akv-pale px-3.5 py-1.5 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-blue"
              >
                <Icon name={copiedUrl ? 'check' : 'externalLink'} size={13} className="text-akv-blue" />
                {copiedUrl ? (isEn ? 'Link Copied' : 'Link Disalin') : isEn ? 'Copy Article Link' : 'Salin Link'}
              </button>
            </div>

            {/* Cover Image */}
            {article.cover_image && (
              <div className="mt-6 overflow-hidden rounded-2xl bg-akv-pale">
                <img
                  src={article.cover_image}
                  alt={title}
                  width="960"
                  height="600"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            )}

            {/* Structured Sections */}
            <div className="mt-8 space-y-8">
              {sections.map((sec, idx) => (
                <section key={`${sec.heading}-${idx}`} id={`bagian-${idx + 1}`} className="scroll-mt-24">
                  {sec.heading && (
                    <h2 className="text-xl font-extrabold leading-snug text-akv-navy sm:text-2xl">
                      {sec.heading}
                    </h2>
                  )}
                  {(sec.paragraphs || []).map((p, pIdx) => (
                    <p
                      key={pIdx}
                      className="mt-3 max-w-[64ch] text-base leading-relaxed text-akv-navy/85"
                    >
                      {p}
                    </p>
                  ))}
                  {Array.isArray(sec.bullets) && sec.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5 rounded-2xl bg-akv-pale/75 p-5 text-sm leading-relaxed text-akv-navy/85 sm:text-base">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2.5">
                          <Icon name="check" size={17} strokeWidth={2.4} className="mt-1 shrink-0 text-akv-blue" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* FAQ Accordion */}
            {faqs.length > 0 && (
              <section className="mt-10 border-t border-akv-navy/10 pt-8" aria-labelledby="guide-faq-heading">
                <h2 id="guide-faq-heading" className="text-xl font-extrabold text-akv-navy">
                  {isEn ? 'Quick Questions' : 'Pertanyaan Singkat Terkait'}
                </h2>
                <div className="mt-4 space-y-2.5">
                  {faqs.map((faq, idx) => {
                    const isOpen = openFaq === idx
                    return (
                      <div
                        key={`${faq.q}-${idx}`}
                        className={`rounded-2xl transition-colors ${isOpen ? 'bg-akv-light/70' : 'bg-akv-pale'}`}
                      >
                        <h3 className="m-0">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                          >
                            <span className="text-sm font-extrabold text-akv-navy sm:text-base">{faq.q}</span>
                            <span aria-hidden="true" className="shrink-0 text-lg font-bold text-akv-royal">
                              {isOpen ? '−' : '+'}
                            </span>
                          </button>
                        </h3>
                        {isOpen && (
                          <p className="max-w-[60ch] px-5 pb-4 text-sm leading-relaxed text-akv-navy/85 sm:text-base">
                            {faq.a}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            )}
          </article>

          {/* Sticky Sidebar: TOC + Contextual Conversion CTA */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
            {sections.some((s) => s.heading) && (
              <div className="rounded-2xl bg-white p-6">
                <p className="text-xs font-extrabold uppercase tracking-wider text-akv-navy/55">
                  {isEn ? 'On This Guide' : 'Daftar Isi Panduan'}
                </p>
                <ol className="mt-3.5 space-y-2 text-sm font-semibold text-akv-navy/80">
                  {sections.map(
                    (sec, idx) =>
                      sec.heading && (
                        <li key={idx}>
                          <a
                            href={`#bagian-${idx + 1}`}
                            className="block rounded-lg px-2 py-1 transition-colors hover:bg-akv-pale hover:text-akv-blue"
                          >
                            {sec.heading}
                          </a>
                        </li>
                      )
                  )}
                </ol>
              </div>
            )}

            <div className="rounded-2xl bg-akv-navy p-6 text-white">
              <p className="text-xs font-extrabold uppercase tracking-wider text-akv-sky">
                {isEn ? 'Ready to Start?' : 'Siap Kerjakan Bersama AKV?'}
              </p>
              <h2 className="mt-2 text-xl font-extrabold leading-snug">
                {relatedService
                  ? isEn
                    ? relatedService.en.navLabel
                    : relatedService.id.navLabel
                  : isEn
                    ? 'Consult Your Creative Brief'
                    : 'Konsultasi Brief Proyek Kamu'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                {relatedService
                  ? `${isEn ? relatedService.priceEn : relatedService.priceId} · ${
                      isEn ? relatedService.durationEn : relatedService.durationId
                    }. ${isEn ? 'Free initial brief chat before deposit.' : 'Konsultasi brief gratis sebelum DP.'}`
                  : isEn
                    ? 'Tell us your deadline and specs on WhatsApp for a fast quote.'
                    : 'Ceritakan kebutuhan dan deadlinemu lewat WhatsApp untuk estimasi cepat.'}
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                <CtaTag
                  {...(isExternalCta ? { href: ctaHref, target: '_blank', rel: 'noopener' } : { to: ctaHref })}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-akv-blue px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-white hover:text-akv-navy"
                >
                  <span>{ctaLabel}</span>
                  <Icon name="arrowRight" size={15} />
                </CtaTag>
                {!isExternalCta && (
                  <a
                    href={waLink(waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white hover:text-akv-navy"
                  >
                    <Icon name="whatsapp" size={16} />
                    {isEn ? 'Discuss on WhatsApp' : 'Diskusi Brief via WA'}
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Related Guides */}
        {relatedArticles.length > 0 && (
          <section className="mt-14" aria-labelledby="related-guides-heading">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 id="related-guides-heading" className="text-xl font-extrabold text-akv-navy sm:text-2xl">
                {isEn ? 'More AKV Studio Guides' : 'Panduan Praktis Lainnya'}
              </h2>
              <Link to={`/panduan${qSuffix}`} className="text-sm font-extrabold text-akv-blue hover:underline">
                {isEn ? 'View all' : 'Lihat semua'}
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedArticles.map((rel) => {
                const relTitle = isEn ? rel.title_en || rel.title_id : rel.title_id
                return (
                  <Link
                    key={rel.slug}
                    to={`/panduan/${rel.slug}${qSuffix}`}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white p-5 transition-colors hover:bg-akv-light/45"
                  >
                    <p className="text-xs font-bold text-akv-royal">
                      {isEn ? ARTICLE_CATEGORY_EN[rel.category] || rel.category : rel.category} · {rel.read_minutes}{' '}
                      {isEn ? 'min' : 'mnt'}
                    </p>
                    <h3 className="mt-2 text-base font-extrabold leading-snug text-akv-navy group-hover:text-akv-blue">
                      {relTitle}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm text-akv-navy/70">
                      {isEn ? rel.excerpt_en || rel.excerpt_id : rel.excerpt_id}
                    </p>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="mt-12 bg-akv-navy py-10 text-white">
        <div className="container-akv flex flex-col items-center justify-between gap-4 text-sm font-medium text-white/75 sm:flex-row">
          <p>© {new Date().getFullYear()} AKV - Arah Karya Visual (Mojokerto, Jawa Timur)</p>
          <nav className="flex flex-wrap items-center gap-5">
            <Link to={`/${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Home' : 'Beranda'}</Link>
            <Link to={`/panduan${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Guides' : 'Panduan'}</Link>
            <Link to={`/portofolio${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Portfolio' : 'Portofolio'}</Link>
            <Link to={`/order-bumper${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Order Bumper' : 'Order Bumper'}</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
