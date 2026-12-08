/**
 * Data Studi Kasus (Masalah -> Solusi -> Hasil) untuk 8 proyek unggulan AKV
 * lintas 6 kategori layanan. Seluruh hasil bersifat faktual dari output produksi
 * nyata tanpa angka performa fiktif, dan dapat diedit kapan saja lewat /admin-akv.
 */

export function slugifyPortfolio(raw = '', fallbackId = '') {
  const base = String(raw || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
  if (base) return base
  return fallbackId ? `karya-${fallbackId}` : 'karya-akv'
}

export const FLAGSHIP_CASE_STUDIES = {
  1: {
    slug: 'bumper-korporat-pt-smelting-x-pt-kussan',
    client_id: 'PT Smelting Gresik x PT Kussan',
    client_en: 'PT Smelting Gresik x PT Kussan',
    duration_id: '3 hari kerja',
    duration_en: '3 business days',
    deliverables_id: [
      'Bumper Opening 16:9 Full HD 60fps',
      'Holding Screen Loop 30 Detik Tanpa Jeda',
      'Master MP4 + Versi Tanpa Audio untuk Operator LED',
    ],
    deliverables_en: [
      '16:9 Full HD 60fps Opening Bumper',
      '30-Second Seamless Holding Screen Loop',
      'MP4 Master + Silent Version for LED Operators',
    ],
    problem_id:
      'Acara kolaborasi korporat membutuhkan layar pembuka dan holding screen yang tampil rapi di LED panggung lebar tanpa patah saat diputar berulang selama registrasi tamu dan perpindahan sesi.',
    problem_en:
      'A joint corporate event needed an opening bumper and standby holding screen that stayed crisp on wide stage LEDs and looped smoothly during guest registration and transitions.',
    solution_id:
      'AKV menyusun struktur animasi korporat bersih berpadu identitas dua perusahaan, memastikan kontras tipografi terbaca dari baris belakang, lalu merender loop 30 detik yang menyambung tepat di frame awal dan akhir.',
    solution_en:
      'AKV designed a clean corporate motion system blending both brand identities, tuned typography contrast for back-row visibility, and rendered a seamless 30-second loop matched frame-to-frame.',
    result_id:
      'Paket video bumper dan holding screen langsung lolos uji tayang operator LED 16:9 tanpa perlu penyesuaian ulang rasio serta selesai sebelum gladi bersih acara.',
    result_en:
      'The bumper and holding screen package passed 16:9 stage LED testing with zero aspect-ratio adjustments and was delivered ahead of technical rehearsal.',
  },
  2: {
    slug: 'bumper-seminar-biosync-universitas-udayana',
    client_id: 'Panitia BIOSYNC FK Universitas Udayana',
    client_en: 'BIOSYNC Committee, Faculty of Medicine Udayana University',
    duration_id: '2 hari kerja',
    duration_en: '2 business days',
    deliverables_id: [
      'Bumper Opening Seminar Nasional 16:9',
      'Key Visual Panggung & Layar Transisi Sesi',
      'File Master Full HD Siap Proyektor & Zoom',
    ],
    deliverables_en: [
      '16:9 National Seminar Opening Bumper',
      'Stage Key Visual & Session Transition Screen',
      'Full HD Master Ready for Projector & Zoom',
    ],
    problem_id:
      'Panitia seminar nasional membutuhkan visual pembuka yang modern dan ilmiah agar suasana forum akademik terasa hidup, namun tenggat menuju hari pelaksanaan cukup singkat.',
    problem_en:
      'The national seminar committee needed a modern scientific opening sequence to elevate the academic forum while working under a tight pre-event deadline.',
    solution_id:
      'Tim AKV menerjemahkan tema medis BIOSYNC menjadi motion graphics berirama dinamis dengan palet warna konsisten dari poster utama, sehingga layar panggung dan materi publikasi terlihat satu kesatuan.',
    solution_en:
      'AKV translated the BIOSYNC medical theme into dynamic motion graphics aligned with the main poster palette so stage visuals and promotional assets felt cohesive.',
    result_id:
      'Bumper pembuka dan visual layar selesai dalam 2 hari kerja termasuk 1 putaran revisi teks narasumber, siap diputar baik di auditorium maupun siaran daring.',
    result_en:
      'Delivered within 2 business days including one speaker-title revision round, ready for both auditorium projection and online stream playback.',
  },
  3: {
    slug: 'film-animasi-ai-edukasi-kerajaan-gigi',
    client_id: 'Proyek Edukasi Kesehatan Gigi Anak',
    client_en: 'Children Dental Health Education Project',
    duration_id: '5 hari kerja',
    duration_en: '5 business days',
    deliverables_id: [
      'Film Animasi Edukasi Durasi Penuh 4 Menit',
      'Konsistensi Karakter & Adegan Berbasis Storyboard',
      'Sulih Suara Narasi + Subtitle Terbaca Jelas',
    ],
    deliverables_en: [
      'Full 4-Minute Educational Animated Short',
      'Storyboard-Locked Character & Scene Consistency',
      'Voiceover Narration + Clear On-Screen Subtitles',
    ],
    problem_id:
      'Materi edukasi kesehatan gigi anak sering terasa kaku jika hanya berbentuk slide teks, sementara produksi animasi manual konvensional memakan waktu lama dan biaya tinggi.',
    problem_en:
      'Children dental education often feels dry as static slides, while traditional frame-by-frame animation takes too long and exceeds typical campaign budgets.',
    solution_id:
      'AKV membangun alur cerita ramah anak dengan pipeline animasi AI terkontrol untuk menjaga konsistensi tokoh lintas adegan, dilengkapi penyuntingan ritme, sulih suara, efek audio, dan subtitle rapi.',
    solution_en:
      'AKV crafted a kid-friendly storyboard using a controlled AI animation workflow to keep characters consistent across scenes, finished with pacing edits, voiceover, sound effects, and clean subtitles.',
    result_id:
      'Tercipta film edukasi 4 menit beresolusi HD yang siap diputar di kelas, posyandu, maupun media sosial sebagai materi penyuluhan yang menarik perhatian anak.',
    result_en:
      'Produced a broadcast-ready 4-minute HD educational short suitable for classrooms, community clinics, and social media outreach.',
  },
  4: {
    slug: 'video-reel-promosi-produk-everderm',
    client_id: 'Everderm Skincare',
    client_en: 'Everderm Skincare',
    duration_id: '2 hari kerja',
    duration_en: '2 business days',
    deliverables_id: [
      'Video Vertikal 9:16 Siap Reels & TikTok',
      'Tipografi Kinetik & Hook 3 Detik Pertama',
      'Export Full HD 1080x1920 + Safe Zone UI',
    ],
    deliverables_en: [
      '9:16 Vertical Video for Reels & TikTok',
      'Kinetic Typography & First-3-Second Hook',
      '1080x1920 Full HD Export with Safe-Zone Margins',
    ],
    problem_id:
      'Materi rekaman mentah produk skincare perlu dirangkai menjadi video pendek yang langsung menangkap perhatian audiens sejak detik pertama dan tidak tertutup tombol antarmuka Reels/TikTok.',
    problem_en:
      'Raw skincare product clips needed tight vertical editing that captured attention in the opening seconds without getting covered by Reels or TikTok interface overlays.',
    solution_id:
      'AKV menyusun cut ritmis mengikuti beat audio, menambahkan tipografi kinetik sorotan manfaat produk di area aman (safe zone), serta menyeimbangkan warna agar tekstur produk terlihat bersih.',
    solution_en:
      'AKV built beat-synced cuts, placed kinetic benefit callouts strictly inside mobile UI safe zones, and color-balanced the footage so product textures looked clean.',
    result_id:
      'Video promosi 9:16 langsung siap unggah ke Instagram Reels dan TikTok dengan pesan produk terbaca jelas bahkan saat ditonton tanpa suara.',
    result_en:
      'Delivered a ready-to-post 9:16 promotional reel whose product highlights remained clear even when watched muted.',
  },
  5: {
    slug: 'peta-3d-isometrik-taman-botani-sukorambi',
    client_id: 'Taman Botani Sukorambi, Jember',
    client_en: 'Taman Botani Sukorambi, Jember',
    duration_id: '5 hari kerja',
    duration_en: '5 business days',
    deliverables_id: [
      'Ilustrasi Peta Wisata 3D Isometrik Resolusi Cetak',
      'Penomoran Zona, Jalur Jalan Kaki & Legenda Wahana',
      'File Master Cetak CMYK + Versi Digital Web/Brosur',
    ],
    deliverables_en: [
      'Print-Resolution 3D Isometric Tourist Map',
      'Zone Markers, Walking Paths & Attraction Legend',
      'CMYK Print Master + Digital Web/Brochure Version',
    ],
    problem_id:
      'Area wisata botani yang luas memiliki banyak titik wahana, kolam, dan jalur pejalan kaki sehingga pengunjung baru sering bingung menentukan rute kunjungan hanya dari denah datar biasa.',
    problem_en:
      'A large botanical park with many attractions and footpaths needed clearer orientation because flat schematic maps left first-time visitors unsure where to walk.',
    solution_id:
      'AKV mengilustrasikan ulang tata letak kawasan ke perspektif 3D isometrik yang ramah mata, membedakan kontur area hijau, bangunan utama, dan jalur akses dengan hierarki warna serta legenda bernomor.',
    solution_en:
      'AKV illustrated the grounds in an approachable 3D isometric perspective, distinguishing greenery, landmarks, and walking routes with clear color hierarchy and numbered legends.',
    result_id:
      'Peta 3D beresolusi tinggi siap dicetak pada papan informasi besar, brosur lipat pengunjung, dan mudah dibaca di layar ponsel wisatawan.',
    result_en:
      'Produced a high-resolution 3D map ready for large on-site signboards, folded visitor brochures, and mobile screens.',
  },
  8: {
    slug: 'ui-ux-dashboard-analitik-pemilik-usaha',
    client_id: 'Sistem Kasir & Manajemen F&B Multi-Role',
    client_en: 'Multi-Role F&B POS & Management System',
    duration_id: '5 hari kerja',
    duration_en: '5 business days',
    deliverables_id: [
      'Desain UI/UX Dashboard Owner & Kasir POS',
      'Komponen Kartu KPI, Grafik Penjualan & Manajemen Stok',
      'File Desain Terstruktur Siap Serah Terima Developer',
    ],
    deliverables_en: [
      'Owner Analytics & Cashier POS UI/UX Design',
      'KPI Cards, Sales Charts & Inventory Management Views',
      'Developer-Ready Structured Component System',
    ],
    problem_id:
      'Pemilik usaha kuliner memerlukan tampilan dashboard yang merangkum omzet harian, stok bahan kritis, dan kontrol akses kasir tanpa membuat layar penuh tabel rumit.',
    problem_en:
      'An F&B business owner needed a dashboard summarizing daily revenue, low-stock alerts, and staff permissions without overwhelming non-technical users.',
    solution_id:
      'AKV menata ulang alur informasi menjadi kartu metrik prioritas di bagian atas, navigasi samping ringkas sesuai peran pengguna, dan kontras warna status agar keputusan operasional terbaca dalam hitungan detik.',
    solution_en:
      'AKV organized key metrics into a clean top hierarchy, simplified role-based navigation, and standardized status cues so daily operational checks take seconds.',
    result_id:
      'Prototipe antarmuka lengkap dengan komponen terstandar yang langsung dipakai sebagai acuan implementasi aplikasi kasir dan dashboard pemilik.',
    result_en:
      'Delivered a structured UI system with reusable components used directly as the blueprint for frontend development.',
  },
  9: {
    slug: 'laporan-program-csr-korporat-pt-zebra',
    client_id: 'Program CSR Korporat PT Zebra',
    client_en: 'PT Zebra Corporate CSR Program',
    duration_id: '3 hari kerja',
    duration_en: '3 business days',
    deliverables_id: [
      'Desain Sampul & Tata Letak Proposal CSR Multi-Halaman',
      'Visualisasi Tabel Program, Linimasa & Anggaran',
      'PDF Cetak CMYK + PDF Ringan untuk Kirim Email/WA',
    ],
    deliverables_en: [
      'Multi-Page Corporate CSR Proposal Cover & Layout',
      'Structured Program Tables, Timelines & Budget Grids',
      'CMYK Print PDF + Lightweight Digital Share PDF',
    ],
    problem_id:
      'Draf proposal kerja sama CSR masih berupa dokumen teks mentah dengan tabel panjang sehingga sulit dipindai cepat oleh pemangku kepentingan perusahaan.',
    problem_en:
      'The draft CSR partnership proposal was a plain text document with dense tables that made executive scanning difficult.',
    solution_id:
      'AKV merancang sistem grid editorial formal, memisahkan ringkasan eksekutif, menata tabel angka agar sejajar rapi, dan menyusun sampul korporat yang berwibawa.',
    solution_en:
      'AKV established a formal editorial grid, elevated executive highlights, aligned financial tables cleanly, and designed an authoritative corporate cover.',
    result_id:
      'Dokumen laporan & proposal CSR tampil siap cetak untuk jilid fisik sekaligus ringan dikirim secara digital ke mitra dan manajemen.',
    result_en:
      'Delivered both a print-ready bound master and a lightweight digital PDF suited for executive distribution.',
  },
  12: {
    slug: 'cv-standar-ats-rapi-profesional',
    client_id: 'Kandidat Profesional & Fresh Graduate',
    client_en: 'Professional & Fresh Graduate Candidate',
    duration_id: '1 hari kerja',
    duration_en: '1 business day',
    deliverables_id: [
      'CV 1 Kolom Ramah Mesin Seleksi ATS (PDF Teks Aktif)',
      'File Editable Word / Dokumen untuk Pembaruan Mandiri',
      'Perapihan Poin Capaian & Kata Kunci Posisi Target',
    ],
    deliverables_en: [
      'Single-Column ATS-Friendly CV (Selectable-Text PDF)',
      'Editable Source Document for Future Updates',
      'Refined Achievement Bullets & Target Role Keywords',
    ],
    problem_id:
      'CV lama menggunakan banyak kotak grafis dan dua kolom yang acak saat dibaca sistem ATS perusahaan, sementara pengalaman kerja ditulis terlalu deskriptif tanpa menonjolkan hasil.',
    problem_en:
      'The original resume used heavy graphic boxes and multi-column layouts that broke ATS parsing, while job descriptions lacked crisp outcome framing.',
    solution_id:
      'AKV merapikan ulang struktur ke tata letak 1 kolom bersih dengan hierarki tipografi tegas, teks 100% dapat diseleksi mesin ATS, dan poin pengalaman kerja berpola aksi serta kontribusi nyata.',
    solution_en:
      'AKV rebuilt the resume into a clean single-column layout with selectable text, crisp typographic hierarchy, and concise action-and-impact bullet points.',
    result_id:
      'Kandidat menerima CV ATS siap lamar dalam 1 hari kerja lengkap dengan file editable agar mudah disesuaikan tiap melamar lowongan baru.',
    result_en:
      'Candidate received an application-ready ATS CV within 1 business day along with an editable source file for tailoring future applications.',
  },
}

export function getCaseStudyDefaults(id) {
  return FLAGSHIP_CASE_STUDIES[Number(id)] || null
}

export function getPortfolioSlug(item) {
  if (!item) return ''
  const custom = String(item.slug || '').trim()
  if (custom) return slugifyPortfolio(custom, item.id)
  const fallback = getCaseStudyDefaults(item.id)
  if (fallback?.slug) return fallback.slug
  return slugifyPortfolio(item.title, item.id)
}

export function normalizeDeliverables(val) {
  if (Array.isArray(val)) {
    return val.map((v) => String(v || '').trim()).filter(Boolean)
  }
  if (typeof val === 'string') {
    const trimmed = val.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) return parsed.map((v) => String(v || '').trim()).filter(Boolean)
      } catch {
        // Fallback split lines
      }
    }
    return trimmed
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean)
  }
  return []
}

export function hasCaseStudy(item) {
  if (!item) return false
  return Boolean(
    String(item.problem || '').trim() ||
    String(item.solution || '').trim() ||
    String(item.result || '').trim()
  )
}
