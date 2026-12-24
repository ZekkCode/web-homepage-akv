/**
 * Paket, biaya tambahan, dan ketentuan order bumper AKV.
 * Sumber tunggal untuk form /order-bumper, pesan WhatsApp, dan HTML pra-render.
 * Ubah harga atau ketentuan di sini saja.
 */

/** Batas order Express per hari. Slot tetap dikonfirmasi admin lewat WhatsApp. */
export const EXPRESS_DAILY_LIMIT = 2

export const BUMPER_PACKAGES = [
  {
    key: 'basic',
    name: 'Basic',
    min: 50000,
    max: 100000,
    openEnded: false,
    fitId: 'Bumper pendek dan kebutuhan sederhana',
    fitEn: 'Short bumpers and simple needs',
    pointsId: [
      'Konsep sederhana dan clean',
      'Editing basic sesuai tema acara',
      'Bahan utama disiapkan oleh kamu',
    ],
    pointsEn: [
      'Simple, clean concept',
      'Basic editing that follows your event theme',
      'You provide the main materials',
    ],
  },
  {
    key: 'medium',
    name: 'Medium',
    min: 100000,
    max: 200000,
    openEnded: false,
    fitId: 'Organisasi, kampus, dan event',
    fitEn: 'Organizations, campuses, and events',
    pointsId: [
      'Konsep lebih custom',
      'Motion dan transisi lebih variatif',
      'Visual disesuaikan dengan tema acara',
      'Elemen dan scene lebih banyak',
    ],
    pointsEn: [
      'More customized concept',
      'More varied motion and transitions',
      'Visuals matched to your event theme',
      'More elements and scenes',
    ],
  },
  {
    key: 'premium',
    name: 'Premium',
    min: 200000,
    max: 350000,
    openEnded: true,
    fitId: 'Event besar dan kebutuhan profesional',
    fitEn: 'Large events and professional needs',
    pointsId: [
      'Konsep custom dan lebih kompleks',
      'Motion serta visual lebih detail',
      'Dibantu menyusun konsep dan alur bumper',
      'Scene dan elemen paling banyak',
    ],
    pointsEn: [
      'Custom, more complex concept',
      'More detailed motion and visuals',
      'Help with the concept and bumper flow',
      'The most scenes and elements',
    ],
  },
]

export const BUMPER_ADDONS = [
  {
    key: 'addon_express',
    price: 50000,
    shortId: 'Express',
    labelId: 'Express kurang dari 24 jam',
    labelEn: 'Express, under 24 hours',
    descId: `Maksimal ${EXPRESS_DAILY_LIMIT} order per hari. Slot dikonfirmasi admin, waktu dihitung sejak brief dan bahan lengkap.`,
    descEn: `Up to ${EXPRESS_DAILY_LIMIT} orders per day. Admin confirms your slot, and time counts once your brief and materials are complete.`,
  },
  {
    key: 'addon_voice_over',
    price: 50000,
    shortId: 'Voice Over',
    labelId: 'Tambahan voice over',
    labelEn: 'Voice over',
    descId: 'Untuk bumper yang membutuhkan suara narator.',
    descEn: 'For bumpers that need a narrator.',
  },
]

/** Basic lunas di awal, Medium dan Premium DP 50%. */
export function bumperPaymentText(packageKey, isEn = false) {
  if (packageKey === 'basic') return isEn ? 'Paid in full upfront' : 'Lunas di awal'
  if (packageKey) return isEn ? '50% DP upfront' : 'DP 50% di awal'
  return isEn ? 'Basic in full, others 50% DP' : 'Basic lunas, lainnya DP 50%'
}

/** Kenali paket Basic dari teks `bumper_type` yang tersimpan di order. */
export function isBasicBumperOrder(order) {
  return /Paket Basic\b/.test(String(order?.bumper_type || ''))
}

export const BUMPER_TERMS_ID = [
  ['Pembayaran', 'Paket Basic dibayar lunas di awal. Medium dan Premium memakai DP 50%, sisanya setelah pratinjau final disetujui.'],
  ['Pembatalan paket Basic', 'Batal sebelum pengerjaan dimulai, uang kembali penuh. Batal setelah dimulai, uang kembali 50%.'],
  ['Mulai setelah brief dan bahan lengkap', 'Kirim teks, logo, foto atau video, dan kebutuhan lain sebelum editing dimulai.'],
  ['Pengerjaan normal 1-3 hari', 'Dihitung sejak seluruh bahan dan brief kami terima.'],
  ['Termasuk 1x revisi', 'Revisi dihitung setelah versi video jadi dikirim ke kamu.'],
  ['Revisi tambahan Rp30.000 per revisi', 'Berlaku setelah jatah 1x revisi terpakai.'],
  ['Perubahan di luar brief awal', 'Penambahan scene, perubahan konsep, atau permintaan baru dapat dikenakan biaya tambahan sesuai tingkat pengerjaan.'],
  ['Pastikan data sudah benar', 'Salah nama, tanggal, logo, atau teks dari data yang kamu kirim dihitung sebagai revisi bila video sudah jadi.'],
  ['Gratis link Canva', 'Bila project dikerjakan di Canva, link Canva diberikan tanpa biaya tambahan.'],
]

export const BUMPER_TERMS_EN = [
  ['Payment', 'Basic is paid in full upfront. Medium and Premium need a 50% deposit, with the rest due once you approve the final preview.'],
  ['Cancelling a Basic package', 'Full refund if you cancel before work starts. 50% refund if you cancel after it starts.'],
  ['Work starts once the brief and materials are complete', 'Send text, logos, photos or videos, and anything else needed before editing begins.'],
  ['Normal turnaround is 1-3 days', 'Counted from when we receive the full brief and all materials.'],
  ['1 revision included', 'Revisions count after the finished video is sent to you.'],
  ['Extra revisions are Rp30,000 each', 'Applies once the included revision is used.'],
  ['Changes outside the original brief', 'Added scenes, concept changes, or new requests may cost extra depending on the work.'],
  ['Double-check your details', 'Wrong names, dates, logos, or text in the data you sent count as a revision once the video is finished.'],
  ['Free Canva link', 'If the project is made in Canva, you get the Canva link at no extra cost.'],
]

export function getBumperPackage(key) {
  return BUMPER_PACKAGES.find((p) => p.key === key) || null
}

function rupiah(value, isEn) {
  return `Rp${Number(value).toLocaleString(isEn ? 'en-US' : 'id-ID')}`
}

export function formatPackagePrice(pkg, isEn = false, extra = 0) {
  return `${rupiah(pkg.min + extra, isEn)} - ${rupiah(pkg.max + extra, isEn)}${pkg.openEnded ? '+' : ''}`
}

/** Kisaran total = kisaran paket + tambahan yang dicentang. Harga final tetap dikonfirmasi admin. */
export function estimateBumperPrice(form, isEn = false) {
  const pkg = getBumperPackage(form?.bumper_package)
  if (!pkg) return ''
  const extra = BUMPER_ADDONS.filter((a) => form[a.key]).reduce((sum, a) => sum + a.price, 0)
  return formatPackagePrice(pkg, isEn, extra)
}

/**
 * Gabungkan jenis bumper, paket, dan tambahan ke kolom `bumper_type` yang sudah ada,
 * supaya admin, invoice, dan lacak order menampilkannya tanpa migrasi database.
 */
export function describeBumperOrder(form) {
  const pkg = getBumperPackage(form?.bumper_package)
  const type = String(form?.bumper_type || '').trim()
  if (!pkg) return type
  const addons = BUMPER_ADDONS.filter((a) => form[a.key]).map((a) => ` + ${a.shortId}`)
  return `${type} · Paket ${pkg.name}${addons.join('')}`.slice(0, 120)
}
