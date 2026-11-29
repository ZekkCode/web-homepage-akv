/**
 * ====================================================================
 *  KONTEN & KONTAK — DATA BAWAAN SITUS AKV
 *  Semua teks, link kontak, layanan, paket harga, portofolio, FAQ,
 *  dan testimoni diatur dari file ini. Perubahan via dashboard admin
 *  disimpan ke Supabase (dengan cache localStorage) dan menimpa nilai ini.
 * ====================================================================
 */

export const contact = {
  whatsapp: '0881081772005',
  instagram: 'https://instagram.com/akuvisual.id',
  tiktok: 'https://tiktok.com/@akuvisual.id',
  email: 'zakariamujur6@gmail.com',
}

export const navLinks = [
  { label: 'Beranda', href: '#beranda' },
  { label: 'Layanan', href: '#layanan' },
  { label: 'Paket', href: '#paket' },
  { label: 'Portofolio', href: '#portofolio' },
  { label: 'Tentang Kami', href: '#tentang' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Kontak', href: '#kontak' },
]

export const services = [
  {
    icon: 'palette',
    title: 'Desain Grafis & Peta 3D',
    desc: 'Poster edukasi, infografis, kemasan dieline, banner event, hingga peta ilustrasi 3D.',
    price: 'Mulai Rp 35rb',
    duration: '1-2 hari',
  },
  {
    icon: 'video',
    title: 'Bumper & Editing Video',
    desc: 'Bumper acara korporat, seminar kampus, reels produk 9:16, dan video profil siap tayang.',
    price: 'Mulai Rp 75rb',
    duration: '1-3 hari',
  },
  {
    icon: 'file',
    title: 'Dokumen, Laporan & PPT',
    desc: 'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, serta CV ATS & kreatif.',
    price: 'Mulai Rp 50rb',
    duration: '1-3 hari',
  },
  {
    icon: 'globe',
    title: 'Website & UI/UX Sistem',
    desc: 'Landing page bisnis, website portofolio, hingga desain UI dashboard & sistem kasir.',
    price: 'Mulai Rp 350rb',
    duration: '3-7 hari',
  },
  {
    icon: 'badge',
    title: 'Branding dan Logo',
    desc: 'Identitas visual lengkap: logo, warna, dan guideline yang siap dipakai.',
    price: 'Mulai Rp 150rb',
    duration: '3-5 hari',
  },
  {
    icon: 'film',
    title: 'Animasi AI & Motion',
    desc: 'Animasi cerita 3D berbasis AI dan motion graphic untuk edukasi maupun intro brand.',
    price: 'Mulai Rp 120rb',
    duration: '2-4 hari',
  },
  {
    icon: 'sparkles',
    title: 'AI Visual Branding',
    desc: 'Eksplorasi visual berbasis AI yang tetap diarahkan dengan sentuhan desainer.',
    price: 'Mulai Rp 75rb',
    duration: '1-3 hari',
  },
  {
    icon: 'megaphone',
    title: 'Konten Media Sosial',
    desc: 'Template feed carousel dan konten media sosial yang terarah dan on-brand.',
    price: 'Mulai Rp 150rb',
    duration: '2-4 hari',
  },
]

export const pricingPackages = [
  {
    name: 'Starter',
    badge: 'Pelajar & Mahasiswa',
    price: 'Mulai Rp 50rb',
    unit: 'per proyek',
    desc: 'Cocok untuk kebutuhan satuan yang rapi, jelas, dan cepat siap pakai.',
    featured: false,
    ctaLabel: 'Pesan Paket Starter',
    features: [
      'Pilih: Desain Grafis/Poster, CV ATS-friendly, Dokumen/PPT, atau Portofolio ringkas',
      'Estimasi pengerjaan 1-3 hari kerja',
      '2x revisi minor gratis',
      'File final resolusi tinggi siap pakai (PNG, PDF, WebP, atau MP4)',
      'Konsultasi brief gratis via WhatsApp',
    ],
  },
  {
    name: 'UMKM & Kreator',
    badge: 'Paling Diminati',
    price: 'Mulai Rp 250rb',
    unit: 'per paket',
    desc: 'Pas untuk bisnis, acara kampus, dan konten rutin agar tampil konsisten.',
    featured: true,
    ctaLabel: 'Pilih UMKM & Kreator',
    features: [
      'Paket desain konten media sosial, bumper acara, atau editing video promosi',
      'Estimasi pengerjaan 3-5 hari kerja',
      '3x revisi terarah sampai hasil sesuai',
      'File siap unggah plus file editable/source sesuai kebutuhan',
      'Arahan konsep visual dan palet warna yang seragam',
    ],
  },
  {
    name: 'Brand & Website',
    badge: 'Skala Penuh',
    price: 'Mulai Rp 500rb',
    unit: 'per proyek',
    desc: 'Solusi menyeluruh untuk identitas brand lengkap dan website siap jualan.',
    featured: false,
    ctaLabel: 'Diskusi Paket Custom',
    features: [
      'Logo dan brand guideline lengkap dan/atau website & UI sistem SEO-ready',
      'Estimasi pengerjaan 5-10 hari kerja',
      'Revisi bertahap per tahap progres',
      'File master lengkap plus bantuan publikasi online',
      'Dukungan penyesuaian awal setelah proyek selesai',
    ],
  },
]

export const portfolioFilters = [
  'Semua',
  'Video & Bumper',
  'Desain & UI/UX',
  'Dokumen & PPT',
]

export const portfolioItems = [
  {
    id: 1,
    title: 'Bumper Korporat & Holding Screen Event',
    category: 'Video & Bumper',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-pt-smelting.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Bumper pembuka dan holding screen 16:9 30 detik berulang mulus untuk panggung acara resmi PT Smelting Gresik & PT Kussan (2026).',
  },
  {
    id: 2,
    title: 'Bumper & Key Visual Seminar BIOSYNC 2026',
    category: 'Video & Bumper',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-biosync-udayana.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-navy',
    description:
      'Bumper panggung dan identitas gerak untuk seminar nasional BIOSYNC 2026 Universitas Udayana Bali, siap putar di layar LED utama (2026).',
  },
  {
    id: 3,
    title: 'Animasi Edukasi AI 4 Menit Kerajaan Gigi',
    category: 'Video & Bumper',
    mediaType: 'video',
    image: '/assets/portfolio/animasi-ai-kerajaan-gigi.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Film animasi cerita edukasi kesehatan gigi anak berdurasi penuh 4 menit, menggabungkan generasi visual AI, dubbing, dan subtitle (2026).',
  },
  {
    id: 4,
    title: 'Video Reel Promosi Skincare Vertikal',
    category: 'Video & Bumper',
    mediaType: 'video',
    image: '/assets/portfolio/video-reel-skincare.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Video iklan produk 9:16 untuk Instagram Reels dan TikTok dengan pacing dinamis, motion typography, dan highlight manfaat produk (2026).',
  },
  {
    id: 5,
    title: 'Peta Ilustrasi 3D Isometrik Kawasan Wisata',
    category: 'Desain & UI/UX',
    mediaType: 'image',
    image: '/assets/portfolio/peta-3d-botani.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Desain peta panduan pengunjung bergaya ilustrasi 3D isometrik beresolusi tinggi untuk kawasan wisata Taman Botani Sukorambi (2026).',
  },
  {
    id: 6,
    title: 'Infografis Riset & Poster Kampanye Edukasi',
    category: 'Desain & UI/UX',
    mediaType: 'image',
    image: '/assets/portfolio/poster-infografis-edukasi.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Desain infografis ilmiah teknik sampling perairan serta poster kampanye edukasi dengan hierarki visual yang mudah dicerna (2025-2026).',
  },
  {
    id: 7,
    title: 'Paket Logo Identitas Organisasi & Komunitas',
    category: 'Desain & UI/UX',
    mediaType: 'image',
    image: '/assets/portfolio/desain-logo-organisasi.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-navy',
    description:
      'Perancangan logo resmi beserta konstruksi emblem untuk organisasi kampus dan komunitas seperti SEFIS, FoSSEI, dan FPMP (2025-2026).',
  },
  {
    id: 8,
    title: 'UI/UX Sistem Kasir POS & Dashboard Pemilik',
    category: 'Desain & UI/UX',
    mediaType: 'website',
    image: '/assets/portfolio/uiux-dashboard-kasir.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-royal',
    description:
      'Perancangan antarmuka sistem transaksi kasir, monitoring dapur, dan laporan penjualan real-time untuk manajemen bisnis F&B (2025).',
  },
  {
    id: 9,
    title: 'Cover & Tata Letak Proposal CSR Korporat',
    category: 'Dokumen & PPT',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-laporan-csr.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-royal',
    description:
      'Desain sampul dan penyusunan dokumen proposal kerja sama CSR korporat berformat multi-halaman yang formal dan meyakinkan (2025).',
  },
  {
    id: 10,
    title: 'Tata Letak Artikel Riset IMRAD & Laporan Teknis',
    category: 'Dokumen & PPT',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-jurnal-akademik.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Penyusunan artikel ilmiah terstruktur (IMRAD), callout temuan, tabel ringkasan riset, dan pemformatan sitasi siap kirim (2026).',
  },
  {
    id: 11,
    title: 'Slide Deck Presentasi Studi & Budaya',
    category: 'Dokumen & PPT',
    mediaType: 'document',
    image: '/assets/portfolio/presentasi-slide-deck.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Desain slide presentasi 16:9 bertema kelembagaan dan budaya dengan komposisi visual yang ringkas untuk keperluan seminar atau sidang (2026).',
  },
  {
    id: 12,
    title: 'Paket Desain CV ATS-Friendly & CV Kreatif',
    category: 'Dokumen & PPT',
    mediaType: 'document',
    image: '/assets/portfolio/cv-ats-kreatif.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Penyusunan ganda CV ATS yang ramah sistem rekrutmen sekaligus CV Kreatif dua kolom siap dilampirkan saat melamar kerja (2025).',
  },
  {
    id: 13,
    title: 'Bumper Kuliah Tamu Poltekkes Tasikmalaya',
    category: 'Video & Bumper',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-kuliah-tamu-poltekkes.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-navy',
    description:
      'Video bumper pembuka kuliah tamu Program Studi Gizi Poltekkes Kemenkes Tasikmalaya dengan animasi identitas acara (2026).',
  },
  {
    id: 14,
    title: 'Bumper Visual Pagelaran Seni Budaya Harmony',
    category: 'Video & Bumper',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-pagelaran-harmony.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Bumper visual panggung bertema seni tradisional dan musik untuk acara pagelaran seni budaya Berkarya Mengukir Harmony (2026).',
  },
  {
    id: 15,
    title: 'Desain Kemasan & Dieline Produk FMCG',
    category: 'Desain & UI/UX',
    mediaType: 'image',
    image: '/assets/portfolio/desain-kemasan-dieline.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Penyusunan layout kemasan siap cetak lengkap dengan garis lipat (dieline), informasi komposisi, dan penempatan label produk (2026).',
  },
  {
    id: 16,
    title: 'Spanduk & Key Visual Acara BOT 2025 Kampus',
    category: 'Desain & UI/UX',
    mediaType: 'image',
    image: '/assets/portfolio/banner-event-bot.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Desain spanduk utama dan materi promosi cetak untuk rangkaian kegiatan mahasiswa Basic of Training (2025).',
  },
  {
    id: 17,
    title: 'Poster HAKI Konsep Aplikasi & Analisis Sistem',
    category: 'Desain & UI/UX',
    mediaType: 'image',
    image: '/assets/portfolio/poster-haki-sistem.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-navy',
    description:
      'Desain poster ukuran besar (A1) untuk pameran Hak Kekayaan Intelektual yang merangkum arsitektur solusi dan hasil riset sistem (2025).',
  },
  {
    id: 18,
    title: 'Antarmuka Katalog Skincare Mobile UI',
    category: 'Desain & UI/UX',
    mediaType: 'website',
    image: '/assets/portfolio/uiux-katalog-mobile.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-royal',
    description:
      'Desain antarmuka katalog produk kecantikan versi mobile lengkap dengan penataan variasi harga dan navigasi layar (2024).',
  },
  {
    id: 19,
    title: 'Naskah Buku Referensi & Diagram Fishbone Riset',
    category: 'Dokumen & PPT',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-buku-fishbone.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Penyusunan tata letak naskah buku referensi pelatihan manajemen mahasiswa (10 bab) serta diagram fishbone pemetaan literatur ilmiah (2026).',
  },
  {
    id: 20,
    title: 'Paket CV ATS Bilingual Inggris & Indonesia',
    category: 'Dokumen & PPT',
    mediaType: 'document',
    image: '/assets/portfolio/cv-ats-bilingual.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Penyusunan dua versi CV ATS-friendly dalam bahasa Inggris dan Indonesia yang konsisten untuk melamar ke perusahaan nasional maupun global (2026).',
  },
]

export const processSteps = [
  {
    num: '01',
    title: 'Diskusi dan Brief',
    desc: 'Ceritakan kebutuhan dan tujuanmu, kami dengarkan dan catat detailnya.',
  },
  {
    num: '02',
    title: 'Riset dan Konsep',
    desc: 'Kami riset referensi dan susun arah visual yang paling pas.',
  },
  {
    num: '03',
    title: 'Proses Visual',
    desc: 'Eksekusi desain dimulai, progres selalu kami komunikasikan.',
  },
  {
    num: '04',
    title: 'Revisi',
    desc: 'Masukanmu kami rapikan sampai hasilnya benar-benar sesuai.',
  },
  {
    num: '05',
    title: 'Final dan Delivery',
    desc: 'File final dikirim lengkap dengan format yang siap dipakai.',
  },
]

export const benefits = [
  {
    icon: 'compass',
    title: 'Strategi Visual',
    desc: 'Setiap karya dimulai dari arah yang jelas, bukan sekadar bagus dilihat.',
  },
  {
    icon: 'gem',
    title: 'Desain Berkualitas',
    desc: 'Detail dirapikan, hierarki dijaga, hasil akhir konsisten dengan brand.',
  },
  {
    icon: 'chat',
    title: 'Komunikasi Jelas',
    desc: 'Progres transparan dan bahasa yang mudah, tanpa jargon berbelit.',
  },
  {
    icon: 'zap',
    title: 'Proses Efisien',
    desc: 'Alur kerja ringkas sehingga project selesai tepat waktu.',
  },
]

/** Testimoni: nama klien disensor sebagian untuk menjaga privasi. */
export const testimonials = [
  {
    name: 'Sam***',
    role: 'Tim Acara Korporat',
    project: 'Bumper & Holding Screen',
    quote:
      'Bumper pembuka dan holding screen 16:9 mulus saat diputar berulang di panggung acara. Revisi visual cepat ditangani sebelum hari-H.',
  },
  {
    name: 'Bi***',
    role: 'Panitia Seminar Nasional',
    project: 'Bumper Seminar BIOSYNC',
    quote:
      'Motion dan key visual seminar tampil seragam dari publikasi sampai layar LED panggung. Alur diskusi brief dari awal jelas.',
  },
  {
    name: 'Ad***',
    role: 'Peneliti Mahasiswa',
    project: 'Tata Letak Jurnal IMRAD',
    quote:
      'Artikel IMRAD, tabel ringkasan, hingga slide presentasi disusun terstruktur rapi sehingga lebih siap saat dipresentasikan.',
  },
  {
    name: 'Ta***',
    role: 'Pengelola Kawasan Wisata',
    project: 'Peta 3D Isometrik',
    quote:
      'Ilustrasi peta 3D isometrik membantu pengunjung langsung paham rute wahana wisata dengan tampilan yang segar dan bersih.',
  },
  {
    name: 'Ma***',
    role: 'Kandidat Fresh Graduate',
    project: 'Paket CV ATS & Kreatif',
    quote:
      'Dapat dua versi sekaligus, CV ATS yang ramah sistem rekrutmen dan CV Kreatif untuk portofolio. Penulisan pengalamannya jauh lebih terarah.',
  },
  {
    name: 'Ma***',
    role: 'Owner Brand Skincare',
    project: 'Video Reel Produk 9:16',
    quote:
      'Video reel produk 9:16 terasa dinamis dengan highlight manfaat yang langsung terbaca tanpa terlihat ramai di layar ponsel.',
  },
]

export const faqs = [
  {
    question: 'Bagaimana cara memesan layanan di AKV?',
    answer:
      'Klik tombol pesan pada layanan atau paket yang kamu butuhkan untuk langsung terhubung ke WhatsApp AKV. Ceritakan kebutuhan singkat, referensi, dan deadline, lalu kami kirimkan estimasi biaya dan jadwal pengerjaan sebelum proyek dimulai.',
  },
  {
    question: 'Bagaimana sistem pembayarannya, apakah bisa DP dulu?',
    answer:
      'Bisa. Untuk proyek paket maupun custom, pengerjaan dimulai setelah DP 50% dan pelunasan dilakukan setelah pratinjau hasil final disetujui sebelum pengiriman file master. Untuk pesanan satuan skala kecil, pembayaran dilakukan sesuai kesepakatan di awal.',
  },
  {
    question: 'Berapa kali revisi yang didapat di setiap proyek?',
    answer:
      'Paket Starter mendapat 2x revisi minor, paket UMKM dan Kreator mendapat 3x revisi terarah, dan paket Brand serta Website menggunakan revisi bertahap per milestone. Revisi meliputi penyesuaian teks, warna, atau tata letak sesuai brief awal.',
  },
  {
    question: 'Berapa lama estimasi waktu pengerjaan?',
    answer:
      'Desain grafis satuan, CV, dan editing video pendek umumnya selesai dalam 1-3 hari kerja. Branding dan paket konten memerlukan 3-5 hari kerja, sedangkan website portofolio atau landing page UMKM sekitar 3-10 hari kerja tergantung kelengkapan materi.',
  },
  {
    question: 'Format file apa saja yang akan saya terima di akhir?',
    answer:
      'Semua hasil dikirim dalam format siap pakai resolusi tinggi seperti PNG, PDF, WebP, atau MP4. Untuk paket branding, UMKM, dan website, kamu juga mendapatkan file editable atau kode sumber sesuai kesepakatan paket.',
  },
  {
    question: 'Apakah AKV melayani proyek pelajar, UMKM, dan deadline mendadak?',
    answer:
      'Ya, AKV memang fokus membantu pelajar, mahasiswa, organisasi, UMKM, dan personal brand dengan biaya yang ramah. Jika butuh pengerjaan lebih cepat, beri tahu tanggal deadlinemu saat diskusi brief agar kami cek ketersediaan slot.',
  },
]

export const teamMembers = [
  {
    name: 'Zakaria Mujur Prasetyo',
    role: 'Owner · Visual Designer',
    url: 'https://zakariamp.id',
  },
  {
    name: 'Lia Nur Khasanah',
    role: 'Co-Founder · Creative Director',
    url: 'https://lianurkhasanah.my.id',
  },
]
