/**
 * Thumbnail WebP (800x600, watermark AKV) dan video ringan (720p) untuk bumper klien di folder joki-bumper.
 * Hanya menambah atau memperbarui berkas miliknya, tidak menghapus berkas lain.
 *
 * Run: node scripts/build-bumper-proof.mjs [folder joki-bumper]
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const SRC = process.argv[2] || 'D:\\freelance-zekkstore\\2026\\joki-desain\\joki-bumper'
const OUT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'portfolio')
const VIDEO_DIR = path.resolve(process.cwd(), 'public', 'assets', 'video')
const LOGO_PATH = path.resolve(process.cwd(), 'public', 'assets', 'logo-akv.webp')
const W = 800
const H = 600
const TARGET_BYTES = 45 * 1024

/** [nama thumbnail, detik yang diambil, video final] */
const JOBS = [
  ['bumper-mudipat-3b-baghdad', 18, 'Bumper SD Moscow-Baghdad/FINAL/bumper-3b-baghdad-mudipat-art-performance-4k-30s.mp4'],
  ['bumper-mudipat-5d-moscow', 21, 'Bumper SD Moscow-Baghdad/FINAL/bumper-5d-moscow-mudipat-stroke-3d-4k-30s.mp4'],
  ['bumper-banten-phoria', 33, 'Bumper-Banten-Phoria/FINAL/revisi-bantenphoria-2.mp4'],
  ['bumper-natal-permata-gbkp', 70, 'Bumper-Natal-PermataGBKP/FINAL/Bumper-Natal-Remotion.mp4'],
  ['bumper-hut-satpam-46', 18.4, 'Bumper-PT_SmeltingGresik/OrderBaru/FINAL/TANGGAPVERSARY_46_MAIN_16x9_20S.mp4'],
  ['bumper-porseni-smk-pelinus', 5, 'Bumper-Reel-IG-Porseni-Teknik/FINAL/Bumper-PORSENI-2026-SMK-Pelinus-16x9-20s-v4.mp4'],
  ['video-natal-immanuel', 24, 'joki-bumper-acara-rohani/FINAL/bumper-rohani-vgold.mp4'],
  ['bumper-bni-new-year-2027', 11, 'Joki-Bumper-BNI/Preview-BNI-V5/BNI-2027-V5.mp4'],
  ['bumper-cardion-2027', 27.5, 'Joki-Bumper-CARDION-The-Lost-Ocean-Expedition/Motion-V5/CARDION-V5-Final-1080p-60fps.mp4'],
  ['bumper-suksesi-kimia-2027', 13, 'joki-bumper-suksesi-kimia-2027/FINAL/REV-SUKSESI KIMIA GANESH.mp4'],
  ['bumper-duta-darmajaya-2027', 33, 'Pemilihan-duta-darmajaya/FINAL/PemilihanDutaDarmaJaya.mp4'],
]

/** Karya yang thumbnail-nya sudah dibuat build-portfolio-showcase.mjs, di sini hanya videonya. */
const VIDEO_ONLY = [
  ['bumper-pt-smelting', 'Bumper-PT_SmeltingGresik/AKV_PT_SMELTING_KUSSAN_BUMPER_2026_PROJECT/FINAL/BUMPER_MAIN_16x9_30S.mp4'],
  ['bumper-pagelaran-harmony', '../BerkaryaMengukirHarmony/Berkarya Mengukir Harmony.mp4'],
]

fs.mkdirSync(VIDEO_DIR, { recursive: true })
for (const [name, file] of [...VIDEO_ONLY, ...JOBS.map(([name, , file]) => [name, file])]) {
  const out = path.join(VIDEO_DIR, `${name}.mp4`)
  // Encode lama, jadi lewati yang sudah ada. Hapus berkasnya untuk membuat ulang.
  if (fs.existsSync(out)) continue
  execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-y', '-i', path.join(SRC, file),
    '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1',
    '-vf', 'scale=1280:-2,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28',
    '-maxrate', '1100k', '-bufsize', '2200k', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', out,
  ])
  console.log(`ok ${name.padEnd(30)} ${(fs.statSync(out).size / 1024 / 1024).toFixed(1)} MB`)
}

const logo = await sharp(LOGO_PATH).resize({ height: 22, withoutEnlargement: true }).toBuffer()
const badgeW = ((await sharp(logo).metadata()).width || 40) + 18
const badge = await sharp(
  Buffer.from(
    `<svg width="${badgeW}" height="34" xmlns="http://www.w3.org/2000/svg"><rect x="0.5" y="0.5" width="${badgeW - 1}" height="33" rx="17" fill="#FFFFFF" fill-opacity="0.92" stroke="#0D1B3D" stroke-opacity="0.14"/></svg>`
  )
)
  .composite([{ input: logo, gravity: 'centre' }])
  .png()
  .toBuffer()

for (const [name, second, file] of JOBS) {
  const frame = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-ss', String(second), '-i', path.join(SRC, file), '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'],
    { maxBuffer: 64 * 1024 * 1024 }
  )
  const base = await sharp(frame).resize(W, H, { fit: 'cover' }).toBuffer()
  const card = await sharp(base).composite([{ input: badge, top: 14, left: 14 }]).png().toBuffer()

  let quality = 76
  let out = await sharp(card).webp({ quality, effort: 5, smartSubsample: true }).toBuffer()
  while (out.length > TARGET_BYTES && quality > 46) {
    quality -= 6
    out = await sharp(card).webp({ quality, effort: 5, smartSubsample: true }).toBuffer()
  }
  fs.writeFileSync(path.join(OUT_DIR, `${name}.webp`), out)
  console.log(`ok ${name.padEnd(30)} ${(out.length / 1024).toFixed(1)} KB (q=${quality})`)
}
