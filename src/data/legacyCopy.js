/**
 * Teks bawaan lama yang masih tersimpan di CMS, dipetakan ke versi terbaru.
 * Hanya kalimat yang persis sama yang diganti, jadi teks buatan admin tidak tersentuh.
 */
const LEGACY_COPY = new Map([
  [
    'Klik tombol pesan pada layanan atau paket yang kamu butuhkan untuk langsung terhubung ke WhatsApp AKV. Ceritakan kebutuhan singkat, referensi, dan deadline, lalu kami kirimkan estimasi biaya dan jadwal pengerjaan sebelum proyek dimulai.',
    'Klik tombol pesan pada layanan atau paket yang kamu butuhkan, lalu isi form singkatnya. Kamu langsung mendapat kode order. Setelah itu kami konfirmasi biaya dan jadwal pengerjaan lewat WhatsApp sebelum proyek dimulai. Masih ragu? Tanya dulu lewat WhatsApp juga boleh.',
  ],
  [
    'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, serta CV ATS & kreatif.',
    'Tata letak proposal CSR, jurnal IMRAD, slide presentasi riset, dan buku siap cetak.',
  ],
  [
    'Pilih: Desain Grafis satuan, CV ATS-friendly, atau Portofolio ringkas',
    'Pilih: Desain Grafis satuan, Dokumen/PPT, atau Portofolio ringkas',
  ],
  [
    'Bisa. Untuk proyek paket maupun custom, pengerjaan dimulai setelah DP 50% dan pelunasan dilakukan setelah pratinjau hasil final disetujui sebelum pengiriman file master. Untuk pesanan satuan skala kecil, pembayaran dilakukan sesuai kesepakatan di awal.',
    'Bisa. Untuk proyek paket maupun custom, pengerjaan dimulai setelah DP 50% dan pelunasan dilakukan setelah pratinjau hasil final disetujui sebelum pengiriman file master. Khusus paket bumper Basic, pembayaran lunas di awal. Untuk pesanan satuan skala kecil lain, pembayaran dilakukan sesuai kesepakatan di awal.',
  ],
  [
    'Paket Starter mendapat 2x revisi minor, paket UMKM dan Kreator mendapat 3x revisi terarah, dan paket Brand serta Website menggunakan revisi bertahap per milestone. Revisi meliputi penyesuaian teks, warna, atau tata letak sesuai brief awal.',
    'Paket Starter mendapat 2x revisi minor, paket UMKM dan Kreator mendapat 3x revisi terarah, dan paket Brand serta Website menggunakan revisi bertahap per milestone. Khusus paket bumper (Basic, Medium, Premium), termasuk 1x revisi dan revisi berikutnya Rp 30rb per revisi. Revisi meliputi penyesuaian teks, warna, atau tata letak sesuai brief awal.',
  ],
  [
    'Desain grafis satuan, CV, dan editing video pendek umumnya selesai dalam 1-3 hari kerja. Branding dan paket konten memerlukan 3-5 hari kerja, sedangkan website portofolio atau landing page UMKM sekitar 3-10 hari kerja tergantung kelengkapan materi.',
    'Desain grafis satuan, dokumen, dan editing video pendek umumnya selesai dalam 1-3 hari kerja. Branding dan paket konten memerlukan 3-5 hari kerja, sedangkan website portofolio atau landing page UMKM sekitar 3-10 hari kerja tergantung kelengkapan materi.',
  ],
])

export function refreshLegacyCopy(text) {
  return LEGACY_COPY.get(typeof text === 'string' ? text.trim() : text) ?? text
}
