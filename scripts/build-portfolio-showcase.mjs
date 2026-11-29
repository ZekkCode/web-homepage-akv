/**
 * Ekstrak dan komposisikan 20 karya nyata dari D:\freelance-zekkstore (2024-2026)
 * menjadi thumbnail portofolio WebP super-kompres (800x600, rasio 4:3)
 * dengan watermark logo AKV resmi di pojok kiri-atas dan penyamaran PII klien.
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
      seekSec = ratioOrSec > 0 && ratioOrSec < 1 ? Math.max(0.5, dur * ratioOrSec) : Math.min(ratioOrSec, Math.max(0.5, dur - 1))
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
async function preparePrivacySafeSource(srcPath, { cropBottomRatio = 0, redactBoxes = [] } = {}) {
  const meta = await sharp(srcPath, { limitInputPixels: false }).metadata()
  const origW = meta.width || 800
  const origH = meta.height || 600
  const targetH = cropBottomRatio > 0 ? Math.max(100, Math.round(origH * (1 - cropBottomRatio))) : origH

  let pipeline = sharp(srcPath, { limitInputPixels: false })
  if (targetH < origH) {
    pipeline = pipeline.extract({ left: 0, top: 0, width: origW, height: targetH })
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

/** Style 2: Mockup presentasi pada kanvas palet AKV (single / 2-side-by-side / layered / 3 logo). */
async function buildShowcaseMockup(images, outName, { dark = false, sideBySide = false, tripleLogo = false, targetKB = 45 } = {}) {
  const bgSvg = buildBackgroundSvg(dark)
  const borderBg = dark ? { r: 220, g: 235, b: 255, alpha: 0.9 } : { r: 255, g: 255, b: 255, alpha: 1 }
  const composites = []

  if (tripleLogo && images.length === 3) {
    const slotW = 216
    const slotH = 260
    const gap = 22
    const startX = Math.round((W - (slotW * 3 + gap * 2)) / 2)
    const topY = Math.round((H - slotH) / 2) + 8

    for (let i = 0; i < 3; i++) {
      const iconBuf = await sharp(images[i], { limitInputPixels: false })
        .resize({ width: 176, height: 210, fit: 'inside' })
        .png()
        .toBuffer()
      const im = await sharp(iconBuf).metadata()
      const card = await sharp({
        create: { width: slotW, height: slotH, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
      })
        .composite([{ input: iconBuf, left: Math.round((slotW - (im.width || 160)) / 2), top: Math.round((slotH - (im.height || 160)) / 2) }])
        .extend({ top: 2, bottom: 2, left: 2, right: 2, background: { r: 127, g: 174, b: 232, alpha: 0.45 } })
        .png()
        .toBuffer()
      composites.push({ input: card, left: startX + i * (slotW + gap), top: topY })
    }
  } else if (images.length === 1) {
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
  // === TOP 12 DEFAULT SHOWCASE (4 Video & Bumper, 4 Desain & UI/UX, 4 Dokumen & PPT) ===

  // 1. Bumper Korporat PT Smelting Gresik & PT Kussan (2026)
  const smeltingFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\Bumper-PT_SmeltingGresik\\AKV_PT_SMELTING_KUSSAN_BUMPER_2026_PROJECT\\AKV_PT_SMELTING_KUSSAN_BUMPER_2026\\renders\\16x9\\HOLDING_SCREEN_LOOP_16x9_30S.mp4'),
    0.4,
    path.join(TMP_DIR, 'smelting.png')
  )
  await buildCoverCard(smeltingFrame, 'bumper-pt-smelting.webp', { targetKB: 42 })

  // 2. Bumper Seminar Nasional BIOSYNC 2026 Universitas Udayana (2026)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2026\\joki-dokumen\\biosyns-udayana-bumper\\BIOSYNC 2026 SLE Seminar in Bali.png')],
    'bumper-biosync-udayana.webp',
    { dark: true, targetKB: 48 }
  )

  // 3. Animasi AI Edukasi 4 Menit Kerajaan Gigi (2026)
  const gigiFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\animasi-ai-sahla-gigi\\Kerajaan-Gigi-Antigravity\\Kerajaan-Gigi-Antigravity\\production\\Kerajaan-Gigi_Final_04m00s_v02.mp4'),
    0.22,
    path.join(TMP_DIR, 'gigi.png')
  )
  await buildCoverCard(gigiFrame, 'animasi-ai-kerajaan-gigi.webp', { targetKB: 40 })

  // 4. Video Reel Promosi Skincare Vertikal 9:16 (2026)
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

  // 5. Peta 3D Isometrik Taman Botani Sukorambi (2026)
  await buildCoverCard(
    path.join(SRC_ROOT, '2026\\joki-desain\\map 3di sometrik botani\\map-3d-botani-sukorambi.png'),
    'peta-3d-botani.webp',
    { targetKB: 64 }
  )

  // 6. Infografis Riset & Poster Bela Negara (2025-2026)
  const evitaClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2026\\joki-desain\\evita-dwiyanti-poster\\1.png'),
    { cropBottomRatio: 0.062 }
  )
  const belaNegaraClean = await preparePrivacySafeSource(
    path.join(SRC_ROOT, '2025\\joki-desain\\posterbelanegaragilangfix.png'),
    { cropBottomRatio: 0.055 }
  )
  await buildShowcaseMockup([evitaClean, belaNegaraClean], 'poster-infografis-edukasi.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 52,
  })

  // 7. Paket Logo Identitas Organisasi (SEFIS, FoSSEI, FPMP) (2025-2026)
  await buildShowcaseMockup(
    [
      path.join(SRC_ROOT, '2026\\joki-desain\\logo-sefis.png'),
      path.join(SRC_ROOT, '2026\\joki-desain\\fossei.png'),
      path.join(SRC_ROOT, '2025\\joki-desain\\ardyjokibanner\\LOGO FPMP TERBARU.png'),
    ],
    'desain-logo-organisasi.webp',
    { dark: false, tripleLogo: true, targetKB: 48 }
  )

  // 8. UI/UX Dashboard Pemilik & Kasir POS Multi-Role (2025)
  await buildShowcaseMockup(
    [
      path.join(SRC_ROOT, '2025\\joki-coding\\shevauiux\\Dashboard Pemilik.png'),
      path.join(SRC_ROOT, '2025\\joki-coding\\shevauiux\\Dashboard Kasir.png'),
    ],
    'uiux-dashboard-kasir.webp',
    { dark: false, targetKB: 36 }
  )

  // 9. Cover & Tata Letak Proposal CSR Korporat (2025)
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

  // 10. Tata Letak Artikel Riset IMRAD (2026)
  const imradPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\Adel-Penelitian-Tiktok\\IMRAD_Adelia.pdf'),
    1,
    2,
    path.join(TMP_DIR, 'imrad')
  )
  const imradClean1 = await preparePrivacySafeSource(imradPages[0], {
    redactBoxes: [{ x: 0.12, y: 0.16, w: 0.76, h: 0.036, fill: '#FFFFFF' }],
  })
  await buildShowcaseMockup([imradClean1, imradPages[1]], 'dokumen-jurnal-akademik.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 48,
  })

  // 11. Slide Deck Presentasi Kelembagaan & Budaya 16:9 (2026)
  const pptPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-desain\\ppt-mourinho-lembaga-budaya\\LEMBAGA DAN BUDAYA.pdf'),
    1,
    2,
    path.join(TMP_DIR, 'ppt')
  )
  await buildShowcaseMockup(pptPages, 'presentasi-slide-deck.webp', { dark: true, targetKB: 42 })

  // 12. Paket CV ATS-Friendly & CV Kreatif (2025)
  const cvAtsPages = renderPdfPages(path.join(SRC_ROOT, '2025\\cv\\cv-ats-mahdi.pdf'), 1, 1, path.join(TMP_DIR, 'cvats'))
  const cvKreatifPages = renderPdfPages(path.join(SRC_ROOT, '2025\\cv\\cv-kreatif-mahdi.pdf'), 1, 1, path.join(TMP_DIR, 'cvkre'))
  const cvAtsClean = await preparePrivacySafeSource(cvAtsPages[0], {
    redactBoxes: [{ x: 0.1, y: 0.078, w: 0.8, h: 0.023, fill: '#F1F5F9', rx: 4 }],
  })
  const cvKreatifClean = await preparePrivacySafeSource(cvKreatifPages[0], {
    redactBoxes: [
      { x: 0.08, y: 0.171, w: 0.36, h: 0.02, fill: '#F1F5F9', rx: 4 },
      { x: 0.08, y: 0.193, w: 0.38, h: 0.02, fill: '#F1F5F9', rx: 4 },
    ],
  })
  await buildShowcaseMockup([cvAtsClean, cvKreatifClean], 'cv-ats-kreatif.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 48,
  })

  // === EKSTRA ARSIP LENGKAP 2024-2026 (TAMPIL SAAT KLIK "LIHAT SEMUA") ===

  // 13. Bumper Kuliah Tamu Gizi Masyarakat Poltekkes Tasikmalaya (2026)
  const poltekkesFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\KuliahTamuSurveyGiziMakananPoltekkes.mp4'),
    0.45,
    path.join(TMP_DIR, 'poltekkes.png')
  )
  await buildShowcaseMockup([poltekkesFrame], 'bumper-kuliah-tamu-poltekkes.webp', { dark: true, targetKB: 42 })

  // 14. Bumper Pagelaran Seni "Berkarya Mengukir Harmony" (2026)
  const harmonyFrame = extractVideoFrame(
    path.join(SRC_ROOT, '2026\\joki-desain\\BerkaryaMengukirHarmony\\Berkarya Mengukir Harmony.mp4'),
    0.45,
    path.join(TMP_DIR, 'harmony.png')
  )
  await buildShowcaseMockup([harmonyFrame], 'bumper-pagelaran-harmony.webp', { dark: true, targetKB: 48 })

  // 15. Desain Kemasan & Dieline Produk FMCG (2026)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2026\\joki-desain\\produk-lifebouy\\produk-lifebouy.png')],
    'desain-kemasan-dieline.webp',
    { dark: false, targetKB: 48 }
  )

  // 16. Spanduk & Key Visual BOT 2025 Kampus (2025)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-desain\\bot-2025.png')],
    'banner-event-bot.webp',
    { dark: false, targetKB: 50 }
  )

  // 17. Poster HAKI Konsep Aplikasi & Analisis Sistem (2025)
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

  // 18. Antarmuka Katalog Skincare Mobile UI (2024)
  await buildShowcaseMockup(
    [path.join(SRC_ROOT, '2025\\joki-coding\\kia\\3_20240101_035530_0002.png')],
    'uiux-katalog-mobile.webp',
    { dark: false, targetKB: 42 }
  )

  // 19. Naskah Buku Referensi & Peta Diagram Fishbone Riset (2026)
  const lkmmPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\fiona-buku\\Rancangan_Buku_LKMM_FK_UWKS_10_Bab.pdf'),
    1,
    3,
    path.join(TMP_DIR, 'lkmm')
  )
  const fishbonePages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\joki-dokumen\\Bila-Riset-Fishbone\\240411100082_Nabila_Yusriana_Iffa_Adam_Fishbone.pdf'),
    2,
    2,
    path.join(TMP_DIR, 'fish')
  )
  const fishClean = await preparePrivacySafeSource(fishbonePages[0], { cropBottomRatio: 0.07 })
  await buildShowcaseMockup([lkmmPages[0], fishClean], 'dokumen-buku-fishbone.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 46,
  })

  // 20. CV ATS-Friendly Bilingual Bahasa Inggris & Indonesia (2026)
  const cvEnPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\cv\\CV ATS Shinta Kharin - English.pdf'),
    1,
    1,
    path.join(TMP_DIR, 'cven')
  )
  const cvIdPages = renderPdfPages(
    path.join(SRC_ROOT, '2026\\cv\\CV ATS Shinta Kharin - Bahasa Indonesia.pdf'),
    1,
    1,
    path.join(TMP_DIR, 'cvid')
  )
  const cvEnClean = await preparePrivacySafeSource(cvEnPages[0], {
    redactBoxes: [{ x: 0.12, y: 0.1, w: 0.76, h: 0.022, fill: '#F1F5F9', rx: 4 }],
  })
  const cvIdClean = await preparePrivacySafeSource(cvIdPages[0], {
    redactBoxes: [{ x: 0.12, y: 0.1, w: 0.76, h: 0.022, fill: '#F1F5F9', rx: 4 }],
  })
  await buildShowcaseMockup([cvEnClean, cvIdClean], 'cv-ats-bilingual.webp', {
    dark: false,
    sideBySide: true,
    targetKB: 48,
  })

  const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.webp'))
  const totalKB = files.reduce((acc, f) => acc + fs.statSync(path.join(OUT_DIR, f)).size, 0) / 1024
  console.log(`\nDONE: ${files.length} thumbnails generated in public/assets/portfolio/ (Total: ${totalKB.toFixed(1)} KB)`)
} finally {
  fs.rmSync(TMP_DIR, { recursive: true, force: true })
}
