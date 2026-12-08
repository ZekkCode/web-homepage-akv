import fs from 'fs'
import path from 'path'
import { contact, portfolioItems, pricingPackages } from '../src/data/site.js'
import { SERVICE_PAGES } from '../src/data/servicePages.js'
import { defaultArticles } from '../src/data/articles.js'
import { FLAGSHIP_CASE_STUDIES, getPortfolioSlug } from '../src/data/caseStudies.js'

export function getLastModISO() {
  return new Date().toISOString()
}

export function getTodayDate() {
  return new Date().toISOString().split('T')[0]
}

function xmlEscape(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Sitemap Index (sitemap.xml):
 * memisahkan peta halaman utama (hreflang resiprokal) dan peta gambar (Google Image Indexing).
 */
export function generateSitemapIndex(baseUrl = 'https://akv.zakariamp.id') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const lastmod = getLastModISO()

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${xmlEscape(`${cleanBase}/sitemap-main.xml`)}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${xmlEscape(`${cleanBase}/sitemap-images.xml`)}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>
</sitemapindex>`
}

/**
 * Sitemap halaman kanonik (tanpa #fragment) dengan hreflang resiprokal id-ID / en-US / x-default
 * di seluruh halaman publik termasuk 6 halaman layanan komersial (/layanan/:slug).
 */
export function generateMainSitemap(baseUrl = 'https://akv.zakariamp.id') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const lastmod = getLastModISO()

  const pages = [
    { path: '/', priorityId: '1.0', priorityEn: '0.9', changefreq: 'weekly' },
    { path: '/portofolio', priorityId: '0.9', priorityEn: '0.8', changefreq: 'weekly' },
    ...portfolioItems
      .filter((it) => Boolean(FLAGSHIP_CASE_STUDIES[it.id]))
      .map((it) => ({
        path: `/portofolio/${getPortfolioSlug(it)}`,
        priorityId: '0.8',
        priorityEn: '0.7',
        changefreq: 'monthly',
      })),
    ...SERVICE_PAGES.map((svc) => ({
      path: `/layanan/${svc.slug}`,
      priorityId: '0.9',
      priorityEn: '0.8',
      changefreq: 'weekly',
    })),
    { path: '/panduan', priorityId: '0.8', priorityEn: '0.7', changefreq: 'weekly' },
    ...defaultArticles
      .filter((a) => a.published !== false)
      .map((art) => ({
        path: `/panduan/${art.slug}`,
        priorityId: '0.8',
        priorityEn: '0.7',
        changefreq: 'monthly',
      })),
    { path: '/order', priorityId: '0.9', priorityEn: '0.8', changefreq: 'monthly' },
    { path: '/order-bumper', priorityId: '0.8', priorityEn: '0.7', changefreq: 'monthly' },
    { path: '/lacak-order', priorityId: '0.7', priorityEn: '0.6', changefreq: 'monthly' },
    { path: '/syarat-ketentuan', priorityId: '0.5', priorityEn: '0.4', changefreq: 'monthly' },
    { path: '/privasi', priorityId: '0.5', priorityEn: '0.4', changefreq: 'monthly' },
  ]

  const entries = pages
    .flatMap((page) => {
      const idUrl = page.path === '/' ? `${cleanBase}/` : `${cleanBase}${page.path}`
      const enUrl = page.path === '/' ? `${cleanBase}/?locale=en` : `${cleanBase}${page.path}?locale=en`
      const alts = `    <xhtml:link rel="alternate" hreflang="id-ID" href="${xmlEscape(idUrl)}"/>
    <xhtml:link rel="alternate" hreflang="en-US" href="${xmlEscape(enUrl)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(idUrl)}"/>`

      return [
        `  <url>
    <loc>${xmlEscape(idUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priorityId}</priority>
${alts}
  </url>`,
        `  <url>
    <loc>${xmlEscape(enUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priorityEn}</priority>
${alts}
  </url>`,
      ]
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>`
}

function renderImagesXml(images) {
  return images
    .map(
      (img) => `    <image:image>
      <image:loc>${xmlEscape(img.loc)}</image:loc>
      <image:title>${xmlEscape(img.title)}</image:title>
      <image:caption>${xmlEscape(img.caption)}</image:caption>
    </image:image>`
    )
    .join('\n')
}

/**
 * Sitemap Gambar (Google Image Indexing) dipetakan akurat per halaman:
 * - `/` memuat aset brand, maskot Pegi, poster promo, dan 12 portofolio pilihan
 * - `/portofolio` memuat seluruh 33 karya portofolio AKV
 * - `/layanan/:slug` memuat gambar karya spesifik masing-masing layanan
 */
export function generateImagesSitemap(baseUrl = 'https://akv.zakariamp.id') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const lastmod = getLastModISO()

  const validPortfolio = portfolioItems
    .filter((item) => item.image && item.image.startsWith('/assets/portfolio/'))
    .map((item) => ({
      folder: item.folder,
      loc: `${cleanBase}${item.image}`,
      title: `Portofolio ${item.title} - AKV`,
      caption: `${item.description || item.category} (Arah Karya Visual)`,
    }))

  const homeImages = [
    {
      loc: `${cleanBase}/assets/og-akv.webp`,
      title: 'AKV - Arah Karya Visual | Jasa Desain Grafis, Bumper Video & Website',
      caption: 'Banner resmi AKV (Arah Karya Visual) oleh Zakaria Mujur Prasetyo dan Lia Nur Khasanah. Arahkan Konten, Urus Visual.',
    },
    {
      loc: `${cleanBase}/assets/logo-akv.webp`,
      title: 'Logo Resmi AKV - Arah Karya Visual',
      caption: 'Logo resmi dan identitas visual studio kreatif AKV (Arah Karya Visual)',
    },
    {
      loc: `${cleanBase}/assets/pegi-present.webp`,
      title: 'Pegi - Maskot Resmi AKV Presentasi Layanan',
      caption: 'Pegi, maskot pena digital berkacamata Arah Karya Visual',
    },
    {
      loc: `${cleanBase}/assets/pegi-wave.webp`,
      title: 'Pegi Melambai - Studio Kreatif AKV',
      caption: 'Maskot Pegi menyambut pengunjung di situs resmi AKV (Arah Karya Visual)',
    },
    {
      loc: `${cleanBase}/assets/pegi-tablet.webp`,
      title: 'Pegi Tablet Digital - Desain & Branding AKV',
      caption: 'Pegi memegang tablet digital untuk layanan desain grafis, branding, dan website AKV',
    },
    {
      loc: `${cleanBase}/assets/pegi-megaphone.webp`,
      title: 'Pegi Megafon - Mulai Proyek Kreatif Bersama AKV',
      caption: 'Pegi mengajak kolaborasi proyek desain, bumper video, CV, portofolio, dan website di AKV',
    },
    {
      loc: `${cleanBase}/assets/promo-bumper.webp`,
      title: 'Promo Jasa Desain Bumper Acara Mulai 30K - AKV',
      caption: 'Promo bumper acara 16:9 LED panggung, seminar kampus, dan acara korporat dari AKV',
    },
    {
      loc: `${cleanBase}/assets/promo-video.webp`,
      title: 'Promo Jasa Editing Video & Reels Mulai 30K - AKV',
      caption: 'Promo editing video Reels, TikTok, dan profil brand dari AKV (Arah Karya Visual)',
    },
    ...validPortfolio.slice(0, 12),
  ]

  const serviceUrlBlocks = SERVICE_PAGES.map((svc) => {
    const imgs = validPortfolio.filter((img) => svc.portfolioFolders.includes(img.folder)).slice(0, 6)
    if (imgs.length === 0) return ''
    return `  <url>
    <loc>${xmlEscape(`${cleanBase}/layanan/${svc.slug}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
${renderImagesXml(imgs)}
  </url>`
  })
    .filter(Boolean)
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${xmlEscape(`${cleanBase}/`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${renderImagesXml(homeImages)}
  </url>
  <url>
    <loc>${xmlEscape(`${cleanBase}/portofolio`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
${renderImagesXml(validPortfolio)}
  </url>
${serviceUrlBlocks}
</urlset>`
}

/** Alias kompatibilitas untuk sitemap utama (sitemap index). */
export const generateSitemap = generateSitemapIndex

/**
 * Generator robots.txt sesuai standar Google Search (tanpa direktif non-standar Host:).
 */
export function generateRobotsTxt(baseUrl = 'https://akv.zakariamp.id', adminRoute = '/admin-akv') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const cleanAdmin = (adminRoute || '/admin-akv').replace(/\/$/, '')

  return `User-agent: *
Allow: /
Disallow: ${cleanAdmin}
Disallow: ${cleanAdmin}/
Disallow: /admin
Disallow: /admin/
Disallow: /login
Disallow: /api/
Disallow: /invoice/
Disallow: /private/

Sitemap: ${cleanBase}/sitemap.xml
`
}

/**
 * Generator llms.txt untuk optimasi AI Search (GEO/AEO: ChatGPT Search, Perplexity, Gemini, Claude).
 */
export function generateLlmsTxt(baseUrl = 'https://akv.zakariamp.id') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const serviceLines = SERVICE_PAGES.map(
    (s) => `- [${s.id.h1}](${cleanBase}/layanan/${s.slug}): ${s.id.lead} (${s.priceId}, ${s.durationId})`
  ).join('\n')
  const guideLines = defaultArticles
    .filter((a) => a.published !== false)
    .map((a) => `- [${a.title_id}](${cleanBase}/panduan/${a.slug}): ${a.excerpt_id}`)
    .join('\n')
  const caseStudyLines = portfolioItems
    .filter((it) => Boolean(FLAGSHIP_CASE_STUDIES[it.id]))
    .map((it) => {
      const cs = FLAGSHIP_CASE_STUDIES[it.id]
      return `- [${it.title}](${cleanBase}/portofolio/${getPortfolioSlug(it)}): ${cs.result_id}`
    })
    .join('\n')
  const pkgLines = pricingPackages
    .map((p) => `- ${p.name} (${p.price} / ${p.unit}): ${p.desc}`)
    .join('\n')

  return `# AKV - Arah Karya Visual

> Studio jasa kreatif Indonesia sejak 2023 di Mojokerto, Jawa Timur dengan 1.000+ proyek selesai untuk klien korporat, kampus, dan UMKM. Didirikan oleh Zakaria Mujur Prasetyo (Owner & Visual Designer) dan Lia Nur Khasanah (Co-Founder & Creative Director). Slogan: "Arahkan Konten, Urus Visual."

## Halaman Utama
- [Beranda AKV](${cleanBase}/): Ringkasan layanan kreatif, paket harga, 12 portofolio pilihan, proses kerja, dan FAQ.
- [Katalog ${portfolioItems.length}+ Portofolio AKV (2024-2026)](${cleanBase}/portofolio): Arsip lengkap karya desain, bumper acara, animasi AI, logo, poster, peta 3D, UI/UX, dokumen CSR, buku riset, dan CV ATS.
- [Pusat Panduan & Artikel AKV](${cleanBase}/panduan): Kumpulan checklist teknis dan panduan produksi bumper acara, CV ATS, file cetak CMYK, Reels 9:16, logo vektor, dan persiapan website.
- [Form Order Semua Layanan AKV](${cleanBase}/order): Formulir brief terpadu untuk 6 layanan AKV (Bumper Acara, Video Reels, Desain Grafis, Logo Branding, CV ATS & Dokumen, Website & UI/UX) dengan kode lacak otomatis.
- [Form Order Desain Bumper Acara](${cleanBase}/order-bumper): Formulir brief khusus bumper LED 16:9 & Reels 9:16 mulai Rp 30rb dengan kode lacak otomatis.
- [Lacak Status Order Bumper](${cleanBase}/lacak-order): Pantau progres 6 tahap produksi bumper memakai kode order AKV.
- [Syarat & Ketentuan Order](${cleanBase}/syarat-ketentuan) · [Kebijakan Privasi](${cleanBase}/privasi)

## Layanan Komersial AKV
${serviceLines}

## Studi Kasus Portofolio Pilihan AKV
${caseStudyLines}

## Panduan & Artikel Pilihan AKV
${guideLines}

## Paket Harga Transparan
${pkgLines}

## Kontak Resmi
- Website: ${cleanBase}/
- WhatsApp: +62 ${String(contact.whatsapp || '0881081772005').replace(/^0/, '')}
- Email: ${contact.email}
- Instagram: ${contact.instagram}
- TikTok: ${contact.tiktok}
- Lokasi: Mojokerto, Jawa Timur, Indonesia (melayani seluruh Indonesia secara online)
`
}

export function writeStaticSitemaps(targetDir, baseUrl = 'https://akv.zakariamp.id', adminRoute = '/admin-akv') {
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true })
  }

  const effectiveUrl = baseUrl && baseUrl !== 'http://localhost:5173' ? baseUrl : 'https://akv.zakariamp.id'
  fs.writeFileSync(path.join(targetDir, 'sitemap.xml'), generateSitemapIndex(effectiveUrl), 'utf8')
  fs.writeFileSync(path.join(targetDir, 'sitemap-main.xml'), generateMainSitemap(effectiveUrl), 'utf8')
  fs.writeFileSync(path.join(targetDir, 'sitemap-images.xml'), generateImagesSitemap(effectiveUrl), 'utf8')
  fs.writeFileSync(path.join(targetDir, 'robots.txt'), generateRobotsTxt(effectiveUrl, adminRoute), 'utf8')
  fs.writeFileSync(path.join(targetDir, 'llms.txt'), generateLlmsTxt(effectiveUrl), 'utf8')
}
