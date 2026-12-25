/**
 * Sumber tunggal untuk 6 halaman layanan komersial AKV (/layanan/:slug).
 * Dipakai serentak oleh React (ServiceLandingPage.jsx), pra-render HTML build-time
 * (scripts/prerenderRoutes.js), sitemap (scripts/sitemapGenerator.js), dan llms.txt.
 */

export const SERVICE_PAGES = [
  {
    slug: 'jasa-desain-bumper-acara',
    icon: 'film',
    priceId: 'Mulai Rp 50rb',
    priceEn: 'From IDR 50k',
    priceNumeric: '50000',
    durationId: '1-3 hari kerja',
    durationEn: '1-3 business days',
    ogImage: '/assets/og-akv.webp',
    primaryRoute: '/order-bumper',
    primaryCtaId: 'Isi Form Order Bumper',
    primaryCtaEn: 'Open Bumper Order Form',
    portfolioFolders: ['Video & Bumper'],
    id: {
      navLabel: 'Desain Bumper Acara',
      seoTitle: 'Jasa Desain Bumper Acara LED 16:9 & Seminar Mulai 50K | AKV',
      seoDesc:
        'Jasa pembuatan bumper acara LED panggung 16:9, holding screen loop, dan intro seminar mulai Rp 50rb. Isi brief online & pantau progres lewat kode order AKV.',
      eyebrow: 'Layanan Motion & Acara · Mulai Rp 50rb',
      h1: 'Jasa Desain Bumper Acara & Holding Screen Panggung',
      lead:
        'Bumper pembuka, countdown, dan layar tunggu (holding screen) beresolusi Full HD 16:9 atau 4K yang siap putar di layar LED panggung, seminar kampus, wisuda, hingga gathering perusahaan.',
      deliverables: [
        'Video MP4 H.264 16:9 Full HD 1080p (atau 4K & vertikal 9:16 sesuai layar venue)',
        'Pilihan versi ber-audio (BGM + SFX) dan versi senyap untuk loop layar standby',
        'Animasi logo instansi, sponsor, judul acara, tanggal, dan transisi antar sesi',
        'Kode order otomatis untuk memantau 6 tahap pengerjaan di halaman Lacak Order',
      ],
      useCases: [
        'Seminar nasional & kuliah tamu universitas',
        'Gathering korporat, rapat tahunan & peluncuran produk',
        'Pagelaran seni, festival kampus & acara organisasi',
        'Layar standby (holding screen) berulang tanpa patah',
      ],
      faqs: [
        {
          q: 'Berapa harga jasa pembuatan bumper acara di AKV?',
          a: 'Ada tiga paket: Basic Rp 50rb-100rb, Medium Rp 100rb-200rb, dan Premium Rp 200rb-350rb ke atas. Tambahan express kurang dari 24 jam Rp 50rb dan voice over Rp 50rb. Harga final menyesuaikan konsep, durasi, dan tingkat kesulitan.',
        },
        {
          q: 'Apakah bisa pesan bumper dengan deadline mepet H-2 acara?',
          a: 'Bisa selama slot produksi tersedia. Cantumkan tanggal tayang dan target deadline di Form Order Bumper agar tim AKV langsung memberi kepastian jadwal sebelum DP.',
        },
        {
          q: 'Bagaimana cara memantau progres pembuatan bumper saya?',
          a: 'Setelah mengisi Form Order Bumper, kamu langsung mendapat kode order (contoh AKV-DES01-4829) yang bisa dicek kapan saja di halaman Lacak Order dari tahap brief hingga final render.',
        },
      ],
    },
    en: {
      navLabel: 'Event Bumper Design',
      seoTitle: 'Event Bumper & Stage LED Motion Design From IDR 50k | AKV',
      seoDesc:
        'Custom 16:9 stage LED event bumpers, looping holding screens, and seminar intros starting from IDR 50k. Submit your brief online and track progress live.',
      eyebrow: 'Event Motion Service · From IDR 50k',
      h1: 'Event Bumper & Stage LED Holding Screen Design',
      lead:
        'Opening bumpers, countdowns, and seamless looping holding screens in Full HD 16:9 or 4K tailored for university seminars, corporate gatherings, and stage LED displays.',
      deliverables: [
        'Broadcast-ready MP4 H.264 in 16:9 Full HD 1080p (or 4K / 9:16 vertical)',
        'Audio mix (BGM + SFX) plus optional mute version for looping venue screens',
        'Animated organizer logos, sponsors, event title, dates, and session transitions',
        'Automatic order tracking code across all 6 production milestones',
      ],
      useCases: [
        'National university seminars and guest lectures',
        'Corporate town halls, gatherings, and product launches',
        'Cultural showcases, student festivals, and award nights',
        'Seamless looping stage standby screens',
      ],
      faqs: [
        {
          q: 'How much does an event bumper cost at AKV?',
          a: 'Three packages: Basic IDR 50k-100k, Medium IDR 100k-200k, and Premium IDR 200k-350k and up. Express delivery under 24 hours and voice over add IDR 50k each. The final price depends on concept, duration, and difficulty.',
        },
        {
          q: 'Can AKV handle tight event deadlines?',
          a: 'Yes, subject to studio slot availability. Enter your target delivery date in the Bumper Order Form so we can confirm scheduling before you pay any deposit.',
        },
        {
          q: 'How do I track my bumper production?',
          a: 'Submitting the Bumper Order Form generates a unique tracking code (such as AKV-DES01-4829) that shows all 6 stages and team notes on the Track Order page.',
        },
      ],
    },
  },
  {
    slug: 'jasa-editing-video-reels',
    icon: 'video',
    priceId: 'Mulai Rp 30rb',
    priceEn: 'From IDR 30k',
    priceNumeric: '30000',
    durationId: '1-3 hari kerja',
    durationEn: '1-3 business days',
    ogImage: '/assets/promo-video.webp',
    primaryRoute: '/order?service=video',
    primaryCtaId: 'Isi Form Order Video',
    primaryCtaEn: 'Open Video Order Form',
    portfolioFolders: ['Video & Bumper'],
    id: {
      navLabel: 'Editing Video & Reels',
      seoTitle: 'Jasa Editing Video Reels, TikTok & Animasi AI Mulai 30K | AKV',
      seoDesc:
        'Jasa editing video Instagram Reels, TikTok 9:16, video profil UMKM, hingga animasi cerita edukasi 3D mulai Rp 30rb. Potongan rapi, subtitle jelas, audio bersih.',
      eyebrow: 'Layanan Video & Animasi · Mulai Rp 30rb',
      h1: 'Jasa Editing Video Reels, TikTok & Animasi AI',
      lead:
        'Editing video vertikal 9:16 untuk promosi produk skincare, kuliner, profil usaha, hingga animasi cerita edukasi 3D dengan potongan tempo pas, tipografi kinetik, dan audio jernih.',
      deliverables: [
        'Output MP4 9:16 (Reels/TikTok/Shorts) atau 16:9 (YouTube/Presentasi) Full HD 1080p',
        'Cutting ritme dinamis, subtitle terbaca di layar kecil, dan highlight poin produk',
        'Penyesuaian warna (color grading), musik latar bebas klaim, serta pembersihan audio',
        'Revisi terarah sesuai paket untuk teks, durasi potongan, atau pergantian klip',
      ],
      useCases: [
        'Video iklan pendek Reels & TikTok untuk UMKM dan brand',
        'Video profil sekolah, organisasi, atau perusahaan',
        'Animasi edukasi anak & materi kampanye digital',
        'Rekap acara (aftermovie) seminar dan kegiatan kampus',
      ],
      faqs: [
        {
          q: 'Materi apa saja yang perlu saya kirim untuk editing video?',
          a: 'Kirim rekaman mentah lewat Google Drive, poin teks atau naskah singkat, logo brand (jika ada), serta 1-2 link referensi gaya editing yang kamu suka.',
        },
        {
          q: 'Apakah bisa sekalian dibuatkan subtitle dan motion teks?',
          a: 'Bisa. Semua paket editing Reels dan TikTok AKV sudah mendukung subtitle rapi, callout keunggulan produk, dan transisi bersih.',
        },
        {
          q: 'Berapa lama pengerjaan satu video pendek?',
          a: 'Rata-rata 1-3 hari kerja setelah materi mentah dan DP diterima, tergantung durasi video dan tingkat kerumitan motion.',
        },
      ],
    },
    en: {
      navLabel: 'Video & Reels Editing',
      seoTitle: 'Reels, TikTok Video Editing & AI Animation From IDR 30k | AKV',
      seoDesc:
        'Vertical 9:16 Reels and TikTok video editing, brand promos, and 3D educational animation starting from IDR 30k. Clean cuts, crisp captions, balanced audio.',
      eyebrow: 'Video & Animation · From IDR 30k',
      h1: 'Reels, TikTok Video Editing & 3D AI Animation',
      lead:
        'Crisp 9:16 vertical product promos, brand profiles, and narrated 3D educational animations with tight pacing, readable captions, and clean audio mixing.',
      deliverables: [
        'Full HD 1080p MP4 in 9:16 vertical (Reels/TikTok/Shorts) or 16:9 widescreen',
        'Tight pacing cuts, readable mobile captions, and key product callouts',
        'Color balancing, copyright-safe BGM, and cleaned voiceover audio',
        'Guided revision rounds covering captions, clip timing, and pacing',
      ],
      useCases: [
        'Short-form Reels & TikTok ads for SMEs and consumer brands',
        'Organization, school, and company profile videos',
        'Educational 3D narrative animation with narration and subtitles',
        'Event highlight reels and recaps',
      ],
      faqs: [
        {
          q: 'What files do I need to share to start video editing?',
          a: 'Share your raw footage via Google Drive along with key copy points, logo assets, and 1-2 reference links for the pacing style you want.',
        },
        {
          q: 'Are captions and kinetic text included?',
          a: 'Yes. Vertical Reels and TikTok edits include readable subtitles, key benefit callouts, and clean transitions.',
        },
        {
          q: 'What is the typical turnaround for short-form videos?',
          a: 'Most short-form edits finish in 1-3 business days once raw footage and the deposit are confirmed.',
        },
      ],
    },
  },
  {
    slug: 'jasa-desain-grafis-poster',
    icon: 'palette',
    priceId: 'Mulai Rp 35rb',
    priceEn: 'From IDR 35k',
    priceNumeric: '35000',
    durationId: '1-2 hari kerja',
    durationEn: '1-2 business days',
    ogImage: '/assets/portfolio/peta-3d-botani.webp',
    primaryRoute: '/order?service=grafis',
    primaryCtaId: 'Isi Form Order Desain',
    primaryCtaEn: 'Open Design Order Form',
    portfolioFolders: ['Desain Grafis & Poster'],
    id: {
      navLabel: 'Desain Grafis & Peta 3D',
      seoTitle: 'Jasa Desain Grafis, Poster, Kemasan & Peta 3D Mulai 35K | AKV',
      seoDesc:
        'Jasa desain poster lomba & edukasi, infografis sains, kemasan dieline cetak, spanduk acara, hingga peta ilustrasi 3D isometrik mulai Rp 35rb. Selesai 1-2 hari.',
      eyebrow: 'Layanan Desain Grafis · Mulai Rp 35rb',
      h1: 'Jasa Desain Grafis, Poster, Kemasan & Peta 3D',
      lead:
        'Dari poster lomba kampus, infografis riset A1, spanduk panggung, layout kemasan siap cetak (dieline), hingga peta wisata 3D isometrik yang tajam di layar maupun hasil cetak besar.',
      deliverables: [
        'File siap cetak CMYK PDF 300 DPI (untuk cetak banner/poster/kemasan) + PNG/WebP digital',
        'Hierarki judul dan informasi yang terbaca jelas dari jauh maupun layar ponsel',
        'Garis lipat dan bleed rapi khusus kebutuhan desain kemasan produk (dieline)',
        'Opsi file sumber editable (Figma / AI / CDR / PSD) sesuai kesepakatan paket',
      ],
      useCases: [
        'Poster lomba, seminar, pameran HAKI A1 & kampanye edukasi',
        'Infografis mata kuliah, riset lapangan & publikasi instansi',
        'Desain kemasan produk UMKM, stiker label & dieline cetak',
        'Peta ilustrasi 3D isometrik untuk tempat wisata & kawasan',
      ],
      faqs: [
        {
          q: 'Apakah file desain grafis dari AKV siap langsung dicetak ke percetakan?',
          a: 'Ya. Untuk kebutuhan cetak seperti spanduk, poster A1, atau kemasan, kami siapkan PDF/TIFF resolusi 300 DPI dengan margin aman dan garis potong yang rapi.',
        },
        {
          q: 'Bisa pesan peta 3D isometrik untuk lokasi wisata atau kampus?',
          a: 'Bisa. Cukup kirim denah kasar atau tangkapan layar Google Maps beserta daftar bangunan/wahana utama, kami susun menjadi peta 3D ilustrasi beresolusi tinggi.',
        },
        {
          q: 'Berapa lama pengerjaan desain poster atau banner satuan?',
          a: 'Desain poster, feed, atau banner satuan umumnya selesai dalam 1-2 hari kerja setelah brief dan materi teks lengkap.',
        },
      ],
    },
    en: {
      navLabel: 'Graphic Design & 3D Maps',
      seoTitle: 'Graphic Design, Posters, Packaging & 3D Maps From IDR 35k | AKV',
      seoDesc:
        'Event posters, academic infographics, print-ready dieline packaging, banners, and isometric 3D location maps from IDR 35k. Delivered in 1-2 business days.',
      eyebrow: 'Graphic Design · From IDR 35k',
      h1: 'Graphic Design, Posters, Packaging & Isometric 3D Maps',
      lead:
        'Sharp print and digital visuals covering competition posters, A1 research infographics, stage banners, print-ready product packaging dielines, and custom 3D isometric maps.',
      deliverables: [
        'Print-ready 300 DPI CMYK PDF files plus web-ready PNG/WebP exports',
        'Clear typographic hierarchy legible at booth distance and on mobile screens',
        'Clean bleed and fold lines (dielines) for product packaging jobs',
        'Optional editable source files (Figma / AI / PSD) depending on package scope',
      ],
      useCases: [
        'Competition posters, campus events, and A1 exhibition boards',
        'Science infographics and public education campaigns',
        'SME product packaging, labels, and print dielines',
        'Isometric 3D visitor maps for parks and venues',
      ],
      faqs: [
        {
          q: 'Are print designs delivered ready for commercial printers?',
          a: 'Yes. Print deliverables are prepared at 300 DPI with proper bleed and safe margins so you can send them straight to your print shop.',
        },
        {
          q: 'Can you illustrate a custom 3D isometric map of our venue?',
          a: 'Yes. Send a rough sketch or Google Maps screenshot plus your list of landmarks, and we illustrate a high-resolution isometric visitor map.',
        },
        {
          q: 'How fast is turnaround for single posters or banners?',
          a: 'Single posters, promo graphics, and banners typically finish within 1-2 business days after copy and assets are confirmed.',
        },
      ],
    },
  },
  {
    slug: 'jasa-logo-branding',
    icon: 'badge',
    priceId: 'Mulai Rp 150rb',
    priceEn: 'From IDR 150k',
    priceNumeric: '150000',
    durationId: '3-5 hari kerja',
    durationEn: '3-5 business days',
    ogImage: '/assets/portfolio/logo-sefis.webp',
    primaryRoute: '/order?service=branding',
    primaryCtaId: 'Isi Form Order Logo',
    primaryCtaEn: 'Open Logo Order Form',
    portfolioFolders: ['Logo & Identitas'],
    id: {
      navLabel: 'Logo & Branding',
      seoTitle: 'Jasa Desain Logo Vektor & Identitas Brand Mulai 150K | AKV',
      seoDesc:
        'Jasa pembuatan logo vektor presisi untuk UMKM, organisasi, dan brand baru mulai Rp 150rb. Dapat file master SVG/EPS/PNG transparan, palet warna & panduan pakai.',
      eyebrow: 'Layanan Identitas Visual · Mulai Rp 150rb',
      h1: 'Jasa Desain Logo Vektor & Panduan Identitas Brand',
      lead:
        'Perancangan logo baru maupun redesain aset logo lama berbasis vektor presisi agar tetap tajam di ukuran foto profil kecil, stempel, kemasan, hingga spanduk panggung besar.',
      deliverables: [
        'File master vektor SVG / PDF / EPS yang tidak pecah di skala ukuran apa pun',
        'Variasi warna penuh, versi putih (untuk latar gelap), dan monokrom PNG transparan',
        'Rekomendasi kode warna HEX/RGB/CMYK serta pasangan tipografi brand',
        'Opsi brand guideline ringkas dan aplikasi mockup ke media sosial / merchandise',
      ],
      useCases: [
        'Usaha kuliner, fashion, dan UMKM yang naik kelas',
        'Organisasi kemahasiswaan, himpunan, forum & komunitas',
        'Redesain dan perapihan vektor dari sketsa atau logo lama buram',
        'Identitas visual event tahunan dan lembaga pendidikan',
      ],
      faqs: [
        {
          q: 'File apa saja yang saya terima saat memesan logo di AKV?',
          a: 'Kamu menerima file vektor master (SVG/PDF/EPS) dan PNG transparan resolusi tinggi dalam versi warna utama, putih, dan gelap.',
        },
        {
          q: 'Apakah AKV menerima jasa merapikan ulang logo lama yang pecah?',
          a: 'Bisa. Kami sering melakukan tracing ulang dan perbaikan proporsi geometris logo organisasi atau brand agar siap cetak besar tanpa pecah.',
        },
        {
          q: 'Berapa kali revisi untuk pembuatan logo?',
          a: 'Paket Branding mencakup 2-3 kali revisi terarah untuk penyempurnaan bentuk, warna, dan penulisan tipografi hingga sesuai karakter brand kamu.',
        },
      ],
    },
    en: {
      navLabel: 'Logos & Branding',
      seoTitle: 'Vector Logo & Brand Identity Design From IDR 150k | AKV',
      seoDesc:
        'Precision vector logo design and brand identity kits for SMEs, student organizations, and startups from IDR 150k. Includes SVG/PDF masters and color palettes.',
      eyebrow: 'Brand Identity · From IDR 150k',
      h1: 'Precision Vector Logo & Brand Identity Design',
      lead:
        'New brand marks and geometric logo redraws built in clean vectors so your identity stays sharp from small social avatars to printed packaging and stage banners.',
      deliverables: [
        'Scalable vector masters (SVG / PDF / EPS) sharp at any physical or digital size',
        'Full-color, white-on-dark, and monochrome transparent PNG exports',
        'Brand color palette codes (HEX/RGB/CMYK) and matching typography guide',
        'Optional concise usage guide and real-world mockup previews',
      ],
      useCases: [
        'Growing SMEs, food & beverage brands, and local businesses',
        'Student organizations, forums, and academic communities',
        'Clean vector redraws of blurry or hand-sketched existing marks',
        'Annual event identities and institutional emblems',
      ],
      faqs: [
        {
          q: 'What file formats are delivered with a logo project?',
          a: 'You receive scalable vector masters (SVG/PDF/EPS) plus high-resolution transparent PNG files in full-color, light, and dark variations.',
        },
        {
          q: 'Can you redraw and clean up an existing blurry logo?',
          a: 'Yes. We rebuild existing emblems with balanced vector geometry so they print cleanly on large banners, certificates, and merchandise.',
        },
        {
          q: 'How many revisions are included?',
          a: 'Logo and branding packages include 2-3 guided revision rounds to refine proportions, palette, and typography.',
        },
      ],
    },
  },
  {
    slug: 'jasa-website-ui-ux',
    icon: 'globe',
    priceId: 'Mulai Rp 350rb',
    priceEn: 'From IDR 350k',
    priceNumeric: '350000',
    durationId: '3-7 hari kerja',
    durationEn: '3-7 business days',
    ogImage: '/assets/portfolio/uiux-dashboard-pemilik.webp',
    primaryRoute: '/order?service=website',
    primaryCtaId: 'Isi Form Order Website',
    primaryCtaEn: 'Open Website Order Form',
    portfolioFolders: ['UI/UX & Website'],
    id: {
      navLabel: 'Website & UI/UX Sistem',
      seoTitle: 'Jasa Pembuatan Website UMKM, Portofolio & UI/UX Mulai 350K | AKV',
      seoDesc:
        'Jasa buat landing page UMKM, website portofolio pribadi, serta desain UI/UX Figma dashboard dan aplikasi kasir mulai Rp 350rb. Cepat, responsif & ramah SEO.',
      eyebrow: 'Layanan Web & UI/UX · Mulai Rp 350rb',
      h1: 'Jasa Pembuatan Website & Desain UI/UX Aplikasi',
      lead:
        'Landing page jualan UMKM, website portofolio profesional, hingga prototipe UI/UX Figma untuk dashboard pemilik usaha, sistem kasir POS, dan aplikasi belanja mobile.',
      deliverables: [
        'Website responsif untuk HP, tablet, dan desktop dengan struktur SEO teknis rapi',
        'Integrasi tombol WhatsApp, katalog layanan/produk, dan formulir kontak',
        'Untuk jasa UI/UX: desain layar lengkap di Figma lengkap dengan komponen & alur klik',
        'Panduan pemakaian dan opsi serah terima kode sumber atau bantuan rilis domain',
      ],
      useCases: [
        'Landing page promosi produk/jasa UMKM dan studio lokal',
        'Website portofolio personal untuk melamar kerja atau beasiswa',
        'Desain UI/UX Figma tugas akhir, kompetisi IT & aplikasi startup',
        'Antarmuka dashboard admin, kasir POS, dan pencatatan stok operasional',
      ],
      faqs: [
        {
          q: 'Apakah bisa pesan desain UI/UX Figma saja tanpa coding?',
          a: 'Bisa. Kami melayani desain antarmuka UI/UX Figma saja maupun paket sekaligus pembangunan website siap online.',
        },
        {
          q: 'Apakah website yang dibuat sudah ramah tampilan HP dan Google SEO?',
          a: 'Ya. Setiap website dibangun responsif untuk layar HP 375px hingga desktop, gambar terkompres WebP, serta dilengkapi meta title, description, dan sitemap.',
        },
        {
          q: 'Berapa lama proses pembuatan landing page atau website portofolio?',
          a: 'Rata-rata 3-7 hari kerja untuk landing page atau website portofolio setelah teks, foto, dan struktur halaman disepakati.',
        },
      ],
    },
    en: {
      navLabel: 'Websites & UI/UX Systems',
      seoTitle: 'SME Landing Pages, Portfolio Websites & UI/UX From IDR 350k | AKV',
      seoDesc:
        'Responsive SME landing pages, personal portfolio websites, and Figma UI/UX systems for dashboards and POS apps starting from IDR 350k. Fast and SEO-ready.',
      eyebrow: 'Web & UI/UX Design · From IDR 350k',
      h1: 'SME Websites, Portfolios & Application UI/UX Design',
      lead:
        'Fast, mobile-ready business landing pages, personal portfolio websites, and structured Figma UI/UX prototypes for business dashboards, POS cashiers, and mobile catalogs.',
      deliverables: [
        'Responsive mobile, tablet, and desktop layouts built with technical SEO hygiene',
        'Direct WhatsApp CTAs, structured service/product showcases, and inquiry forms',
        'For UI/UX jobs: organized Figma screens with reusable components and clickable flows',
        'Clear handover documentation plus optional deployment and domain setup assistance',
      ],
      useCases: [
        'Product and service landing pages for SMEs and local studios',
        'Personal portfolio websites for job applications and scholarships',
        'Figma UI/UX prototypes for capstone projects and hackathons',
        'Operational dashboards, POS cashier screens, and inventory trackers',
      ],
      faqs: [
        {
          q: 'Can I order Figma UI/UX design only without web development?',
          a: 'Yes. You can order standalone Figma UI/UX screen systems or a complete website build ready for deployment.',
        },
        {
          q: 'Are websites mobile-responsive and SEO-ready?',
          a: 'Yes. Every site is tested across mobile, tablet, and desktop viewports with WebP media, semantic headings, canonical metadata, and sitemaps.',
        },
        {
          q: 'How long does a landing page or portfolio website take?',
          a: 'Most landing pages and portfolio websites finish within 3-7 business days once copy and visual assets are ready.',
        },
      ],
    },
  },
  {
    slug: 'jasa-cv-ats-dokumen-ppt',
    icon: 'file',
    priceId: 'Mulai Rp 50rb',
    priceEn: 'From IDR 50k',
    priceNumeric: '50000',
    durationId: '1-3 hari kerja',
    durationEn: '1-3 business days',
    ogImage: '/assets/og-akv.webp',
    primaryRoute: '/order?service=dokumen',
    primaryCtaId: 'Isi Form Order Dokumen',
    primaryCtaEn: 'Open Document Order Form',
    partner: {
      name: 'Arahin Karier',
      url: 'https://karier.arahin.biz.id',
      textId: 'Butuh CV ATS, surat lamaran, atau profil LinkedIn? Semuanya ditangani usaha kami yang khusus karier,',
      textEn: 'Need an ATS CV, cover letter, or LinkedIn profile? Our dedicated career service handles them all:',
    },
    portfolioFolders: ['Dokumen, Buku & Riset'],
    id: {
      navLabel: 'Dokumen, Laporan & PPT',
      seoTitle: 'Jasa Tata Letak Proposal, Laporan, Buku & PPT Mulai 50K | AKV',
      seoDesc:
        'Jasa tata letak proposal CSR dan laporan perusahaan, jurnal IMRAD, buku referensi, diagram Fishbone & slide PPT mulai Rp 50rb.',
      eyebrow: 'Layanan Dokumen · Mulai Rp 50rb',
      h1: 'Jasa Tata Letak Dokumen, Laporan & Slide PPT',
      lead:
        'Tata letak proposal CSR perusahaan, buku pelatihan multi-bab, diagram riset Fishbone, hingga slide presentasi rapi.',
      deliverables: [
        'PDF dengan teks yang bisa disalin + versi editable Word / Google Docs',
        'Layout dokumen proposal, jurnal IMRAD, atau buku siap cetak dengan penomoran dan daftar isi rapi',
        'Slide presentasi 16:9 (PowerPoint / Google Slides / PDF) dengan hierarki visual nyaman dibaca',
        'Kerahasiaan data dan dokumen internal klien dijaga ketat (arsip maksimal 30 hari)',
      ],
      useCases: [
        'Proposal kerja sama CSR perusahaan & laporan pertanggungjawaban lembaga',
        'Naskah jurnal ilmiah IMRAD, diagram Fishbone penelitian & buku pelatihan',
        'Dek presentasi sidang skripsi, kuliah tamu, dan pitching bisnis',
      ],
      faqs: [
        {
          q: 'Apakah AKV masih mengerjakan CV dan surat lamaran?',
          a: 'CV ATS, surat lamaran, dan profil LinkedIn sekarang ditangani Arahin Karier di karier.arahin.biz.id. AKV fokus pada dokumen, laporan, buku, dan slide presentasi.',
        },
        {
          q: 'Apakah saya mendapat file yang bisa diedit?',
          a: 'Ya. Selain PDF, kamu menerima file editable sesuai jenis dokumennya, misalnya Word, Google Docs, atau PowerPoint.',
        },
        {
          q: 'Apakah data di dokumen dan proposal organisasi aman?',
          a: 'Aman. Materi dokumen klien hanya diakses tim internal yang mengerjakan proyek dan tidak dipublikasikan tanpa izin. Contoh portofolio selalu disamarkan atau memakai data sampel.',
        },
      ],
    },
    en: {
      navLabel: 'Documents, Reports & PPT',
      seoTitle: 'Proposal, Report, Book Layout & PPT Decks From IDR 50k | AKV',
      seoDesc:
        'Corporate CSR proposals and reports, IMRAD manuscripts, reference books, Fishbone diagrams, and 16:9 slide decks from IDR 50k.',
      eyebrow: 'Documents · From IDR 50k',
      h1: 'Document Layout, Reports & Presentation Decks',
      lead:
        'Corporate CSR proposal layouts, multi-chapter books, research Fishbone roadmaps, and crisp 16:9 slide decks.',
      deliverables: [
        'Selectable-text PDFs plus editable Word / Google Docs source files',
        'Print-ready proposal, IMRAD journal, and multi-chapter book layouts with clean pagination',
        '16:9 presentation decks (PowerPoint / Google Slides / PDF) built for clear readability',
        'Strict client privacy for internal corporate files (30-day temporary backup max)',
      ],
      useCases: [
        'Corporate CSR proposals and institutional annual reports',
        'IMRAD research manuscripts, Fishbone diagrams, and training handbooks',
        'Thesis defense, lecture, and investor pitch slide decks',
      ],
      faqs: [
        {
          q: 'Does AKV still write CVs and cover letters?',
          a: 'ATS CVs, cover letters, and LinkedIn profiles are now handled by Arahin Karier at karier.arahin.biz.id. AKV focuses on documents, reports, books, and presentation decks.',
        },
        {
          q: 'Do I get editable files?',
          a: 'Yes. Besides the PDF, you receive an editable file that suits the document, such as Word, Google Docs, or PowerPoint.',
        },
        {
          q: 'How do you protect details in documents and internal proposals?',
          a: 'Client documents are accessed strictly by our studio team and never published publicly without permission. Backups are deleted after 30 days or earlier on request.',
        },
      ],
    },
  },
]

export const SERVICE_PAGE_BY_SLUG = new Map(SERVICE_PAGES.map((s) => [s.slug, s]))

/** Pemetaan layanan di beranda (index/icon) ke halaman /layanan/:slug yang paling relevan. */
export function getServicePageSlug(service) {
  const title = String(service?.title || '').toLowerCase()
  const icon = String(service?.icon || '').toLowerCase()
  if (icon === 'video' || /bumper/.test(title)) return 'jasa-desain-bumper-acara'
  if (icon === 'film' || /video|animasi/.test(title)) return 'jasa-editing-video-reels'
  if (icon === 'palette' || /grafis|poster|peta/.test(title)) return 'jasa-desain-grafis-poster'
  if (icon === 'badge' || /logo|branding/.test(title)) return 'jasa-logo-branding'
  if (icon === 'globe' || /web|ui\/ux/.test(title)) return 'jasa-website-ui-ux'
  if (icon === 'file' || /dokumen|ppt|cv/.test(title)) return 'jasa-cv-ats-dokumen-ppt'
  return 'jasa-desain-grafis-poster'
}

/** Tambahkan bahasa ke tautan internal tanpa merusak parameter yang sudah ada. */
export function withLocale(path, locale) {
  if (locale !== 'en') return path
  return `${path}${path.includes('?') ? '&' : '?'}locale=en`
}

/** Form order yang sesuai dengan kartu layanan, misal /order?service=video. */
export function getServiceOrderPath(service) {
  return SERVICE_PAGE_BY_SLUG.get(getServicePageSlug(service))?.primaryRoute || '/order'
}

/** Form order dengan nama paket harga yang ikut terbawa ke brief. */
export function getPackageOrderPath(pkg) {
  const name = String(pkg?.name || '').trim()
  const service = /brand|logo|web/i.test(name) ? 'branding' : 'grafis'
  return `/order?service=${service}&minat=${encodeURIComponent(name)}`
}
