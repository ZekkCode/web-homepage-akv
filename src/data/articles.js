/**
 * Sumber awal 6 artikel panduan pilar SEO AKV (/panduan & /panduan/:slug)
 * beserta helper konversi editor Markdown ringan untuk CRUD dinamis di /admin-akv.
 *
 * Arsitektur Hybrid:
 * - 6 artikel pilar di bawah ikut di-prerender menjadi HTML statis saat `npm run build`
 *   (maksimal untuk ranking Google, Article + FAQPage JSON-LD, sitemap & llms.txt).
 * - Admin dapat mengedit artikel bawaan atau menambah artikel baru kapan saja lewat
 *   tab "Panduan / Artikel" di /admin-akv -> Supabase -> Edge Cache (/api/public-content).
 */

export const ARTICLE_CATEGORIES = [
  'Bumper & Video',
  'Desain Grafis',
  'Logo & Branding',
  'Web & UI/UX',
  'CV & Dokumen',
]

export const ARTICLE_CATEGORY_EN = {
  'Bumper & Video': 'Bumpers & Video',
  'Desain Grafis': 'Graphic Design',
  'Logo & Branding': 'Logos & Branding',
  'Web & UI/UX': 'Web & UI/UX',
  'CV & Dokumen': 'CV & Documents',
}

/** Ubah judul menjadi slug URL bersih huruf kecil. */
export function slugifyArticle(raw = '') {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/**
 * Konversi teks editor sederhana di Admin menjadi array section terstruktur:
 * - Baris diawali "## " menjadi heading section baru
 * - Baris diawali "- " atau "* " menjadi daftar poin (bullets)
 * - Baris biasa menjadi paragraf
 */
export function parseBodyToSections(rawText = '') {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n')
  const sections = []
  let current = null

  const ensureSection = () => {
    if (!current) {
      current = { heading: '', paragraphs: [], bullets: [] }
      sections.push(current)
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue
    if (line.startsWith('## ')) {
      current = { heading: line.slice(3).trim(), paragraphs: [], bullets: [] }
      sections.push(current)
    } else if (/^[-*]\s+/.test(line)) {
      ensureSection()
      current.bullets.push(line.replace(/^[-*]\s+/, '').trim())
    } else {
      ensureSection()
      current.paragraphs.push(line)
    }
  }

  return sections.filter(
    (s) => s.heading || s.paragraphs.length > 0 || s.bullets.length > 0
  )
}

/** Konversi balik array sections ke teks editor ramah manusia untuk dashboard Admin. */
export function sectionsToBodyText(sections = []) {
  if (!Array.isArray(sections)) return ''
  return sections
    .map((sec) => {
      const out = []
      if (sec.heading) out.push(`## ${sec.heading}`)
      for (const p of sec.paragraphs || []) {
        if (String(p).trim()) out.push(String(p).trim())
      }
      for (const b of sec.bullets || []) {
        if (String(b).trim()) out.push(`- ${String(b).trim()}`)
      }
      return out.join('\n')
    })
    .filter(Boolean)
    .join('\n\n')
}

export const defaultArticles = [
  {
    id: 1,
    slug: 'panduan-ukuran-led-bumper-acara',
    category: 'Bumper & Video',
    cover_image: '/assets/portfolio/bumper-pt-smelting.webp',
    read_minutes: 5,
    author: 'Zakaria Mujur Prasetyo',
    published_at: '2026-11-12',
    updated_at: '2026-12-08',
    sort_order: 1,
    published: true,
    cta_service_slug: 'jasa-desain-bumper-acara',
    cta_route: '/order-bumper',
    cta_label_id: 'Isi Form Order Bumper',
    cta_label_en: 'Open Bumper Order Form',
    wa_message_id: 'Halo AKV! Saya baru baca panduan ukuran LED bumper acara dan mau konsultasi pembuatan bumper.',
    wa_message_en: 'Hi AKV! I just read your stage LED bumper guide and would like to discuss a bumper order.',
    title_id: 'Panduan Ukuran Layar LED, Rasio 16:9, & Durasi Ideal Bumper Acara',
    title_en: 'Stage LED Screen Ratios, 16:9 Specs & Ideal Event Bumper Duration',
    excerpt_id:
      'Supaya bumper pembuka dan holding screen tidak gepeng atau terpotong di panggung, pahami rasio LED, durasi aman, serta format file yang dibutuhkan operator.',
    excerpt_en:
      'Prevent stretched or cropped stage visuals by choosing the right LED aspect ratio, duration, audio setup, and MP4 delivery format.',
    seo_title_id: 'Panduan Ukuran Layar LED & Rasio 16:9 Bumper Acara | AKV',
    seo_desc_id:
      'Panduan lengkap ukuran layar LED panggung, rasio 16:9 vs ultrawide, durasi ideal opening bumper & holding screen loop, serta checklist kirim aset ke desainer.',
    sections_id: [
      {
        heading: '1. Cek Rasio Layar Venue Sebelum Mulai Desain',
        paragraphs: [
          'Kesalahan paling sering panitia acara adalah memesan bumper tanpa menanyakan rasio layar ke vendor LED atau teknisi auditorium. Akibatnya, video yang bagus di laptop justru terlihat gepeng atau terpotong di kiri-kanan saat hari-H.',
          'Tanyakan satu kalimat sederhana ke vendor panggung: "Resolusi input layar LED berapa piksel x berapa piksel?" Dari jawaban itu, tim desain langsung mengunci kanvas kerja sejak detik pertama.',
        ],
        bullets: [
          '16:9 Full HD (1920 x 1080 px): standar mayoritas proyektor kampus, TV ballroom, Zoom, dan LED panggung 4x2,5 m atau 6x3,5 m.',
          '16:9 4K UHD (3840 x 2160 px): disarankan untuk LED panggung lebar di atas 6 meter dengan jarak penonton dekat.',
          'LED Ultrawide Custom (misal 3840 x 1080 px / 32:9): wajib ditulis ukuran piksel pastinya agar teks judul tidak terlalu melebar.',
          '9:16 Vertikal (1080 x 1920 px): khusus standing LED, TV totem registrasi, serta materi teaser Instagram Reels dan TikTok.',
        ],
      },
      {
        heading: '2. Durasi Ideal Opening Bumper vs Holding Screen',
        paragraphs: [
          'Durasi terlalu panjang membuat audiens bosan sebelum MC masuk, sedangkan terlalu singkat membuat nama sponsor dan judul acara tidak sempat terbaca.',
        ],
        bullets: [
          'Opening Bumper Pembukaan: 15-30 detik (cukup untuk animasi logo penyelenggara, tema acara, judul utama, dan countdown singkat).',
          'Bumper Transisi Sesi / Pembicara: 5-10 detik agar pergantian mata acara terasa cepat dan rapi.',
          'Holding Screen (Layar Tunggu): 15-30 detik yang dibuat loop tanpa patah (seamless loop) sehingga bisa diputar berulang selama registrasi atau jeda istirahat.',
        ],
      },
      {
        heading: '3. Wajib Minta Dua Versi Audio untuk Operator Panggung',
        paragraphs: [
          'Operator multimedia acara sering membutuhkan versi tanpa suara ketika MC sedang berbicara atau musik pengiring gedung sudah menyala dari mixer terpisah. Selalu siapkan dua file final sebelum gladi bersih.',
        ],
        bullets: [
          'Versi Full Audio (BGM + SFX): dipakai saat pembukaan resmi atau teaser sebelum MC naik panggung.',
          'Versi Senyap (Mute / No Audio): khusus holding screen loop agar tidak bertabrakan dengan mikrofon pembicara.',
          'Format wajib: MP4 codec H.264, 30 fps atau 60 fps, bitrate stabil supaya ringan diputar di laptop operator maupun software vMix/Resolume.',
        ],
      },
      {
        heading: '4. Checklist Aset Sebelum Kirim Brief ke Tim AKV',
        paragraphs: [
          'Pengerjaan bumper umumnya selesai 1-3 hari kerja. Semakin rapi folder Google Drive yang kamu kirim di awal, semakin cepat proses konsep dan revisi sebelum hari-H.',
        ],
        bullets: [
          'Logo penyelenggara dan sponsor dalam format PNG transparan atau vektor SVG/PDF (hindari tangkapan layar buram).',
          'Teks wajib muncul di layar: judul resmi, tema/subjudul, tanggal, lokasi, dan susunan logo dari kiri ke kanan.',
          'Minimal 1 link video referensi nuansa (YouTube/TikTok/IG) dan warna utama poster acara agar seragam.',
        ],
      },
    ],
    sections_en: [
      {
        heading: '1. Confirm Venue Screen Resolution Before Design Starts',
        paragraphs: [
          'The most common event production mistake is ordering a bumper before checking pixel dimensions with the LED vendor. Asking one question up front prevents stretched logos or cropped titles on show day.',
        ],
        bullets: [
          '16:9 Full HD (1920 x 1080 px): standard for campus projectors, hotel ballrooms, Zoom, and regular stage LED walls.',
          '16:9 4K UHD (3840 x 2160 px): recommended for wide stage walls over 6 meters with close audience seating.',
          'Custom Ultrawide LED (e.g. 3840 x 1080 px): provide exact pixel dimensions so typography stays properly framed.',
          '9:16 Vertical (1080 x 1920 px): for standing LED totems, Reels, and TikTok teasers.',
        ],
      },
      {
        heading: '2. Ideal Duration for Openers vs Holding Loops',
        paragraphs: [
          'Keep timing tight so your event momentum feels sharp and sponsors remain easy to read.',
        ],
        bullets: [
          'Opening Bumper: 15-30 seconds for organizer logos, event theme, main title, and optional countdown.',
          'Session / Speaker Transition: 5-10 seconds for quick agenda switches.',
          'Holding Screen Loop: 15-30 seconds designed to loop cleanly during registration and breaks.',
        ],
      },
      {
        heading: '3. Request Both Audio and Silent Versions',
        paragraphs: [
          'Stage operators need a mute loop while MCs speak over house microphones. Deliver both MP4 H.264 files before rehearsal so playback stays smooth in vMix or Resolume.',
        ],
        bullets: [
          'Full Audio (BGM + SFX) for official opening moments.',
          'Silent Loop (No Audio) for standby backgrounds during live talks.',
        ],
      },
    ],
    faqs_id: [
      {
        q: 'Apakah bumper 16:9 Full HD tetap tajam di proyektor kampus atau LED 4x3 meter?',
        a: 'Ya, resolusi 1920 x 1080 px (Full HD) H.264 sudah sangat tajam untuk proyektor kampus dan mayoritas LED panggung standar. Jika vendor LED memakai rasio melebar (ultrawide), cantumkan ukuran pikselnya di Form Order Bumper.',
      },
      {
        q: 'Kapan waktu paling aman memesan bumper sebelum hari-H acara?',
        a: 'Idealnya H-5 sampai H-3 acara agar kamu punya waktu cukup untuk revisi dan uji putar saat gladi bersih (GR) bersama operator panggung.',
      },
    ],
    faqs_en: [
      {
        q: 'Is 16:9 Full HD sharp enough for standard stage LEDs?',
        a: 'Yes, 1920 x 1080 px H.264 works reliably on projectors and standard stage LED screens. For ultrawide walls, share the exact pixel width and height in the Bumper Order Form.',
      },
      {
        q: 'When should we book an event bumper before show day?',
        a: 'Booking 3 to 5 days ahead leaves safe breathing room for revisions and rehearsal playback checks.',
      },
    ],
  },
  {
    id: 2,
    slug: 'cara-membuat-cv-ats-lolos-hrd',
    category: 'CV & Dokumen',
    cover_image: '/assets/portfolio/cv-ats-profesional.webp',
    read_minutes: 5,
    author: 'Lia Nur Khasanah',
    published_at: '2026-11-16',
    updated_at: '2026-12-08',
    sort_order: 2,
    published: true,
    cta_service_slug: 'jasa-cv-ats-dokumen-ppt',
    cta_route: '/layanan/jasa-cv-ats-dokumen-ppt',
    cta_label_id: 'Lihat Layanan CV ATS & Dokumen',
    cta_label_en: 'Explore ATS CV & Document Service',
    wa_message_id: 'Halo AKV! Saya baru baca panduan CV ATS dan mau konsultasi pembuatan/perapihan CV.',
    wa_message_en: 'Hi AKV! I just read your ATS CV guide and would like to consult about polishing my resume.',
    title_id: 'Cara Menyusun CV ATS Satu Kolom yang Terbaca Sistem HRD (ID & EN)',
    title_en: 'How to Structure a Single-Column ATS Resume That Parses Cleanly',
    excerpt_id:
      'Banyak kandidat gugur sebelum dibaca HRD bukan karena kurang pengalaman, melainkan layout CV tidak terbaca sistem ATS. Ini struktur bersih yang terbukti rapi.',
    excerpt_en:
      'Strong candidates often get filtered out before human review due to unparseable tables or flattened PDFs. Follow this clean single-column structure.',
    seo_title_id: 'Cara Membuat CV ATS Lolos Sistem HRD (Bahasa Indonesia & Inggris) | AKV',
    seo_desc_id:
      'Panduan praktis membuat CV ATS satu kolom, selectable text PDF, penulisan poin capaian terukur, serta kapan perlu memakai CV ATS vs CV Kreatif.',
    sections_id: [
      {
        heading: '1. Kenapa CV Penuh Grafik Sering Gagal di Sistem ATS',
        paragraphs: [
          'Applicant Tracking System (ATS) membaca CV dari kiri ke kanan, baris demi baris, seperti teks biasa. Saat CV memakai dua kolom penuh tabel, bar persentase keahlian (misal "Excel 80%"), atau diekspor sebagai gambar rata, sistem bisa mengacak urutan kata atau gagal membaca riwayat kerjamu.',
        ],
        bullets: [
          'Gunakan tata letak 1 kolom bersih dengan margin seimbang dan font standar (Calibri, Arial, Inter, atau Plus Jakarta Sans).',
          'Pastikan PDF hasil akhir berstatus selectable text (teks bisa diblok dan disalin), bukan hasil export JPG yang diubah jadi PDF.',
          'Hindari menempatkan informasi kontak penting di dalam header/footer gambar yang sering dilewati parser ATS.',
        ],
      },
      {
        heading: '2. Urutan Bagian Wajib CV ATS yang Enak Dipindai 10 Detik',
        paragraphs: [
          'Setelah lolos penyaringan otomatis, rekruter rata-rata hanya memindai CV selama 7-15 detik pertama. Struktur judul standar membuat poin kuatmu langsung terlihat.',
        ],
        bullets: [
          'Identitas & Kontak Ringkas: Nama lengkap, kota domisili, nomor WhatsApp, email profesional, LinkedIn/portofolio.',
          'Ringkasan Profil (2-3 kalimat): Posisi yang dituju, latar belakang utama, dan keahlian relevan.',
          'Pengalaman Kerja / Magang / Organisasi: Urut dari yang terbaru, maksimal 3-5 poin per posisi.',
          'Pendidikan, Sertifikasi Relevan, dan Daftar Keahlian (Hard Skills & Tools sesuai lowongan).',
        ],
      },
      {
        heading: '3. Ubah Tugas Biasa Menjadi Poin Capaian Terukur',
        paragraphs: [
          'Bedakan antara sekadar menulis deskripsi tugas ("Mengelola Instagram himpunan") dengan hasil kerja yang menunjukkan dampak nyata ("Mengelola 24 konten edukasi Instagram per bulan dan menaikkan jangkauan akun sebesar 40% selama 1 periode").',
        ],
        bullets: [
          'Mulai setiap poin dengan kata kerja aktif (Merancang, Mengelola, Menyusun, Menganalisis / Designed, Managed, Built).',
          'Sertakan angka bila memungkinkan: jumlah acara, jumlah peserta, persentase kenaikan, atau durasi penyelesaian.',
          'Sesuaikan kata kunci keahlian dengan persyaratan yang tertulis di poster lowongan kerja.',
        ],
      },
      {
        heading: '4. Kapan Pakai CV ATS vs CV Kreatif?',
        paragraphs: [
          'Jika melamar ke perusahaan korporat, BUMN, bank, startup lewat portal karier (JobStreet, Glints, LinkedIn Easy Apply, Workday), selalu kirim CV ATS satu kolom. Sementara untuk kirim langsung lewat email ke studio kreatif, agensi desain, atau presentasi profil personal, kamu bisa melampirkan CV Kreatif 2 kolom plus portofolio.',
        ],
        bullets: [],
      },
    ],
    sections_en: [
      {
        heading: '1. Why Heavy Graphic Resumes Break ATS Parsers',
        paragraphs: [
          'ATS software reads top-to-bottom plain text. Multi-column tables, skill progress bars, and flattened image PDFs often scramble work history or drop keywords entirely.',
        ],
        bullets: [
          'Stick to a clean single-column layout with standard section headings.',
          'Verify your final PDF has selectable text rather than rasterized images.',
          'Keep contact details in the main body instead of decorative header boxes.',
        ],
      },
      {
        heading: '2. Turn Duties Into Measurable Bullets',
        paragraphs: [
          'Start every bullet with a strong action verb and include concrete scope, numbers, or outcomes so recruiters grasp your impact in the first 10 seconds.',
        ],
        bullets: [
          'Mirror genuine skills and tools mentioned in the job posting.',
          'Keep fresh-graduate resumes tightly edited to 1 crisp page.',
        ],
      },
    ],
    faqs_id: [
      {
        q: 'Apakah CV ATS wajib 1 halaman saja?',
        a: 'Untuk fresh graduate atau pengalaman di bawah 3 tahun, 1 halaman padat jauh lebih ideal. Jika pengalaman kerja sudah panjang dan relevan, 2 halaman tetap aman selama rapi dan tidak bertele-tele.',
      },
      {
        q: 'Apakah di AKV dapat file editable selain PDF?',
        a: 'Ya, layanan CV ATS AKV menyediakan file PDF teks-terbaca (selectable text) sekaligus file editable Word atau Google Docs agar mudah kamu perbarui saat melamar posisi lain.',
      },
    ],
    faqs_en: [
      {
        q: 'Does an ATS resume always need to be 1 page?',
        a: 'For students and early-career applicants, 1 tight page works best. Experienced professionals with relevant roles can cleanly use 2 pages.',
      },
      {
        q: 'Do I receive editable source files from AKV?',
        a: 'Yes, you receive both a selectable-text PDF and an editable Word or Google Docs file for easy future updates.',
      },
    ],
  },
  {
    id: 3,
    slug: 'checklist-siap-cetak-poster-banner-kemasan',
    category: 'Desain Grafis',
    cover_image: '/assets/portfolio/desain-kemasan-dieline.webp',
    read_minutes: 4,
    author: 'Zakaria Mujur Prasetyo',
    published_at: '2026-11-20',
    updated_at: '2026-12-08',
    sort_order: 3,
    published: true,
    cta_service_slug: 'jasa-desain-grafis-poster',
    cta_route: '/layanan/jasa-desain-grafis-poster',
    cta_label_id: 'Lihat Layanan Desain Grafis & Cetak',
    cta_label_en: 'Explore Print & Graphic Design',
    wa_message_id: 'Halo AKV! Saya mau konsultasi desain poster/kemasan/spanduk siap cetak.',
    wa_message_en: 'Hi AKV! I want to consult about print-ready poster, banner, or packaging design.',
    title_id: 'Checklist File Desain Siap Cetak: CMYK, 300 DPI, Bleed, & Dieline Kemasan',
    title_en: 'Print-Ready Design Checklist: CMYK, 300 DPI, Bleed & Packaging Dielines',
    excerpt_id:
      'Hasil cetak poster atau kemasan sering berbeda warna, pecah, atau terpotong teksnya? Cek 5 parameter teknis ini sebelum mengirim file ke percetakan.',
    excerpt_en:
      'Avoid blurry prints, unexpected color shifts, or clipped edges by verifying these five print specifications before going to press.',
    seo_title_id: 'Checklist File Desain Siap Cetak CMYK 300 DPI & Dieline Kemasan | AKV',
    seo_desc_id:
      'Pelajari perbedaan warna RGB vs CMYK, resolusi 300 DPI, ukuran bleed, safe margin, dan garis lipat dieline kemasan agar desain poster & banner tajam saat dicetak.',
    sections_id: [
      {
        heading: '1. Bedakan Mode Warna Layar (RGB) dan Cetak (CMYK)',
        paragraphs: [
          'Layar HP dan monitor memancarkan cahaya (RGB), sehingga warna biru neon atau hijau terang tampak sangat menyala. Mesin percetakan memakai tinta (CMYK) yang memantulkan cahaya, sehingga warna terlalu neon akan turun menjadi lebih redup bila tidak dikonversi dengan benar.',
          'Dengan menyiapkan profil CMYK sejak file final dibuat, hasil cetak brosur, stiker, atau dus kemasan akan jauh lebih mendekati ekspektasi.',
        ],
        bullets: [],
      },
      {
        heading: '2. Resolusi Aman Berdasarkan Jarak Pandang',
        paragraphs: [
          'Ukuran file cetak tidak selalu harus raksasa, yang penting sesuai dengan jarak mata audiens saat membaca.',
        ],
        bullets: [
          'Stiker, kemasan produk, brosur, poster A4/A3, dan sertifikat: wajib 300 DPI ukuran asli 1:1.',
          'Poster pameran A1 / X-Banner (60 x 160 cm): minimal 150-300 DPI agar grafik dan QR Code tetap tajam.',
          'Spanduk panggung / Baliho besar (misal 4 x 2 meter): cukup 72-100 DPI ukuran 1:1 agar file tidak macet di mesin cetak besar.',
        ],
      },
      {
        heading: '3. Pasang Bleed & Margin Aman Supaya Teks Tidak Kepotong',
        paragraphs: [
          'Pisau potong percetakan memiliki toleransi geser 1-2 mm. Tanpa area lebihan latar (bleed), tepi poster atau kartu nama sering menyisakan garis putih tipis yang mengganggu.',
        ],
        bullets: [
          'Tambahkan bleed minimal 3 mm di seluruh sisi untuk brosur, kartu, dan kemasan.',
          'Jauhkan teks penting, logo, dan nomor kontak minimal 5-10 mm dari garis potong (safe zone).',
          'Untuk kemasan dus/standing pouch, pisahkan layer garis lipat dan garis potong (dieline) dari layer artwork utama.',
        ],
      },
    ],
    sections_en: [
      {
        heading: '1. Prepare CMYK Color Profiles Before Press',
        paragraphs: [
          'Screens emit RGB light while printers lay CMYK ink. Converting and proofing tones in CMYK avoids dull or unexpected shifts on printed packaging and flyers.',
        ],
        bullets: [
          'Small handheld print (labels, flyers, packaging): 300 DPI at 1:1 physical size.',
          'X-Banners and A1 exhibition boards: 150-300 DPI.',
          'Large stage backdrops (4m+): 72-100 DPI at full scale.',
        ],
      },
      {
        heading: '2. Include Bleed, Safe Margins & Clean Dielines',
        paragraphs: [
          'Add at least 3 mm bleed on all cut edges, keep typography well inside safe margins, and separate structural fold/cut dielines on their own layer for packaging printers.',
        ],
        bullets: [],
      },
    ],
    faqs_id: [
      {
        q: 'Apakah file desain cetak dari AKV bisa langsung saya kirim ke percetakan terdekat?',
        a: 'Ya. Untuk kebutuhan cetak seperti poster A1, spanduk, atau dieline kemasan, kami kirimkan PDF siap cetak beresolusi tinggi lengkap dengan bleed dan margin aman.',
      },
    ],
    faqs_en: [
      {
        q: 'Can I send AKV print files directly to my local print shop?',
        a: 'Yes. Print deliverables are prepared as high-resolution print-ready PDFs with proper bleed and safe margins.',
      },
    ],
  },
  {
    id: 4,
    slug: 'format-video-reels-tiktok-jualan-umkm',
    category: 'Bumper & Video',
    cover_image: '/assets/portfolio/video-reel-skincare.webp',
    read_minutes: 4,
    author: 'Zakaria Mujur Prasetyo',
    published_at: '2026-11-24',
    updated_at: '2026-12-08',
    sort_order: 4,
    published: true,
    cta_service_slug: 'jasa-editing-video-reels',
    cta_route: '/layanan/jasa-editing-video-reels',
    cta_label_id: 'Lihat Layanan Editing Video & Reels',
    cta_label_en: 'Explore Video & Reels Editing',
    wa_message_id: 'Halo AKV! Saya mau konsultasi jasa editing video Reels / TikTok untuk promosi produk.',
    wa_message_en: 'Hi AKV! I want to discuss Reels and TikTok video editing for my brand.',
    title_id: 'Struktur Video Reels & TikTok 9:16 yang Enak Ditonton Sampai Habis',
    title_en: 'Structuring 9:16 Reels & TikTok Promo Videos That Hold Attention',
    excerpt_id:
      'Cara menata 3 detik pertama, zona aman subtitle agar tidak tertutup tombol TikTok/IG, serta checklist kirim rekaman mentah supaya proses editing lebih cepat.',
    excerpt_en:
      'Master the first 3-second hook, mobile UI safe zones for captions, pacing cuts, and raw footage organization for faster edits.',
    seo_title_id: 'Cara Membuat Struktur Video Reels & TikTok 9:16 untuk UMKM | AKV',
    seo_desc_id:
      'Panduan struktur editing video vertikal 9:16 untuk Instagram Reels dan TikTok: hook 3 detik, safe zone teks, subtitle terbaca, dan checklist materi mentah.',
    sections_id: [
      {
        heading: '1. Kunci 3 Detik Pertama dengan Visual Produk + Masalah Nyata',
        paragraphs: [
          'Penonton Reels dan TikTok memutuskan lanjut menonton atau geser layar dalam 2-3 detik awal. Hindari membuka video iklan produk dengan animasi logo 5 detik yang kosong.',
        ],
        bullets: [
          'Mulai langsung dari shot produk paling jelas atau pertanyaan yang langsung relate dengan target pembeli.',
          'Tampilkan teks judul singkat maksimal 5-7 kata dengan kontras tinggi agar tetap paham meski ponsel penonton sedang mode senyap.',
          'Ganti sudut gambar (cut) setiap 2-3 detik untuk menjaga ritme tetap hidup tanpa bikin pusing.',
        ],
      },
      {
        heading: '2. Perhatikan Zona Aman (Safe Zone) Layar Vertikal 9:16',
        paragraphs: [
          'Kesalahan umum video vertikal adalah meletakkan subtitle atau harga promo terlalu ke bawah atau mepet kanan, sehingga tertutup tombol like, komentar, dan caption akun.',
        ],
        bullets: [
          'Sisakan ruang kosong sekitar 15% di bagian atas, 22% di bagian bawah, dan 12% di tepi kanan.',
          'Gunakan ukuran font subtitle yang terbaca nyaman di layar HP 390px dengan latar/outline halus.',
        ],
      },
      {
        heading: '3. Cara Kirim Footage Mentah Agar Editing Cepat Selesai',
        paragraphs: [
          'Unggah rekaman asli ke Google Drive (hindari kirim lewat chat WhatsApp biasa karena resolusi otomatis terkompres buram), lalu beri nomor urut klip atau catatan poin produk yang wajib disorot.',
        ],
        bullets: [],
      },
    ],
    sections_en: [
      {
        heading: '1. Win the First 3 Seconds With Visual Clarity',
        paragraphs: [
          'Skip slow logo openers on short-form social ads. Open immediately with your clearest product visual or customer pain point, supported by a readable 5-word headline.',
        ],
        bullets: [
          'Change visual framing every 2-3 seconds to sustain retention.',
          'Keep subtitles inside the vertical safe zone away from caption and like overlays.',
          'Share raw footage via Google Drive rather than compressed chat uploads.',
        ],
      },
    ],
    faqs_id: [
      {
        q: 'Apakah materi video harus direkam dengan kamera mahal?',
        a: 'Tidak wajib. Rekaman kamera HP 1080p dengan pencahayaan terang dan suara jelas sudah sangat cukup untuk diolah menjadi Reels/TikTok promosi yang rapi.',
      },
    ],
    faqs_en: [
      {
        q: 'Do I need cinema camera footage for Reels editing?',
        a: 'No. Well-lit 1080p smartphone clips uploaded via Google Drive are more than enough for sharp social promo edits.',
      },
    ],
  },
  {
    id: 5,
    slug: 'file-master-logo-vektor-svg-pdf-umkm',
    category: 'Logo & Branding',
    cover_image: '/assets/portfolio/logo-sefis.webp',
    read_minutes: 4,
    author: 'Lia Nur Khasanah',
    published_at: '2026-11-28',
    updated_at: '2026-12-08',
    sort_order: 5,
    published: true,
    cta_service_slug: 'jasa-logo-branding',
    cta_route: '/layanan/jasa-logo-branding',
    cta_label_id: 'Lihat Layanan Logo Vektor & Branding',
    cta_label_en: 'Explore Vector Logo & Branding',
    wa_message_id: 'Halo AKV! Saya mau konsultasi pembuatan logo vektor atau merapikan logo lama brand/organisasi.',
    wa_message_en: 'Hi AKV! I would like to consult about a vector logo design or redrawing an existing mark.',
    title_id: 'Kenapa Logo Brand Wajib Punya File Vektor (SVG/PDF) dan Bukan Cuma PNG',
    title_en: 'Why Every Brand Logo Needs Master Vector Files (SVG/PDF), Not Just PNG',
    excerpt_id:
      'Banyak UMKM dan organisasi baru sadar logo mereka pecah saat mau cetak spanduk atau kemasan. Ini daftar file master logo yang wajib kamu simpan sejak awal.',
    excerpt_en:
      'Discover why raster PNG logos turn blurry on banners and merchandise, and the exact master logo kit every growing brand should own.',
    seo_title_id: 'Kenapa Logo Brand Wajib Punya File Vektor SVG & PDF | AKV',
    seo_desc_id:
      'Penjelasan mudah perbedaan logo vektor (SVG/PDF/EPS) vs PNG, 3 variasi warna wajib logo, serta kapan logo lama organisasi perlu di-redraw ulang.',
    sections_id: [
      {
        heading: '1. Perbedaan Nyata Logo Vektor vs Gambar PNG Biasa',
        paragraphs: [
          'File PNG atau JPG tersusun dari ribuan kotak piksel. Saat diperbesar untuk spanduk panggung 5 meter, stiker kemasan, atau bordir jaket, tepi garisnya langsung bergerigi dan buram.',
          'Sebaliknya, file vektor (SVG, PDF vektor, atau EPS) tersusun dari kurva matematis. Mau diperkecil jadi ikon 2 cm di nota atau diperbesar ke baliho jalan raya, garisnya tetap setajam silet.',
        ],
        bullets: [],
      },
      {
        heading: '2. Empat Kelengkapan Wajib yang Harus Dimiliki Brand',
        paragraphs: [
          'Setiap kali membuat logo baru atau merapikan ulang logo lama organisasi, pastikan kamu menerima paket file ini:',
        ],
        bullets: [
          'File Master Vektor (SVG / PDF / EPS) yang siap dibuka percetakan atau desainer mana pun.',
          'PNG Transparan Resolusi Tinggi dalam 3 versi: Warna Penuh, Putih Solid (untuk latar foto/navy gelap), dan Monokrom Hitam (untuk stempel/dokumen).',
          'Catatan Kode Warna resmi (HEX untuk digital dan CMYK untuk cetak) supaya warna kemasan dan feed medsos tidak berubah-ubah.',
          'Rekomendasi jenis huruf (font) pasangan agar poster, nota, dan website terlihat satu identitas.',
        ],
      },
      {
        heading: '3. Sudah Punya Logo Lama tapi Buram? Bisa Redraw Tanpa Ganti Identitas',
        paragraphs: [
          'Organisasi kampus, komunitas, maupun UMKM lama sering hanya menyimpan file logo kiriman WhatsApp bertahun-tahun lalu. Kamu tidak harus mengganti simbol yang sudah dikenal orang; cukup lakukan tracing ulang vektor (redraw) agar proporsinya simetris dan tajam kembali.',
        ],
        bullets: [],
      },
    ],
    sections_en: [
      {
        heading: '1. Vector Masters vs Raster PNGs',
        paragraphs: [
          'PNG files rely on fixed pixels that blur when scaled up for event banners or packaging. Vector files (SVG, PDF, EPS) use mathematical curves so your logo stays crisp at every physical or digital size.',
        ],
        bullets: [
          'Master vector formats (SVG / PDF / EPS).',
          'High-res transparent PNGs in full-color, all-white, and monochrome.',
          'Recorded HEX and CMYK brand color codes plus font pairing notes.',
        ],
      },
    ],
    faqs_id: [
      {
        q: 'Apakah AKV melayani tracing/redraw logo lama organisasi yang pecah?',
        a: 'Ya. Kami bisa menggambar ulang logo lama menjadi file vektor presisi (SVG, PDF, EPS, dan PNG transparan) tanpa mengubah makna simbol aslinya.',
      },
    ],
    faqs_en: [
      {
        q: 'Can AKV redraw an existing blurry emblem into clean vector files?',
        a: 'Yes. We rebuild existing logos into balanced, scalable SVG/PDF/PNG masters while keeping your established identity intact.',
      },
    ],
  },
  {
    id: 6,
    slug: 'persiapan-buat-website-landing-page-umkm',
    category: 'Web & UI/UX',
    cover_image: '/assets/portfolio/uiux-dashboard-pemilik.webp',
    read_minutes: 5,
    author: 'Zakaria Mujur Prasetyo',
    published_at: '2026-12-01',
    updated_at: '2026-12-08',
    sort_order: 6,
    published: true,
    cta_service_slug: 'jasa-website-ui-ux',
    cta_route: '/layanan/jasa-website-ui-ux',
    cta_label_id: 'Lihat Layanan Website & UI/UX',
    cta_label_en: 'Explore Website & UI/UX Service',
    wa_message_id: 'Halo AKV! Saya mau konsultasi pembuatan website landing page / portofolio atau desain UI/UX Figma.',
    wa_message_en: 'Hi AKV! I want to consult about building a landing page, portfolio website, or Figma UI/UX system.',
    title_id: 'Panduan Persiapan Materi Sebelum Membuat Website UMKM atau Portofolio',
    title_en: 'What to Prepare Before Building an SME Landing Page or Portfolio Site',
    excerpt_id:
      'Ingin proyek website selesai tepat waktu 3-7 hari tanpa bolak-balik revisi? Siapkan 4 materi kunci ini sebelum diskusi brief dengan tim desain dan developer.',
    excerpt_en:
      'Keep your website build smooth and on schedule in 3-7 business days by organizing these four essentials before kicking off.',
    seo_title_id: 'Persiapan Materi Membuat Website UMKM & Portofolio Cepat Online | AKV',
    seo_desc_id:
      'Checklist lengkap sebelum membuat website UMKM, landing page jualan, atau portofolio: struktur halaman, foto produk, tombol WhatsApp, SEO dasar, dan domain.',
    sections_id: [
      {
        heading: '1. Tentukan Satu Tujuan Utama Website Kamu',
        paragraphs: [
          'Website yang menghasilkan pembeli selalu punya satu jalur aksi yang jelas. Sebelum memikirkan animasi, pastikan dulu apa tindakan yang kamu harapkan dari pengunjung:',
        ],
        bullets: [
          'Landing Page UMKM / Jasa: pengunjung melihat layanan + bukti karya -> langsung klik pesan ke WhatsApp atau isi form order.',
          'Website Portofolio Pribadi: rekruter atau klien langsung melihat karya terbaik + unduh CV + tombol kontak cepat.',
          'Prototipe UI/UX Aplikasi (Figma): fokus pada alur layar dashboard, kasir POS, atau katalog mobile sebelum masuk tahap koding.',
        ],
      },
      {
        heading: '2. Kumpulkan 4 Materi Dasar dalam Satu Folder',
        paragraphs: [
          'Proyek website paling sering molor bukan karena kodingnya, melainkan menunggu teks dan foto dari pemilik usaha. Cukup siapkan versi ringkasnya dulu, nanti tim AKV bantu rapikan susunan bahasanya.',
        ],
        bullets: [
          'Profil singkat usaha / diri sendiri, keunggulan utama, dan lokasi operasional.',
          'Daftar produk atau layanan beserta deskripsi singkat dan kisaran harga (jika ingin ditampilkan).',
          'Foto produk, tangkapan layar proyek, atau testimoni pelanggan yang tajam.',
          'Kontak aktif: nomor WhatsApp bisnis, Instagram, TikTok, email, dan link Google Maps (bila ada toko fisik).',
        ],
      },
      {
        heading: '3. Standar Teknis yang Wajib Ada di Website Modern',
        paragraphs: [
          'Pastikan website tidak hanya bagus di layar laptop, karena lebih dari 75% calon pembeli di Indonesia membukanya lewat ponsel.',
        ],
        bullets: [
          'Responsif penuh dari layar HP 375px hingga monitor besar tanpa geser samping.',
          'Gambar terkompresi WebP agar halaman terbuka cepat di jaringan seluler.',
          'Struktur judul H1-H2 rapi, meta title & description, sitemap.xml, dan HTTPS aktif agar mudah muncul di Google.',
        ],
      },
    ],
    sections_en: [
      {
        heading: '1. Define One Primary Visitor Action',
        paragraphs: [
          'Effective websites guide visitors toward a single clear goal: messaging on WhatsApp, submitting a project brief, or reviewing your best portfolio work.',
        ],
        bullets: [
          'Prepare a short studio/personal bio, list of services, crisp photos, and active contact links in one folder.',
          'Ensure responsive mobile layout, WebP images, clean SEO metadata, and fast loading on cellular data.',
        ],
      },
    ],
    faqs_id: [
      {
        q: 'Apakah bisa pesan desain UI/UX Figma saja untuk tugas akhir atau startup sebelum koding?',
        a: 'Bisa. AKV melayani pemesanan desain UI/UX Figma lengkap dengan komponen dan alur klik, maupun paket sekaligus pembangunan website siap online.',
      },
    ],
    faqs_en: [
      {
        q: 'Can I order standalone Figma UI/UX design without coding?',
        a: 'Yes. You can book standalone Figma UI/UX screen systems or a full production website launch.',
      },
    ],
  },
]
