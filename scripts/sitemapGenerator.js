import fs from 'fs'
import path from 'path'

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
 * Sitemap Index (sitemap.xml) mengikuti arsitektur zakariamp.my.id & zekktech.biz.id:
 * memisahkan peta halaman utama (hreflang) dan peta gambar (Google Image Indexing).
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
 * Sitemap halaman kanonik (tanpa #fragment) dengan dukungan hreflang en-US, x-default.
 */
export function generateMainSitemap(baseUrl = 'https://akv.zakariamp.id') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const lastmod = getLastModISO()

  const alternates = `    <xhtml:link rel="alternate" hreflang="id-ID" href="${xmlEscape(`${cleanBase}/`)}"/>
    <xhtml:link rel="alternate" hreflang="en-US" href="${xmlEscape(`${cleanBase}/?locale=en`)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(`${cleanBase}/`)}"/>`

  const urls = [
    { loc: `${cleanBase}/`, priority: '1.0', changefreq: 'weekly', withAlternates: true },
    { loc: `${cleanBase}/?locale=en`, priority: '0.9', changefreq: 'weekly', withAlternates: true },
    { loc: `${cleanBase}/syarat-ketentuan`, priority: '0.5', changefreq: 'monthly', withAlternates: false },
    { loc: `${cleanBase}/privasi`, priority: '0.5', changefreq: 'monthly', withAlternates: false },
  ]

  const entries = urls
    .map(
      (page) => `  <url>
    <loc>${xmlEscape(page.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>${page.withAlternates ? `\n${alternates}` : ''}
  </url>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>`
}

/**
 * Sitemap Gambar (Google Image Indexing) untuk seluruh aset resmi brand AKV & maskot Pegi.
 */
export function generateImagesSitemap(baseUrl = 'https://akv.zakariamp.id') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const lastmod = getLastModISO()

  const images = [
    {
      loc: `${cleanBase}/assets/og-akv.webp`,
      title: 'AKV - Arah Karya Visual | Jasa Desain Grafis, Branding & Website',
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
      caption: 'Pegi mengajak kolaborasi proyek desain, CV, portofolio, website, dan animasi AI di AKV',
    },
    {
      loc: `${cleanBase}/assets/pegi-point.webp`,
      title: 'Pegi Menunjuk - Maskot AKV',
      caption: 'Ilustrasi resmi Pegi maskot AKV (Arah Karya Visual)',
    },
    {
      loc: `${cleanBase}/assets/portfolio/bumper-pt-smelting.webp`,
      title: 'Portofolio Bumper Korporat PT Smelting & Kussan - AKV',
      caption: 'Holding screen dan bumper panggung acara resmi hasil pengerjaan Arah Karya Visual (AKV)',
    },
    {
      loc: `${cleanBase}/assets/portfolio/bumper-biosync-udayana.webp`,
      title: 'Portofolio Bumper Seminar Nasional BIOSYNC 2026 Udayana - AKV',
      caption: 'Motion dan key visual acara seminar nasional Universitas Udayana oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/animasi-ai-kerajaan-gigi.webp`,
      title: 'Portofolio Animasi Edukasi AI Kerajaan Gigi - AKV',
      caption: 'Produksi film animasi cerita edukasi anak berbasis AI berdurasi 4 menit oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/video-reel-skincare.webp`,
      title: 'Portofolio Video Reel Promosi Produk 9:16 - AKV',
      caption: 'Editing video reels iklan skincare vertikal dengan motion typography oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/peta-3d-botani.webp`,
      title: 'Portofolio Peta 3D Isometrik Kawasan Wisata - AKV',
      caption: 'Ilustrasi peta 3D isometrik Taman Botani Sukorambi hasil pengerjaan AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/poster-infografis-edukasi.webp`,
      title: 'Portofolio Infografis Riset & Poster Kampanye - AKV',
      caption: 'Desain infografis ilmiah dan poster edukasi publik dengan tata letak jelas oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/desain-kemasan-dieline.webp`,
      title: 'Portofolio Desain Kemasan & Dieline Produk FMCG - AKV',
      caption: 'Layout kemasan cetak siap produksi lengkap dengan dieline dan informasi produk oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/uiux-dashboard-kasir.webp`,
      title: 'Portofolio UI/UX Sistem Kasir POS & Dashboard - AKV',
      caption: 'Desain antarmuka sistem kasir multi-role dan dashboard pemilik usaha F&B oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/dokumen-laporan-csr.webp`,
      title: 'Portofolio Cover & Proposal CSR Korporat - AKV',
      caption: 'Desain sampul dan penyusunan tata letak dokumen proposal kerja sama CSR perusahaan oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/dokumen-jurnal-akademik.webp`,
      title: 'Portofolio Tata Letak Artikel Riset IMRAD & Laporan - AKV',
      caption: 'Penyusunan dokumen riset terstruktur format IMRAD dan laporan teknis oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/presentasi-slide-deck.webp`,
      title: 'Portofolio Slide Deck Presentasi 16:9 - AKV',
      caption: 'Desain slide presentasi kelembagaan dan studi budaya yang rapi oleh AKV',
    },
    {
      loc: `${cleanBase}/assets/portfolio/cv-ats-kreatif.webp`,
      title: 'Portofolio Paket Desain CV ATS-Friendly & Kreatif - AKV',
      caption: 'Jasa pembuatan CV ATS lolos sistem HRD dan CV kreatif dua kolom oleh AKV',
    },
  ]

  const imageXml = images
    .map(
      (img) => `    <image:image>
      <image:loc>${xmlEscape(img.loc)}</image:loc>
      <image:title>${xmlEscape(img.title)}</image:title>
      <image:caption>${xmlEscape(img.caption)}</image:caption>
    </image:image>`
    )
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
${imageXml}
  </url>
</urlset>`
}

/** Alias kompatibilitas untuk sitemap utama (sitemap index). */
export const generateSitemap = generateSitemapIndex

/**
 * Generator robots.txt mengikuti pola zakariamp.my.id.
 */
export function generateRobotsTxt(baseUrl = 'https://akv.zakariamp.id', adminRoute = '/admin-akv') {
  const cleanBase = (baseUrl || 'https://akv.zakariamp.id').replace(/\/$/, '')
  const cleanAdmin = (adminRoute || '/admin-akv').replace(/\/$/, '')

  return `User-Agent: *
Allow: /
Disallow: ${cleanAdmin}
Disallow: ${cleanAdmin}/
Disallow: /admin
Disallow: /admin/
Disallow: /login
Disallow: /api/
Disallow: /private/

User-Agent: Googlebot
User-Agent: Googlebot-Image
User-Agent: Bingbot
User-Agent: Slurp
User-Agent: DuckDuckBot
User-Agent: Baiduspider
User-Agent: YandexBot
User-Agent: Applebot
User-Agent: Bravebot
Allow: /
Disallow: ${cleanAdmin}
Disallow: ${cleanAdmin}/
Disallow: /admin
Disallow: /admin/
Disallow: /login
Disallow: /api/
Disallow: /private/

Host: ${cleanBase}
Sitemap: ${cleanBase}/sitemap.xml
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
}
