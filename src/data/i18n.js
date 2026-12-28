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
    'seo.title': 'Jasa Desain Grafis, Bumper Video & Website | AKV Visual',
    'seo.description': 'Studio kreatif AKV (Arah Karya Visual): jasa desain grafis, bumper acara, editing video, dokumen, dan website mulai Rp 30rb. Cek 44+ portofolio.',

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
    'hero.eyebrow': 'Studio Kreatif · Est 2023',
    'hero.headline1': 'Arahkan Konten,',
    'hero.headline2': 'Urus Visual.',
    'hero.desc': 'AKV mengerjakan desain grafis, bumper acara, editing video, dokumen, dan website dari brief awal sampai file siap pakai.',
    'hero.cta1': 'Mulai Proyek',
    'hero.cta2': 'Lihat Paket Harga',
    'hero.trust': ['Diskusi brief gratis', 'Revisi jelas', 'Harga di awal'],
    'hero.card1.title': 'Desain & Peta 3D',
    'hero.card1.desc': 'Poster, logo, kemasan & ilustrasi',
    'hero.card2.title': 'Bumper, Video & AI',
    'hero.card2.desc': 'Bumper acara, reels & animasi',
    'hero.card3.title': 'Dokumen, Web & UI',
    'hero.card3.desc': 'Laporan CSR, riset & website',
    'hero.serviceCount': '9 layanan kreatif siap dipesan',
    'hero.viewPortfolio': 'Lihat Portofolio',
    'hero.paletteLabel': 'Palet warna',
    'hero.scrollLabel': 'Scroll website-nya, Cuy!',
    'hero.scrollAriaLabel': 'Gulir ke bagian tentang AKV',
    'hero.ariaLabel': 'Beranda AKV',
    'hero.pegiWaveAlt': 'Pegi, maskot AKV, melambaikan tangan',
    'hero.pegiPresentAlt': 'Pegi, maskot AKV, mempresentasikan layanan AKV',

    // About
    'about.eyebrow': 'Tentang AKV',
    'about.title': 'Kenalan Dengan AKV',
    'about.p1Prefix': 'AKV adalah ',
    'about.p1Brand': 'Arah Karya Visual',
    'about.p1Suffix': ', studio desain di Mojokerto yang menangani desain grafis, bumper acara, video, dokumen, dan website untuk pelajar, kampus, UMKM, sampai perusahaan.',
    'about.p2': 'Kami mengerjakan proyek langsung bersama klien sejak diskusi brief. Kamu tahu estimasi harga, jadwal selesai, dan jatah revisi sebelum produksi berjalan.',
    'about.since': 'Berdiri',
    'about.pegiAlt': 'Pegi memegang tablet bertuliskan AKV',

    // Services
    'services.eyebrow': 'Layanan',
    'services.title': 'Layanan Desain, Video & Web',
    'services.desc': 'Pilih layanan yang kamu butuhkan, dari poster satuan, bumper panggung, dokumen riset, sampai website.',
    'services.orderBtn': 'Pesan Layanan',
    'services.waPrefix': 'Halo AKV! Saya tertarik memesan layanan',
    'services.items': [
      { icon: 'palette', title: 'Desain Grafis & Peta 3D', desc: 'Poster edukasi, infografis, kemasan dieline, banner event, hingga peta ilustrasi 3D.', price: 'Mulai Rp 35rb', duration: '1-2 hari' },
      { icon: 'video', title: 'Bumper Acara', desc: 'Video pembuka dan layar panggung untuk seminar kampus, gathering, dan acara korporat.', price: 'Mulai Rp 50rb', duration: '1-3 hari' },
      { icon: 'film', title: 'Editing Video & Reels', desc: 'Reels produk 9:16, TikTok, dan video profil dengan potongan rapi dan subtitle jelas.', price: 'Mulai Rp 30rb', duration: '1-3 hari' },
      { icon: 'file', title: 'Dokumen, Laporan & PPT', desc: 'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, dan buku siap cetak.', price: 'Mulai Rp 50rb', duration: '1-3 hari' },
      { icon: 'globe', title: 'Website & UI/UX Sistem', desc: 'Landing page bisnis, website portofolio, hingga desain UI dashboard & sistem kasir.', price: 'Mulai Rp 350rb', duration: '3-7 hari' },
      { icon: 'badge', title: 'Branding dan Logo', desc: 'Logo utama, palet warna, dan panduan pemakaian agar brand konsisten di cetak maupun digital.', price: 'Mulai Rp 150rb', duration: '3-5 hari' },
      { icon: 'film', title: 'Animasi AI & Motion', desc: 'Animasi cerita edukasi 3D dan motion graphic untuk pembuka acara atau intro brand.', price: 'Mulai Rp 120rb', duration: '2-4 hari' },
      { icon: 'layers', title: 'Visual Kampanye & Konsep', desc: 'Eksplorasi visual konsep kampanye dan key visual produk dengan arahan warna dan layout dari desainer.', price: 'Mulai Rp 75rb', duration: '1-3 hari' },
      { icon: 'megaphone', title: 'Konten Media Sosial', desc: 'Desain feed carousel dan materi promo Instagram atau TikTok sesuai palet warna brand.', price: 'Mulai Rp 150rb', duration: '2-4 hari' },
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
      { id: 34, title: 'Bumper Showcase Mudipat Kelas 3B Baghdad', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 35, title: 'Bumper Showcase Mudipat Kelas 5D Moscow', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 36, title: 'Bumper Banten Phoria 2.0 FKIP Untirta', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 37, title: 'Bumper Natal PERMATA GBKP Runggun Sidikalang', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 38, title: 'Bumper HUT Satpam ke-46 PT Smelting', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 39, title: 'Bumper PORSENI 2026 SMK Pelayaran Lintas Nusantara', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 40, title: 'Video Teks Natal Immanuel', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 41, title: 'Bumper New Year Celebration 2027 BNI', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 42, title: 'Bumper CARDION 2027 The Lost Ocean Expedition', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 43, title: 'Bumper Suksesi 2027 Mahasiswa Kimia Undiksha', category: 'Video & Bumper', folder: 'Video & Bumper' },
      { id: 44, title: 'Bumper Pemilihan Duta Kampus Darmajaya 2027', category: 'Video & Bumper', folder: 'Video & Bumper' },
    ],

    // Process
    'process.eyebrow': 'Alur Kerja',
    'process.title': 'Lima Tahap Pengerjaan',
    'process.desc': 'Urutan kerja yang jelas supaya kamu tahu proyekmu sudah sampai tahap mana.',
    'process.steps': [
      { num: '01', title: 'Diskusi & Brief', desc: 'Kirim kebutuhan, ukuran file, referensi, dan deadline lewat WhatsApp atau form order.' },
      { num: '02', title: 'Konsep & Sketsa', desc: 'Kami susun arahan warna, tipografi, dan alur visual sebelum masuk eksekusi penuh.' },
      { num: '03', title: 'Produksi', desc: 'Desain, animasi, atau koding dikerjakan dan progresnya kami kabari berkala.' },
      { num: '04', title: 'Revisi', desc: 'Kamu cek pratinjau hasil, lalu kami rapikan bagian yang perlu disesuaikan.' },
      { num: '05', title: 'File Final', desc: 'Setelah disetujui dan lunas, file resolusi tinggi langsung kami kirim siap pakai.' },
    ],

    // Why AKV
    'why.eyebrow': 'Cara Kerja AKV',
    'why.title': 'Kenapa Klien Balik Lagi',
    'why.desc': 'Empat standar yang kami pegang dari pesanan satuan sampai proyek instansi.',
    'why.benefits': [
      { icon: 'compass', title: 'Brief Jelas di Awal', desc: 'Kami mulai dari tujuan acara, target audiens, dan ukuran layar sebelum masuk tahap desain.' },
      { icon: 'gem', title: 'Siap Cetak & Tayang', desc: 'Proporsi teks, kontras warna, dan resolusi file kami cek ulang sebelum serah terima.' },
      { icon: 'chat', title: 'Progres Terpantau', desc: 'Update pengerjaan dikirim lewat WhatsApp dan order bumper bisa dilacak langsung pakai kode order.' },
      { icon: 'zap', title: 'Jadwal Disepakati', desc: 'Estimasi tanggal selesai kami kunci sejak DP masuk dan dijaga sampai file master diterima.' },
    ],

    // Bukti karya video
    'videoProof.eyebrow': 'Bukti Karya',
    'videoProof.title': 'Tonton Langsung Hasil Bumpernya',
    'videoProof.desc': 'Bumper dan video pesanan klien AKV. Klik salah satu untuk memutarnya.',
    'videoProof.playAria': 'Putar video',
    'videoProof.showAll': 'Lihat Semua Video',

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
    'cta.btn2': 'Tanya di WhatsApp',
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
    'seo.title': 'Graphic Design, Event Bumper Video & Web Studio | AKV',
    'seo.description': 'AKV (Arah Karya Visual) creative studio: graphic design, event bumpers, video editing, documents, and websites from IDR 30k. Browse 44+ deliverables.',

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
    'hero.eyebrow': 'Creative Studio · Est 2023',
    'hero.headline1': 'Direct Your Content,',
    'hero.headline2': 'We Handle the Visuals.',
    'hero.desc': 'AKV handles graphic design, event bumpers, video editing, documents, and websites from initial brief to ready-to-use files.',
    'hero.cta1': 'Start Project',
    'hero.cta2': 'See Pricing',
    'hero.trust': ['Free brief chat', 'Clear revisions', 'Upfront pricing'],
    'hero.card1.title': 'Design & 3D Maps',
    'hero.card1.desc': 'Posters, logos, packaging & maps',
    'hero.card2.title': 'Bumpers, Video & AI',
    'hero.card2.desc': 'Event bumpers, reels & animation',
    'hero.card3.title': 'Docs, Web & UI',
    'hero.card3.desc': 'CSR decks, papers & sites',
    'hero.serviceCount': '9 creative services ready to book',
    'hero.viewPortfolio': 'View Portfolio',
    'hero.paletteLabel': 'Color palette',
    'hero.scrollLabel': 'Scroll down!',
    'hero.scrollAriaLabel': 'Scroll to about section',
    'hero.ariaLabel': 'AKV Home',
    'hero.pegiWaveAlt': 'Pegi, AKV mascot, waving hello',
    'hero.pegiPresentAlt': 'Pegi, AKV mascot, presenting AKV services',

    // About
    'about.eyebrow': 'About AKV',
    'about.title': 'Meet the Studio',
    'about.p1Prefix': 'AKV stands for ',
    'about.p1Brand': 'Arah Karya Visual',
    'about.p1Suffix': ', a creative studio in Mojokerto handling graphic design, event bumpers, video editing, documents, and websites for students, campus committees, SMEs, and companies.',
    'about.p2': 'You talk directly with the designers from the first brief. We confirm pricing, turnaround time, and revision rounds before production starts.',
    'about.since': 'Since',
    'about.pegiAlt': 'Pegi holding a tablet with AKV written on it',

    // Services
    'services.eyebrow': 'Services',
    'services.title': 'Design, Video & Web Services',
    'services.desc': 'Pick the deliverable you need, from a single poster or stage bumper to research layouts and websites.',
    'services.orderBtn': 'Order Service',
    'services.waPrefix': 'Hi AKV! I would like to order',
    'services.items': [
      { icon: 'palette', title: 'Graphic Design & 3D Maps', desc: 'Educational posters, infographics, packaging dielines, event banners, and 3D isometric maps.', price: 'From IDR 35k', duration: '1-2 days' },
      { icon: 'video', title: 'Event Bumpers', desc: 'Opening videos and stage screens for campus seminars, gatherings, and corporate events.', price: 'From IDR 50K', duration: '1-3 days' },
      { icon: 'film', title: 'Video & Reels Editing', desc: '9:16 product reels, TikTok, and profile videos with clean cuts and clear subtitles.', price: 'From IDR 30K', duration: '1-3 days' },
      { icon: 'file', title: 'Documents, Reports & Decks', desc: 'CSR proposal layouts, IMRAD research papers, presentation decks, and print-ready books.', price: 'From IDR 50k', duration: '1-3 days' },
      { icon: 'globe', title: 'Websites & UI/UX Systems', desc: 'Business landing pages, portfolio sites, and POS or multi-role dashboard interfaces.', price: 'From IDR 350k', duration: '3-7 days' },
      { icon: 'badge', title: 'Branding & Logo', desc: 'Primary logo, color palette, and practical usage guide for print and digital channels.', price: 'From IDR 150k', duration: '3-5 days' },
      { icon: 'film', title: 'AI Animation & Motion', desc: '3D educational story animations and motion graphics for stage openers or brand intros.', price: 'From IDR 120k', duration: '2-4 days' },
      { icon: 'layers', title: 'Campaign Visuals & Concepts', desc: 'Campaign key visuals and concept art directed by our designers for color and layout accuracy.', price: 'From IDR 75k', duration: '1-3 days' },
      { icon: 'megaphone', title: 'Social Media Content', desc: 'Instagram carousel templates and TikTok campaign visuals matched to your brand colors.', price: 'From IDR 150k', duration: '2-4 days' },
    ],

    // Pricing
    'pricing.eyebrow': 'Packages & Pricing',
    'pricing.title': 'Pick the Package That Fits You',
    'pricing.desc': 'Upfront starting prices before we start. Need a custom mix of services? Chat with us on WhatsApp first.',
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
        desc: 'For single deliverables like a poster, document, slide deck, or compact portfolio.',
        featured: false,
        ctaLabel: 'Order Starter',
        features: [
          'Pick one: Poster/Graphic, Document/Deck, or compact portfolio',
          'Turnaround 1-3 business days',
          '2x free minor revisions',
          'High-resolution files ready to use (PNG, PDF, WebP, or MP4)',
          'Free brief chat via WhatsApp',
        ],
      },
      {
        name: 'SME & Creator',
        badge: 'Most Popular',
        price: 'From IDR 250k',
        unit: 'per package',
        desc: 'For small businesses, campus events, and regular social content that needs a consistent look.',
        featured: true,
        ctaLabel: 'Choose SME & Creator',
        features: [
          'Social content pack, event bumper, or promo video editing',
          'Turnaround 3-5 business days',
          '3x revisions based on the agreed brief',
          'Ready-to-post files plus editable source files where needed',
          'Consistent color palette and layout across assets',
        ],
      },
      {
        name: 'Brand & Website',
        badge: 'Full Scale',
        price: 'From IDR 500k',
        unit: 'per project',
        desc: 'Complete brand identity paired with a responsive landing page or portfolio website.',
        featured: false,
        ctaLabel: 'Discuss Custom Scope',
        features: [
          'Logo & brand guide and/or responsive SEO-ready website & UI system',
          'Turnaround 5-10 business days',
          'Stage-by-stage revisions during production',
          'Full master files plus deployment assistance',
          'Initial post-launch adjustments',
        ],
      },
    ],

    // Portfolio
    'portfolio.eyebrow': 'Portfolio',
    'portfolio.title': 'Work We\'ve Directed',
    'portfolio.desc': 'Selected deliverables produced for corporate clients, universities, and SMEs.',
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
      { id: 1, title: 'PT Smelting x PT Kussan Corporate Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: '30-second 16:9 opening bumper and stage holding screen loop produced for PT Smelting Gresik & PT Kussan.' },
      { id: 2, title: 'BIOSYNC Seminar Bumper (Udayana University)', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Opening motion bumper and stage key visual made for the BIOSYNC 2026 seminar at Udayana University, Bali.' },
      { id: 3, title: 'Kerajaan Gigi 4-Min Educational AI Animation', category: 'Video & Bumper', folder: 'Video & Bumper', description: '4-minute animated story teaching kids dental hygiene with consistent characters, voice narration, and subtitles.' },
      { id: 4, title: 'Everderm Vertical Product Promo Reel', category: 'Video & Bumper', folder: 'Video & Bumper', description: '9:16 product reel for Instagram Reels & TikTok with bold motion captions and product benefit callouts.' },
      { id: 5, title: 'Taman Botani Sukorambi 3D Isometric Map', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'High-resolution 3D isometric visitor map marking park attractions and walkways at Taman Botani Sukorambi.' },
      { id: 6, title: 'Plankton & Benthos Sampling Science Infographic', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Field biology poster summarizing plankton sampling steps, measuring tools, and water parameters.' },
      { id: 7, title: 'SEFIS Organization Brand Logo', category: 'Design & UI/UX', folder: 'Logos & Brand Marks', description: 'Vector primary emblem made for SEFIS across merchandise, certificates, and social profiles.' },
      { id: 8, title: 'Business Owner Analytics Dashboard UI/UX', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'F&B owner dashboard displaying daily sales totals, ingredient stock status, and staff role controls.' },
      { id: 9, title: 'PT Zebra Corporate CSR Proposal Report', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Multi-page corporate CSR sponsorship proposal with custom cover art, activity schedules, and budget tables.' },
      { id: 10, title: 'IMRAD Format Research Paper Manuscript', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Academic IMRAD paper layout on algorithm personalization with summary tables, notes, and formatted citations.' },
      { id: 11, title: 'Institutions & Culture Presentation Deck', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: '16:9 seminar slide deck with clear heading hierarchy and concise bullet layouts.' },
      { id: 12, title: 'Single-Column ATS Resume', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'One-column ATS resume organizing work history, measurable outcomes, and technical skills for recruiter screening.' },
      { id: 13, title: 'Poltekkes Tasikmalaya Guest Lecture Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Opening motion bumper for the Nutrition Department guest lecture at Poltekkes Kemenkes Tasikmalaya.' },
      { id: 14, title: 'Berkarya Mengukir Harmony Arts Stage Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Stage visual bumper with cultural motifs and stage lighting for the Harmony Performing Arts Night.' },
      { id: 15, title: 'FoSSEI Organization Vector Logo', category: 'Design & UI/UX', folder: 'Logos & Brand Marks', description: 'Vector emblem redesign for FoSSEI with balanced proportions for large banners and print.' },
      { id: 16, title: 'FPMP Student Forum Official Logo', category: 'Design & UI/UX', folder: 'Logos & Brand Marks', description: 'Official emblem for Forum Persatuan Mahasiswa Pamekasan (FPMP), sized from stage banners to social avatars.' },
      { id: 17, title: 'National Defense Civic Education Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Public infographic poster breaking down daily civic defense principles into readable illustrated blocks.' },
      { id: 18, title: 'Starlight Fest Voice & News Competition Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Event competition poster for UMJ Communication Studies Starlight Fest listing fees, categories, and registration.' },
      { id: 19, title: 'FK UMM Ambassador Campaign Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Illustrated Wonderland-themed campaign poster and backdrop for the FK UMM Ambassador selection.' },
      { id: 20, title: 'Berrynice Indonesia Gadget Promo Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Commercial flyer for a preloved electronics store featuring device mockups and key trade-in benefits.' },
      { id: 21, title: 'FMCG Product Packaging & Print Dieline', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'Print-ready box packaging dieline with fold lines, ingredient labels, and front-panel layout.' },
      { id: 22, title: 'Campus BOT Event Banner & Key Visual', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'High-contrast main banner and print materials for the Basic of Training student orientation.' },
      { id: 23, title: 'HAKI A1 Research & System Concept Poster', category: 'Design & UI/UX', folder: 'Graphic Design & Posters', description: 'A1 Intellectual Property exhibition poster outlining system architecture, workflow, and research findings.' },
      { id: 24, title: 'Point of Sale (POS) Cashier Screen UI/UX', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Cashier ordering screen built for quick menu input, item quantities, and automatic total calculation.' },
      { id: 25, title: 'Kitchen Ingredient Tracking UI/UX Screen', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Kitchen staff screen for logging ingredient usage per dish, linked directly to inventory records.' },
      { id: 26, title: 'Mobile Skincare Shopping Catalog UI', category: 'Design & UI/UX', folder: 'UI/UX & Websites', description: 'Mobile catalog screen displaying skincare products, price tags, and back/next category controls.' },
      { id: 27, title: 'LKMM 10-Chapter Reference Book Draft', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: '10-chapter medical student leadership textbook draft with structured table of contents and sub-chapters.' },
      { id: 28, title: 'Sentiment Analysis Fishbone Literature Map', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Ishikawa fishbone diagram grouping six Naive Bayes & TF-IDF prior study clusters.' },
      { id: 29, title: 'Academic Fishbone Research Gap Roadmap', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Ishikawa research roadmap mapping prior papers, feature methods, and research gaps.' },
      { id: 30, title: 'Physical Chemistry Solubility Lecture Slides', category: 'Documents & Decks', folder: 'Documents, Books & Research', description: 'Pharmacy lecture slide deck explaining solubility principles with calm colors and clean diagrams.' },
      { id: 31, title: 'Modern Two-Column Creative CV', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'Two-column visual CV for creative and digital applicants separating profile, skills, and work history.' },
      { id: 32, title: 'Fresh Graduate Indonesian ATS CV', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'One-page Indonesian ATS CV organizing campus leadership, creative workshops, and project outputs.' },
      { id: 33, title: 'International Format English ATS CV', category: 'Documents & Decks', folder: 'ATS & Creative CVs', description: 'One-page English ATS resume written with strong action verbs and clean international formatting.' },
      { id: 34, title: 'Mudipat Showcase Bumper, Class 3B Baghdad', category: 'Video & Bumper', folder: 'Video & Bumper', description: '30-second opener for the Mudipat class 3B Baghdad showcase and art performance, with an open-book scene, illustrated children, and a countdown.' },
      { id: 35, title: 'Mudipat Showcase Bumper, Class 5D Moscow', category: 'Video & Bumper', folder: 'Video & Bumper', description: '30-second 4K opener for the Mudipat class 5D Moscow showcase, set on an Indian-style stage with red drapes, golden arches, and 3D titles.' },
      { id: 36, title: 'Banten Phoria 2.0 Bumper (FKIP Untirta)', category: 'Video & Bumper', folder: 'Video & Bumper', description: '4K opener for the Banten Phoria 2.0 cultural event at FKIP Untirta, built with wayang figures, gunungan, and blue cloud ornaments.' },
      { id: 37, title: 'PERMATA GBKP Sidikalang Christmas Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: '75-second Christmas celebration opener on the Don\'t Skip theme, telling the story of Luke 2:51-52 in red scenes and gold type.' },
      { id: 38, title: 'PT Smelting 46th Security Anniversary Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Fast-paced opener for the 46th security anniversary (Tanggapversary) at PT Smelting, introducing each competition and the event theme.' },
      { id: 39, title: 'PORSENI 2026 Bumper (SMK Pelayaran Lintas Nusantara)', category: 'Video & Bumper', folder: 'Video & Bumper', description: '20-second carnival-style opener for PORSENI 2026 at SMK Pelayaran Lintas Nusantara Barru, featuring 17 competitions and a team parade.' },
      { id: 40, title: 'Immanuel Christmas Text Video', category: 'Video & Bumper', folder: 'Video & Bumper', description: '1 minute 44 second text video for a Christmas service, with gold typography following the nativity narration.' },
      { id: 41, title: 'BNI New Year Celebration 2027 Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: '45-second Nusantara-themed opener for the BNI Cluster HR Muhammad New Year Celebration 2027, with traditional houses, fireworks, and 15 outlet reveals.' },
      { id: 42, title: 'CARDION 2027 The Lost Ocean Expedition Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: '4K 60 fps opening animation for CARDION 2027 with an ocean expedition theme, from an old map and compass to two mascots unrolling the title scroll.' },
      { id: 43, title: 'Undiksha Chemistry Students 2027 Election Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: 'Opener for the 2027 student election campaign of Undiksha chemistry students, with Balinese gates, frangipani, and a soft blue backdrop.' },
      { id: 44, title: 'Darmajaya Campus Ambassador 2027 Bumper', category: 'Video & Bumper', folder: 'Video & Bumper', description: '4K opener for the Darmajaya Campus Ambassador 2027 selection on the Emerge to Inspire theme, with wayang figures, gunungan, and a blue stage.' },
    ],

    // Process
    'process.eyebrow': 'Workflow',
    'process.title': 'Five Steps From Brief to Files',
    'process.desc': 'A clear sequence so you always know what happens next.',
    'process.steps': [
      { num: '01', title: 'Discussion & Brief', desc: 'Send your goals, dimensions, references, and deadline via WhatsApp or the order form.' },
      { num: '02', title: 'Concept & Layout', desc: 'We map out colors, typography, and scene flow before full execution.' },
      { num: '03', title: 'Production', desc: 'Design, animation, or code runs while we share regular progress updates.' },
      { num: '04', title: 'Revision', desc: 'Review the draft and tell us what needs adjusting until it matches the brief.' },
      { num: '05', title: 'Final Files', desc: 'Once approved and settled, we send high-resolution files ready to publish.' },
    ],

    // Why AKV
    'why.eyebrow': 'How We Work',
    'why.title': 'Why Clients Come Back',
    'why.desc': 'Four habits we keep on every order, from a single poster to an agency event.',
    'why.benefits': [
      { icon: 'compass', title: 'Clear Brief First', desc: 'We start from your event goal, audience, and screen size before opening design tools.' },
      { icon: 'gem', title: 'Ready to Print & Air', desc: 'We check text legibility, color contrast, and export resolution before handing over files.' },
      { icon: 'chat', title: 'Tracked Progress', desc: 'You get updates on WhatsApp and can track bumper orders live using your order code.' },
      { icon: 'zap', title: 'Agreed Deadlines', desc: 'We lock the delivery date once your deposit arrives and stick to it.' },
    ],

    // Bukti karya video
    'videoProof.eyebrow': 'Proof of Work',
    'videoProof.title': 'Watch the Finished Bumpers',
    'videoProof.desc': 'Bumpers and videos ordered by AKV clients. Pick one to play it.',
    'videoProof.playAria': 'Play video',
    'videoProof.showAll': 'See All Videos',

    // Testimonials
    'testimonials.eyebrow': 'Testimonials',
    'testimonials.title': 'What Our Clients Say',
    'testimonials.desc': 'Feedback from AKV clients. Names are masked for privacy.',
    'testimonials.items': [
      { role: 'Corporate Event Team', project: 'Bumper & Holding Screen', quote: 'The 16:9 opening bumper and holding screen loop played cleanly on stage, and our pre-event edits were turned around fast.' },
      { role: 'National Seminar Committee', project: 'BIOSYNC Seminar Bumper', quote: 'From promo posters to the main LED screen, the colors and motion matched well. Easy to coordinate from the initial brief.' },
      { role: 'University Researcher', project: 'IMRAD Paper Layout', quote: 'Our IMRAD manuscript, summary tables, and defense slides followed campus formatting and were ready to present.' },
      { role: 'Tourism Park Manager', project: '3D Isometric Map', quote: 'Visitors can read the 3D isometric map right away. Walkways and park zones stand out without looking crowded.' },
      { role: 'Fresh Graduate Candidate', project: 'ATS & Creative CV Pack', quote: 'Got both a one-column ATS CV for job portals and a two-column creative version for my portfolio. Much easier for recruiters to scan.' },
      { role: 'Skincare Brand Owner', project: '9:16 Product Reel', quote: 'The 9:16 reel fits mobile screens well. Benefit callouts stay readable and the pacing holds attention.' },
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
        answer: 'Click the order button on any service or package and fill in the short form. You get an order code right away, then we confirm the price and timeline on WhatsApp before starting. Not sure yet? You can also ask us on WhatsApp first.',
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
        answer: 'Single graphics, documents, and short video edits usually take 1-3 business days. Branding and content bundles take 3-5 business days, while websites take 3-10 business days depending on scope.',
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
    'cta.btn2': 'Ask on WhatsApp',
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
