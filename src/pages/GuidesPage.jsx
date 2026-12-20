import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import { ARTICLE_CATEGORIES, ARTICLE_CATEGORY_EN } from '../data/articles.js'
import { useContent, waLink } from '../data/store.js'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'

function formatArticleDate(iso, isEn) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(`${iso}T00:00:00`))
  } catch {
    return iso
  }
}

export default function GuidesPage() {
  const { articles: allArticles = [] } = useContent()
  const locale = useLocale()
  const isEn = locale === 'en'
  const qSuffix = isEn ? '?locale=en' : ''
  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')

  const publishedArticles = useMemo(
    () => allArticles.filter((a) => a && a.published !== false && a.slug),
    [allArticles]
  )

  const [activeCategory, setActiveCategory] = useState('ALL')
  const [query, setQuery] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const categories = useMemo(() => {
    const present = new Set(publishedArticles.map((a) => a.category).filter(Boolean))
    const ordered = ARTICLE_CATEGORIES.filter((c) => present.has(c))
    publishedArticles.forEach((a) => {
      if (a.category && !ordered.includes(a.category)) ordered.push(a.category)
    })
    return ordered
  }, [publishedArticles])

  const cleanQuery = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      publishedArticles.filter((art) => {
        if (activeCategory !== 'ALL' && art.category !== activeCategory) return false
        if (!cleanQuery) return true
        const hay = [
          art.title_id,
          art.title_en,
          art.excerpt_id,
          art.excerpt_en,
          art.category,
          art.slug,
        ]
          .join(' ')
          .toLowerCase()
        return hay.includes(cleanQuery)
      }),
    [publishedArticles, activeCategory, cleanQuery]
  )

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${siteUrl}/panduan#webpage`,
          url: `${siteUrl}/panduan`,
          name: isEn
            ? 'Design, Event Bumper & Career Guides | AKV'
            : 'Panduan Desain, Bumper Acara, Video & CV ATS | AKV',
          description: isEn
            ? 'Practical studio guides from AKV covering stage LED bumper specs, ATS resumes, print-ready packaging, Reels editing, vector logos, and SME websites.'
            : 'Kumpulan panduan praktis dari tim AKV seputar ukuran LED bumper acara, CV ATS, cetak CMYK/dieline, editing Reels, logo vektor, dan persiapan website UMKM.',
          inLanguage: isEn ? 'en-US' : 'id-ID',
          isPartOf: { '@id': `${siteUrl}/#website` },
          breadcrumb: { '@id': `${siteUrl}/panduan#breadcrumb` },
          mainEntity: { '@id': `${siteUrl}/panduan#list` },
        },
        {
          '@type': 'ItemList',
          '@id': `${siteUrl}/panduan#list`,
          numberOfItems: publishedArticles.length,
          itemListElement: publishedArticles.map((art, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${siteUrl}/panduan/${art.slug}`,
            name: isEn ? art.title_en || art.title_id : art.title_id,
          })),
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${siteUrl}/panduan#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
            { '@type': 'ListItem', position: 2, name: isEn ? 'Guides' : 'Panduan', item: `${siteUrl}/panduan` },
          ],
        },
      ],
    }),
    [siteUrl, isEn, publishedArticles]
  )

  usePageSeo({
    title: isEn
      ? 'Design, Stage Bumper & Career Guides | AKV - Arah Karya Visual'
      : 'Panduan Desain, Bumper Acara, Video & CV ATS | AKV - Arah Karya Visual',
    description: isEn
      ? 'Actionable creative production guides from AKV: LED stage ratios, ATS resume structure, print CMYK checklists, Reels pacing, vector logos, and website prep.'
      : 'Baca panduan praktis dari studio kreatif AKV: ukuran LED bumper acara 16:9, cara buat CV ATS lolos HRD, checklist file cetak CMYK, struktur Reels, hingga persiapan website.',
    canonical: isEn ? `${siteUrl}/panduan?locale=en` : `${siteUrl}/panduan`,
    alternates: { id: `${siteUrl}/panduan`, en: `${siteUrl}/panduan?locale=en` },
    locale,
    jsonLd,
  })

  const catLabel = (cat) => (isEn ? ARTICLE_CATEGORY_EN[cat] || cat : cat)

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
              to={`/portofolio${qSuffix}`}
              className="hidden sm:inline-flex min-h-[40px] items-center rounded-full bg-akv-pale px-4 py-2 text-sm font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-blue"
            >
              {isEn ? 'Portfolio' : 'Portofolio'}
            </Link>
            <Link
              to={`/order-bumper${qSuffix}`}
              className="btn-primary !min-h-[40px] !px-4 !py-2 !text-sm"
            >
              {isEn ? 'Order Bumper' : 'Form Bumper'}
            </Link>
          </div>
        </div>
      </header>

      <main className="container-akv py-12 sm:py-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-akv-navy/60">
          <Link to={`/${qSuffix}`} className="transition-colors hover:text-akv-blue">
            {isEn ? 'Home' : 'Beranda'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-akv-navy">{isEn ? 'Guides & Articles' : 'Panduan & Artikel'}</span>
        </nav>

        {/* Intro */}
        <div className="max-w-3xl">
          <span className="eyebrow">{isEn ? 'AKV Studio Guides' : 'Pusat Panduan AKV'}</span>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-5xl">
            {isEn
              ? 'Practical Visual, Event Bumper & Career Guides'
              : 'Panduan Praktis Desain, Bumper Acara, Video & CV ATS'}
          </h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-akv-navy/80">
            {isEn
              ? 'Short checklists and technical guides written directly by the AKV team so your event LED screens, print packaging, resumes, and websites launch without last-minute errors.'
              : 'Kumpulan checklist teknis dan panduan lapangan langsung dari tim AKV agar bumper panggung, cetak kemasan, CV ATS, dan website kamu siap pakai tanpa drama revisi mepet.'}
          </p>
        </div>

        {/* Search + Category Filters */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="max-w-xl">
            <label htmlFor="guide-search" className="sr-only">
              {isEn ? 'Search guides' : 'Cari panduan'}
            </label>
            <input
              id="guide-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search topics (LED 16:9, ATS CV, CMYK, Reels, vector logo)...'
                  : 'Cari topik (LED 16:9, CV ATS, CMYK, Reels, logo vektor, website)...'
              }
              className="w-full rounded-full border-2 border-akv-navy/12 bg-white px-5 py-3 text-sm font-medium text-akv-navy placeholder:text-akv-navy/45 focus:border-akv-blue focus:outline-none"
            />
          </div>

          <div role="tablist" aria-label={isEn ? 'Guide categories' : 'Kategori panduan'} className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'ALL'}
              onClick={() => setActiveCategory('ALL')}
              className={`min-h-[40px] rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                activeCategory === 'ALL'
                  ? 'bg-akv-navy text-white'
                  : 'bg-white text-akv-navy hover:bg-akv-light hover:text-akv-blue'
              }`}
            >
              {isEn ? 'All Guides' : 'Semua Panduan'} ({publishedArticles.length})
            </button>
            {categories.map((cat) => {
              const count = publishedArticles.filter((a) => a.category === cat).length
              const selected = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[40px] rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                    selected
                      ? 'bg-akv-blue text-white'
                      : 'bg-white text-akv-navy hover:bg-akv-light hover:text-akv-blue'
                  }`}
                >
                  {catLabel(cat)} ({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* Articles Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 max-w-md rounded-2xl bg-white p-8">
            <p className="text-lg font-extrabold text-akv-navy">
              {isEn ? 'No matching guides found' : 'Panduan belum ditemukan'}
            </p>
            <p className="mt-2 text-sm text-akv-navy/70">
              {isEn
                ? 'Try a different keyword or ask our team directly on WhatsApp.'
                : 'Coba kata kunci lain atau langsung tanyakan kebutuhanmu ke tim AKV lewat WhatsApp.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setActiveCategory('ALL')
              }}
              className="btn-primary mt-5 !py-2.5 !text-sm"
            >
              {isEn ? 'Reset Filter' : 'Tampilkan Semua'}
            </button>
          </div>
        ) : (
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((art) => {
              const title = isEn ? art.title_en || art.title_id : art.title_id
              const excerpt = isEn ? art.excerpt_en || art.excerpt_id : art.excerpt_id
              return (
                <article
                  key={art.slug}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-akv-navy/10 bg-white transition-transform duration-200 hover:-translate-y-1 hover:border-akv-blue/40"
                >
                  <Link to={`/panduan/${art.slug}${qSuffix}`} className="flex flex-1 flex-col">
                    <div className="aspect-[16/10] w-full overflow-hidden bg-akv-pale">
                      <img
                        src={art.cover_image || '/assets/og-akv.webp'}
                        alt={title}
                        width="800"
                        height="500"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="rounded-full bg-akv-light px-3 py-1 text-akv-royal">
                          {catLabel(art.category)}
                        </span>
                        <span className="text-akv-navy/55">
                          {art.read_minutes} {isEn ? 'min read' : 'menit baca'}
                        </span>
                      </div>

                      <h2 className="mt-3 text-lg font-extrabold leading-snug text-akv-navy transition-colors group-hover:text-akv-blue">
                        {title}
                      </h2>

                      <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-akv-navy/75">
                        {excerpt}
                      </p>

                      <div className="mt-5 flex items-center justify-between pt-3 text-sm font-extrabold text-akv-blue">
                        <span>{isEn ? 'Read Guide' : 'Baca Panduan'}</span>
                        <span className="text-xs font-semibold text-akv-navy/50">
                          {formatArticleDate(art.updated_at || art.published_at, isEn)}
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              )
            })}
          </div>
        )}

        {/* Bottom Conversion Band */}
        <section className="mt-14 rounded-3xl bg-akv-navy p-8 text-white sm:p-11">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold leading-snug sm:text-3xl">
                {isEn
                  ? 'Need Help Applying These Specs to Your Project?'
                  : 'Butuh Bantuan Langsung Mengerjakan Proyekmu?'}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80 sm:text-base">
                {isEn
                  ? 'Chat with the AKV studio team for a free brief review and transparent estimate, or submit our event bumper form right away.'
                  : 'Diskusikan kebutuhan desain, bumper acara, video, CV ATS, atau website kamu langsung bersama tim AKV. Konsultasi brief gratis sebelum DP.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={waLink(t(locale, 'wa.default'))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-akv-navy transition-colors hover:bg-akv-light"
              >
                <Icon name="whatsapp" size={17} className="text-akv-blue" />
                {isEn ? 'Consult on WhatsApp' : 'Konsultasi via WA'}
              </a>
              <Link
                to={`/order-bumper${qSuffix}`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-akv-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-akv-blue-dark"
              >
                <Icon name="film" size={16} />
                {isEn ? 'Open Bumper Form' : 'Isi Form Bumper'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-12 bg-akv-navy py-10 text-white">
        <div className="container-akv flex flex-col items-center justify-between gap-4 text-sm font-medium text-white/75 sm:flex-row">
          <p>© {new Date().getFullYear()} AKV - Arah Karya Visual (Mojokerto, Jawa Timur)</p>
          <nav className="flex flex-wrap items-center gap-5">
            <Link to={`/${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Home' : 'Beranda'}</Link>
            <Link to={`/portofolio${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Portfolio' : 'Portofolio'}</Link>
            <Link to={`/order-bumper${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Order Bumper' : 'Order Bumper'}</Link>
            <Link to={`/lacak-order${qSuffix}`} className="hover:text-akv-sky">{isEn ? 'Track Order' : 'Lacak Order'}</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
