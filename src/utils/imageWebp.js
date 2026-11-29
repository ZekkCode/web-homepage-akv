/**
 * Kompresi & konversi gambar ke format WebP super-ringan langsung di browser
 * sebelum diunggah ke Cloudflare R2, opsional dengan badge watermark logo AKV resmi.
 */

export function formatBytes(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close?.(),
      }
    } catch {
      // Fallback ke elemen Image
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Gagal membaca file gambar. Pastikan file tidak rusak.'))
    }
    img.src = url
  })
}

function loadStaticImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

async function drawAkvWatermark(ctx, width) {
  try {
    const logo = await loadStaticImage('/assets/logo-akv.webp')
    const logoH = Math.max(18, Math.round(width * 0.03))
    const logoW = Math.round((logo.naturalWidth / Math.max(1, logo.naturalHeight)) * logoH)
    const padX = Math.max(8, Math.round(logoH * 0.42))
    const padY = Math.max(5, Math.round(logoH * 0.28))
    const pillW = logoW + padX * 2
    const pillH = logoH + padY * 2
    const margin = Math.max(10, Math.round(width * 0.018))

    ctx.save()
    drawRoundedRect(ctx, margin, margin, pillW, pillH, Math.round(pillH / 2))
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(13, 27, 61, 0.14)'
    ctx.stroke()
    ctx.drawImage(logo, margin + padX, margin + padY, logoW, logoH)
    ctx.restore()
  } catch {
    // Jika gagal memuat logo, tetap lanjutkan kompresi tanpa crash
  }
}

function canvasToWebpBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Browser gagal mengonversi gambar ke WebP.'))
        else resolve(blob)
      },
      'image/webp',
      quality
    )
  })
}

/**
 * Resize proporsional + kompresi agresif ke WebP + opsional watermark logo AKV resmi.
 */
export async function compressToWebP(
  file,
  {
    maxWidth = 1000,
    maxHeight = 1000,
    targetMaxKB = 90,
    initialQuality = 0.78,
    minQuality = 0.46,
    watermark = false,
  } = {}
) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Pilih file gambar yang valid (PNG, JPG, WebP).')
  }

  const decoded = await decodeImage(file)
  try {
    const scale = Math.min(1, maxWidth / decoded.width, maxHeight / decoded.height)
    const width = Math.max(1, Math.round(decoded.width * scale))
    const height = Math.max(1, Math.round(decoded.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.')

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(decoded.source, 0, 0, width, height)

    if (watermark) {
      await drawAkvWatermark(ctx, width)
    }

    const targetBytes = targetMaxKB * 1024
    let quality = initialQuality
    let blob = await canvasToWebpBlob(canvas, quality)

    while (blob.size > targetBytes && quality > minQuality) {
      quality = Math.max(minQuality, Number((quality - 0.08).toFixed(2)))
      blob = await canvasToWebpBlob(canvas, quality)
      if (quality <= minQuality) break
    }

    const baseName = (file.name || 'gambar').replace(/\.[^.]+$/, '')
    const webpFile = new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: Date.now(),
    })

    const originalSize = file.size
    const compressedSize = blob.size
    const savingsPercent =
      originalSize > 0 ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100)) : 0

    return {
      blob,
      file: webpFile,
      width,
      height,
      originalSize,
      compressedSize,
      savingsPercent,
      quality,
    }
  } finally {
    decoded.cleanup()
  }
}
