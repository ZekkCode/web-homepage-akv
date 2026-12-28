/**
 * ====================================================================
 *  KONTEN & KONTAK - DATA BAWAAN SITUS AKV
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

/**
 * Admin penerima order bumper (form, lacak order, dan invoice).
 * Sementara kosong: chat masuk ke nomor kontak utama AKV sampai Lia mengonfirmasi.
 * Setelah Lia setuju, isi name: 'Lia' dan whatsapp: nomor WA kerjanya.
 */
export const orderAdmin = {
  name: '',
  whatsapp: '',
}

/** Bukti sosial: tampilkan testimoni hanya bila ada chat asli dan izin klien. Data CMS tidak dihapus. */
export const showTestimonials = false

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
    title: 'Bumper Acara',
    desc: 'Video pembuka dan layar panggung untuk seminar kampus, gathering, dan acara korporat.',
    price: 'Mulai Rp 50rb',
    duration: '1-3 hari',
  },
  {
    icon: 'film',
    title: 'Editing Video & Reels',
    desc: 'Reels produk 9:16, TikTok, dan video profil dengan potongan rapi dan subtitle jelas.',
    price: 'Mulai Rp 30rb',
    duration: '1-3 hari',
  },
  {
    icon: 'file',
    title: 'Dokumen, Laporan & PPT',
    desc: 'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, dan buku siap cetak.',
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
    desc: 'Logo utama, palet warna, dan panduan pemakaian agar brand konsisten di cetak maupun digital.',
    price: 'Mulai Rp 150rb',
    duration: '3-5 hari',
  },
  {
    icon: 'film',
    title: 'Animasi AI & Motion',
    desc: 'Animasi cerita edukasi 3D dan motion graphic untuk pembuka acara atau intro brand.',
    price: 'Mulai Rp 120rb',
    duration: '2-4 hari',
  },
  {
    icon: 'layers',
    title: 'Visual Kampanye & Konsep',
    desc: 'Eksplorasi visual konsep kampanye dan key visual produk dengan arahan warna dan layout dari desainer.',
    price: 'Mulai Rp 75rb',
    duration: '1-3 hari',
  },
  {
    icon: 'megaphone',
    title: 'Konten Media Sosial',
    desc: 'Desain feed carousel dan materi promo Instagram atau TikTok sesuai palet warna brand.',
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
    desc: 'Untuk pesanan satuan seperti poster, dokumen, slide presentasi, atau portofolio ringkas.',
    featured: false,
    ctaLabel: 'Pesan Paket Starter',
    features: [
      'Pilih satu: Poster/Grafis, Dokumen/PPT, atau Portofolio ringkas',
      'Estimasi selesai 1-3 hari kerja',
      '2x revisi minor gratis',
      'File resolusi tinggi siap pakai (PNG, PDF, WebP, atau MP4)',
      'Konsultasi brief gratis via WhatsApp',
    ],
  },
  {
    name: 'UMKM & Kreator',
    badge: 'Paling Diminati',
    price: 'Mulai Rp 250rb',
    unit: 'per paket',
    desc: 'Untuk bisnis, panitia acara kampus, dan konten rutin yang butuh tampilan seragam.',
    featured: true,
    ctaLabel: 'Pilih UMKM & Kreator',
    features: [
      'Paket konten media sosial, bumper acara, atau editing video promo',
      'Estimasi selesai 3-5 hari kerja',
      '3x revisi sesuai brief awal',
      'File siap unggah ditambah file sumber sesuai kebutuhan',
      'Palet warna dan tata letak seragam di tiap konten',
    ],
  },
  {
    name: 'Brand & Website',
    badge: 'Skala Penuh',
    price: 'Mulai Rp 500rb',
    unit: 'per proyek',
    desc: 'Paket identitas brand lengkap beserta landing page atau website portofolio siap online.',
    featured: false,
    ctaLabel: 'Diskusi Paket Custom',
    features: [
      'Logo dan panduan brand dan/atau website responsif siap SEO',
      'Estimasi selesai 5-10 hari kerja',
      'Revisi bertahap di tiap progres pengerjaan',
      'File master lengkap plus bantuan deploy online',
      'Penyesuaian awal setelah website tayang',
    ],
  },
]

export const portfolioFilters = [
  'Semua',
  'Video & Bumper',
  'Desain & UI/UX',
  'Dokumen & PPT',
]

export const portfolioFolders = [
  {
    id: 'Video & Bumper',
    category: 'Video & Bumper',
    icon: 'film',
    description: 'Bumper panggung korporat, seminar nasional, film animasi AI, hingga video reel produk.',
  },
  {
    id: 'Logo & Identitas',
    category: 'Desain & UI/UX',
    icon: 'compass',
    description: 'Perancangan emblem resmi dan konstruksi logo vektor untuk organisasi maupun komunitas.',
  },
  {
    id: 'Desain Grafis & Poster',
    category: 'Desain & UI/UX',
    icon: 'palette',
    description: 'Peta wisata 3D isometrik, infografis sains, poster kompetisi, spanduk, dan kemasan cetak.',
  },
  {
    id: 'UI/UX & Website',
    category: 'Desain & UI/UX',
    icon: 'globe',
    description: 'Antarmuka dashboard multi-role, kasir POS, manajemen stok, dan katalog belanja mobile.',
  },
  {
    id: 'Dokumen, Buku & Riset',
    category: 'Dokumen & PPT',
    icon: 'layers',
    description: 'Proposal CSR, manuskrip IMRAD, buku referensi, diagram Fishbone riset, serta slide deck.',
  },
  {
    id: 'CV ATS & Kreatif',
    category: 'Dokumen & PPT',
    icon: 'file',
    description: 'CV standar ATS berbahasa Indonesia dan Inggris serta desain CV kreatif dua kolom.',
  },
]

export const portfolioItems = [
  {
    id: 1,
    title: 'Bumper Korporat PT Smelting x PT Kussan',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-pt-smelting.webp',
    proofUrl: '/assets/video/bumper-pt-smelting.mp4',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Video bumper pembuka dan holding screen 16:9 berdurasi 30 detik yang berulang mulus untuk layar LED panggung acara PT Smelting Gresik dan PT Kussan.',
  },
  {
    id: 2,
    title: 'Bumper Seminar BIOSYNC Universitas Udayana',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-biosync-udayana.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-navy',
    description:
      'Motion graphics pembuka dan key visual resmi seminar nasional BIOSYNC 2026 Fakultas Kedokteran Universitas Udayana di Bali.',
  },
  {
    id: 3,
    title: 'Film Animasi AI Edukasi Kerajaan Gigi',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/animasi-ai-kerajaan-gigi.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Film pendek animasi edukasi kesehatan gigi anak berdurasi penuh 4 menit dengan konsistensi karakter, sulih suara narasi, dan subtitle.',
  },
  {
    id: 4,
    title: 'Video Reel Promosi Produk Everderm',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/video-reel-skincare.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Video iklan vertikal 9:16 untuk Instagram Reels dan TikTok dengan ritme cepat, tipografi kinetik, serta sorotan manfaat produk skincare.',
  },
  {
    id: 5,
    title: 'Peta 3D Isometrik Taman Botani Sukorambi',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2026',
    mediaType: 'image',
    image: '/assets/portfolio/peta-3d-botani.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Ilustrasi peta panduan pengunjung bergaya 3D isometrik beresolusi tinggi yang memetakan jalur wisata dan wahana Taman Botani Sukorambi.',
  },
  {
    id: 6,
    title: 'Infografis Sains Sampling Plankton & Benthos',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2026',
    mediaType: 'image',
    image: '/assets/portfolio/poster-sampling-plankton.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Poster infografis kuliah lapangan Biologi Perairan yang merangkum prosedur pengambilan sampel plankton, alat ukur, serta parameter pengamatan.',
  },
  {
    id: 7,
    title: 'Logo Identitas SEFIS',
    category: 'Desain & UI/UX',
    folder: 'Logo & Identitas',
    year: '2026',
    mediaType: 'image',
    image: '/assets/portfolio/logo-sefis.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-navy',
    description:
      'Perancangan logo utama SEFIS berbasis vektor presisi agar mudah terbaca pada atribut resmi organisasi, sertifikat, merchandise, dan media sosial.',
  },
  {
    id: 8,
    title: 'UI/UX Dashboard Analitik Pemilik Usaha',
    category: 'Desain & UI/UX',
    folder: 'UI/UX & Website',
    year: '2025',
    mediaType: 'website',
    image: '/assets/portfolio/uiux-dashboard-pemilik.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-royal',
    description:
      'Antarmuka dashboard khusus pemilik usaha F&B untuk memantau total penjualan, status stok bahan, laporan harian, dan pengaturan hak akses tim.',
  },
  {
    id: 9,
    title: 'Laporan Program CSR Korporat PT Zebra',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2025',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-laporan-csr.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-royal',
    description:
      'Desain sampul dan tata letak dokumen proposal kerja sama Corporate Social Responsibility multi-halaman dengan struktur eksekutif formal siap cetak.',
  },
  {
    id: 10,
    title: 'Manuskrip Artikel Riset Format IMRAD',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-jurnal-imrad.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Penyusunan naskah ilmiah struktur IMRAD membahas personalisasi algoritma dengan tabel ringkasan temuan, kotak catatan, dan sitasi terstandar.',
  },
  {
    id: 11,
    title: 'Slide Deck Presentasi Kelembagaan & Budaya',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/presentasi-lembaga-budaya.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Dek presentasi 16:9 bertema sosiologi kelembagaan dan kebudayaan dengan hierarki judul kontras, poin terstruktur, dan komposisi slide ringkas.',
  },
  {
    id: 12,
    title: 'CV Standar ATS Rapi Profesional',
    category: 'Dokumen & PPT',
    folder: 'CV ATS & Kreatif',
    year: '2025',
    mediaType: 'document',
    image: '/assets/portfolio/cv-ats-profesional.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Penyusunan CV satu kolom ramah mesin seleksi ATS dengan penataan riwayat pengalaman kerja, keahlian teknis, dan poin capaian yang terukur.',
  },
  {
    id: 13,
    title: 'Bumper Kuliah Tamu Poltekkes Tasikmalaya',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-kuliah-tamu-poltekkes.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-navy',
    description:
      'Video bumper pembuka kuliah tamu Program Studi Gizi Poltekkes Kemenkes Tasikmalaya dengan animasi identitas acara dan pengenalan narasumber.',
  },
  {
    id: 14,
    title: 'Bumper Pagelaran Seni Berkarya Mengukir Harmony',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-pagelaran-harmony.webp',
    proofUrl: '/assets/video/bumper-pagelaran-harmony.mp4',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Bumper visual panggung bertema seni budaya dan tata cahaya dinamis untuk pembukaan pagelaran musik dan tari Berkarya Mengukir Harmony.',
  },
  {
    id: 15,
    title: 'Logo Organisasi FoSSEI',
    category: 'Desain & UI/UX',
    folder: 'Logo & Identitas',
    year: '2026',
    mediaType: 'image',
    image: '/assets/portfolio/logo-fossei.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Redesain dan perapihan aset vektor logo FoSSEI dengan konstruksi simbol geometris presisi untuk kebutuhan spanduk acara dan publikasi resmi.',
  },
  {
    id: 16,
    title: 'Logo Forum Komunikasi FPMP',
    category: 'Desain & UI/UX',
    folder: 'Logo & Identitas',
    year: '2024',
    mediaType: 'image',
    image: '/assets/portfolio/logo-fpmp.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-navy',
    description:
      'Pembuatan identitas visual resmi Forum Persatuan Mahasiswa Pamekasan (FPMP) dengan detail emblem tajam untuk cetak spanduk maupun profil digital.',
  },
  {
    id: 17,
    title: 'Poster Edukasi Kesadaran Bela Negara',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2025',
    mediaType: 'image',
    image: '/assets/portfolio/poster-bela-negara.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Poster edukasi publik bernuansa nasional yang menyajikan pilar implementasi bela negara sehari-hari dengan ilustrasi ramah pembaca.',
  },
  {
    id: 18,
    title: 'Poster Kompetisi Voice & News Starlight Fest',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2025',
    mediaType: 'image',
    image: '/assets/portfolio/poster-starlight-fest.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Desain poster perlombaan Voice & News Competition Starlight Fest Ilmu Komunikasi UMJ lengkap dengan detail biaya lomba dan alur pendaftaran.',
  },
  {
    id: 19,
    title: 'Poster Kampanye Pemilihan Duta FK UMM',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2026',
    mediaType: 'image',
    image: '/assets/portfolio/poster-duta-fk-umm.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-royal',
    description:
      'Key visual kampanye dan backdrop pemilihan Duta Fakultas Kedokteran Universitas Muhammadiyah Malang bertema Sternum Wonderland.',
  },
  {
    id: 20,
    title: 'Poster Promosi Gadget Berrynice Indonesia',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2025',
    mediaType: 'image',
    image: '/assets/portfolio/poster-promo-berrynice.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Materi poster promosi layanan jual beli gadget preloved dengan penataan mockup produk, poin keunggulan transaksi cepat, dan visual modern.',
  },
  {
    id: 21,
    title: 'Desain Kemasan & Dieline Produk FMCG',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2026',
    mediaType: 'image',
    image: '/assets/portfolio/desain-kemasan-dieline.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Penyusunan layout kemasan siap cetak lengkap dengan garis lipat (dieline), hierarki panel depan, informasi komposisi, dan penempatan label produk.',
  },
  {
    id: 22,
    title: 'Spanduk & Key Visual Event BOT',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2025',
    mediaType: 'image',
    image: '/assets/portfolio/banner-event-bot.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Desain spanduk utama dan materi promosi cetak untuk rangkaian kegiatan orientasi mahasiswa Basic of Training dengan keterbacaan jarak jauh.',
  },
  {
    id: 23,
    title: 'Poster HAKI Konsep & Analisis Sistem',
    category: 'Desain & UI/UX',
    folder: 'Desain Grafis & Poster',
    year: '2025',
    mediaType: 'image',
    image: '/assets/portfolio/poster-haki-sistem.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-navy',
    description:
      'Desain poster ukuran besar A1 untuk pameran Hak Kekayaan Intelektual yang merangkum arsitektur solusi aplikasi serta alur proses riset.',
  },
  {
    id: 24,
    title: 'UI/UX Antarmuka Kasir Point of Sale (POS)',
    category: 'Desain & UI/UX',
    folder: 'UI/UX & Website',
    year: '2025',
    mediaType: 'website',
    image: '/assets/portfolio/uiux-dashboard-kasir.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Desain layar kasir transaksi cepat untuk menginput menu pesanan, melihat rincian keranjang, dan menghitung total pembayaran secara otomatis.',
  },
  {
    id: 25,
    title: 'UI/UX Antarmuka Pemakaian Bahan Dapur',
    category: 'Desain & UI/UX',
    folder: 'UI/UX & Website',
    year: '2025',
    mediaType: 'website',
    image: '/assets/portfolio/uiux-dashboard-dapur.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Tampilan operasional khusus karyawan dapur untuk pencatatan bahan baku terpakai yang langsung tersinkronisasi dengan stok pada sistem.',
  },
  {
    id: 26,
    title: 'UI/UX Katalog Belanja Skincare Mobile',
    category: 'Desain & UI/UX',
    folder: 'UI/UX & Website',
    year: '2024',
    mediaType: 'website',
    image: '/assets/portfolio/uiux-katalog-mobile.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-royal',
    description:
      'Prototipe layar katalog produk kecantikan versi mobile lengkap dengan kartu harga terstruktur, variasi produk, serta tombol navigasi antar layar.',
  },
  {
    id: 27,
    title: 'Rancangan Buku Referensi 10 Bab LKMM FK UWKS',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-buku-lkmm.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Penyusunan naskah dan tata letak buku referensi pelatihan kepemimpinan mahasiswa kedokteran terdiri dari 10 bab terstruktur lengkap dengan peta subbab.',
  },
  {
    id: 28,
    title: 'Diagram Peta Jalan Fishbone Analisis Sentimen',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-fishbone-metpen.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Peta diagram tulang ikan (Ishikawa) yang memetakan enam klaster studi terdahulu untuk penelitian klasifikasi ulasan berbasis Naive Bayes dan TF-IDF.',
  },
  {
    id: 29,
    title: 'Roadmap Diagram Fishbone & Klaster Riset',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/dokumen-fishbone-sentimen.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Visualisasi diagram Fishbone sistematis untuk memetakan gap penelitian, representasi fitur, dan daftar perbandingan evaluasi model riset.',
  },
  {
    id: 30,
    title: 'Slide Materi Perkuliahan Kelarutan Kimia Fisik',
    category: 'Dokumen & PPT',
    folder: 'Dokumen, Buku & Riset',
    year: '2025',
    mediaType: 'document',
    image: '/assets/portfolio/presentasi-kimia-kelarutan.webp',
    proofUrl: '',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Desain slide presentasi kuliah farmasi materi Kelarutan Kimia Fisik dengan palet tenang, ilustrasi buku bersih, dan tipografi nyaman dibaca.',
  },
  {
    id: 31,
    title: 'CV Kreatif Dua Kolom Modern',
    category: 'Dokumen & PPT',
    folder: 'CV ATS & Kreatif',
    year: '2025',
    mediaType: 'document',
    image: '/assets/portfolio/cv-kreatif-modern.webp',
    proofUrl: '',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Desain CV kreatif dua kolom modern untuk industri digital dan kreatif dengan pemisahan seimbang antara profil, pengalaman kerja, dan keahlian.',
  },
  {
    id: 32,
    title: 'CV ATS Bahasa Indonesia Fresh Graduate',
    category: 'Dokumen & PPT',
    folder: 'CV ATS & Kreatif',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/cv-ats-shinta-id.webp',
    proofUrl: '',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Kurasi dan penataan CV Bahasa Indonesia satu halaman ramah ATS bagi lulusan baru dengan sorotan organisasi, proyek kreatif, dan sertifikasi.',
  },
  {
    id: 33,
    title: 'CV ATS English International Format',
    category: 'Dokumen & PPT',
    folder: 'CV ATS & Kreatif',
    year: '2026',
    mediaType: 'document',
    image: '/assets/portfolio/cv-ats-shinta-en.webp',
    proofUrl: '',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Adaptasi CV ATS berbahasa Inggris berstandar internasional dengan diksi action verbs terkurasi, tata letak rapi satu halaman, dan bebas kesalahan ejaan.',
  },
  {
    id: 34,
    title: 'Bumper Showcase Mudipat Kelas 3B Baghdad',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-mudipat-3b-baghdad.webp',
    proofUrl: '/assets/video/bumper-mudipat-3b-baghdad.mp4',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Bumper 30 detik untuk Showcase & Art Performance Mudipat kelas 3B Baghdad, dengan ilustrasi buku terbuka, anak-anak beragam profesi, dan hitung mundur pembuka.',
  },
  {
    id: 35,
    title: 'Bumper Showcase Mudipat Kelas 5D Moscow',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-mudipat-5d-moscow.webp',
    proofUrl: '/assets/video/bumper-mudipat-5d-moscow.mp4',
    tone: 'from-akv-navy to-akv-royal',
    description:
      'Bumper 4K berdurasi 30 detik untuk showcase Mudipat kelas 5D Moscow, bernuansa panggung India dengan tirai merah, lengkung emas, dan judul 3D.',
  },
  {
    id: 36,
    title: 'Bumper Banten Phoria 2.0 FKIP Untirta',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-banten-phoria.webp',
    proofUrl: '/assets/video/bumper-banten-phoria.mp4',
    tone: 'from-akv-blue to-akv-royal',
    description:
      'Bumper 4K acara Banten Phoria 2.0 FKIP Untirta bertema budaya, memakai motif wayang, gunungan, dan ornamen awan biru.',
  },
  {
    id: 37,
    title: 'Bumper Natal PERMATA GBKP Runggun Sidikalang',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-natal-permata-gbkp.webp',
    proofUrl: '/assets/video/bumper-natal-permata-gbkp.mp4',
    tone: 'from-akv-navy to-akv-blue',
    description:
      'Bumper perayaan Natal bertema Don\'t Skip berdurasi 75 detik, dengan cerita dari Lukas 2:51-52, latar merah, dan tipografi emas.',
  },
  {
    id: 38,
    title: 'Bumper HUT Satpam ke-46 PT Smelting',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-hut-satpam-46.webp',
    proofUrl: '/assets/video/bumper-hut-satpam-46.mp4',
    tone: 'from-akv-royal to-akv-navy',
    description:
      'Bumper peringatan HUT Satpam ke-46 (Tanggapversary) di PT Smelting, memperkenalkan cabang lomba dan tema acara dengan gerak cepat.',
  },
  {
    id: 39,
    title: 'Bumper PORSENI 2026 SMK Pelayaran Lintas Nusantara',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-porseni-smk-pelinus.webp',
    proofUrl: '/assets/video/bumper-porseni-smk-pelinus.mp4',
    tone: 'from-akv-blue to-akv-sky',
    description:
      'Bumper 20 detik pembukaan PORSENI 2026 SMK Pelayaran Lintas Nusantara Barru bergaya karnaval, lengkap dengan 17 cabang lomba dan parade kontingen.',
  },
  {
    id: 40,
    title: 'Video Teks Natal Immanuel',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/video-natal-immanuel.webp',
    proofUrl: '/assets/video/video-natal-immanuel.mp4',
    tone: 'from-akv-navy to-akv-royal',
    description:
      'Video teks untuk acara rohani Natal berdurasi 1 menit 44 detik, dengan tipografi emas yang mengikuti narasi kelahiran Yesus.',
  },
  {
    id: 41,
    title: 'Bumper New Year Celebration 2027 BNI',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-bni-new-year-2027.webp',
    proofUrl: '/assets/video/bumper-bni-new-year-2027.mp4',
    tone: 'from-akv-royal to-akv-blue',
    description:
      'Bumper 45 detik New Year Celebration 2027 BNI Cluster HR Muhammad bertema Nusantara, dengan rumah adat, kembang api, dan pengenalan 15 outlet.',
  },
  {
    id: 42,
    title: 'Bumper CARDION 2027 The Lost Ocean Expedition',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-cardion-2027.webp',
    proofUrl: '/assets/video/bumper-cardion-2027.mp4',
    tone: 'from-akv-blue to-akv-navy',
    description:
      'Animasi pembuka 4K 60 fps CARDION 2027 bertema ekspedisi laut, dari peta kuno dan kompas sampai dua maskot yang membuka gulungan judul.',
  },
  {
    id: 43,
    title: 'Bumper Suksesi 2027 Mahasiswa Kimia Undiksha',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-suksesi-kimia-2027.webp',
    proofUrl: '/assets/video/bumper-suksesi-kimia-2027.mp4',
    tone: 'from-akv-sky to-akv-blue',
    description:
      'Bumper kampanye monologis dan dialogis Suksesi 2027 mahasiswa Kimia Undiksha, dengan gapura Bali, bunga kamboja, dan latar biru lembut.',
  },
  {
    id: 44,
    title: 'Bumper Pemilihan Duta Kampus Darmajaya 2027',
    category: 'Video & Bumper',
    folder: 'Video & Bumper',
    year: '2026',
    mediaType: 'video',
    image: '/assets/portfolio/bumper-duta-darmajaya-2027.webp',
    proofUrl: '/assets/video/bumper-duta-darmajaya-2027.mp4',
    tone: 'from-akv-royal to-akv-sky',
    description:
      'Bumper 4K Pemilihan Duta Putera Puteri Kampus Darmajaya 2027 bertema Emerge to Inspire, dengan wayang, gunungan, dan panggung biru.',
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
    title: 'Brief Jelas di Awal',
    desc: 'Kami mulai dari tujuan acara, target audiens, dan ukuran layar sebelum masuk tahap desain.',
  },
  {
    icon: 'gem',
    title: 'Siap Cetak & Tayang',
    desc: 'Proporsi teks, kontras warna, dan resolusi file kami cek ulang sebelum serah terima.',
  },
  {
    icon: 'chat',
    title: 'Progres Terpantau',
    desc: 'Update pengerjaan dikirim lewat WhatsApp dan order bumper bisa dilacak langsung pakai kode order.',
  },
  {
    icon: 'zap',
    title: 'Jadwal Disepakati',
    desc: 'Estimasi tanggal selesai kami kunci sejak DP masuk dan dijaga sampai file master diterima.',
  },
]

/** Testimoni: nama klien disensor sebagian untuk menjaga privasi. */
export const testimonials = [
  {
    name: 'Sam***',
    role: 'Tim Acara Korporat',
    project: 'Bumper & Holding Screen',
    quote:
      'Bumper pembuka dan holding screen 16:9 lancar diputar berulang di panggung. Revisi sebelum hari-H juga cepat beres.',
  },
  {
    name: 'Bi***',
    role: 'Panitia Seminar Nasional',
    project: 'Bumper Seminar BIOSYNC',
    quote:
      'Desain poster sampai bumper LED panggung warnanya nyambung semua. Dari diskusi brief awal sampai file final enak komunikasinya.',
  },
  {
    name: 'Ad***',
    role: 'Peneliti Mahasiswa',
    project: 'Tata Letak Jurnal IMRAD',
    quote:
      'Naskah IMRAD, tabel ringkasan, sampai slide presentasi dirapikan sesuai format kampus dan siap langsung dipakai sidang.',
  },
  {
    name: 'Ta***',
    role: 'Pengelola Kawasan Wisata',
    project: 'Peta 3D Isometrik',
    quote:
      'Peta 3D isometriknya jelas dibaca pengunjung. Rute wahana dan petunjuk area langsung kelihatan tanpa bikin pusing.',
  },
  {
    name: 'Ma***',
    role: 'Kandidat Fresh Graduate',
    project: 'Paket CV ATS & Kreatif',
    quote:
      'Dapat dua versi: CV ATS satu kolom buat daftar kerja dan CV Kreatif buat portofolio. Susunan pengalamannya jauh lebih enak dibaca.',
  },
  {
    name: 'Ma***',
    role: 'Owner Brand Skincare',
    project: 'Video Reel Produk 9:16',
    quote:
      'Reel 9:16-nya pas di layar HP. Teks keunggulan produk kebaca jelas dan potongannya enak ditonton sampai akhir.',
  },
]

export const faqs = [
  {
    question: 'Bagaimana cara memesan layanan di AKV?',
    answer:
      'Klik tombol pesan pada layanan atau paket yang kamu butuhkan, lalu isi form singkatnya. Kamu langsung mendapat kode order. Setelah itu kami konfirmasi biaya dan jadwal pengerjaan lewat WhatsApp sebelum proyek dimulai. Masih ragu? Tanya dulu lewat WhatsApp juga boleh.',
  },
  {
    question: 'Bagaimana sistem pembayarannya, apakah bisa DP dulu?',
    answer:
      'Bisa. Untuk proyek paket maupun custom, pengerjaan dimulai setelah DP 50% dan pelunasan dilakukan setelah pratinjau hasil final disetujui sebelum pengiriman file master. Khusus paket bumper Basic, pembayaran lunas di awal. Untuk pesanan satuan skala kecil lain, pembayaran dilakukan sesuai kesepakatan di awal.',
  },
  {
    question: 'Berapa kali revisi yang didapat di setiap proyek?',
    answer:
      'Paket Starter mendapat 2x revisi minor, paket UMKM dan Kreator mendapat 3x revisi terarah, dan paket Brand serta Website menggunakan revisi bertahap per milestone. Khusus paket bumper (Basic, Medium, Premium), termasuk 1x revisi dan revisi berikutnya Rp 30rb per revisi. Revisi meliputi penyesuaian teks, warna, atau tata letak sesuai brief awal.',
  },
  {
    question: 'Berapa lama estimasi waktu pengerjaan?',
    answer:
      'Desain grafis satuan, dokumen, dan editing video pendek umumnya selesai dalam 1-3 hari kerja. Branding dan paket konten memerlukan 3-5 hari kerja, sedangkan website portofolio atau landing page UMKM sekitar 3-10 hari kerja tergantung kelengkapan materi.',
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
    role: 'Visual Designer',
    url: 'https://zakariamp.id',
  },
  {
    name: 'Lia Nur Khasanah',
    role: 'Creative Director',
    url: 'https://lianurkhasanah.my.id',
  },
]

export const promoPopups = [
  {
    id: 1,
    badge_id: 'Paket Bumper',
    badge_en: 'Bumper Packages',
    title_id: 'Paket Bumper Acara Mulai 50K',
    title_en: 'Event Bumper Packages From 50K',
    cta_href: '/order-bumper',
    image_url: '/assets/promo-bumper.webp?v=50k',
    interval_minutes: 5,
    open_in_new_tab: false,
    sort_order: 1,
    published: true,
  },
  {
    id: 2,
    badge_id: 'Promo Editing Video',
    badge_en: 'Video Editing Promo',
    title_id: 'Promo Jasa Editing Video & Reels Mulai 30K',
    title_en: 'Video & Reels Editing Promo Starting From 30K',
    cta_href: '/order?service=video',
    image_url: '/assets/promo-video.webp',
    interval_minutes: 5,
    open_in_new_tab: false,
    sort_order: 2,
    published: true,
  },
]
