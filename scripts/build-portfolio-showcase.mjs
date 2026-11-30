/**
 * Ekstrak dan komposisikan 33 karya terpisah dari D:\freelance-zekkstore (2024-2026)
 * menjadi thumbnail portofolio WebP super-kompres (800x600, rasio 4:3)
 * dengan watermark logo AKV resmi di pojok kiri-atas dan penyamaran PII klien.
 * Setiap file merepresentasikan 1 karya tunggal (tidak digabung antar proyek).
 *
 * Run: node scripts/build-portfolio-showcase.mjs
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const SRC_ROOT = 'D:\\freelance-zekkstore'
const OUT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'portfolio')
const LOGO_PATH = path.resolve(process.cwd(), 'public', 'assets', 'logo-akv.webp')
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'akv-portfolio-'))

const W = 800
const H = 600

fs.rmSync(OUT_DIR, { recursive: true, force: true })
fs.mkdirSync(OUT_DIR, { recursive: true })

async function buildAkvWatermarkBadge() {
  const logoResized = await sharp(LOGO_PATH)
    .resize({ height: 22, withoutEnlargement: true })
    .toBuffer()
  const lm = await sharp(logoResized).metadata()
  const badgeW = (lm.width || 40) + 18
  const badgeH = 34

  const pillSvg = Buffer.from(
    `<svg width="${badgeW}" height="${badgeH}" viewBox="0 0 ${badgeW} ${badgeH}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0.5" y="0.5" width="${badgeW - 1}" height="${badgeH - 1}" rx="${Math.round(badgeH / 2)}" fill="#FFFFFF" fill-opacity="0.92" stroke="#0D1B3D" stroke-opacity="0.14" stroke-width="1"/>
    </svg>`
  )

  return sharp(pillSvg)
    .composite([{ input: logoResized, gravity: 'centre' }])
    .png()
    .toBuffer()
}

const watermarkBadge = await buildAkvWatermarkBadge()

function extractVideoFrame(mp4Path, ratioOrSec, outPng) {
  let seekSec = 2
  try {
    const durRaw = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', mp4Path],
      { encoding: 'utf8' }
    ).trim()
    const dur = parseFloat(durRaw)
    if (Number.isFinite(dur) && dur > 0) {
      seekSec =
        ratioOrSec > 0 && ratioOrSec < 1
          ? Math.max(0.5, dur * ratioOrSec)
          : Math.min(ratioOrSec, Math.max(0.5, dur - 1))
    }
  } catch {
    seekSec = typeof ratioOrSec === 'number' && ratioOrSec >= 1 ? ratioOrSec : 2
  }

  execFileSync(
    'ffmpeg',
    ['-y', '-ss', seekSec.toFixed(2), '-i', mp4Path, '-vf', 'thumbnail=n=36', '-frames:v', '1', '-q:v', '2', outPng],
    { stdio: 'pipe' }
  )
  return outPng
}

function renderPdfPages(pdfPath, firstPage, lastPage, prefix) {
  execFileSync(
    'pdftoppm',
    ['-png', '-r', '105', '-f', String(firstPage), '-l', String(lastPage), pdfPath, prefix],
    { stdio: 'pipe' }
  )
  const dir = path.dirname(prefix)
  const base = path.basename(prefix)
  return fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(base) && f.endsWith('.png'))
    .sort()
    .map((f) => path.join(dir, f))
}

/** Samarkan area sensitif (HP/email/NIM/alamat) dan/atau potong footer identitas klien. */
async function preparePrivacySafeSource(srcPath, { cropTopRatio = 0, cropBottomRatio = 0, redactBoxes = [] } = {}) {
  const meta = await sharp(srcPath, { limitInputPixels: false }).metadata()
  const origW = meta.width || 800
  const origH = meta.height || 600
  const topPx = cropTopRatio > 0 ? Math.min(origH - 120, Math.round(origH * cropTopRatio)) : 0
  const bottomCutPx = cropBottomRatio > 0 ? Math.round(origH * cropBottomRatio) : 0
  const targetH = Math.max(100, origH - topPx - bottomCutPx)

  let pipeline = sharp(srcPath, { limitInputPixels: false })
  if (topPx > 0 || targetH < origH) {
    pipeline = pipeline.extract({ left: 0, top: topPx, width: origW, height: targetH })
  }

  if (redactBoxes.length > 0) {
    const rects = redactBoxes
      .map(({ x, y, w, h, fill = '#FFFFFF', rx = 4 }) => {
        const rxPx = Math.round(x * origW)
        const ryPx = Math.round(y * targetH)
        const rwPx = Math.round(w * origW)
        const rhPx = Math.round(h * targetH)
        return `<rect x="${rxPx}" y="${ryPx}" width="${rwPx}" height="${rhPx}" rx="${rx}" fill="${fill}"/>`
      })
      .join('')
    const overlay = Buffer.from(
      `<svg width="${origW}" height="${targetH}" viewBox="0 0 ${origW} ${targetH}" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`
    )
    pipeline = pipeline.composite([{ input: overlay, top: 0, left: 0 }])
  }

  return pipeline.png().toBuffer()
}

async function saveSuperCompressedWebp(bufferOrSharp, outName, targetKB = 45) {
  const outPath = path.join(OUT_DIR, outName)
  let quality = 72
  let bestBuf = null
  let bestQ = quality

  while (quality >= 40) {
    const buf = await sharp(bufferOrSharp)
      .webp({ quality, effort: 5, smartSubsample: true })
      .toBuffer()
    bestBuf = buf
    bestQ = quality
    if (buf.length <= targetKB * 1024) break
    quality -= 6
  }

  fs.writeFileSync(outPath, bestBuf)
  const kb = (bestBuf.length / 1024).toFixed(1)
  console.log(`ok ${outName.padEnd(36)} ${kb.padStart(5)} KB (q=${bestQ})`)
}

function buildBackgroundSvg(dark) {
  return Buffer.from(
    dark
      ? `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#0D1B3D"/>
              <stop offset="55%" stop-color="#12275E"/>
              <stop offset="100%" stop-color="#1E3C8F"/>
            </linearGradient>
            <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#7FAEE8" stroke-opacity="0.09" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#g)"/>
          <rect width="${W}" height="${H}" fill="url(#grid)"/>
        </svg>`
      : `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="55%" stop-color="#F4F8FF"/>
              <stop offset="100%" stop-color="#DCEBFF"/>
            </linearGradient>
            <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#1E3C8F" stroke-opacity="0.06" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#g)"/>
          <rect width="${W}" height="${H}" fill="url(#grid)"/>
        </svg>`
  )
}

/** Style 1: Full-bleed cover 800x600 dengan vignette halus & watermark AKV. */
async function buildCoverCard(srcImg, outName, { position = 'centre', targetKB = 45 } = {}) {
  const base = await sharp(srcImg, { limitInputPixels: false })
    .resize(W, H, { fit: 'cover', position })
    .toBuffer()

  const vignetteSvg = Buffer.from(
    `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D1B3D" stop-opacity="0.20"/>
          <stop offset="28%" stop-color="#0D1B3D" stop-opacity="0"/>
          <stop offset="76%" stop-color="#0D1B3D" stop-opacity="0"/>
          <stop offset="100%" stop-color="#0D1B3D" stop-opacity="0.30"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#v)"/>
    </svg>`
  )

  const composed = await sharp(base)
    .composite([
      { input: vignetteSvg, top: 0, left: 0 },
      { input: watermarkBadge, top: 14, left: 14 },
    ])
    .png()
    .toBuffer()

  await saveSuperCompressedWebp(composed, outName, targetKB)
}

/** Style 2: Presentasi logo tunggal di atas panggung kartu putih bersih palet AKV. */
async function buildLogoShowcase(logoPath, outName, { targetKB = 38 } = {}) {
  const bgSvg = buildBackgroundSvg(false)
  const logoBuf = await sharp(logoPath, { limitInputPixels: false })
    .resize({ width: 380, height: 340, fit: 'inside' })
    .png()
    .toBuffer()
  const lm = await sharp(logoBuf).metadata()

  const cardW = 480
  const cardH = 420
  const card = await sharp({
    create: { width: cardW, height: cardH, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
  })
    .composite([
      {
        input: logoBuf,
        left: Math.round((cardW - (lm.width || 300)) / 2),
        top: Math.round((cardH - (lm.height || 300)) / 2),
      },
    ])
    .extend({ top: 3, bottom: 3, left: 3, right: 3, background: { r: 127, g: 174, b: 232, alpha: 0.45 } })
    .png()
    .toBuffer()

  const composed = await sharp(bgSvg)
    .composite([
      { input: card, gravity: 'centre' },
      { input: watermarkBadge, top: 14, left: 14 },
    ])
    .png()
    .toBuffer()

  await saveSuperCompressedWebp(composed, outName, targetKB)
}

/** Style 3: Mockup presentasi pada kanvas palet AKV (1 halaman/layar, atau 2 halaman dari proyek yang sama). */
async function buildShowcaseMockup(images, outName, { dark = false, sideBySide = false, targetKB = 45 } = {}) {
  const bgSvg = buildBackgroundSvg(dark)
  const borderBg = dark ? { r: 220, g: 235, b: 255, alpha: 0.9 } : { r: 255, g: 255, b: 255, alpha: 1 }
  const composites = []

  if (images.length === 1) {
    const imgBuf = await sharp(images[0], { limitInputPixels: false })
      .resize({ width: 724, height: 492, fit: 'inside' })
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: borderBg })
      .png()
      .toBuffer()
    composites.push({ input: imgBuf, gravity: 'centre' })
  } else if (sideBySide) {
    const leftBuf = await sharp(images[0], { limitInputPixels: false })
      .resize({ width: 328, height: 492, fit: 'inside' })
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: borderBg })
      .png()
      .toBuffer()
    const rightBuf = await sharp(images[1], { limitInputPixels: false })
      .resize({ width: 328, height: 492, fit: 'inside' })
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: borderBg })
      .png()
      .toBuffer()
    const m1 = await sharp(leftBuf).metadata()
    const m2 = await sharp(rightBuf).metadata()
    const gap = 24
    const totalW = (m1.width || 270) + gap + (m2.width || 270)
    const startX = Math.max(24, Math.round((W - totalW) / 2))
    composites.push({ input: leftBuf, left: startX, top: Math.round((H - (m1.height || 480)) / 2) })
    composites.push({ input: rightBuf, left: startX + (m1.width || 270) + gap, top: Math.round((H - (m2.height || 480)) / 2) })
  } else {
    const first = await sharp(images[0], { limitInputPixels: false })
      .resize({ width: 425, height: 465, fit: 'inside' })
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: borderBg })
      .png()
      .toBuffer()
    const m1 = await sharp(first).metadata()

    const second = await sharp(images[1], { limitInputPixels: false })
      .resize({ width: 385, height: 425, fit: 'inside' })
      .extend({ top: 4, bottom: 4, left: 4, right: 4, background: borderBg })
      .png()
      .toBuffer()
    const m2 = await sharp(second).metadata()

    const left2 = Math.max(40, W - (m2.width || 350) - 36)
    const top2 = Math.max(36, Math.round((H - (m2.height || 380)) / 2) + 26)
    const left1 = 36
    const top1 = Math.max(32, Math.round((H - (m1.height || 420)) / 2) - 18)

    composites.push({ input: second, left: left2, top: top2 })
    composites.push({ input: first, left: left1, top: top1 })
  }

  composites.push({ input: watermarkBadge, top: 14, left: 14 })
  const composed = await sharp(bgSvg).composite(composites).png().toBuffer()
  await saveSuperCompressedWebp(composed, outName, targetKB)
}

try {
  // === 1. VIDEO & BUMPER (6 KARYA TUNGGAL) ===

  // Bumper Korporat PT Smelting x PT Kussan (2026)
  const smeltingFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\Bumper-PT_SmeltingGresik\\AKV_PT_SMELTING_KUSSAN_BUMPER_2026_PROJECT\\AKV_PT_SMELTING_KUSSAN_BUMPER_2026\\renders\\16x9\\HOLDING_SCREEN_LOOP_16x9_30S.mp4'),
    0.4,
    path.join(TMP_DIR, 'smelting.png')
  )
  await buildCoverCard(smeltingFrame, 'bumper-pt-smelting.webp', { targetKB: 42 })

  // Bumper Seminar BIOSYNC Universitas Udayana (2026)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2026\\joki-dokumen\\biosyns-udayana-bumper\\BIOSYNC 2026 SLE Seminar in Bali.png')],
    'bumper-biosync-udayana.webp',
    { dark: true, targetKB: 48 }
  )

  // Animasi AI Edukasi Kerajaan Gigi (2026)
  const gigiFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\animasi-ai-sahla-gigi\\Kerajaan-Gigi-Antigravity\\Kerajaan-Gigi-Antigravity\\production\\Kerajaan-Gigi_Final_04m00s_v02.mp4'),
    0.22,
    path.join(TMP_DIR, 'gigi.png')
  )
  await buildCoverCard(gigiFrame, 'animasi-ai-kerajaan-gigi.webp', { targetKB: 40 })

  // Video Reel Promosi Produk Everderm (2026) - 2 adegan dari video reel yang sama
  const reelA = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\evenderm-maulik\\remotion-evenderm-maulik\\EVERDERM_Antigravity\\out\\EVERDERM_Reel.mp4'),
    0.15,
    path.join(TMP_DIR, 'everderm-a.png')
  )
  const reelB = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\evenderm-maulik\\remotion-evenderm-maulik\\EVERDERM_Antigravity\\out\\EVERDERM_Reel.mp4'),
    0.55,
    path.join(TMP_DIR, 'everderm-b.png')
  )
  await buildShowcaseMockup([reelA, reelB], 'video-reel-skincare.webp', { dark: true, sideBySide: true, targetKB: 44 })

  // Bumper Kuliah Tamu Gizi Poltekkes Tasikmalaya (2026)
  const poltekkesFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\KuliahTamuSurveyGiziMakananPoltekkes.mp4'),
    0.45,
    path.join(TMP_DIR, 'poltekkes.png')
  )
  await buildShowcaseMockup([poltekkesFrame], 'bumper-kuliah-tamu-poltekkes.webp', { dark: true, targetKB: 42 })

  // Bumper Pagelaran Seni Berkarya Mengukir Harmony (2026)
  const harmonyFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\BerkaryaMengukirHarmony\\Berkarya Mengukir Harmony.mp4'),
    0.45,
    path.join(TMP_DIR, 'harmony.png')
  )
  await buildShowcaseMockup([harmonyFrame], 'bumper-pagelaran-harmony.webp', { dark: true, targetKB: 48 })

  // === 2. LOGO & IDENTITAS (3 KARYA TUNGGAL TERPISAH) ===

  await buildLogoShowcase(path.join(SRC_ROOT, '2026\\joki-desain\\logo-sefis.png'), 'logo-sefis.webp', { targetKB: 38 })
  await buildLogoShowcase(path.join(SRC_ROOT, '2026\\joki-desain\\fossei.png'), 'logo-fossei.webp', { targetKB: 38 })
  await buildLogoShowcase(
    path.join(SRC_ROOT, '2025\\joki-desain\\ardyjokibanner\\LOGO FPMP TERBARU.png'),
    'logo-fpmp.webp',
    { targetKB: 40 }
  )

  // === 3. DESAIN GRAFIS & POSTER (9 KARYA TUNGGAL TERPISAH) ===

  // Peta 3D Isometrik Taman Botani Sukorambi (2026)
  await buildCoverCard(
    path.join(SRC_ROOT, '2026\\joki-desain\\map 3di sometrik botani\\map-3d-botani-sukorambi.png'),
    'peta-3d-botani.webp',
    { targetKB: 64 }
  )

  // Infografis Sampling Plankton & Benthos (2026) - TERPISAH dari Poster Bela Negara
  const evitaClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2026\\joki-desain\\evita-dwiyanti-poster\\1.png'),
    { cropBottomRatio: 0.062 }
  )
  await buildShowcaseMockup([evitaClean], 'poster-sampling-plankton.webp', { dark: false, targetKB: 48 })

  // Poster Edukasi Bela Negara (2025) - TERPISAH
  const belaNegaraClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2025\\joki-desain\\posterbelanegaragilangfix.png'),
    { cropBottomRatio: 0.055 }
  )
  await buildShowcaseMockup([belaNegaraClean], 'poster-bela-negara.webp', { dark: false, targetKB: 48 })

  // Poster Voice & News Competition Starlight Fest UMJ (2025)
  const starlightClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2025\\joki-desain\\poster-voice-news-umj.png'),
    { redactBoxes: [{ x: 0.62, y: 0.825, w: 0.37, h: 0.15, fill: '#FFFFFF', rx: 4 }] }
  )
  await buildShowcaseMockup([starlightClean], 'poster-starlight-fest.webp', { dark: false, targetKB: 52 })

  // Poster Kampanye Duta FK UMM Sternum (2026) - Fokus bagian ilustrasi Wonderland
  const dutaHero = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2026\\joki-desain\\duta-fk-umm\\DUTA FK UMM.png'),
    { cropTopRatio: 0.43 }
  )
  await buildCoverCard(dutaHero, 'poster-duta-fk-umm.webp', { position: 'south', targetKB: 54 })

  // Poster Promosi Berrynice Indonesia (2025)
  const berryClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2025\\joki-desain\\berrynice-ind\\(Bahasa Indonesia).png'),
    { cropBottomRatio: 0.23 }
  )
  await buildShowcaseMockup([berryClean], 'poster-promo-berrynice.webp', { dark: false, targetKB: 48 })

  // Desain Kemasan & Dieline Produk FMCG (2026)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2026\\joki-desain\\produk-lifebouy\\produk-lifebouy.png')],
    'desain-kemasan-dieline.webp',
    { dark: false, targetKB: 48 }
  )

  // Spanduk & Key Visual Event BOT (2025)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-desain\\bot-2025.png')],
    'banner-event-bot.webp',
    { dark: false, targetKB: 50 }
  )

  // Poster HAKI Konsep & Analisis Sistem (2025)
  const posterHakiClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2025\\joki-desain\\joki-poster-a1-cece-nya-lena\\JOKI POSTER HAKI.png'),
    {
      redactBoxes: [
        { x: 0.08, y: 0.855, w: 0.41, h: 0.088, fill: '#F4F8FF', rx: 6 },
        { x: 0.54, y: 0.805, w: 0.37, h: 0.148, fill: '#E8F2FF', rx: 8 },
      ],
    }
  )
  await buildShowcaseMockup([posterHakiClean], 'poster-haki-sistem.webp', { dark: false, targetKB: 55 })

  // === 4. UI/UX & WEBSITE (4 KARYA TUNGGAL TERPISAH) ===

  // Dashboard Pemilik Usaha (2025)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-coding\\shevauiux\\Dashboard Pemilik.png')],
    'uiux-dashboard-pemilik.webp',
    { dark: false, targetKB: 38 }
  )

  // Antarmuka Kasir POS (2025)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-coding\\shevauiux\\Dashboard Kasir.png')],
    'uiux-dashboard-kasir.webp',
    { dark: false, targetKB: 38 }
  )

  // Antarmuka Karyawan Dapur (2025)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-coding\\shevauiux\\Dashboard Karyawan Dapur.png')],
    'uiux-dashboard-dapur.webp',
    { dark: false, targetKB: 36 }
  )

  // Katalog Skincare Mobile UI (2024)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-coding\\kia\\3_20240101_035530_0002.png')],
    'uiux-katalog-mobile.webp',
    { dark: false, targetKB: 42 }
  )

  // === 5. DOKUMEN, BUKU & RISET (7 KARYA TUNGGAL TERPISAH) ===

  // Proposal CSR Korporat PT Zebra (2025) - Sampul + halaman isi proyek yang sama
  const csrPages = renderPdfPages(
    path.join(SRC_ROOT, '2025\\joki-desain\\csr-pt-zebra.pdf'),
    1,
    4,
    path.join(TMP_DIR, 'csr')
  )
  const csrCoverClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2025\\joki-desain\\cover-csr-pt-zebra.png'),
    { redactBoxes: [{ x: 0.04, y: 0.905, w: 0.42, h: 0.07, fill: '#FFFFFF' }] }
  )
  await buildShowcaseMockup(
    [csrCoverClean, csrPages[3] || csrPages[2] || csrPages[0]],
    'dokumen-laporan-csr.webp',
    { dark: false, sideBySide: true, targetKB: 44 }
  )

  // Manuskrip Artikel Riset IMRAD (2026)
  const imradPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\Adel-Penelitian-Tiktok\\IMRAD_Adelia.pdf'),
    1,
    2,
    path.join(TMP_DIR, 'imrad')
  )
  const imradClean1 = await preparePrivacySafeSource(imradPages[0], {
    redactBoxes: [{ x: 0.12, y: 0.16, w: 0.76, h: 0.036, fill: '#FFFFFF' }],
  })
  await buildShowcaseMockup([imradClean1, imradPages[1]], 'dokumen-jurnal-imrad.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 48,
  })

  // Rancangan Buku Referensi 10 Bab LKMM (2026) - TERPISAH dari Fishbone
  const lkmmPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\fiona-buku\\Rancangan_Buku_LKMM_FK_UWKS_10_Bab.pdf'),
    1,
    3,
    path.join(TMP_DIR, 'lkmm')
  )
  await buildShowcaseMockup([lkmmPages[0], lkmmPages[2] || lkmmPages[1]], 'dokumen-buku-lkmm.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 46,
  })

  // Diagram Fishbone Riset Aplikasi Mobile (2026) - TERPISAH
  const fishNabilaPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\Bila-Riset-Fishbone\\240411100082_Nabila_Yusriana_Iffa_Adam_Fishbone.pdf'),
    2,
    2,
    path.join(TMP_DIR, 'fishnabila')
  )
  const fishNabilaClean = await preparePrivacySafeSource(fishNabilaPages[0], { cropBottomRatio: 0.07 })
  await buildShowcaseMockup([fishNabilaClean], 'dokumen-fishbone-metpen.webp', { dark: false, targetKB: 46 })

  // Roadmap Diagram Fishbone Analisis Sentimen (2026)
  const fishDavidPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\David-Fishbone-Riset\\230411100062_David_Febrianto_Fishbone.pdf'),
    2,
    2,
    path.join(TMP_DIR, 'fishdavid')
  )
  const fishDavidClean = await preparePrivacySafeSource(fishDavidPages[0], { cropBottomRatio: 0.065 })
  await buildShowcaseMockup([fishDavidClean], 'dokumen-fishbone-sentimen.webp', { dark: false, targetKB: 46 })

  // Slide Deck Presentasi Kelembagaan & Budaya (2026)
  const pptPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-desain\\ppt-mourinho-lembaga-budaya\\LEMBAGA DAN BUDAYA.pdf'),
    1,
    2,
    path.join(TMP_DIR, 'ppt')
  )
  await buildShowcaseMockup(pptPages, 'presentasi-lembaga-budaya.webp', { dark: true, targetKB: 42 })

  // Slide Materi Perkuliahan Kelarutan Kimia Fisik (2025)
  const kelarutanPages = renderPdfPages(
    path.join(SRC_ROOT, '2025\\joki-desain\\arsip-drive-download-2025-11-14\\Kelarutan Kimia Fisik.pdf'),
    2,
    2,
    path.join(TMP_DIR, 'kelarutan')
  )
  await buildShowcaseMockup([kelarutanPages[0]], 'presentasi-kimia-kelarutan.webp', { dark: false, targetKB: 44 })

  // === 6. CV ATS & KREATIF (4 KARYA TUNGGAL TERPISAH) ===

  // CV ATS Standar Profesional (2025)
  const cvAtsPages = renderPdfPages(path.join(SRC_ROOT, '2025\\cv\\cv-ats-mahdi.pdf'), 1, 1, path.join(TMP_DIR, 'cvats'))
  const cvAtsClean = await preparePrivacySafeSource(cvAtsPages[0], {
    redactBoxes: [{ x: 0.1, y: 0.078, w: 0.8, h: 0.023, fill: '#F1F5F9', rx: 4 }],
  })
  await buildShowcaseMockup([cvAtsClean], 'cv-ats-profesional.webp', { dark: false, targetKB: 44 })

  // CV Kreatif Dua Kolom Modern (2025)
  const cvKreatifPages = renderPdfPages(path.join(SRC_ROOT, '2025\\cv\\cv-kreatif-mahdi.pdf'), 1, 1, path.join(TMP_DIR, 'cvkre'))
  const cvKreatifClean = await preparePrivacySafeSource(cvKreatifPages[0], {
    redactBoxes: [
      { x: 0.08, y: 0.171, w: 0.36, h: 0.02, fill: '#F1F5F9', rx: 4 },
      { x: 0.08, y: 0.193, w: 0.38, h: 0.02, fill: '#F1F5F9', rx: 4 },
    ],
  })
  await buildShowcaseMockup([cvKreatifClean], 'cv-kreatif-modern.webp', { dark: false, targetKB: 44 })

  // CV ATS Bahasa Indonesia (2026)
  const cvIdPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\cv\\CV ATS Shinta Kharin - Bahasa Indonesia.pdf'),
    1,
    1,
    path.join(TMP_DIR, 'cvid')
  )
  const cvIdClean = await preparePrivacySafeSource(cvIdPages[0], {
    redactBoxes: [{ x: 0.12, y: 0.1, w: 0.76, h: 0.022, fill: '#F1F5F9', rx: 4 }],
  })
  await buildShowcaseMockup([cvIdClean], 'cv-ats-shinta-id.webp', { dark: false, targetKB: 44 })

  // CV ATS English International Format (2026)
  const cvEnPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\cv\\CV ATS Shinta Kharin - English.pdf'),
    1,
    1,
    path.join(TMP_DIR, 'cven')
  )
  const cvEnClean = await preparePrivacySafeSource(cvEnPages[0], {
    redactBoxes: [{ x: 0.12, y: 0.1, w: 0.76, h: 0.022, fill: '#F1F5F9', rx: 4 }],
  })
  await buildShowcaseMockup([cvEnClean], 'cv-ats-shinta-en.webp', { dark: false, targetKB: 44 })

  const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.webp'))
  const totalKB = files.reduce((acc, f) => acc + fs.statSync(path.join(OUT_DIR, f)).size, 0) / 1024
  console.log(`\nDONE: ${files.length} separated thumbnails in public/assets/portfolio/ (Total: ${totalKB.toFixed(1)} KB)`)
} finally {
  fs.rmSync(TMP_DIR, { recursive: true, force: true })
}
