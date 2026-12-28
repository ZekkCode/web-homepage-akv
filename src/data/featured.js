import { getPortfolioSlug } from './caseStudies.js'

/**
 * Karya pilihan di beranda, urut dari yang tampil lebih dulu. Memakai slug supaya tetap benar
 * saat urutan di admin berubah. Karya lain tetap ada di halaman /portofolio.
 */
export const featuredPortfolio = [
  'film-animasi-ai-edukasi-kerajaan-gigi',
  'peta-3d-isometrik-taman-botani-sukorambi',
  'poster-kampanye-pemilihan-duta-fk-umm',
  'bumper-seminar-biosync-universitas-udayana',
  'bumper-pagelaran-seni-berkarya-mengukir-harmony',
  'poster-edukasi-kesadaran-bela-negara',
  'logo-identitas-sefis',
  'spanduk-key-visual-event-bot',
  'poster-kompetisi-voice-news-starlight-fest',
  'laporan-program-csr-korporat-pt-zebra',
  'slide-deck-presentasi-kelembagaan-budaya',
  'poster-promosi-gadget-berrynice-indonesia',
]

/** Video pilihan di bagian bukti karya. */
export const featuredVideos = [
  'bumper-cardion-2027-the-lost-ocean-expedition',
  'bumper-new-year-celebration-2027-bni',
  'bumper-showcase-mudipat-kelas-5d-moscow',
  'bumper-porseni-2026-smk-pelayaran-lintas-nusantara',
  'bumper-showcase-mudipat-kelas-3b-baghdad',
  'bumper-natal-permata-gbkp-runggun-sidikalang',
  'bumper-suksesi-2027-mahasiswa-kimia-undiksha',
  'bumper-pemilihan-duta-kampus-darmajaya-2027',
]

/** Dahulukan karya pilihan, sisanya mengikuti urutan semula. */
export function sortByPicks(items, picks) {
  const rank = new Map(picks.map((slug, i) => [slug, i]))
  const rankOf = (item) => rank.get(getPortfolioSlug(item)) ?? picks.length
  return [...items].sort((a, b) => rankOf(a) - rankOf(b))
}
