/**
 * Generate 2 poster promo komersial 4:5 (880x1100 WebP super-kompres)
 * menggunakan maskot resmi Pegi, logo AKV, dan cuplikan karya nyata.
 * 100% komposisi grafis presisi (tanpa AI slop) dalam palet warna resmi AKV.
 *
 * Run: node scripts/build-promo-posters.mjs
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const CDP_PORT = 9237
const ROOT = process.cwd()
const ASSETS = path.join(ROOT, 'public', 'assets')

function toDataUri(filePath, mime = 'image/webp') {
  const buf = fs.readFileSync(filePath)
  return `data:${mime};base64,${buf.toString('base64')}`
}

function waitHttp(url, timeoutMs = 15000) {
  const start = Date.now()
  return new Promise((resolve, reject) => {
    const tick = () => {
      http
        .get(url, (res) => {
          let data = ''
          res.on('data', (c) => (data += c))
          res.on('end', () => resolve(data))
        })
        .on('error', () => {
          if (Date.now() - start > timeoutMs) reject(new Error(`Timeout waiting for ${url}`))
          else setTimeout(tick, 200)
        })
    }
    tick()
  })
}

async function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  let seq = 0
  const pending = new Map()
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    }
  })
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  return { send, close: () => ws.close() }
}

const logoUri = toDataUri(path.join(ASSETS, 'logo-akv.webp'))
const pegiMegaphoneUri = toDataUri(path.join(ASSETS, 'pegi-megaphone.webp'))
const pegiTabletUri = toDataUri(path.join(ASSETS, 'pegi-tablet.webp'))
const sampleBumperUri = toDataUri(path.join(ASSETS, 'portfolio', 'bumper-biosync-udayana.webp'))
const sampleVideoUri = toDataUri(path.join(ASSETS, 'portfolio', 'video-reel-skincare.webp'))

function buildPosterHtml({
  line1Prefix,
  line1Accent,
  line2,
  pegiUri,
  pegiClass,
  previewUri,
  previewLabel,
  previewOrientation,
  badges,
  pricePrefix,
  priceValue,
  priceNote,
  copyText,
  ctaHint,
  bgVariant,
}) {
  const bgGradient =
    bgVariant === 'bumper'
      ? 'radial-gradient(circle at 50% 42%, #1E54D8 0%, #12275E 48%, #0D1B3D 100%)'
      : 'radial-gradient(circle at 48% 40%, #0B5CFF 0%, #173580 46%, #0D1B3D 100%)'

  const isPortraitPreview = previewOrientation === 'portrait'

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1350px;
    overflow: hidden;
    font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
    background: #0D1B3D;
  }
  .canvas {
    position: relative;
    width: 1080px;
    height: 1350px;
    background: ${bgGradient};
    overflow: hidden;
  }
  /* Subtle studio grid & geometric motion texture */
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(127, 174, 232, 0.08) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(127, 174, 232, 0.08) 1px, transparent 1px);
    background-size: 54px 54px;
    mask-image: radial-gradient(circle at 50% 46%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.18) 80%);
  }
  .glow-orb {
    position: absolute;
    left: 50%;
    top: 520px;
    width: 780px;
    height: 780px;
    transform: translate(-50%, -50%);
    border-radius: 999px;
    background: radial-gradient(circle, rgba(127, 174, 232, 0.36) 0%, rgba(11, 92, 255, 0.14) 45%, rgba(13, 27, 61, 0) 72%);
    pointer-events: none;
  }
  .studio-arcs {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.24;
  }

  /* Top centered white brand tab */
  .top-tab {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    z-index: 12;
    background: #FFFFFF;
    padding: 16px 40px 20px;
    border-radius: 0 0 32px 32px;
    box-shadow: 0 14px 32px rgba(13, 27, 61, 0.38);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .top-tab img {
    height: 54px;
    width: auto;
    display: block;
  }

  /* Bold commercial headline SVG */
  .headline-wrap {
    position: absolute;
    top: 118px;
    left: 0;
    width: 1080px;
    z-index: 10;
    display: flex;
    justify-content: center;
  }

  /* Floating creative chips (clean substitute for cluttered bills) */
  .chip {
    position: absolute;
    z-index: 9;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 11px 18px;
    border-radius: 14px;
    background: #FFFFFF;
    border: 3px solid #0B5CFF;
    color: #0D1B3D;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: 0.02em;
    box-shadow: 0 10px 24px rgba(13, 27, 61, 0.34);
  }
  .chip-icon {
    width: 18px;
    height: 18px;
    color: #0B5CFF;
    flex-shrink: 0;
  }
  .chip-1 { top: 392px; left: 44px; transform: rotate(-7deg); }
  .chip-2 { top: 478px; left: 32px; transform: rotate(4deg); background: #DCEBFF; border-color: #FFFFFF; }
  .chip-3 { top: 396px; right: 48px; transform: rotate(7deg); }

  /* Comic burst triangles around Pegi */
  .burst-svg {
    position: absolute;
    inset: 0;
    z-index: 6;
    pointer-events: none;
  }

  /* Pegi Mascot (cropped clean at waist behind cards, no peeking sneaker gap) */
  .pegi-stage {
    position: absolute;
    inset: 0 0 185px 0;
    z-index: 8;
    overflow: hidden;
    pointer-events: none;
  }
  .pegi-wrap {
    position: absolute;
    left: 50%;
    filter: drop-shadow(0 28px 40px rgba(13, 27, 61, 0.56));
  }
  .pegi-bumper {
    top: 374px;
    transform: translateX(-56%);
    width: 650px;
  }
  .pegi-video {
    top: 376px;
    transform: translateX(-56%);
    width: 580px;
  }
  .pegi-wrap img {
    width: 100%;
    height: auto;
    display: block;
  }

  /* Real Deliverable Preview Device Mockup */
  .preview-frame {
    position: absolute;
    z-index: 11;
    right: 48px;
    background: #0D1B3D;
    border: 6px solid #FFFFFF;
    border-radius: 26px;
    padding: 10px;
    box-shadow:
      10px 14px 0 #1E3C8F,
      0 26px 46px rgba(13, 27, 61, 0.55);
  }
  .preview-landscape {
    top: 540px;
    width: 344px;
    transform: rotate(6deg);
  }
  .preview-portrait {
    top: 506px;
    width: 280px;
    transform: rotate(7deg);
  }
  .preview-screen {
    position: relative;
    width: 100%;
    aspect-ratio: ${isPortraitPreview ? '4 / 5' : '4 / 3'};
    border-radius: 16px;
    overflow: hidden;
    background: #12275E;
  }
  .preview-screen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .play-pill {
    position: absolute;
    right: 12px;
    bottom: 12px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(11, 92, 255, 0.94);
    color: #FFFFFF;
    padding: 7px 14px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 800;
    border: 2px solid rgba(255, 255, 255, 0.85);
    box-shadow: 0 8px 18px rgba(13, 27, 61, 0.45);
  }
  .preview-caption {
    margin-top: 8px;
    text-align: center;
    font-size: 14px;
    font-weight: 800;
    color: #DCEBFF;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* Two foreground 3D slanted commercial info cards (matching reference layout) */
  .cards-row {
    position: absolute;
    bottom: 112px;
    left: 44px;
    right: 44px;
    z-index: 15;
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    gap: 28px;
  }
  .card-3d {
    position: relative;
    background: #FFFFFF;
    border: 5px solid #0B5CFF;
    border-radius: 34px;
    padding: 30px 30px 26px;
  }
  .card-left {
    width: 452px;
    transform: rotate(-2.5deg);
    box-shadow:
      -12px 15px 0 #1E3C8F,
      0 26px 46px rgba(13, 27, 61, 0.48);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .card-right {
    flex: 1;
    transform: rotate(2.2deg);
    box-shadow:
      12px 15px 0 #1E3C8F,
      0 26px 46px rgba(13, 27, 61, 0.48);
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 16px;
  }
  .price-prefix {
    font-size: 32px;
    font-weight: 800;
    color: #0D1B3D;
    line-height: 1.1;
  }
  .price-value {
    margin-top: 4px;
    font-size: 98px;
    font-weight: 800;
    line-height: 0.96;
    letter-spacing: -0.04em;
    color: #0B5CFF;
    text-shadow: 0 4px 0 #DCEBFF;
  }
  .price-note {
    margin-top: 12px;
    font-size: 18px;
    font-weight: 700;
    color: rgba(13, 27, 61, 0.64);
  }
  .copy-body {
    font-size: 25px;
    font-weight: 700;
    line-height: 1.38;
    color: #0D1B3D;
  }
  .copy-cta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    align-self: flex-start;
    background: #DCEBFF;
    color: #0B5CFF;
    font-size: 18px;
    font-weight: 800;
    padding: 9px 18px;
    border-radius: 999px;
  }

  /* Crisp white footer bar */
  .footer-bar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 76px;
    z-index: 20;
    background: #FFFFFF;
    border-top: 3px solid #DCEBFF;
    padding: 0 46px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: #0D1B3D;
    font-size: 23px;
    font-weight: 800;
  }
  .footer-left {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .social-icon {
    width: 36px;
    height: 36px;
    border-radius: 999px;
    background: #0D1B3D;
    color: #FFFFFF;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .footer-url {
    color: #1E3C8F;
    letter-spacing: -0.01em;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-bg"></div>
    <div class="glow-orb"></div>

    <!-- Subtle decorative studio motion rings -->
    <svg class="studio-arcs" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="540" cy="590" r="390" stroke="#7FAEE8" stroke-width="2" stroke-dasharray="10 14"/>
      <circle cx="540" cy="590" r="495" stroke="#DCEBFF" stroke-width="1.5" stroke-dasharray="6 18"/>
      <rect x="64" y="290" width="120" height="78" rx="14" stroke="#7FAEE8" stroke-width="2"/>
      <rect x="896" y="278" width="124" height="82" rx="14" stroke="#7FAEE8" stroke-width="2"/>
    </svg>

    <!-- Top white logo pill -->
    <div class="top-tab">
      <img src="${logoUri}" alt="AKV" />
    </div>

    <!-- Double-stroked crisp SVG headline -->
    <div class="headline-wrap">
      <svg width="1020" height="260" viewBox="0 0 1020 260" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="hlShadow" x="-10%" y="-10%" width="120%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="6" flood-color="#0D1B3D" flood-opacity="0.58"/>
          </filter>
          <linearGradient id="line2Grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="65%" stop-color="#DCEBFF"/>
            <stop offset="100%" stop-color="#7FAEE8"/>
          </linearGradient>
        </defs>

        <!-- Line 1 -->
        <g filter="url(#hlShadow)">
          <text x="510" y="88" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-size="66" font-weight="800" letter-spacing="-0.5" word-spacing="10" stroke="#FFFFFF" stroke-width="18" stroke-linejoin="round" paint-order="stroke fill" fill="#0B5CFF">
            <tspan fill="#1E3C8F">${line1Prefix} </tspan><tspan fill="#0B5CFF">${line1Accent}</tspan>
          </text>
          <text x="510" y="88" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-size="66" font-weight="800" letter-spacing="-0.5" word-spacing="10" stroke="#0D1B3D" stroke-width="5" stroke-linejoin="round" paint-order="stroke fill" fill="#FFFFFF">
            <tspan fill="#DCEBFF">${line1Prefix} </tspan><tspan fill="#FFFFFF">${line1Accent}</tspan>
          </text>
        </g>

        <!-- Line 2 -->
        <g filter="url(#hlShadow)">
          <text x="510" y="206" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-size="104" font-weight="800" letter-spacing="-1.5" word-spacing="14" stroke="#FFFFFF" stroke-width="26" stroke-linejoin="round" paint-order="stroke fill" fill="#0D1B3D">
            ${line2}
          </text>
          <text x="510" y="206" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-size="104" font-weight="800" letter-spacing="-1.5" word-spacing="14" stroke="#0B5CFF" stroke-width="10" stroke-linejoin="round" paint-order="stroke fill" fill="url(#line2Grad)">
            ${line2}
          </text>
        </g>
      </svg>
    </div>

    <!-- Comic burst accent triangles (inspired by reference poster) -->
    <svg class="burst-svg" viewBox="0 0 1080 1350" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="154,600 245,562 212,642" fill="#FFFFFF" opacity="0.92"/>
      <polygon points="184,672 252,664 218,712" fill="#7FAEE8" opacity="0.92"/>
      <polygon points="870,382 918,354 892,410" fill="#7FAEE8" opacity="0.9"/>
      <circle cx="826" cy="456" r="10" fill="#FFFFFF" opacity="0.88"/>
      <circle cx="238" cy="472" r="8" fill="#DCEBFF" opacity="0.85"/>
    </svg>

    <!-- Floating studio spec tags -->
    <div class="chip chip-1"><svg class="chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>${badges[0]}</div>
    <div class="chip chip-2"><svg class="chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>${badges[1]}</div>
    <div class="chip chip-3"><svg class="chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>${badges[2]}</div>

    <!-- Official transparent Pegi mascot -->
    <div class="pegi-stage">
      <div class="pegi-wrap ${pegiClass}">
        <img src="${pegiUri}" alt="Maskot Pegi AKV" />
      </div>
    </div>

    <!-- Real AKV deliverable mockup -->
    <div class="preview-frame ${isPortraitPreview ? 'preview-portrait' : 'preview-landscape'}">
      <div class="preview-screen">
        <img src="${previewUri}" alt="Sampel karya AKV" />
        <div class="play-pill">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          <span>HD</span>
        </div>
      </div>
      <div class="preview-caption">${previewLabel}</div>
    </div>

    <!-- Foreground 3D slanted info cards -->
    <div class="cards-row">
      <div class="card-3d card-left">
        <div class="price-prefix">${pricePrefix}</div>
        <div class="price-value">${priceValue}</div>
        <div class="price-note">${priceNote}</div>
      </div>
      <div class="card-3d card-right">
        <div class="copy-body">${copyText}</div>
        <div class="copy-cta">
          <span>${ctaHint}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </div>
      </div>
    </div>

    <!-- Crisp white bottom footer -->
    <div class="footer-bar">
      <div class="footer-left">
        <span class="social-icon">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg>
        </span>
        <span class="social-icon">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4c.5 2.5 2.5 4.5 5 5"/></svg>
        </span>
        <span>@akuvisual.id</span>
      </div>
      <div class="footer-url">karyavisual.arahin.biz.id</div>
    </div>
  </div>
</body>
</html>`
}

const POSTERS = [
  {
    outFile: 'promo-bumper.webp',
    html: buildPosterHtml({
      line1Prefix: 'YUK! Pesan',
      line1Accent: 'SEKARANG',
      line2: 'BUMPER ACARA!!',
      pegiUri: pegiMegaphoneUri,
      pegiClass: 'pegi-bumper',
      previewUri: sampleBumperUri,
      previewLabel: 'Sampel Bumper 16:9 LED',
      previewOrientation: 'landscape',
      badges: ['16:9 STAGE LED', '1X REVISI', '1-3 HARI'],
      pricePrefix: 'Mulai dari',
      priceValue: '50K!',
      priceNote: 'Basic · Medium · Premium',
      copyText:
        'Bumper panggung, seminar kampus, dan acara korporat siap putar di layar LED Full HD.',
      ctaHint: 'Pilih Paket di Form Order',
      bgVariant: 'bumper',
    }),
  },
  {
    outFile: 'promo-video.webp',
    html: buildPosterHtml({
      line1Prefix: 'YUK! Bikin',
      line1Accent: 'KONTEN NAIK',
      line2: 'EDITING VIDEO!!',
      pegiUri: pegiTabletUri,
      pegiClass: 'pegi-video',
      previewUri: sampleVideoUri,
      previewLabel: 'Sampel Reels 9:16 HD',
      previewOrientation: 'portrait',
      badges: ['REELS & TIKTOK', 'MOTION TEKS', 'AUDIO RAPI'],
      pricePrefix: 'Mulai dari',
      priceValue: '30K!',
      priceNote: '*S&K Berlaku · Revisi Terarah',
      copyText:
        'Editing Reels, TikTok, dan video profil brand dengan potongan rapi, subtitle jelas, dan audio bersih.',
      ctaHint: 'Order Editing via WA',
      bgVariant: 'video',
    }),
  },
]

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'akv-promo-render-'))
const edge = spawn(
  EDGE,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
)

try {
  const listRaw = await waitHttp(`http://127.0.0.1:${CDP_PORT}/json/list`)
  const pages = JSON.parse(listRaw)
  const page = pages.find((p) => p.type === 'page')
  if (!page?.webSocketDebuggerUrl) throw new Error('No CDP page target found')

  const cdp = await createCdpClient(page.webSocketDebuggerUrl)
  await cdp.send('Page.enable')
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1080,
    height: 1350,
    deviceScaleFactor: 1,
    mobile: false,
  })

  for (const poster of POSTERS) {
    const tmpHtml = path.join(userDataDir, poster.outFile.replace('.webp', '.html'))
    fs.writeFileSync(tmpHtml, poster.html, 'utf8')
    const fileUrl = `file:///${tmpHtml.replace(/\\/g, '/')}`
    await cdp.send('Page.navigate', { url: fileUrl })
    await new Promise((r) => setTimeout(r, 1200))
    await cdp.send('Runtime.evaluate', {
      awaitPromise: true,
      expression: 'document.fonts ? document.fonts.ready : Promise.resolve()',
    })
    await new Promise((r) => setTimeout(r, 250))

    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const pngBuf = Buffer.from(shot.data, 'base64')

    const outPath = path.join(ASSETS, poster.outFile)
    const webpBuf = await sharp(pngBuf)
      .resize(880, 1100, { fit: 'cover' })
      .webp({ quality: 82, effort: 5, smartSubsample: true })
      .toBuffer()
    fs.writeFileSync(outPath, webpBuf)
    console.log(`ok ${poster.outFile.padEnd(22)} ${(webpBuf.length / 1024).toFixed(1)} KB (880x1100, 4:5)`)
  }

  cdp.close()
} finally {
  edge.kill()
  setTimeout(() => {
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true })
    } catch {
      // Ignore Windows temp lock
    }
  }, 400)
}
