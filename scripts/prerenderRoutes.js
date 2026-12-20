import fs from 'node:fs'
import path from 'node:path'
import {
  services,
  pricingPackages,
  portfolioFolders,
  portfolioItems,
  faqs,
} from '../src/data/site.js'
import { SERVICE_PAGES } from '../src/data/servicePages.js'
import { defaultArticles } from '../src/data/articles.js'
import { FLAGSHIP_CASE_STUDIES, getPortfolioSlug } from '../src/data/caseStudies.js'
import { ORDER_SERVICES } from '../src/data/orderServices.js'

function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function replaceMetaBlock(html, { title, description, canonical, alternates, robots, ogImage, ogImageAlt, jsonLd }) {
  let out = html

  if (title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(title)}</title>`)
    out = out.replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${escHtml(title)}$2`)
    out = out.replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i, `$1${escHtml(title)}$2`)
  }

  if (description) {
    out = out.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${escHtml(description)}$2`)
    out = out.replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${escHtml(description)}$2`)
    out = out.replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i, `$1${escHtml(description)}$2`)
  }

  if (robots) {
    out = out.replace(/(<meta\s+name="robots"\s+content=")[^"]*(")/i, `$1${escHtml(robots)}$2`)
    out = out.replace(/(<meta\s+name="googlebot"\s+content=")[^"]*(")/i, `$1${escHtml(robots)}$2`)
  }

  const isNoIndex = /\bnoindex\b/i.test(robots || '')
  if (isNoIndex) {
    out = out.replace(/^\s*<link\s+rel="canonical"[^>]*>\r?\n?/gim, '')
    out = out.replace(/^\s*<link\s+rel="alternate"\s+hreflang=[^>]*>\r?\n?/gim, '')
  } else {
    if (canonical) {
      out = out.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${escHtml(canonical)}$2`)
      out = out.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${escHtml(canonical)}$2`)
      out = out.replace(/(<meta\s+name="twitter:url"\s+content=")[^"]*(")/i, `$1${escHtml(canonical)}$2`)
    }
    if (alternates?.id && alternates?.en) {
      out = out.replace(
        /(<link\s+rel="alternate"\s+hreflang="id-ID"\s+href=")[^"]*(")/i,
        `$1${escHtml(alternates.id)}$2`
      )
      out = out.replace(
        /(<link\s+rel="alternate"\s+hreflang="en-US"\s+href=")[^"]*(")/i,
        `$1${escHtml(alternates.en)}$2`
      )
      out = out.replace(
        /(<link\s+rel="alternate"\s+hreflang="x-default"\s+href=")[^"]*(")/i,
        `$1${escHtml(alternates.id)}$2`
      )
    }
  }

  if (ogImage) {
    out = out.replace(/(<meta\s+property="og:image"\s+content=")[^"]*(")/i, `$1${escHtml(ogImage)}$2`)
    out = out.replace(/(<meta\s+property="og:image:secure_url"\s+content=")[^"]*(")/i, `$1${escHtml(ogImage)}$2`)
    out = out.replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/i, `$1${escHtml(ogImage)}$2`)
  }
  if (ogImageAlt) {
    out = out.replace(/(<meta\s+property="og:image:alt"\s+content=")[^"]*(")/i, `$1${escHtml(ogImageAlt)}$2`)
    out = out.replace(/(<meta\s+name="twitter:image:alt"\s+content=")[^"]*(")/i, `$1${escHtml(ogImageAlt)}$2`)
  }

  if (jsonLd) {
    const serialized = JSON.stringify(jsonLd).replace(/</g, '\\u003c')
    out = out.replace(
      /<script\s+id="structured-data"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script id="structured-data" type="application/ld+json">${serialized}</script>`
    )
  } else if (isNoIndex) {
    out = out.replace(
      /<script\s+id="structured-data"\s+type="application\/ld\+json">[\s\S]*?<\/script>\r?\n?/i,
      ''
    )
  }

  return out
}

function injectRootContent(html, innerHtml) {
  return html.replace(/<div\s+id="root">\s*<\/div>/i, `<div id="root">${innerHtml}</div>`)
}

function buildHomeShell() {
  const serviceLinks = SERVICE_PAGES.map(
    (svc) =>
      `<li><h3><a href="/layanan/${escHtml(svc.slug)}">${escHtml(svc.id.h1)}</a></h3><p>${escHtml(svc.id.lead)} (${escHtml(svc.priceId)}, ${escHtml(svc.durationId)})</p></li>`
  ).join('')
  const packageList = pricingPackages
    .map((p) => `<li><h3>${escHtml(p.name)} - ${escHtml(p.price)}</h3><p>${escHtml(p.desc)}</p></li>`)
    .join('')
  const featuredPortfolio = portfolioItems
    .slice(0, 12)
    .map(
      (it) =>
        `<li><h3>${escHtml(it.title)}</h3><p>${escHtml(it.category)} (${escHtml(it.year)}) - ${escHtml(it.description)}</p></li>`
    )
    .join('')
  const faqList = faqs
    .map((f) => `<div><h3>${escHtml(f.question)}</h3><p>${escHtml(f.answer)}</p></div>`)
    .join('')

  return `<header style="border-bottom:1px solid #DCEBFF;background:#fff;padding:12px 20px">
  <nav style="max-width:1160px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px">
    <a href="/"><img src="/assets/logo-akv-sm.webp" alt="Logo AKV, Arah Karya Visual" width="120" height="71" style="height:36px;width:auto" /></a>
    <div style="display:flex;flex-wrap:wrap;gap:16px;font-size:14px;font-weight:600">
      <a href="/layanan/jasa-desain-bumper-acara" style="color:#0D1B3D;text-decoration:none">Bumper Acara</a>
      <a href="/layanan/jasa-desain-grafis-poster" style="color:#0D1B3D;text-decoration:none">Desain Grafis</a>
      <a href="/layanan/jasa-website-ui-ux" style="color:#0D1B3D;text-decoration:none">Website &amp; UI/UX</a>
      <a href="/portofolio" style="color:#0D1B3D;text-decoration:none">Portofolio</a>
      <a href="/panduan" style="color:#0D1B3D;text-decoration:none">Panduan</a>
      <a href="/order-bumper" style="color:#0B5CFF;text-decoration:none">Form Order Bumper</a>
      <a href="/lacak-order" style="color:#0D1B3D;text-decoration:none">Lacak Order</a>
    </div>
  </nav>
</header>
<main style="background:linear-gradient(180deg,#FFFFFF 0%,#F4F8FF 62%,#DCEBFF 100%);color:#0D1B3D;font-family:'Plus Jakarta Sans',system-ui,sans-serif">
  <section style="max-width:1160px;margin:0 auto;padding:56px 20px 48px;display:grid;gap:24px;align-items:center">
    <p style="display:inline-block;width:fit-content;padding:4px 14px;border-radius:999px;background:#DCEBFF;color:#0B5CFF;font-size:12px;font-weight:700">Studio Kreatif · Est 2023</p>
    <h1 style="font-size:40px;line-height:1.08;font-weight:800;margin:0">Arahkan Konten, <span style="color:#0B5CFF">Urus Visual.</span></h1>
    <p style="max-width:520px;font-size:16px;line-height:1.6;color:#12275E;margin:0">AKV mengerjakan desain grafis, bumper acara, editing video, CV, dokumen, dan website dari brief awal sampai file siap pakai.</p>
    <img src="/assets/pegi-present-sm.webp" srcset="/assets/pegi-present-sm.webp 480w, /assets/pegi-present.webp 900w" sizes="(max-width: 640px) 225px, 235px" alt="Pegi, maskot AKV, mempresentasikan layanan AKV" width="480" height="901" fetchpriority="high" style="width:225px;height:auto" />
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      <a href="/order-bumper" style="background:#0B5CFF;color:#fff;padding:12px 24px;border-radius:999px;font-weight:700;text-decoration:none">Form Order Bumper</a>
      <a href="/portofolio" style="background:#fff;color:#0D1B3D;border:2px solid #DCEBFF;padding:12px 24px;border-radius:999px;font-weight:700;text-decoration:none">Lihat ${portfolioItems.length}+ Portofolio</a>
    </div>
  </section>
  <section style="max-width:1160px;margin:0 auto;padding:24px 20px">
    <h2>Layanan Kreatif AKV (Arah Karya Visual)</h2>
    <ul>${serviceLinks}</ul>
    <h2>Paket Harga Transparan</h2>
    <ul>${packageList}</ul>
    <h2>Portofolio Pilihan AKV</h2>
    <ul>${featuredPortfolio}</ul>
    <p><a href="/portofolio">Jelajahi seluruh ${portfolioItems.length} karya portofolio AKV</a></p>
    <h2>Pertanyaan yang Sering Ditanyakan</h2>
    ${faqList}
  </section>
</main>
<footer style="max-width:1160px;margin:0 auto;padding:24px 20px;font-size:13px;color:#12275E">
  <p>AKV - Arah Karya Visual (Mojokerto, Jawa Timur) oleh Zakaria Mujur Prasetyo &amp; Lia Nur Khasanah.</p>
  <nav><a href="/portofolio">Portofolio</a> · <a href="/panduan">Panduan &amp; Artikel</a> · <a href="/order-bumper">Order Bumper</a> · <a href="/lacak-order">Lacak Order</a> · <a href="/syarat-ketentuan">Syarat &amp; Ketentuan</a> · <a href="/privasi">Kebijakan Privasi</a></nav>
</footer>`
}

function buildCaseStudyShell(item, cs) {
  const deliverablesHtml = (cs.deliverables_id || [])
    .map((d) => `<li>${escHtml(d)}</li>`)
    .join('')

  return `<main style="max-width:860px;margin:0 auto;padding:40px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda</a> / <a href="/portofolio">Portofolio</a> / <span>${escHtml(item.title)}</span></nav>
  <p style="font-size:12px;font-weight:700;color:#0B5CFF">Studi Kasus · ${escHtml(item.folder || item.category)} · ${escHtml(item.year || '2026')}</p>
  <h1>${escHtml(item.title)}</h1>
  <p>${escHtml(item.description || '')}</p>
  <p><strong>Klien:</strong> ${escHtml(cs.client_id || 'Klien AKV')} · <strong>Durasi:</strong> ${escHtml(cs.duration_id || '1-3 hari kerja')}</p>
  ${item.image ? `<img src="${escHtml(item.image)}" alt="${escHtml(item.title)}" width="800" height="600" style="max-width:100%;height:auto;border-radius:16px" />` : ''}
  <section><h2>01. Masalah &amp; Tantangan</h2><p>${escHtml(cs.problem_id || '')}</p></section>
  <section><h2>02. Solusi &amp; Eksekusi AKV</h2><p>${escHtml(cs.solution_id || '')}</p></section>
  <section><h2>03. Hasil &amp; Output Final</h2><p>${escHtml(cs.result_id || '')}</p></section>
  ${deliverablesHtml ? `<section><h2>Output &amp; Deliverables</h2><ul>${deliverablesHtml}</ul></section>` : ''}
  <p><a href="/portofolio">Jelajahi Semua Portofolio AKV</a> · <a href="/order-bumper">Form Order Bumper</a></p>
</main>`
}

function buildUniversalOrderShell() {
  const list = ORDER_SERVICES.map(
    (svc) => `<li><strong>${escHtml(svc.labelId)}</strong> (${escHtml(svc.priceId)}, ${escHtml(svc.turnaroundId)})</li>`
  ).join('')
  return `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <h1>Form Order Semua Layanan Kreatif AKV</h1>
  <p>Pilih 1 dari 6 layanan AKV (Bumper Acara, Editing Video &amp; Reels, Desain Grafis, Logo &amp; Branding, CV ATS &amp; Dokumen, atau Website &amp; UI/UX), isi brief singkat, dan langsung dapatkan Kode Orderan AKV untuk lacak progres serta Invoice PDF A4.</p>
  <ul>${list}</ul>
  <p><a href="/lacak-order">Lacak Status Order</a> · <a href="/portofolio">Lihat Portofolio AKV</a> · <a href="/">Kembali ke Beranda</a></p>
</main>`
}

function buildPortfolioShell() {
  const folderSections = portfolioFolders
    .map((folder) => {
      const items = portfolioItems.filter((it) => it.folder === folder.id)
      const listHtml = items
        .map(
          (it) =>
            `<li><h3>${escHtml(it.title)}</h3><p>${escHtml(it.category)} (${escHtml(it.year)}) - ${escHtml(it.description)}</p></li>`
        )
        .join('')
      return `<section><h2>${escHtml(folder.title)} (${items.length} karya)</h2><p>${escHtml(folder.description)}</p><ul>${listHtml}</ul></section>`
    })
    .join('')

  return `<main style="max-width:1160px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <span>Portofolio</span></nav>
  <h1>Semua Karya Yang Sudah Kami Arahkan (${portfolioItems.length} Portofolio AKV 2024-2026)</h1>
  <p>Katalog lengkap karya studio kreatif AKV (Arah Karya Visual): bumper acara 16:9, animasi AI, video reels, logo organisasi, poster edukasi, peta 3D, UI/UX sistem, dokumen CSR, buku riset, dan CV ATS.</p>
  ${folderSections}
  <p><a href="/order-bumper">Pesan Desain Bumper Acara</a> · <a href="/">Kembali ke Beranda AKV</a></p>
</main>`
}

function buildServiceShell(svc) {
  const c = svc.id
  const related = portfolioItems.filter((it) => svc.portfolioFolders.includes(it.folder))
  const delivHtml = c.deliverables.map((d) => `<li>${escHtml(d)}</li>`).join('')
  const useHtml = c.useCases.map((u) => `<li>${escHtml(u)}</li>`).join('')
  const samplesHtml = related
    .slice(0, 6)
    .map((it) => `<li><h3>${escHtml(it.title)}</h3><p>${escHtml(it.description)}</p></li>`)
    .join('')
  const faqHtml = c.faqs.map((f) => `<div><h3>${escHtml(f.q)}</h3><p>${escHtml(f.a)}</p></div>`).join('')
  const otherLinks = SERVICE_PAGES.filter((s) => s.slug !== svc.slug)
    .map((s) => `<a href="/layanan/${escHtml(s.slug)}">${escHtml(s.id.navLabel)}</a>`)
    .join(' · ')

  return `<main style="max-width:960px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <a href="/#layanan">Layanan</a> / <span>${escHtml(c.navLabel)}</span></nav>
  <h1>${escHtml(c.h1)}</h1>
  <p>${escHtml(c.lead)}</p>
  <p><strong>Estimasi harga:</strong> ${escHtml(svc.priceId)} · <strong>Estimasi selesai:</strong> ${escHtml(svc.durationId)}</p>
  <h2>Yang Kamu Dapatkan</h2>
  <ul>${delivHtml}</ul>
  <h2>Cocok Untuk Kebutuhan Ini</h2>
  <ul>${useHtml}</ul>
  <h2>Contoh Hasil ${escHtml(c.navLabel)} AKV</h2>
  <ul>${samplesHtml}</ul>
  <h2>Pertanyaan Umum ${escHtml(c.navLabel)}</h2>
  ${faqHtml}
  <p><a href="${escHtml(svc.primaryRoute || '/portofolio')}">${escHtml(svc.primaryCtaId || 'Lihat Semua Portofolio')}</a> · ${otherLinks}</p>
</main>`
}

function buildOrderBumperShell() {
  return `<main style="max-width:900px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <span>Form Order Bumper</span></nav>
  <h1>Formulir Brief Order Desain Bumper Acara</h1>
  <p>Pesan jasa desain bumper acara mulai Rp 30rb untuk panggung LED 16:9, seminar kampus, gathering korporat, atau konten Reels 9:16. Kirim brief, alur adegan, link referensi, folder aset Google Drive, dan pertanyaanmu, lalu dapatkan Kode Orderan otomatis untuk melacak 6 tahap pengerjaan.</p>
  <h2>Pilihan Spesifikasi Bumper</h2>
  <ul>
    <li>Opening Bumper Acara / Event (16:9 Full HD / 4K LED Panggung)</li>
    <li>Holding Screen / Loop Standby Layar Panggung</li>
    <li>Teaser / Countdown Pembukaan Acara &amp; Bumper Transisi Sesi</li>
    <li>Reels / TikTok Vertical Bumper 9:16</li>
  </ul>
  <p><a href="/lacak-order">Sudah punya kode order? Lacak Progres di sini</a> · <a href="/layanan/jasa-desain-bumper-acara">Detail Layanan Bumper Acara</a></p>
</main>`
}

function buildTrackOrderShell() {
  return `<main style="max-width:900px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <span>Lacak Order</span></nav>
  <h1>Cek Progres Order Desain Bumper AKV</h1>
  <p>Masukkan kode orderan AKV (contoh: AKV-DES01-4829) untuk memantau status 6 tahap produksi bumper acara, estimasi selesai, catatan tim, dan jawaban atas pertanyaan brief kamu.</p>
  <ol>
    <li>Brief Diterima</li>
    <li>Konfirmasi DP &amp; Slot</li>
    <li>Konsep &amp; Storyboard</li>
    <li>Produksi Motion &amp; Audio</li>
    <li>Pratinjau &amp; Revisi</li>
    <li>Final Render &amp; Serah Terima</li>
  </ol>
  <p><a href="/order-bumper">Belum punya kode? Isi Form Order Bumper</a> · <a href="/">Kembali ke Beranda AKV</a></p>
</main>`
}

function buildTermsShell() {
  return `<main style="max-width:900px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <span>Syarat &amp; Ketentuan Order</span></nav>
  <h1>Syarat &amp; Ketentuan Order AKV (Arah Karya Visual)</h1>
  <p>Aturan kerja sama antara klien dan tim AKV mengenai kesepakatan brief, pembayaran DP 50% dan pelunasan, kuota revisi (2x minor hingga bertahap per milestone), estimasi waktu 1-10 hari kerja, file final, dan hak penggunaan.</p>
  <p><a href="/privasi">Baca Kebijakan Privasi</a> · <a href="/">Kembali ke Beranda AKV</a></p>
</main>`
}

function buildGuidesIndexShell() {
  const listHtml = defaultArticles
    .filter((a) => a.published !== false)
    .map(
      (a) =>
        `<li><h2><a href="/panduan/${escHtml(a.slug)}">${escHtml(a.title_id)}</a></h2><p>${escHtml(a.category)} (${a.read_minutes} menit baca) - ${escHtml(a.excerpt_id)}</p></li>`
    )
    .join('')
  return `<main style="max-width:1080px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <span>Panduan &amp; Artikel</span></nav>
  <h1>Panduan Praktis Desain, Bumper Acara, Video &amp; CV ATS</h1>
  <p>Kumpulan panduan teknis langsung dari tim studio AKV (Arah Karya Visual): ukuran LED bumper panggung 16:9, struktur CV ATS lolos HRD, checklist file cetak CMYK, struktur Reels 9:16, logo vektor SVG/PDF, dan persiapan website UMKM.</p>
  <ul>${listHtml}</ul>
  <p><a href="/order-bumper">Isi Form Order Bumper</a> · <a href="/portofolio">Lihat 33+ Portofolio</a> · <a href="/">Beranda AKV</a></p>
</main>`
}

function buildGuideDetailShell(art) {
  const sectionsHtml = (art.sections_id || [])
    .map((sec) => {
      const h = sec.heading ? `<h2>${escHtml(sec.heading)}</h2>` : ''
      const ps = (sec.paragraphs || []).map((p) => `<p>${escHtml(p)}</p>`).join('')
      const bs =
        sec.bullets && sec.bullets.length > 0
          ? `<ul>${sec.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>`
          : ''
      return `<section>${h}${ps}${bs}</section>`
    })
    .join('')
  const faqHtml =
    art.faqs_id && art.faqs_id.length > 0
      ? `<section><h2>Pertanyaan Singkat</h2>${art.faqs_id.map((f) => `<div><h3>${escHtml(f.q)}</h3><p>${escHtml(f.a)}</p></div>`).join('')}</section>`
      : ''
  return `<main style="max-width:920px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <a href="/panduan">Panduan</a> / <span>${escHtml(art.category)}</span></nav>
  <article>
    <h1>${escHtml(art.title_id)}</h1>
    <p>${escHtml(art.excerpt_id)}</p>
    <p>Ditulis oleh ${escHtml(art.author || 'Tim AKV')} · ${art.read_minutes} menit baca</p>
    ${sectionsHtml}
    ${faqHtml}
    <p><a href="${escHtml(art.cta_route || '/order-bumper')}">${escHtml(art.cta_label_id || 'Konsultasi Sekarang')}</a> · <a href="/panduan">Semua Panduan AKV</a></p>
  </article>
</main>`
}

function buildPrivacyShell() {
  return `<main style="max-width:900px;margin:0 auto;padding:48px 20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D">
  <nav><a href="/">Beranda AKV</a> / <span>Kebijakan Privasi</span></nav>
  <h1>Kebijakan Privasi AKV (Arah Karya Visual)</h1>
  <p>Penjelasan cara AKV menjaga informasi kontak, materi brief proyek, masa simpan file kerja maksimal 30 hari, penyamaran nama testimoni dan nomor WhatsApp pada halaman Lacak Order, serta hak penghapusan data klien.</p>
  <p><a href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan Order</a> · <a href="/">Kembali ke Beranda AKV</a></p>
</main>`
}

/**
 * Menghasilkan file HTML pra-render per rute publik di `dist/` agar crawler
 * gelombang pertama & pratinjau media sosial menerima metadata, canonical,
 * hreflang, JSON-LD, dan konten semantik unik per halaman (termasuk 6 /layanan/:slug).
 */
export function writePrerenderedRoutes(distDir, baseUrl = 'https://karyavisual.arahin.biz.id') {
  const cleanBase = (baseUrl || 'https://karyavisual.arahin.biz.id').replace(/\/$/, '')
  const indexPath = path.join(distDir, 'index.html')
  if (!fs.existsSync(indexPath)) return

  const templateHtml = fs.readFileSync(indexPath, 'utf8')

  // 1) Perkaya dist/index.html dengan konten semantik beranda
  fs.writeFileSync(indexPath, injectRootContent(templateHtml, buildHomeShell()), 'utf8')

  const portfolioJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${cleanBase}/portofolio#webpage`,
        url: `${cleanBase}/portofolio`,
        name: 'Portofolio Desain, Bumper Video & Web (33+ Karya) | AKV',
        description:
          'Jelajahi 33+ karya AKV (2024-2026) dalam View Folder & View List: bumper acara 16:9, animasi AI, logo, poster, peta 3D, UI/UX, dokumen CSR, dan CV ATS.',
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${cleanBase}/#website` },
        breadcrumb: { '@id': `${cleanBase}/portofolio#breadcrumb` },
        mainEntity: { '@id': `${cleanBase}/portofolio#list` },
      },
      {
        '@type': 'ItemList',
        '@id': `${cleanBase}/portofolio#list`,
        name: 'Katalog Karya Portofolio AKV - Arah Karya Visual',
        numberOfItems: portfolioItems.length,
        itemListElement: portfolioItems.map((it, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'CreativeWork',
            name: it.title,
            description: it.description,
            genre: it.category,
            dateCreated: String(it.year || '2026'),
            image: it.image ? `${cleanBase}${it.image}` : `${cleanBase}/assets/og-akv.webp`,
            creator: { '@id': `${cleanBase}/#organization` },
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${cleanBase}/portofolio#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
          { '@type': 'ListItem', position: 2, name: 'Portofolio', item: `${cleanBase}/portofolio` },
        ],
      },
    ],
  }

  const orderBumperJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${cleanBase}/order-bumper#webpage`,
        url: `${cleanBase}/order-bumper`,
        name: 'Form Order Jasa Desain Bumper Acara Mulai 30K | AKV',
        description:
          'Pesan jasa desain bumper acara LED 16:9, seminar kampus, korporat, atau Reels 9:16 mulai Rp 30rb. Isi brief dan dapatkan kode lacak progres otomatis.',
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${cleanBase}/#website` },
        breadcrumb: { '@id': `${cleanBase}/order-bumper#breadcrumb` },
      },
      {
        '@type': 'Service',
        name: 'Jasa Desain Bumper Acara & Motion Graphic',
        provider: { '@id': `${cleanBase}/#organization` },
        areaServed: { '@type': 'Country', name: 'Indonesia' },
        description:
          'Pembuatan opening bumper 16:9 LED panggung, holding screen loop, countdown acara, dan bumper vertikal Reels/TikTok.',
        offers: {
          '@type': 'Offer',
          priceCurrency: 'IDR',
          price: '30000',
          url: `${cleanBase}/order-bumper`,
          availability: 'https://schema.org/InStock',
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${cleanBase}/order-bumper#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
          { '@type': 'ListItem', position: 2, name: 'Order Bumper', item: `${cleanBase}/order-bumper` },
        ],
      },
    ],
  }

  const makeSimpleWebPageLd = (routePath, name, description, crumbName) => ({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${cleanBase}${routePath}#webpage`,
        url: `${cleanBase}${routePath}`,
        name,
        description,
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${cleanBase}/#website` },
        breadcrumb: { '@id': `${cleanBase}${routePath}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${cleanBase}${routePath}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
          { '@type': 'ListItem', position: 2, name: crumbName, item: `${cleanBase}${routePath}` },
        ],
      },
    ],
  })

  const serviceRoutes = SERVICE_PAGES.map((svc) => {
    const routePath = `/layanan/${svc.slug}`
    const fullUrl = `${cleanBase}${routePath}`
    return {
      file: path.join('layanan', `${svc.slug}.html`),
      title: svc.id.seoTitle,
      description: svc.id.seoDesc,
      canonical: fullUrl,
      alternates: { id: fullUrl, en: `${fullUrl}?locale=en` },
      ogImage: `${cleanBase}${svc.ogImage || '/assets/og-akv.webp'}`,
      ogImageAlt: `${svc.id.h1} - AKV Arah Karya Visual`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': `${fullUrl}#webpage`,
            url: fullUrl,
            name: svc.id.seoTitle,
            description: svc.id.seoDesc,
            inLanguage: 'id-ID',
            isPartOf: { '@id': `${cleanBase}/#website` },
            breadcrumb: { '@id': `${fullUrl}#breadcrumb` },
          },
          {
            '@type': 'Service',
            '@id': `${fullUrl}#service`,
            name: svc.id.h1,
            description: svc.id.lead,
            provider: { '@id': `${cleanBase}/#organization` },
            areaServed: { '@type': 'Country', name: 'Indonesia' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'IDR',
              price: svc.priceNumeric,
              url: fullUrl,
              availability: 'https://schema.org/InStock',
            },
          },
          {
            '@type': 'FAQPage',
            '@id': `${fullUrl}#faq`,
            mainEntity: svc.id.faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${fullUrl}#breadcrumb`,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
              { '@type': 'ListItem', position: 2, name: 'Layanan', item: `${cleanBase}/#layanan` },
              { '@type': 'ListItem', position: 3, name: svc.id.navLabel, item: fullUrl },
            ],
          },
        ],
      },
      body: buildServiceShell(svc),
    }
  })

  const guideRoutes = defaultArticles
    .filter((a) => a.published !== false)
    .map((art) => {
      const routePath = `/panduan/${art.slug}`
      const fullUrl = `${cleanBase}${routePath}`
      const imgUrl = art.cover_image?.startsWith('http')
        ? art.cover_image
        : `${cleanBase}${art.cover_image || '/assets/og-akv.webp'}`
      const graph = [
        {
          '@type': 'Article',
          '@id': `${fullUrl}#article`,
          headline: art.title_id,
          description: art.excerpt_id,
          image: imgUrl,
          datePublished: art.published_at || '2026-12-01',
          dateModified: art.updated_at || art.published_at || '2026-12-08',
          inLanguage: 'id-ID',
          author: { '@type': 'Person', name: art.author || 'Zakaria Mujur Prasetyo' },
          publisher: { '@id': `${cleanBase}/#organization` },
          mainEntityOfPage: { '@type': 'WebPage', '@id': `${fullUrl}#webpage` },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${fullUrl}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
            { '@type': 'ListItem', position: 2, name: 'Panduan', item: `${cleanBase}/panduan` },
            { '@type': 'ListItem', position: 3, name: art.title_id, item: fullUrl },
          ],
        },
      ]
      if (Array.isArray(art.faqs_id) && art.faqs_id.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          mainEntity: art.faqs_id.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        })
      }
      return {
        file: path.join('panduan', `${art.slug}.html`),
        title: art.seo_title_id || `${art.title_id} | Panduan AKV`,
        description: art.seo_desc_id || art.excerpt_id,
        canonical: fullUrl,
        alternates: { id: fullUrl, en: `${fullUrl}?locale=en` },
        ogImage: imgUrl,
        ogImageAlt: `${art.title_id} - AKV Arah Karya Visual`,
        jsonLd: { '@context': 'https://schema.org', '@graph': graph },
        body: buildGuideDetailShell(art),
      }
    })

  const guidesIndexJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${cleanBase}/panduan#webpage`,
        url: `${cleanBase}/panduan`,
        name: 'Panduan Desain, Bumper Acara, Video & CV ATS | AKV',
        description:
          'Kumpulan panduan teknis praktis dari tim AKV: ukuran LED bumper acara 16:9, cara buat CV ATS lolos HRD, file cetak CMYK, Reels 9:16, logo vektor, dan website UMKM.',
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${cleanBase}/#website` },
        breadcrumb: { '@id': `${cleanBase}/panduan#breadcrumb` },
        mainEntity: { '@id': `${cleanBase}/panduan#list` },
      },
      {
        '@type': 'ItemList',
        '@id': `${cleanBase}/panduan#list`,
        numberOfItems: defaultArticles.length,
        itemListElement: defaultArticles.map((art, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${cleanBase}/panduan/${art.slug}`,
          name: art.title_id,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${cleanBase}/panduan#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
          { '@type': 'ListItem', position: 2, name: 'Panduan', item: `${cleanBase}/panduan` },
        ],
      },
    ],
  }

  const caseStudyRoutes = portfolioItems
    .filter((item) => Boolean(FLAGSHIP_CASE_STUDIES[item.id]))
    .map((item) => {
      const cs = FLAGSHIP_CASE_STUDIES[item.id]
      const slug = getPortfolioSlug(item)
      const fullUrl = `${cleanBase}/portofolio/${slug}`
      const imgUrl = item.image
        ? item.image.startsWith('http')
          ? item.image
          : `${cleanBase}${item.image}`
        : `${cleanBase}/assets/og-akv.webp`

      return {
        file: path.join('portofolio', `${slug}.html`),
        title: `${item.title} - Studi Kasus Portofolio | AKV`,
        description: item.description || `${item.title} oleh studio kreatif AKV (Arah Karya Visual).`,
        canonical: fullUrl,
        alternates: { id: fullUrl, en: `${fullUrl}?locale=en` },
        ogImage: imgUrl,
        ogImageAlt: `${item.title} - Studi Kasus AKV Arah Karya Visual`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CreativeWork',
              '@id': `${fullUrl}#work`,
              url: fullUrl,
              name: item.title,
              headline: item.title,
              description: `${item.description} ${cs.result_id}`.trim(),
              image: imgUrl,
              genre: item.folder || item.category,
              datePublished: item.year ? `${item.year}-01-01` : '2026-01-01',
              inLanguage: 'id-ID',
              creator: {
                '@type': 'Organization',
                '@id': `${cleanBase}/#organization`,
                name: 'AKV - Arah Karya Visual',
              },
              about: cs.client_id,
            },
            {
              '@type': 'BreadcrumbList',
              '@id': `${fullUrl}#breadcrumb`,
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${cleanBase}/` },
                { '@type': 'ListItem', position: 2, name: 'Portofolio', item: `${cleanBase}/portofolio` },
                { '@type': 'ListItem', position: 3, name: item.title, item: fullUrl },
              ],
            },
          ],
        },
        body: buildCaseStudyShell(item, cs),
      }
    })

  const routes = [
    {
      file: 'portofolio.html',
      title: 'Portofolio Desain, Bumper Video & Web (33+ Karya) | AKV',
      description:
        'Jelajahi 33+ karya AKV (2024-2026) dalam View Folder & View List: bumper acara 16:9, animasi AI, logo, poster, peta 3D, UI/UX, dokumen CSR, dan CV ATS.',
      canonical: `${cleanBase}/portofolio`,
      alternates: { id: `${cleanBase}/portofolio`, en: `${cleanBase}/portofolio?locale=en` },
      jsonLd: portfolioJsonLd,
      body: buildPortfolioShell(),
    },
    ...caseStudyRoutes,
    {
      file: 'portofolio-shell.html',
      title: 'Studi Kasus Portofolio | AKV - Arah Karya Visual',
      description: 'Detail studi kasus proyek desain, bumper video, UI/UX, dan dokumen dari studio kreatif AKV.',
      robots: 'noindex, nofollow',
      body: '',
    },
    ...serviceRoutes,
    {
      file: 'panduan.html',
      title: 'Panduan Desain, Bumper Acara, Video & CV ATS | AKV - Arah Karya Visual',
      description:
        'Baca panduan praktis dari studio kreatif AKV: ukuran LED bumper acara 16:9, cara buat CV ATS lolos HRD, checklist file cetak CMYK, struktur Reels, hingga persiapan website.',
      canonical: `${cleanBase}/panduan`,
      alternates: { id: `${cleanBase}/panduan`, en: `${cleanBase}/panduan?locale=en` },
      jsonLd: guidesIndexJsonLd,
      body: buildGuidesIndexShell(),
    },
    ...guideRoutes,
    {
      file: 'panduan-shell.html',
      title: 'Panduan & Artikel | AKV - Arah Karya Visual',
      description: 'Panduan kreatif dan teknis dari tim studio AKV (Arah Karya Visual).',
      robots: 'noindex, nofollow',
      body: '',
    },
    {
      file: 'order.html',
      title: 'Form Order Semua Layanan Kreatif AKV (6 Layanan) | AKV',
      description:
        'Pesan jasa desain grafis, bumper acara, editing video Reels, logo branding, CV ATS, dokumen, atau website AKV lewat 1 formulir brief online dengan kode lacak otomatis.',
      canonical: `${cleanBase}/order`,
      alternates: { id: `${cleanBase}/order`, en: `${cleanBase}/order?locale=en` },
      jsonLd: makeSimpleWebPageLd(
        '/order',
        'Form Order Semua Layanan Kreatif AKV',
        'Formulir brief online untuk seluruh 6 layanan kreatif AKV dengan kode lacak order otomatis.',
        'Form Order'
      ),
      body: buildUniversalOrderShell(),
    },
    {
      file: 'order-bumper.html',
      title: 'Form Order Jasa Desain Bumper Acara Mulai 30K | AKV',
      description:
        'Pesan jasa desain bumper acara LED 16:9, seminar kampus, korporat, atau Reels 9:16 mulai Rp 30rb. Isi brief dan dapatkan kode lacak progres otomatis.',
      canonical: `${cleanBase}/order-bumper`,
      alternates: { id: `${cleanBase}/order-bumper`, en: `${cleanBase}/order-bumper?locale=en` },
      ogImage: `${cleanBase}/assets/promo-bumper.webp`,
      ogImageAlt: 'Promo Jasa Desain Bumper Acara Mulai 30K - AKV Arah Karya Visual',
      jsonLd: orderBumperJsonLd,
      body: buildOrderBumperShell(),
    },
    {
      file: 'lacak-order.html',
      title: 'Lacak Status & Alur Order Bumper | AKV Visual',
      description:
        'Masukkan kode orderan AKV untuk memantau 6 tahap pengerjaan desain bumper acara, estimasi selesai, ringkasan brief, dan catatan tim.',
      canonical: `${cleanBase}/lacak-order`,
      alternates: { id: `${cleanBase}/lacak-order`, en: `${cleanBase}/lacak-order?locale=en` },
      jsonLd: makeSimpleWebPageLd(
        '/lacak-order',
        'Lacak Status & Alur Order Bumper | AKV Visual',
        'Pantau 6 tahap pengerjaan desain bumper AKV dengan kode orderan.',
        'Lacak Order'
      ),
      body: buildTrackOrderShell(),
    },
    {
      file: 'syarat-ketentuan.html',
      title: 'Syarat & Ketentuan Order | AKV - Arah Karya Visual',
      description:
        'Syarat dan ketentuan pemesanan layanan desain grafis, bumper acara, branding, CV ATS, portofolio, website, dan video di AKV (Arah Karya Visual).',
      canonical: `${cleanBase}/syarat-ketentuan`,
      alternates: { id: `${cleanBase}/syarat-ketentuan`, en: `${cleanBase}/syarat-ketentuan?locale=en` },
      jsonLd: makeSimpleWebPageLd(
        '/syarat-ketentuan',
        'Syarat & Ketentuan Order | AKV - Arah Karya Visual',
        'Syarat dan ketentuan order layanan kreatif AKV.',
        'Syarat & Ketentuan'
      ),
      body: buildTermsShell(),
    },
    {
      file: 'privasi.html',
      title: 'Kebijakan Privasi | AKV - Arah Karya Visual',
      description:
        'Kebijakan privasi AKV (Arah Karya Visual) mengenai perlindungan data klien, brief proyek, masa simpan file 30 hari, dan privasi pelacakan order.',
      canonical: `${cleanBase}/privasi`,
      alternates: { id: `${cleanBase}/privasi`, en: `${cleanBase}/privasi?locale=en` },
      jsonLd: makeSimpleWebPageLd(
        '/privasi',
        'Kebijakan Privasi | AKV - Arah Karya Visual',
        'Kebijakan privasi dan perlindungan data klien AKV.',
        'Kebijakan Privasi'
      ),
      body: buildPrivacyShell(),
    },
    {
      file: 'lacak-order-detail.html',
      title: 'Detail Status Order Bumper | AKV - Arah Karya Visual',
      description: 'Status pengerjaan pesanan desain bumper AKV.',
      robots: 'noindex, nofollow',
      body: '',
    },
    {
      file: 'invoice-shell.html',
      title: 'Invoice & Kwitansi Resmi | AKV - Arah Karya Visual',
      description: 'Dokumen Invoice & Kwitansi resmi dari AKV (Arah Karya Visual).',
      robots: 'noindex, nofollow, noarchive',
      body: '',
    },
    {
      file: 'admin-shell.html',
      title: 'Admin Dashboard | AKV',
      description: 'Panel manajemen konten internal AKV.',
      robots: 'noindex, nofollow, noarchive',
      body: '',
    },
    {
      file: '404.html',
      title: '404 - Halaman Tidak Ditemukan | AKV - Arah Karya Visual',
      description: 'Halaman yang kamu cari tidak ditemukan di situs AKV (Arah Karya Visual).',
      robots: 'noindex, nofollow',
      body: `<main style="max-width:640px;margin:0 auto;padding:72px 20px;text-align:center;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:#0D1B3D"><h1>404 - Halaman Tidak Ditemukan</h1><p>Halaman yang kamu buka tidak tersedia atau sudah dipindahkan.</p><p><a href="/" style="color:#0B5CFF;font-weight:700">Kembali ke Beranda AKV</a></p></main>`,
    },
  ]

  for (const r of routes) {
    let pageHtml = replaceMetaBlock(templateHtml, r)
    if (r.body) pageHtml = injectRootContent(pageHtml, r.body)
    const outPath = path.join(distDir, r.file)
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, pageHtml, 'utf8')
  }
}
