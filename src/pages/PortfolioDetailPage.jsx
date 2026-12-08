import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon.jsx'
import Footer from '../components/Footer.jsx'
import { getMediaBadge, useLocalizedPortfolio } from '../components/Portfolio.jsx'
import { useContent, waLink } from '../data/store.js'
import { useLocale, setLocale, t } from '../data/i18n.js'
import { usePageSeo } from '../utils/seo.js'
import { parseProofMedia } from '../utils/mediaLinks.js'

export default function PortfolioDetailPage() {
  useContent()
  const { slug } = useParams()
  const locale = useLocale()
  const isEn = locale === 'en'
  const portfolioItems = useLocalizedPortfolio(locale)
  const [embedActive, setEmbedActive] = useState(false)

  const cleanSlug = decodeURIComponent(String(slug || '')).trim().toLowerCase()
  const item = useMemo(
    () =>
      portfolioItems.find(
        (it) =>
          String(it.slug || '').toLowerCase() === cleanSlug ||
          String(it.id) === cleanSlug
      ) || null,
    [portfolioItems, cleanSlug]
  )

  useEffect(() => {
    window.scrollTo(0, 0)
    setEmbedActive(false)
  }, [cleanSlug])

  const siteUrl = (import.meta.env.VITE_SITE_URL || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const proof = item ? parseProofMedia(item.proofUrl) : null
  const badge = item ? getMediaBadge(locale, item.mediaType) : null
  const qSuffix = isEn ? '?locale=en' : ''

  const canonicalUrl = item ? `${siteUrl}/portofolio/${item.slug}` : `${siteUrl}/portofolio`
  const ogImg = item?.image
    ? item.image.startsWith('http')
      ? item.image
      : `${siteUrl}${item.image}`
    : `${siteUrl}/assets/og-akv.webp`

  const jsonLd = useMemo(() => {
    if (!item) return undefined
    const graph = [
      {
        '@type': 'CreativeWork',
        '@id': `${canonicalUrl}#work`,
        url: canonicalUrl,
        name: item.title,
        headline: item.title,
        description: item.problem
          ? `${item.description} ${item.result}`.trim()
          : item.description,
        image: ogImg,
        genre: item.folder || item.category,
        datePublished: item.year ? `${item.year}-01-01` : '2026-01-01',
        inLanguage: isEn ? 'en-US' : 'id-ID',
        creator: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: 'AKV - Arah Karya Visual',
        },
        ...(item.client ? { about: item.client } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isEn ? 'Home' : 'Beranda', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: isEn ? 'Portfolio' : 'Portofolio', item: `${siteUrl}/portofolio` },
          { '@type': 'ListItem', position: 3, name: item.title, item: canonicalUrl },
        ],
      },
    ]

    if (proof?.videoUrl || proof?.provider === 'youtube') {
      graph.push({
        '@type': 'VideoObject',
        name: item.title,
        description: item.description || item.title,
        thumbnailUrl: [ogImg],
        uploadDate: item.year ? `${item.year}-01-01` : '2026-01-01',
        ...(proof.videoUrl ? { contentUrl: proof.videoUrl } : {}),
        ...(proof.embedUrl ? { embedUrl: proof.embedUrl } : {}),
      })
    }

    return { '@context': 'https://schema.org', '@graph': graph }
  }, [item, canonicalUrl, ogImg, isEn, siteUrl, proof])

  usePageSeo({
    title: item
      ? isEn
        ? `${item.title} - Case Study | AKV`
        : `${item.title} - Studi Kasus Portofolio | AKV`
      : isEn
        ? 'Project Not Found | AKV Portfolio'
        : 'Karya Tidak Ditemukan | Portofolio AKV',
    description: item
      ? item.description || `${item.title} oleh studio kreatif AKV (Arah Karya Visual).`
      : isEn
        ? 'Explore AKV portfolio case studies across bumper video, graphic design, UI/UX, and documents.'
        : 'Jelajahi studi kasus portofolio AKV untuk bumper video, desain grafis, UI/UX, dan dokumen.',
    robots: item ? undefined : 'noindex, nofollow',
    canonical: item ? (isEn ? `${canonicalUrl}?locale=en` : canonicalUrl) : undefined,
    alternates: item ? { id: canonicalUrl, en: `${canonicalUrl}?locale=en` } : undefined,
    ogImage: ogImg,
    locale,
    jsonLd,
  })

  const relatedItems = useMemo(() => {
    if (!item) return []
    const sameGroup = portfolioItems.filter(
      (it) => it.slug !== item.slug && (it.folderId === item.folderId || it.category === item.category)
    )
    const fallback = portfolioItems.filter((it) => it.slug !== item.slug)
    const merged = [...sameGroup, ...fallback.filter((f) => !sameGroup.some((s) => s.slug === f.slug))]
    return merged.slice(0, 3)
  }, [item, portfolioItems])

  const isBumperWork = item && (item.folderId === 'Video & Bumper' || /bumper/i.test(String(item.title || '')))
  const waMsgPrefix = t(locale, 'portfolio.waMsg')

  return (
    <div className="min-h-[100svh] bg-akv-pale text-akv-navy">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-akv-navy/10 bg-white">
        <div className="container-akv flex h-16 items-center justify-between gap-3">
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

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLocale(isEn ? 'id' : 'en')}
              aria-label={isEn ? 'ID: Ganti ke Bahasa Indonesia' : 'EN: Switch to English'}
              className="inline-flex h-10 min-w-[40px] items-center justify-center rounded-full bg-akv-light/80 px-3 text-sm font-bold text-akv-navy transition-colors hover:bg-akv-blue hover:text-white"
            >
              {isEn ? 'ID' : 'EN'}
            </button>
            <Link
              to={`/portofolio${qSuffix}`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-akv-pale px-4 py-2 text-xs font-bold text-akv-navy transition-colors hover:bg-akv-light hover:text-akv-royal"
            >
              <Icon name="chevronLeft" size={14} />
              {isEn ? 'All Portfolio' : 'Semua Portofolio'}
            </Link>
            <a
              href={waLink(
                item
                  ? `${waMsgPrefix} "${item.title}" (${item.category}). ${
                      isEn ? 'Can you share details and an estimate?' : 'Boleh info detail dan estimasinya?'
                    }`
                  : isEn
                    ? 'Hi AKV! I want to consult about a creative project.'
                    : 'Halo AKV! Saya mau konsultasi proyek kreatif.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary !min-h-[40px] !px-4 !py-2 !text-xs sm:!text-sm"
            >
              <Icon name="whatsapp" size={15} />
              {isEn ? 'Consult via WA' : 'Tanya via WA'}
            </a>
          </div>
        </div>
      </header>

      <main className="container-akv py-10 sm:py-14">
        {!item ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-akv-navy/10 bg-white p-8 text-center shadow-card">
            <h1 className="text-2xl font-extrabold text-akv-navy">
              {isEn ? 'Portfolio Project Not Found' : 'Proyek Portofolio Tidak Ditemukan'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-akv-navy/70">
              {isEn
                ? 'The case study URL you opened is not available or may have been updated.'
                : 'Tautan studi kasus yang kamu buka tidak ditemukan atau mungkin sudah diperbarui.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link to={`/portofolio${qSuffix}`} className="btn-primary !py-2.5 !text-sm">
                {isEn ? 'Browse All Portfolio' : 'Lihat Semua Portofolio'}
              </Link>
              <Link to={`/${qSuffix}`} className="btn-secondary !py-2.5 !text-sm">
                {isEn ? 'Back to Home' : 'Kembali ke Beranda'}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs font-bold text-akv-navy/60">
              <Link to={`/${qSuffix}`} className="hover:text-akv-blue">
                {isEn ? 'Home' : 'Beranda'}
              </Link>
              <span aria-hidden="true">/</span>
              <Link to={`/portofolio${qSuffix}`} className="hover:text-akv-blue">
                {isEn ? 'Portfolio' : 'Portofolio'}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="truncate text-akv-navy">{item.title}</span>
            </nav>

            {/* Title & Metadata Card */}
            <section className="rounded-feature border border-akv-navy/10 bg-white p-6 shadow-card sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                {item.hasCaseStudy && (
                  <span className="rounded-full bg-akv-blue px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                    {isEn ? 'Case Study' : 'Studi Kasus'}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-akv-light px-3 py-1 text-xs font-extrabold text-akv-royal">
                  <Icon name="folder" size={12} />
                  {item.folder || item.category}
                </span>
                {item.year && (
                  <span className="rounded-full bg-akv-pale px-3 py-1 text-xs font-extrabold tabular-nums text-akv-navy/75">
                    {item.year}
                  </span>
                )}
                {badge && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-akv-navy/10 bg-white px-3 py-1 text-xs font-bold text-akv-navy/75">
                    <Icon name={badge.icon} size={12} className="text-akv-blue" />
                    {badge.label}
                  </span>
                )}
              </div>

              <h1
                data-testid="case-study-title"
                className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-akv-navy sm:text-4xl"
              >
                {item.title}
              </h1>

              {item.description && (
                <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-akv-navy/75 sm:text-base">
                  {item.description}
                </p>
              )}

              {/* Project Specs Bar */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-akv-pale p-3.5">
                  <p className="text-[11px] font-bold text-akv-navy/55">
                    {isEn ? 'Client / Context' : 'Klien / Konteks'}
                  </p>
                  <p className="mt-1 text-xs font-extrabold text-akv-navy sm:text-sm">
                    {item.client || (isEn ? 'AKV Client Project' : 'Proyek Klien AKV')}
                  </p>
                </div>
                <div className="rounded-xl bg-akv-pale p-3.5">
                  <p className="text-[11px] font-bold text-akv-navy/55">
                    {isEn ? 'Category' : 'Kategori'}
                  </p>
                  <p className="mt-1 text-xs font-extrabold text-akv-royal sm:text-sm">
                    {item.category}
                  </p>
                </div>
                <div className="rounded-xl bg-akv-pale p-3.5">
                  <p className="text-[11px] font-bold text-akv-navy/55">
                    {isEn ? 'Turnaround' : 'Estimasi Pengerjaan'}
                  </p>
                  <p className="mt-1 text-xs font-extrabold text-akv-navy sm:text-sm">
                    {item.duration || (isEn ? '1-3 business days' : '1-3 hari kerja')}
                  </p>
                </div>
                <div className="rounded-xl bg-akv-pale p-3.5">
                  <p className="text-[11px] font-bold text-akv-navy/55">
                    {isEn ? 'Year' : 'Tahun'}
                  </p>
                  <p className="mt-1 text-xs font-extrabold tabular-nums text-akv-navy sm:text-sm">
                    {item.year || '2026'}
                  </p>
                </div>
              </div>

              {/* Media / Video Proof Stage */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-akv-navy/10 bg-akv-navy/5">
                {proof?.videoUrl ? (
                  <div className="bg-akv-navy">
                    <video
                      src={proof.videoUrl}
                      poster={item.image || undefined}
                      controls
                      playsInline
                      preload="metadata"
                      data-testid="case-study-video-player"
                      className="aspect-[16/9] w-full object-contain"
                    />
                  </div>
                ) : embedActive && proof?.embedUrl ? (
                  <div className="aspect-[16/9] w-full bg-akv-navy">
                    <iframe
                      src={proof.embedUrl}
                      title={item.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                ) : item.image ? (
                  <div className="relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      width="1200"
                      height="900"
                      className="aspect-[16/10] w-full bg-akv-pale object-cover"
                    />
                    {proof?.embedUrl && (
                      <button
                        type="button"
                        onClick={() => setEmbedActive(true)}
                        className="absolute inset-0 flex items-center justify-center bg-akv-navy/25 transition-colors hover:bg-akv-navy/40"
                        aria-label={
                          item.mediaType === 'video'
                            ? t(locale, 'portfolio.modalPlayVideo')
                            : t(locale, 'portfolio.modalPreviewDoc')
                        }
                      >
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-6 py-3 text-xs font-extrabold text-akv-navy shadow-panel sm:text-sm">
                          <Icon name={item.mediaType === 'video' ? 'play' : 'file'} size={17} className="text-akv-blue" />
                          {item.mediaType === 'video'
                            ? t(locale, 'portfolio.modalPlayVideo')
                            : t(locale, 'portfolio.modalPreviewDoc')}
                        </span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className={`aspect-[16/10] w-full bg-gradient-to-br ${item.tone}`} />
                )}
              </div>

              {proof?.openUrl && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-akv-navy/65">
                    {proof.provider === 'video-file'
                      ? isEn
                        ? 'Direct video preview streamed from AKV CDN.'
                        : 'Pratinjau video diputar langsung dari CDN AKV.'
                      : isEn
                        ? `Official proof preview via ${proof.label}.`
                        : `Bukti karya resmi tersedia lewat ${proof.label}.`}
                  </span>
                  <a
                    href={proof.openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-extrabold text-akv-blue hover:underline"
                  >
                    <Icon name="externalLink" size={13} />
                    {proof.label === 'Live Preview'
                      ? t(locale, 'portfolio.modalOpenExternal')
                      : `${t(locale, 'portfolio.modalOpenOn')} ${proof.label}`}
                  </a>
                </div>
              )}

              {!proof && item.mediaType === 'video' && (
                <p className="mt-3 rounded-xl bg-akv-pale px-4 py-2.5 text-xs font-semibold text-akv-navy/70">
                  {isEn
                    ? 'Full motion preview file is shared privately via WhatsApp upon request to protect client event assets.'
                    : 'File pratinjau video penuh tersedia lewat WhatsApp atas permintaan untuk menjaga privasi aset acara klien.'}
                </p>
              )}
            </section>

            {/* Case Study: Masalah -> Solusi -> Hasil */}
            {item.hasCaseStudy && (
              <section
                data-testid="case-study-narrative"
                className="mt-6 rounded-feature border border-akv-navy/10 bg-white p-6 shadow-card sm:p-8"
              >
                <p className="eyebrow">
                  {isEn ? 'Production Breakdown' : 'Bedah Proses Pengerjaan'}
                </p>
                <h2 className="mt-3 text-xl font-extrabold text-akv-navy sm:text-2xl">
                  {isEn ? 'Challenge, Execution & Final Output' : 'Masalah, Solusi & Hasil Final'}
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-akv-navy/10 bg-akv-pale/60 p-5">
                    <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-akv-navy">
                      01 · {isEn ? 'Challenge' : 'Masalah'}
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-akv-navy/80">
                      {item.problem || '-'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-akv-blue/20 bg-akv-pale p-5">
                    <span className="inline-flex rounded-full bg-akv-light px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-akv-royal">
                      02 · {isEn ? 'Solution' : 'Solusi AKV'}
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-akv-navy/85">
                      {item.solution || '-'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-akv-blue/30 bg-akv-light/55 p-5">
                    <span className="inline-flex rounded-full bg-akv-blue px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-white">
                      03 · {isEn ? 'Outcome' : 'Hasil Final'}
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-akv-navy">
                      {item.result || '-'}
                    </p>
                  </div>
                </div>

                {Array.isArray(item.deliverables) && item.deliverables.length > 0 && (
                  <div className="mt-6 border-t border-akv-navy/10 pt-5">
                    <h3 className="text-sm font-extrabold text-akv-navy">
                      {isEn ? 'Delivered Outputs' : 'Output & File yang Diserahkan'}
                    </h3>
                    <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {item.deliverables.map((deliv) => (
                        <li
                          key={deliv}
                          className="flex items-start gap-2.5 rounded-xl bg-akv-pale px-3.5 py-2.5 text-xs font-bold text-akv-navy sm:text-sm"
                        >
                          <Icon name="check" size={15} strokeWidth={2.6} className="mt-0.5 shrink-0 text-akv-blue" />
                          <span>{deliv}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {/* Direct Conversion CTA */}
            <section className="mt-6 rounded-feature bg-akv-navy p-6 text-white shadow-panel sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-akv-sky">
                    {isEn ? 'Need Similar Output?' : 'Butuh Hasil Serupa?'}
                  </p>
                  <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
                    {isEn
                      ? 'Send your brief and get a direct quote on WhatsApp'
                      : 'Kirim brief acaramu dan cek estimasi langsung via WhatsApp'}
                  </h2>
                  <p className="mt-1.5 max-w-[56ch] text-xs leading-relaxed text-white/75 sm:text-sm">
                    {isEn
                      ? 'Mention this project as your visual reference so our team can align style, timeline, and deliverables faster.'
                      : 'Sebutkan proyek ini sebagai referensi visual agar tim AKV langsung memahami gaya, jadwal, dan kebutuhan acaramu.'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2.5">
                  <a
                    href={waLink(
                      `${waMsgPrefix} "${item.title}" (${item.category}). ${
                        isEn ? 'Can you share details and an estimate?' : 'Boleh info detail dan estimasinya?'
                      }`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary !py-3 !text-sm"
                  >
                    <Icon name="whatsapp" size={16} />
                    {isEn ? 'Order Similar Project' : 'Pesan Proyek Serupa'}
                  </a>
                  {isBumperWork ? (
                    <Link
                      to={`/order-bumper?ref=${encodeURIComponent(item.title)}${isEn ? '&locale=en' : ''}`}
                      className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white hover:text-akv-navy"
                    >
                      <Icon name="film" size={16} />
                      {isEn ? 'Bumper Form' : 'Form Order Bumper'}
                    </Link>
                  ) : (
                    <Link
                      to={`/${qSuffix}#paket`}
                      className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white hover:text-akv-navy"
                    >
                      {isEn ? 'View Packages' : 'Lihat Paket Harga'}
                    </Link>
                  )}
                </div>
              </div>
            </section>

            {/* Related Works */}
            {relatedItems.length > 0 && (
              <section className="mt-10">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold text-akv-navy sm:text-xl">
                    {isEn ? 'More Works from AKV' : 'Karya Lainnya dari AKV'}
                  </h2>
                  <Link
                    to={`/portofolio${qSuffix}`}
                    className="text-xs font-extrabold text-akv-blue hover:underline sm:text-sm"
                  >
                    {isEn ? 'View all works ->' : 'Lihat semua karya ->'}
                  </Link>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {relatedItems.map((rel) => (
                    <Link
                      key={rel.slug}
                      to={`/portofolio/${encodeURIComponent(rel.slug)}${qSuffix}`}
                      className="group overflow-hidden rounded-2xl border border-akv-navy/10 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-akv-blue/45 hover:shadow-card"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-akv-pale">
                        {rel.image ? (
                          <img
                            src={rel.image}
                            alt={rel.title}
                            loading="lazy"
                            width="600"
                            height="450"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className={`h-full w-full bg-gradient-to-br ${rel.tone}`} />
                        )}
                        {rel.hasCaseStudy && (
                          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-akv-blue px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                            {isEn ? 'Case Study' : 'Studi Kasus'}
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="text-[11px] font-bold text-akv-blue">{rel.folder || rel.category}</p>
                        <h3 className="mt-1 line-clamp-2 text-sm font-extrabold text-akv-navy group-hover:text-akv-blue">
                          {rel.title}
                        </h3>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
