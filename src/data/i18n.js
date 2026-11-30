/**
 * i18n ringan berbasis query parameter ?lang=en (juga mendukung ?locale=en).
 * Default: id (Indonesia). Supported: id, en.
 */
import { useSyncExternalStore, useEffect } from 'react'

// ─── locale detection & reactivity ───────────────────────────────

function getLocaleFromURL() {
  const params = new URLSearchParams(window.location.search)
  const loc = params.get('lang') || params.get('locale')
  return loc === 'en' ? 'en' : 'id'
}

let currentLocale = getLocaleFromURL()
const listeners = new Set()

function emit() {
  listeners.forEach((fn) => fn())
}

function onUrlChange() {
  const next = getLocaleFromURL()
  if (next !== currentLocale) {
    currentLocale = next
    emit()
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', onUrlChange)
}

export function getLocale() {
  return currentLocale
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Switch locale tanpa reload (?locale=en, sinkron dengan hreflang & sitemap). */
export function setLocale(loc) {
  const url = new URL(window.location.href)
  url.searchParams.delete('lang')
  if (loc === 'id') url.searchParams.delete('locale')
  else url.searchParams.set('locale', loc)
  window.history.pushState({}, '', url.toString())
  currentLocale = loc
  emit()
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, getLocale)
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  return locale
}

// ─── translations ────────────────────────────────────────────────

const strings = {
  id: {
    // SEO
    'seo.title': 'AKV - Arah Karya Visual | Jasa Desain Grafis, Branding & Website',
    'seo.description': 'AKV (Arah Karya Visual) oleh Zakaria Mujur Prasetyo & Lia Nur Khasanah. Jasa desain grafis, branding, logo, CV & portofolio, website, video, dan animasi AI.',

    // Navbar
    'nav.startProject': 'Mulai Proyek',
    'nav.openMenu': 'Buka menu',
    'nav.closeMenu': 'Tutup menu',

    // Nav links
    'navLinks': [
      { label: 'Beranda', href: '#beranda' },
      { label: 'Layanan', href: '#layanan' },
      { label: 'Paket', href: '#paket' },
      { label: 'Portofolio', href: '#portofolio' },
      { label: 'Tentang Kami', href: '#tentang' },
      { label: 'FAQ', href: '#faq' },
      { label: 'Kontak', href: '#kontak' },
    ],

    // Hero
    'hero.eyebrow': 'Jasa kreatif · EST 2023',
    'hero.headline1': 'Arahkan Konten,',
    'hero.headline2': 'Urus Visual.',
    'hero.desc': 'AKV membantu kebutuhan desain, branding, CV dan portofolio, website, animasi AI, serta visual digital agar ide kamu tampil lebih jelas dan menarik.',
    'hero.cta1': 'Mulai Proyek',
    'hero.cta2': 'Lihat Paket Harga',
    'hero.trust': ['Konsultasi brief gratis', 'Revisi terarah', 'Harga transparan'],
    'hero.card1.title': 'Desain & Peta 3D',
    'hero.card1.desc': 'Poster, logo, kemasan & ilustrasi',
    'hero.card2.title': 'Bumper, Video & AI',
    'hero.card2.desc': 'Bumper acara, reels & animasi',
    'hero.card3.title': 'Dokumen, Web & UI',
    'hero.card3.desc': 'Laporan CSR, riset, CV & website',
    'hero.serviceCount': '8+ layanan kreatif siap dipesan',
    'hero.viewPortfolio': 'Lihat Portofolio',
    'hero.paletteLabel': 'Palet warna',
    'hero.scrollLabel': 'Scroll website-nya, Cuy!',
    'hero.scrollAriaLabel': 'Gulir ke bagian tentang AKV',
    'hero.ariaLabel': 'Beranda AKV',
    'hero.pegiWaveAlt': 'Pegi, maskot AKV, melambaikan tangan',
    'hero.pegiPresentAlt': 'Pegi, maskot AKV, mempresentasikan layanan AKV',

    // About
    'about.eyebrow': 'Tentang kami',
    'about.title': 'Kenalan Dengan AKV',
    'about.p1Prefix': 'AKV adalah ',
    'about.p1Brand': 'Arah Karya Visual',
    'about.p1Suffix': ', jasa kreatif yang membantu pelajar, mahasiswa, organisasi, UMKM, dan personal brand dalam mengarahkan ide menjadi visual yang lebih rapi, jelas, dan menarik.',
    'about.p2': 'Bersama Pegi, maskot pena digital kami, AKV percaya setiap ide punya arah. Tugas kami memastikan arah itu sampai dalam bentuk visual yang tepat.',
    'about.since': 'Sejak',
    'about.pegiAlt': 'Pegi memegang tablet bertuliskan AKV',

    // Services
    'services.eyebrow': 'Layanan',
    'services.title': 'Semua Kebutuhan Visual, Satu Arah',
    'services.desc': 'Dari desain grafis, bumper acara, hingga dokumen & website, pilih layanan yang kamu butuhkan.',
    'services.orderBtn': 'Pesan Layanan',
    'services.waPrefix': 'Halo AKV! Saya tertarik memesan layanan',
    'services.items': [
      { icon: 'palette', title: 'Desain Grafis & Peta 3D', desc: 'Poster edukasi, infografis, kemasan dieline, banner event, hingga peta ilustrasi 3D.', price: 'Mulai Rp 35rb', duration: '1-2 hari' },
      { icon: 'video', title: 'Bumper & Editing Video', desc: 'Bumper acara korporat, seminar kampus, reels produk 9:16, dan video profil siap tayang.', price: 'Mulai Rp 75rb', duration: '1-3 hari' },
      { icon: 'file', title: 'Dokumen, Laporan & PPT', desc: 'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, serta CV ATS & kreatif.', price: 'Mulai Rp 50rb', duration: '1-3 hari' },
      { icon: 'globe', title: 'Website & UI/UX Sistem', desc: 'Landing page bisnis, website portofolio, hingga desain UI dashboard & sistem kasir.', price: 'Mulai Rp 350rb', duration: '3-7 hari' },
      { icon: 'badge', title: 'Branding dan Logo', desc: 'Identitas visual lengkap: logo, warna, dan guideline yang siap dipakai.', price: 'Mulai Rp 150rb', duration: '3-5 hari' },
      { icon: 'film', title: 'Animasi AI & Motion', desc: 'Animasi cerita 3D berbasis AI dan motion graphic untuk edukasi maupun intro brand.', price: 'Mulai Rp 120rb', duration: '2-4 hari' },
      { icon: 'sparkles', title: 'AI Visual Branding', desc: 'Eksplorasi visual berbasis AI yang tetap diarahkan dengan sentuhan desainer.', price: 'Mulai Rp 75rb', duration: '1-3 hari' },
      { icon: 'megaphone', title: 'Konten Media Sosial', desc: 'Template feed carousel dan konten media sosial yang terarah dan on-brand.', price: 'Mulai Rp 150rb', duration: '2-4 hari' },
    ],

    // Pricing
    'pricing.eyebrow': 'Paket & Harga',
    'pricing.title': 'Pilih Paket Sesuai Kebutuhanmu',
    'pricing.desc': 'Estimasi harga transparan sejak awal. Butuh kombinasi layanan khusus? Kamu tetap bisa konsultasi gratis dulu.',
    'pricing.note': 'Harga akhir disesuaikan dengan kompleksitas brief. DP 50% untuk proyek paket & custom.',
    'pricing.customBtn': 'Tanya Paket Custom via WhatsApp',
    'pricing.waPrefix': 'Halo AKV! Saya tertarik dengan paket',
    'pricing.waCustom': 'Halo AKV! Saya ingin konsultasi paket custom sesuai kebutuhan saya.',

    // Portfolio
    'portfolio.eyebrow': 'Portofolio',
    'portfolio.title': 'Karya Yang Sudah Kami Arahkan',
    'portfolio.desc': 'Cuplikan hasil pengerjaan nyata bersama klien korporat, kampus, hingga UMKM.',
    'portfolio.filterAll': 'Semua',
    'portfolio.viewDetail': 'Lihat Detail',
    'portfolio.viewDetailAria': 'Lihat detail',
    'portfolio.modalClose': 'Tutup pratinjau',
    'portfolio.modalOrder': 'Pesan Karya Seperti Ini',
    'portfolio.modalPlayVideo': 'Putar Video Bukti',
    'portfolio.modalPreviewDoc': 'Pratinjau Dokumen / Drive',
    'portfolio.modalHideEmbed': 'Kembali ke Thumbnail',
    'portfolio.modalOpenExternal': 'Buka Hasil Penuh',
    'portfolio.modalOpenOn': 'Buka di',
    'portfolio.modalProofHint': 'Hasil penuh dalam format HD (YouTube / Google Drive) dikirim sesuai paket pemesanan.',
    'portfolio.modalPlaceholderNote': 'Gambar karya sedang disiapkan. Hubungi kami untuk melihat sampel terbaru lewat WhatsApp.',
    'portfolio.showAll': 'Lihat Semua Karya',
    'portfolio.openFullPage': 'Buka Halaman Portofolio',
    'portfolio.waMsg': 'Halo AKV! Saya tertarik dengan project',
    'portfolio.filterAriaLabel': 'Filter kategori portofolio',
    'portfolio.filters': ['Semua', 'Video & Bumper', 'Desain & UI/UX', 'Dokumen & PPT'],

    // Dedicated Portfolio Page (/portofolio)
    'portfolioPage.seoTitle': 'Portofolio Lengkap Karya AKV (2024-2026) | Arah Karya Visual',
    'portfolioPage.seoDesc':
      'Kumpulan lengkap portofolio AKV dari 2024 hingga 2026 yang terurai per folder maupun daftar lengkap: bumper acara, animasi AI, video reels, logo, desain grafis, UI/UX, proposal CSR, riset IMRAD, hingga CV ATS.',
    'portfolioPage.eyebrow': 'Katalog Karya · 2024-2026',
    'portfolioPage.title': 'Semua Karya Yang Sudah Kami Arahkan',
    'portfolioPage.desc':
      'Telusuri seluruh hasil pengerjaan satuan AKV dari 2024 hingga 2026. Pilih mode View Folder per bidang atau View List terurai lengkap beserta rincian proyeknya.',
    'portfolioPage.searchLabel': 'Cari portofolio',
    'portfolioPage.searchPlaceholder': 'Cari karya (mis. logo SEFIS, kasir, bumper, CSR, Fishbone)...',
    'portfolioPage.viewModeLabel': 'Mode tampilan katalog',
    'portfolioPage.viewFolder': 'View Folder',
    'portfolioPage.viewList': 'View List',
    'portfolioPage.allFolders': 'Semua Folder',
    'portfolioPage.folderCountSuffix': 'karya',
    'portfolioPage.openFolderHint': 'Buka Folder',
    'portfolioPage.emptyTitle': 'Belum ada karya yang cocok',
    'portfolioPage.emptyDesc': 'Coba kata kunci lain atau tampilkan kembali seluruh kategori portofolio.',
    'portfolioPage.resetFilter': 'Tampilkan Semua Karya',
    'portfolioPage.ctaTitle': 'Ingin Hasil Serupa Untuk Brand atau Acaramu?',
    'portfolioPage.ctaDesc':
      'Diskusikan brief dan target deadline proyekmu via WhatsApp, kami arahkan konsep hingga file siap tayang.',
    'portfolio.folders': [
      {
        id: 'Video & Bumper',
        title: 'Video & Bumper',
        description: 'Bumper panggung korporat, seminar nasional, film animasi AI, hingga video reel produk.',
      },
      {
        id: 'Logo & Identitas',
        title: 'Logo & Identitas',
        description: 'Perancangan emblem resmi dan konstruksi logo vektor untuk organisasi maupun komunitas.',
      },
      {
        id: 'Desain Grafis & Poster',
        title: 'Desain Grafis & Poster',
        description: 'Peta wisata 3D isometrik, infografis sains, poster kompetisi, spanduk, dan kemasan cetak.',
      },
      {
        id: 'UI/UX & Website',
        title: 'UI/UX & Website',
        description: 'Antarmuka dashboard multi-role, kasir POS, manajemen stok, dan katalog belanja mobile.',
      },
      {
        id: 'Dokumen, Buku & Riset',
        title: 'Dokumen, Buku & Riset',
        description: 'Proposal CSR, manuskrip IMRAD, buku referensi, diagram Fishbone riset, serta slide deck.',
      },
      {
        id: 'CV ATS & Kreatif',
        title: 'CV ATS & Kreatif',
        description: 'CV standar ATS berbahasa Indonesia dan Inggris serta desain CV kreatif dua kolom.',
      },
    ],
    'portfolio.items': [
      { id: 1, title: 'Bumper Korporat PT Smelting x PT Kussan', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 2, title: 'Bumper Seminar BIOSYNC Universitas Udayana', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 3, title: 'Film Animasi AI Edukasi Kerajaan Gigi', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 4, title: 'Video Reel Promosi Produk Everderm', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 5, title: 'Peta 3D Isometrik Taman Botani Sukorambi', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 6, title: 'Infografis Sains Sampling Plankton & Benthos', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 7, title: 'Logo Identitas SEFIS', category: 'Desain & UI/UX', folder: 'Logo & Identitas' },
      { id: 8, title: 'UI/UX Dashboard Analitik Pemilik Usaha', category: 'Desain & UI/UX', folder: 'UI/UX & Website' },
      { id: 9, title: 'Laporan Program CSR Korporat PT Zebra', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 10, title: 'Manuskrip Artikel Riset Format IMRAD', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 11, title: 'Slide Deck Presentasi Kelembagaan & Budaya', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 12, title: 'CV Standar ATS Rapi Profesional', category: 'Dokumen & PPT', folder: 'CV ATS & Kreatif' },
      { id: 13, title: 'Bumper Kuliah Tamu Poltekkes Tasikmalaya', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 14, title: 'Bumper Pagelaran Seni Berkarya Mengukir Harmony', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 15, title: 'Logo Organisasi FoSSEI', category: 'Desain & UI/UX', folder: 'Logo & Identitas' },
      { id: 16, title: 'Logo Forum Komunikasi FPMP', category: 'Desain & UI/UX', folder: 'Logo & Identitas' },
      { id: 17, title: 'Poster Edukasi Kesadaran Bela Negara', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 18, title: 'Poster Kompetisi Voice & News Starlight Fest', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 19, title: 'Poster Kampanye Pemilihan Duta FK UMM', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 20, title: 'Poster Promosi Gadget Berrynice Indonesia', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 21, title: 'Desain Kemasan & Dieline Produk FMCG', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 22, title: 'Spanduk & Key Visual Event BOT', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 23, title: 'Poster HAKI Konsep & Analisis Sistem', category: 'Desain & UI/UX', folder: 'Desain Grafis & Poster' },
      { id: 24, title: 'UI/UX Antarmuka Kasir Point of Sale (POS)', category: 'Desain & UI/UX', folder: 'UI/UX & Website' },
      { id: 25, title: 'UI/UX Antarmuka Pemakaian Bahan Dapur', category: 'Desain & UI/UX', folder: 'UI/UX & Website' },
      { id: 26, title: 'UI/UX Katalog Belanja Skincare Mobile', category: 'Desain & UI/UX', folder: 'UI/UX & Website' },
      { id: 27, title: 'Rancangan Buku Referensi 10 Bab LKMM FK UWKS', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 28, title: 'Diagram Peta Jalan Fishbone Analisis Sentimen', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 29, title: 'Roadmap Diagram Fishbone & Klaster Riset', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 30, title: 'Slide Materi Perkuliahan Kelarutan Kimia Fisik', category: 'Dokumen & PPT', folder: 'Dokumen, Buku & Riset' },
      { id: 31, title: 'CV Kreatif Dua Kolom Modern', category: 'Dokumen & PPT', folder: 'CV ATS & Kreatif' },
      { id: 32, title: 'CV ATS Bahasa Indonesia Fresh Graduate', category: 'Dokumen & PPT', folder: 'CV ATS & Kreatif' },
      { id: 33, title: 'CV ATS English International Format', category: 'Dokumen & PPT', folder: 'CV ATS & Kreatif' },
    ],

    // Process
    'process.eyebrow': 'Proses kerja',
    'process.title': 'Lima Langkah Menuju Visual',
    'process.desc': 'Alur kerja yang jelas supaya kamu selalu tahu project-mu ada di tahap mana.',
    'process.steps': [
      { num: '01', title: 'Diskusi dan Brief', desc: 'Ceritakan kebutuhan dan tujuanmu, kami dengarkan dan catat detailnya.' },
      { num: '02', title: 'Riset dan Konsep', desc: 'Kami riset referensi dan susun arah visual yang paling pas.' },
      { num: '03', title: 'Proses Visual', desc: 'Eksekusi desain dimulai, progres selalu kami komunikasikan.' },
      { num: '04', title: 'Revisi', desc: 'Masukanmu kami rapikan sampai hasilnya benar-benar sesuai.' },
      { num: '05', title: 'Final dan Delivery', desc: 'File final dikirim lengkap dengan format yang siap dipakai.' },
    ],

    // Why AKV
    'why.eyebrow': 'Kenapa AKV?',
    'why.title': 'Beda Dari Yang Lain',
    'why.desc': 'Empat hal yang selalu kami jaga di setiap project, apa pun skalanya.',
    'why.benefits': [
      { icon: 'compass', title: 'Strategi Visual', desc: 'Setiap karya dimulai dari arah yang jelas, bukan sekadar bagus dilihat.' },
      { icon: 'gem', title: 'Desain Berkualitas', desc: 'Detail dirapikan, hierarki dijaga, hasil akhir konsisten dengan brand.' },
      { icon: 'chat', title: 'Komunikasi Jelas', desc: 'Progres transparan dan bahasa yang mudah, tanpa jargon berbelit.' },
      { icon: 'zap', title: 'Proses Efisien', desc: 'Alur kerja ringkas sehingga project selesai tepat waktu.' },
    ],

    // Testimonials
    'testimonials.eyebrow': 'Testimoni',
    'testimonials.title': 'Kata Mereka Yang Sudah Dibantu',
    'testimonials.desc': 'Cerita langsung dari klien AKV.',

    // FAQ
    'faq.eyebrow': 'FAQ',
    'faq.title': 'Pertanyaan Yang Sering Ditanyakan',
    'faq.desc': 'Jawaban cepat seputar pemesanan, DP, revisi, estimasi waktu, dan file akhir sebelum kamu mulai proyek.',
    'faq.ctaText': 'Masih ada pertanyaan lain?',
    'faq.ctaBtn': 'Tanya langsung via WhatsApp',

    // Floating WA
    'floatingWa.label': 'Konsultasi WA',
    'floatingWa.shortLabel': 'Chat AKV',
    'floatingWa.ariaLabel': 'Konsultasi proyek lewat WhatsApp AKV',

    // CTA
    'cta.title': 'Punya Ide Yang Ingin Divisualkan?',
    'cta.desc': 'Ceritakan kebutuhanmu, mulai project bersama AKV.',
    'cta.btn1': 'Mulai Proyek',
    'cta.btn2': 'Hubungi AKV',
    'cta.pegiAlt': 'Pegi memegang megafon, mengajak memulai project bersama AKV',

    // Footer
    'footer.tagline': 'Arahkan Konten, Urus Visual.',
    'footer.brandDesc': 'AKV, Arah Karya Visual. Jasa kreatif untuk pelajar, mahasiswa, organisasi, UMKM, dan personal brand. Berdiri sejak 2023.',
    'footer.navCol': 'Navigasi',
    'footer.servicesCol': 'Layanan',
    'footer.socialCol': 'Media Sosial',
    'footer.copyright': 'Semua hak dilindungi.',
    'footer.admin': 'Area Pengelola',

    // Error / 404
    'error.eyebrow': 'Terjadi Kesalahan',
    'error.title1': 'Waduh, ada yang ',
    'error.title2': 'error.',
    'error.desc': 'Halaman mengalami masalah. Coba muat ulang atau kembali ke beranda.',
    'error.reload': 'Muat Ulang',
    'error.home': 'Ke Beranda',

    'notFound.pageTitle': '404 - Halaman Tidak Ditemukan | AKV',
    'notFound.eyebrow': 'Error 404',
    'notFound.title1': 'Waduh, halamannya ',
    'notFound.title2': 'tidak ketemu.',
    'notFound.desc': 'Halaman atau alamat yang kamu buka tidak ditemukan di situs AKV. Yuk balik ke beranda!',
    'notFound.btn': 'Kembali ke Beranda',
    'notFound.pegiAlt': 'Pegi menunjuk, maskot AKV',

    // WhatsApp default
    'wa.default': 'Halo AKV! Saya ingin konsultasi dan mulai proyek.',

    // Language switcher
    'lang.switch': 'EN',
  },

  en: {
    // SEO
    'seo.title': 'AKV - Arah Karya Visual | Graphic Design, Branding & Website Studio',
    'seo.description': 'AKV (Arah Karya Visual) by Zakaria Mujur Prasetyo & Lia Nur Khasanah. Graphic design, branding & logo, CV & portfolio, websites, video editing, and AI animation.',

    // Navbar
    'nav.startProject': 'Start Project',
    'nav.openMenu': 'Open menu',
    'nav.closeMenu': 'Close menu',

    // Nav links
    'navLinks': [
      { label: 'Home', href: '#beranda' },
      { label: 'Services', href: '#layanan' },
      { label: 'Pricing', href: '#paket' },
      { label: 'Portfolio', href: '#portofolio' },
      { label: 'About Us', href: '#tentang' },
      { label: 'FAQ', href: '#faq' },
      { label: 'Contact', href: '#kontak' },
    ],

    // Hero
    'hero.eyebrow': 'Creative services · EST 2023',
    'hero.headline1': 'Direct Your Content,',
    'hero.headline2': 'We Handle the Visuals.',
    'hero.desc': 'AKV helps with design, branding, CV & portfolio, websites, AI animation, and digital visuals so your ideas come across clear and compelling.',
    'hero.cta1': 'Start Project',
    'hero.cta2': 'See Pricing',
    'hero.trust': ['Free brief consultation', 'Guided revisions', 'Transparent pricing'],
    'hero.card1.title': 'Design & 3D Maps',
    'hero.card1.desc': 'Posters, logos, packaging & maps',
    'hero.card2.title': 'Bumpers, Video & AI',
    'hero.card2.desc': 'Event bumpers, reels & animation',
    'hero.card3.title': 'Docs, Web & UI',
    'hero.card3.desc': 'CSR decks, papers, CVs & sites',
    'hero.serviceCount': '8+ creative services ready to book',
    'hero.viewPortfolio': 'View Portfolio',
    'hero.paletteLabel': 'Color palette',
    'hero.scrollLabel': 'Scroll down!',
    'hero.scrollAriaLabel': 'Scroll to about section',
    'hero.ariaLabel': 'AKV Home',
    'hero.pegiWaveAlt': 'Pegi, AKV mascot, waving hello',
    'hero.pegiPresentAlt': 'Pegi, AKV mascot, presenting AKV services',

    // About
    'about.eyebrow': 'About us',
    'about.title': 'Meet AKV',
    'about.p1Prefix': 'AKV stands for ',
    'about.p1Brand': 'Arah Karya Visual',
    'about.p1Suffix': ' (Directed Creative Visual), a creative service helping students, organizations, SMEs, and personal brands turn ideas into cleaner, clearer, and more compelling visuals.',
    'about.p2': 'Together with Pegi, our digital pen mascot, AKV believes every idea has a direction. Our job is to make sure it arrives in the right visual form.',
    'about.since': 'Since',
    'about.pegiAlt': 'Pegi holding a tablet with AKV written on it',

    // Services
    'services.eyebrow': 'Services',
    'services.title': 'All Your Visual Needs, One Direction',
    'services.desc': 'From graphic design and event bumpers to documents and websites, pick what you need.',
    'services.orderBtn': 'Order Service',
    'services.waPrefix': 'Hi AKV! I would like to order',
    'services.items': [
      { icon: 'palette', title: 'Graphic Design & 3D Maps', desc: 'Educational posters, infographics, packaging dielines, event banners, and 3D isometric maps.', price: 'From IDR 35k', duration: '1-2 days' },
      { icon: 'video', title: 'Event Bumper & Video Editing', desc: 'Corporate stage bumpers, campus seminars, 9:16 product reels, and broadcast-ready edits.', price: 'From IDR 75k', duration: '1-3 days' },
      { icon: 'file', title: 'Documents, Reports & Decks', desc: 'CSR proposal layouts, IMRAD research papers, presentation decks, and ATS/creative CVs.', price: 'From IDR 50k', duration: '1-3 days' },
      { icon: 'globe', title: 'Websites & UI/UX Systems', desc: 'Business landing pages, portfolio sites, and POS or multi-role dashboard interfaces.', price: 'From IDR 350k', duration: '3-7 days' },
      { icon: 'badge', title: 'Branding & Logo', desc: 'Complete visual identity: logo, colors, and guidelines ready to use.', price: 'From IDR 150k', duration: '3-5 days' },
      { icon: 'film', title: 'AI Animation & Motion', desc: '3D AI-assisted educational animations and motion graphics for stories or brand intros.', price: 'From IDR 120k', duration: '2-4 days' },
      { icon: 'sparkles', title: 'AI Visual Branding', desc: 'AI-powered visual exploration guided by a designer\'s touch.', price: 'From IDR 75k', duration: '1-3 days' },
      { icon: 'megaphone', title: 'Social Media Content', desc: 'Carousel feeds and campaign content crafted to stay clean and on-brand.', price: 'From IDR 150k', duration: '2-4 days' },
    ],

    // Pricing
    'pricing.eyebrow': 'Packages & Pricing',
    'pricing.title': 'Pick the Package That Fits You',
    'pricing.desc': 'Transparent starting rates from day one. Need a tailored bundle? Reach out for a free consultation.',
    'pricing.note': 'Final quote depends on brief scope. 50% deposit for package and custom projects.',
    'pricing.customBtn': 'Ask for Custom Quote on WhatsApp',
    'pricing.waPrefix': 'Hi AKV! I am interested in the',
    'pricing.waCustom': 'Hi AKV! I would like to discuss a custom package for my project.',
    'pricing.items': [
      {
        name: 'Starter',
        badge: 'Students & Personal',
        price: 'From IDR 50k',
        unit: 'per project',
        desc: 'Ideal for single deliverables that are sharp, structured, and delivered fast.',
        featured: false,
        ctaLabel: 'Order Starter',
        features: [
          'Choose: Single graphic/poster, ATS-friendly CV, document/deck, or compact portfolio',
          'Estimated turnaround 1-3 business days',
          '2x free minor revisions',
          'High-resolution ready-to-use files (PNG, PDF, WebP, or MP4)',
          'Free brief consultation via WhatsApp',
        ],
      },
      {
        name: 'SME & Creator',
        badge: 'Most Popular',
        price: 'From IDR 250k',
        unit: 'per package',
        desc: 'Built for growing businesses, campus events, and creators seeking consistent visuals.',
        featured: true,
        ctaLabel: 'Choose SME & Creator',
        features: [
          'Social media content pack, event bumper, or promo video editing',
          'Estimated turnaround 3-5 business days',
          '3x guided revisions until it fits',
          'Ready-to-post assets plus editable source files where applicable',
          'Cohesive visual concept and brand color direction',
        ],
      },
      {
        name: 'Brand & Website',
        badge: 'Full Scale',
        price: 'From IDR 500k',
        unit: 'per project',
        desc: 'End-to-end visual identity and responsive website built to convert.',
        featured: false,
        ctaLabel: 'Discuss Custom Scope',
        features: [
          'Full logo & brand guidelines and/or responsive SEO-ready website & UI system',
          'Estimated turnaround 5-10 business days',
          'Milestone-based collaborative revisions',
          'Complete master files plus online launch assistance',
          'Post-handover initial support',
        ],
      },
    ],

    // Portfolio
    'portfolio.eyebrow': 'Portfolio',
    'portfolio.title': 'Work We\'ve Directed',
    'portfolio.desc': 'Selected deliverables crafted for corporate clients, universities, and SMEs.',
    'portfolio.filterAll': 'All',
    'portfolio.viewDetail': 'View Detail',
    'portfolio.viewDetailAria': 'View detail',
    'portfolio.modalClose': 'Close preview',
    'portfolio.modalOrder': 'Order Something Similar',
    'portfolio.modalPlayVideo': 'Play Proof Video',
    'portfolio.modalPreviewDoc': 'Preview Document / Drive',
    'portfolio.modalHideEmbed': 'Back to Thumbnail',
    'portfolio.modalOpenExternal': 'Open Full Deliverable',
    'portfolio.modalOpenOn': 'Open on',
    'portfolio.modalProofHint': 'Full HD deliverables via YouTube or Google Drive are provided according to your project package.',
    'portfolio.modalPlaceholderNote': 'Project preview image is being prepared. Chat with us on WhatsApp to see recent samples.',
    'portfolio.showAll': 'View All Works',
    'portfolio.openFullPage': 'Open Full Portfolio',
    'portfolio.waMsg': 'Hi AKV! I\'m interested in the project',
    'portfolio.filterAriaLabel': 'Filter portfolio categories',
    'portfolio.filters': ['All', 'Video & Bumper', 'Design & UI/UX', 'Documents & Decks'],

    // Dedicated Portfolio Page (/portofolio)
    'portfolioPage.seoTitle': 'Full Portfolio Archive (2024-2026) | AKV - Arah Karya Visual',
    'portfolioPage.seoDesc':
      'Explore AKV individual portfolio archive from 2024 to 2026 in View Folder or View List mode: corporate bumpers, AI animation, vertical reels, logos, posters, UI/UX, CSR proposals, IMRAD papers, and ATS CVs.',
    'portfolioPage.eyebrow': 'Archive Catalog · 2024-2026',
    'portfolioPage.title': 'Every Deliverable We\'ve Directed',
    'portfolioPage.desc':
      'Browse every separated AKV deliverable from 2024 through 2026. Switch between View Folder by discipline or View List to inspect every title and project brief.',
    'portfolioPage.searchLabel': 'Search portfolio',
    'portfolioPage.searchPlaceholder': 'Search works (e.g. SEFIS logo, POS, bumper, CSR, Fishbone)...',
    'portfolioPage.viewModeLabel': 'Catalog view mode',
    'portfolioPage.viewFolder': 'View Folder',
    'portfolioPage.viewList': 'View List',
    'portfolioPage.allFolders': 'All Folders',
    'portfolioPage.folderCountSuffix': 'works',
    'portfolioPage.openFolderHint': 'Open Folder',
    'portfolioPage.emptyTitle': 'No matching projects found',
    'portfolioPage.emptyDesc': 'Try another keyword or reset to view all portfolio categories.',
    'portfolioPage.resetFilter': 'Show All Works',
    'portfolioPage.ctaTitle': 'Want Something Like This for Your Brand or Event?',
    'portfolioPage.ctaDesc':
      'Share your brief and target deadline on WhatsApp, and our team will take it from concept to final launch-ready files.',
    'portfolio.folders': [
      {
        id: 'Video & Bumper',
        title: 'Video & Bumper',
        description: 'Corporate stage bumpers, national seminar openers, AI animated films, and vertical social reels.',
      },
      {
        id: 'Logo & Identitas',
        title: 'Logos & Brand Marks',
        description: 'Vector emblems, organization brand marks, and clean visual identity assets ready for print or digital.',
      },
      {
        id: 'Desain Grafis & Poster',
        title: 'Graphic Design & Posters',
        description: '3D isometric maps, science infographics, competition posters, event banners, and print dielines.',
      },
      {
        id: 'UI/UX & Website',
        title: 'UI/UX & Websites',
        description: 'Multi-role operational dashboards, POS cashier interfaces, stock monitors, and mobile catalog screens.',
      },
      {
        id: 'Dokumen, Buku & Riset',
        title: 'Documents, Books & Research',
        description: 'CSR sponsorship proposals, IMRAD manuscripts, reference books, Fishbone diagrams, and slide decks.',
      },
      {
        id: 'CV ATS & Kreatif',
        title: 'ATS & Creative CVs',
        description: 'Recruiter-ready ATS resumes in English and Indonesian plus modern two-column creative layouts.',
      },
    ],
    'portfolio.items': [
      { id: 1, title: 'PT Smelting x PT Kussan Corporate Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Seamless 30-second 16:9 opening bumper and stage holding screen loop produced for PT Smelting Gresik & PT Kussan.' },
      { id: 2, title: 'BIOSYNC Seminar Bumper (Udayana University)', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Opening motion bumper and official stage key visual created for BIOSYNC 2026 seminar at Udayana University, Bali.' },
      { id: 3, title: 'Kerajaan Gigi 4-Min Educational AI Animation', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Full 4-minute animated story teaching pediatric dental care, combining consistent character design, narration, and subtitles.' },
      { id: 4, title: 'Everderm Vertical Product Promo Reel', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Fast-paced 9:16 social advertisement for Instagram Reels & TikTok featuring kinetic typography and product highlights.' },
      { id: 5, title: 'Taman Botani Sukorambi 3D Isometric Map', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'High-resolution 3D isometric illustrated visitor map charting key attractions and pathways across Taman Botani Sukorambi.' },
      { id: 6, title: 'Plankton & Benthos Sampling Science Infographic', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Field biology poster summarizing plankton sampling procedures, measurement tools, and environmental parameters cleanly.' },
      { id: 7, title: 'SEFIS Organization Brand Logo', category: 'Design & UI/UX', folder: 'Logos & Brand Marks', description: 'Precision vector primary emblem crafted for SEFIS across official merchandise, certificates, and digital profiles.' },
      { id: 8, title: 'Business Owner Analytics Dashboard UI/UX', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Dedicated F&B owner portal interface displaying daily sales metrics, ingredient inventory levels, and team access controls.' },
      { id: 9, title: 'PT Zebra Corporate CSR Proposal Report', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Formal multi-page corporate CSR sponsorship proposal with bespoke cover artwork and structured budget/activity layouts.' },
      { id: 10, title: 'IMRAD Format Research Paper Manuscript', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Structured academic IMRAD layout analyzing algorithm personalization with summary tables, callouts, and standardized citations.' },
      { id: 11, title: 'Institutions & Culture Presentation Deck', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Clean 16:9 widescreen seminar slide deck featuring balanced typographic hierarchy and concise sociocultural visual frameworks.' },
      { id: 12, title: 'Recruiter-Ready Single-Column ATS Resume', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'ATS-optimized one-column CV highlighting quantified accomplishments, clear role timelines, and structured technical skills.' },
      { id: 13, title: 'Poltekkes Tasikmalaya Guest Lecture Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Opening motion bumper produced for the Nutrition Department guest lecture at Poltekkes Kemenkes Tasikmalaya.' },
      { id: 14, title: 'Berkarya Mengukir Harmony Arts Stage Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Stage visual bumper combining cultural heritage themes and dynamic lighting for the Harmony Performing Arts Night.' },
      { id: 15, title: 'FoSSEI Organization Vector Logo', category: 'Design & UI/UX', folder: 'Logos & Brand Marks', description: 'Refined vector emblem redesign for FoSSEI ensuring balanced geometric proportions across large-format banners and print media.' },
      { id: 16, title: 'FPMP Student Forum Official Logo', category: 'Design & UI/UX', folder: 'Logos & Brand Marks', description: 'Official identity emblem designed for Forum Persatuan Mahasiswa Pamekasan (FPMP) built crisp from banner print to social avatar.' },
      { id: 17, title: 'National Defense Civic Education Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Public awareness infographic poster presenting daily national defense civic values in clear illustrated sections.' },
      { id: 18, title: 'Starlight Fest Voice & News Competition Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Event competition poster for UMJ Communication Studies Starlight Fest showcasing registration details and prize info.' },
      { id: 19, title: 'FK UMM Ambassador Campaign Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Custom Wonderland-themed illustrated campaign poster and event backdrop crafted for the FK UMM Ambassador selection.' },
      { id: 20, title: 'Berrynice Indonesia Gadget Promo Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Commercial promotional flyer for preloved electronics trade-in service featuring device mockups and key selling highlights.' },
      { id: 21, title: 'FMCG Product Packaging & Print Dieline', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Print-ready box packaging dieline complete with fold lines, nutritional label hierarchy, and front panel composition.' },
      { id: 22, title: 'Campus BOT Event Banner & Key Visual', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'High-contrast main event banner and promotional artwork created for Basic of Training student orientation activities.' },
      { id: 23, title: 'HAKI A1 Research & System Concept Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Large-format A1 Intellectual Property exhibition poster outlining software system workflows and key research insights.' },
      { id: 24, title: 'Point of Sale (POS) Cashier Screen UI/UX', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Streamlined cashier ordering terminal interface designed for rapid menu selection, quantity updates, and instant checkout calculations.' },
      { id: 25, title: 'Kitchen Ingredient Tracking UI/UX Screen', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Role-specific kitchen operational view allowing staff to log ingredient usage synced directly with inventory management.' },
      { id: 26, title: 'Mobile Skincare Shopping Catalog UI', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Clean mobile commerce screen layout displaying skincare categories, clear price tags, and intuitive navigation controls.' },
      { id: 27, title: 'LKMM 10-Chapter Reference Book Draft', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Complete 10-chapter medical student leadership training manuscript with structured table of contents and clean textbook styling.' },
      { id: 28, title: 'Sentiment Analysis Fishbone Literature Map', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Ishikawa fishbone research roadmap clustering six foundational Naive Bayes & TF-IDF literature themes concisely.' },
      { id: 29, title: 'Academic Fishbone Research Gap Roadmap', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Systematic Ishikawa diagram mapping prior studies, feature engineering clusters, and research contribution gaps.' },
      { id: 30, title: 'Physical Chemistry Solubility Lecture Slides', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Editorial-toned pharmacy lecture slide deck presenting solubility concepts and illustrated diagrams with clear visual breathing room.' },
      { id: 31, title: 'Modern Two-Column Creative CV', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'Contemporary split-column visual resume tailored for digital and creative roles separating skills, bio, and experience cleanly.' },
      { id: 32, title: 'Fresh Graduate Indonesian ATS CV', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'Polished single-page Indonesian ATS CV highlighting university organization leadership, creative workshops, and project outputs.' },
      { id: 33, title: 'International Format English ATS CV', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'English-language ATS resume crafted with curated action verbs and global typographic spacing ready for multinational applications.' },
    ],

    // Process
    'process.eyebrow': 'Our process',
    'process.title': 'Five Steps to the Final Visual',
    'process.desc': 'A clear workflow so you always know where your project stands.',
    'process.steps': [
      { num: '01', title: 'Discussion & Brief', desc: 'Tell us your needs and goals, we listen and note the details.' },
      { num: '02', title: 'Research & Concept', desc: 'We research references and craft the most fitting visual direction.' },
      { num: '03', title: 'Visual Execution', desc: 'Design begins, and we keep you updated on progress.' },
      { num: '04', title: 'Revision', desc: 'Your feedback is refined until the result is exactly right.' },
      { num: '05', title: 'Final & Delivery', desc: 'Final files delivered in formats ready to use.' },
    ],

    // Why AKV
    'why.eyebrow': 'Why AKV',
    'why.title': 'Not Just Done, But Directed',
    'why.desc': 'Four things we uphold in every project, no matter the scale.',
    'why.benefits': [
      { icon: 'compass', title: 'Visual Strategy', desc: 'Every piece starts with a clear direction, not just looks.' },
      { icon: 'gem', title: 'Quality Design', desc: 'Details polished, hierarchy maintained, final result on-brand.' },
      { icon: 'chat', title: 'Clear Communication', desc: 'Transparent progress and simple language, no confusing jargon.' },
      { icon: 'zap', title: 'Efficient Process', desc: 'Streamlined workflow so projects finish on time.' },
    ],

    // Testimonials
    'testimonials.eyebrow': 'Testimonials',
    'testimonials.title': 'What Our Clients Say',
    'testimonials.desc': 'Stories from AKV clients. Names are partially masked for privacy.',
    'testimonials.items': [
      { role: 'Corporate Event Team', project: 'Bumper & Holding Screen', quote: 'The 16:9 opening bumper and seamless holding screen loop ran smoothly on stage, with quick revisions before event day.' },
      { role: 'National Seminar Committee', project: 'BIOSYNC Seminar Bumper', quote: 'Motion graphics and key visuals stayed cohesive from promo feeds to the main LED screen, backed by clear brief guidance.' },
      { role: 'University Researcher', project: 'IMRAD Paper Layout', quote: 'Our IMRAD manuscript, summary tables, and defense deck came out structured, clean, and ready for academic review.' },
      { role: 'Tourism Park Manager', project: '3D Isometric Map', quote: 'The 3D isometric visitor map helps guests quickly navigate park zones with a crisp, welcoming visual style.' },
      { role: 'Fresh Graduate Candidate', project: 'ATS & Creative CV Pack', quote: 'Received both a clean recruiter-friendly ATS resume and a creative two-column layout. My experience reads much sharper now.' },
      { role: 'Skincare Brand Owner', project: '9:16 Product Reel', quote: 'The vertical product reel feels lively, with clean motion captions highlighting key benefits clearly on mobile screens.' },
    ],

    // FAQ
    'faq.eyebrow': 'FAQ',
    'faq.title': 'Frequently Asked Questions',
    'faq.desc': 'Quick answers about ordering, deposits, revisions, turnaround time, and final file delivery.',
    'faq.ctaText': 'Still have questions?',
    'faq.ctaBtn': 'Ask directly on WhatsApp',
    'faq.items': [
      {
        question: 'How do I order a service from AKV?',
        answer: 'Click the order button on any service or package to chat directly on WhatsApp. Share your brief, references, and target deadline, and we will send a clear quote and timeline before starting.',
      },
      {
        question: 'How does payment work? Is a deposit available?',
        answer: 'Yes. For package and custom projects, work begins after a 50% deposit, with the remaining balance due once you approve the final preview before master file delivery.',
      },
      {
        question: 'How many revisions are included?',
        answer: 'Starter includes 2 minor revisions, SME & Creator includes 3 guided revisions, and Brand & Website includes milestone-based revisions covering copy, color, or layout refinements within the initial brief.',
      },
      {
        question: 'How long does delivery usually take?',
        answer: 'Single graphics, CVs, and short video edits usually take 1-3 business days. Branding and content bundles take 3-5 business days, while websites take 3-10 business days depending on scope.',
      },
      {
        question: 'What file formats will I receive?',
        answer: 'You receive high-resolution ready-to-use files (PNG, PDF, WebP, or MP4). For branding, SME, and website packages, editable files or source code are included as agreed.',
      },
      {
        question: 'Do you work with students, SMEs, and urgent deadlines?',
        answer: 'Yes, we regularly support students, campus organizations, SMEs, and personal brands with friendly rates. Let us know your deadline during the brief chat so we can check slot availability.',
      },
    ],

    // Floating WA
    'floatingWa.label': 'WhatsApp Chat',
    'floatingWa.shortLabel': 'Chat AKV',
    'floatingWa.ariaLabel': 'Start a consultation on AKV WhatsApp',

    // CTA
    'cta.title': 'Have an Idea to Visualize?',
    'cta.desc': 'Tell us what you need, start a project with AKV.',
    'cta.btn1': 'Start Project',
    'cta.btn2': 'Contact AKV',
    'cta.pegiAlt': 'Pegi holding a megaphone, inviting you to start a project with AKV',

    // Footer
    'footer.tagline': 'Direct Your Content, We Handle the Visuals.',
    'footer.brandDesc': 'AKV, Arah Karya Visual. Creative services for students, organizations, SMEs, and personal brands. Established 2023.',
    'footer.navCol': 'Navigation',
    'footer.servicesCol': 'Services',
    'footer.socialCol': 'Social Media',
    'footer.copyright': 'All rights reserved.',
    'footer.admin': 'Admin Area',

    // Error / 404
    'error.eyebrow': 'Something Went Wrong',
    'error.title1': 'Oops, something ',
    'error.title2': 'broke.',
    'error.desc': 'The page ran into a problem. Try reloading or go back to the homepage.',
    'error.reload': 'Reload',
    'error.home': 'Go Home',

    'notFound.pageTitle': '404 - Page Not Found | AKV',
    'notFound.eyebrow': 'Error 404',
    'notFound.title1': 'Oops, this page ',
    'notFound.title2': 'doesn\'t exist.',
    'notFound.desc': 'The page or URL you visited was not found on AKV\'s site. Let\'s head back home!',
    'notFound.btn': 'Back to Home',
    'notFound.pegiAlt': 'Pegi pointing, AKV mascot',

    // WhatsApp default
    'wa.default': 'Hi AKV! I would like to consult and start a project.',

    // Language switcher
    'lang.switch': 'ID',
  },
}

/** Get translated string or array by key. */
export function t(locale, key) {
  return strings[locale]?.[key] ?? strings.id[key] ?? key
}
