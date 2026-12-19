import crypto from 'node:crypto'
import {
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  fetchWithTimeout,
  getOrCreateRequestId,
  jsonResponse,
  requireOwnerAal2,
} from './_lib/shield.js'

const MAX_BYTES = 4 * 1024 * 1024 // 4 MB (di bawah limit 4.5 MB Vercel Function)
const MAX_REQUEST_BYTES = Math.floor(4.4 * 1024 * 1024)
const ALLOWED_FOLDERS = new Set(['portfolio', 'promos', 'team', 'assets', 'videos'])

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const bucket = process.env.R2_BUCKET_NAME?.trim()
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/$/, '')
  const customEndpoint = process.env.R2_ENDPOINT?.trim()?.replace(/\/$/, '')

  const missing = []
  if (!accountId && !customEndpoint) missing.push('R2_ACCOUNT_ID')
  if (!accessKeyId) missing.push('R2_ACCESS_KEY_ID')
  if (!secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY')
  if (!bucket) missing.push('R2_BUCKET_NAME')
  if (!publicUrl) missing.push('R2_PUBLIC_URL')

  if (missing.length > 0) {
    return { error: `Environment variable R2 belum lengkap: ${missing.join(', ')}` }
  }

  const endpoint = customEndpoint || `https://${accountId}.r2.cloudflarestorage.com`
  return { endpoint, accessKeyId, secretAccessKey, bucket, publicUrl }
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex')
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest()
}

function encodeS3Path(key) {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

/** Tanda tangan AWS Signature Version 4 untuk Cloudflare R2 S3 API (region: auto, service: s3). */
function buildSignedR2Request({ method, config, key, body = Buffer.alloc(0), contentType, cacheControl }) {
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const region = 'auto'
  const service = 's3'

  const url = new URL(`${config.endpoint}/${config.bucket}/${encodeS3Path(key)}`)
  const payloadHash = sha256Hex(body)

  const headersToSign = {
    host: url.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (contentType) headersToSign['content-type'] = contentType
  if (cacheControl) headersToSign['cache-control'] = cacheControl

  const sortedKeys = Object.keys(headersToSign).sort()
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersToSign[k]}\n`).join('')
  const signedHeaders = sortedKeys.join(';')

  const canonicalRequest = [
    method,
    url.pathname,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n')

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n')

  const kDate = hmac(`AWS4${config.secretAccessKey}`, dateStamp)
  const kRegion = hmac(kDate, region)
  const kService = hmac(kRegion, service)
  const kSigning = hmac(kService, 'aws4_request')
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex')

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`

  const headers = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: authorization,
  }
  if (contentType) headers['Content-Type'] = contentType
  if (cacheControl) headers['Cache-Control'] = cacheControl

  return { url: url.toString(), headers }
}

function sanitizeSlug(filename = 'image') {
  const base = String(filename).replace(/\.[^.]+$/, '')
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return slug || 'akv-image'
}

export async function POST(request) {
  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status)

  const sizeCheck = checkPayloadSize(request, MAX_REQUEST_BYTES)
  if (!sizeCheck.ok) return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status)

  const rl = await checkRateLimit(request, {
    bucket: 'upload-r2-post',
    limit: 20,
    windowSec: 60,
  })
  if (!rl.allowed) {
    return jsonResponse(
      { ok: false, error: 'Batas unggah sementara tercapai. Coba lagi dalam satu menit.' },
      429,
      rl.headers
    )
  }

  const auth = await requireOwnerAal2(request)
  if (!auth.ok) return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status, auth.headers || rl.headers)

  const config = getR2Config()
  if (config.error) return jsonResponse({ ok: false, error: config.error }, 503, rl.headers)

  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const rawFolder = String(formData.get('folder') || 'portfolio').trim().toLowerCase()
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'portfolio'

    if (!file || typeof file.arrayBuffer !== 'function') {
      return jsonResponse({ ok: false, error: 'File media tidak ditemukan.' }, 400, rl.headers)
    }

    const mime = (file.type || '').toLowerCase().split(';')[0].trim()
    const allowedMap = {
      'image/webp': { ext: 'webp', contentType: 'image/webp', kind: 'image' },
      'video/mp4': { ext: 'mp4', contentType: 'video/mp4', kind: 'video' },
      'video/webm': { ext: 'webm', contentType: 'video/webm', kind: 'video' },
    }
    const spec = allowedMap[mime]
    if (!spec) {
      return jsonResponse(
        { ok: false, error: 'Format harus WebP (gambar) atau MP4/WebM (klip video preview <= 4 MB).' },
        400,
        rl.headers
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    if (buffer.length === 0) {
      return jsonResponse({ ok: false, error: 'File kosong.' }, 400, rl.headers)
    }
    if (buffer.length > MAX_BYTES) {
      return jsonResponse({ ok: false, error: 'Ukuran file melebihi batas 4 MB.' }, 413, rl.headers)
    }

    // Validasi header magic bytes sesuai tipe file
    if (spec.ext === 'webp') {
      const isWebpMagic =
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      if (!isWebpMagic) {
        return jsonResponse({ ok: false, error: 'File bukan gambar WebP yang valid.' }, 400, rl.headers)
      }
    } else if (spec.ext === 'mp4') {
      const isMp4Magic = buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp'
      if (!isMp4Magic) {
        return jsonResponse({ ok: false, error: 'File bukan video MP4 yang valid.' }, 400, rl.headers)
      }
    } else if (spec.ext === 'webm') {
      const isWebmMagic =
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      if (!isWebmMagic) {
        return jsonResponse({ ok: false, error: 'File bukan video WebM yang valid.' }, 400, rl.headers)
      }
    }

    const targetFolder = spec.kind === 'video' ? 'videos' : folder
    const slug = sanitizeSlug(file.name)
    const suffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
    const key = `${targetFolder}/${slug}-${suffix}.${spec.ext}`

    const signed = buildSignedR2Request({
      method: 'PUT',
      config,
      key,
      body: buffer,
      contentType: spec.contentType,
      cacheControl: 'public, max-age=31536000, immutable',
    })

    const uploadRes = await fetchWithTimeout(
      signed.url,
      {
        method: 'PUT',
        headers: signed.headers,
        body: buffer,
      },
      10000,
      request.signal
    )

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '')
      console.error(JSON.stringify({ event: 'r2_put_error', status: uploadRes.status, detail: errText.slice(0, 200) }))
      return jsonResponse(
        { ok: false, error: `Gagal mengunggah ke Cloudflare R2 (HTTP ${uploadRes.status}).` },
        502,
        rl.headers
      )
    }

    return jsonResponse(
      {
        ok: true,
        key,
        url: `${config.publicUrl}/${key}`,
        size: buffer.length,
      },
      200,
      rl.headers
    )
  } catch (err) {
    console.error(JSON.stringify({ event: 'upload_r2_post_error', error: err?.message || String(err) }))
    return jsonResponse({ ok: false, error: 'Terjadi kesalahan saat memproses upload ke R2.' }, 500, rl.headers)
  }
}

export async function DELETE(request) {
  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status)

  const sizeCheck = checkPayloadSize(request, 8 * 1024)
  if (!sizeCheck.ok) return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status)

  const rl = await checkRateLimit(request, {
    bucket: 'upload-r2-delete',
    limit: 30,
    windowSec: 60,
  })
  if (!rl.allowed) {
    return jsonResponse(
      { ok: false, error: 'Batas penghapusan sementara tercapai. Coba lagi sebentar lagi.' },
      429,
      rl.headers
    )
  }

  const auth = await requireOwnerAal2(request)
  if (!auth.ok) return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status, auth.headers || rl.headers)

  const config = getR2Config()
  if (config.error) return jsonResponse({ ok: false, error: config.error }, 503, rl.headers)

  try {
    const body = await request.json().catch(() => ({}))
    let key = String(body.key || '').trim()

    if (!key && body.url) {
      const targetUrl = String(body.url).trim()
      if (!targetUrl.startsWith(`${config.publicUrl}/`)) {
        return jsonResponse({ ok: false, error: 'URL bukan berasal dari bucket R2 situs ini.' }, 400, rl.headers)
      }
      key = decodeURIComponent(targetUrl.slice(config.publicUrl.length + 1))
    }

    const topFolder = key.split('/')[0]
    if (!key || key.includes('..') || !ALLOWED_FOLDERS.has(topFolder)) {
      return jsonResponse({ ok: false, error: 'Key objek R2 tidak valid.' }, 400, rl.headers)
    }

    const signed = buildSignedR2Request({
      method: 'DELETE',
      config,
      key,
    })

    const delRes = await fetchWithTimeout(
      signed.url,
      {
        method: 'DELETE',
        headers: signed.headers,
      },
      8000,
      request.signal
    )

    if (!delRes.ok && delRes.status !== 404) {
      const errText = await delRes.text().catch(() => '')
      console.error(JSON.stringify({ event: 'r2_delete_error', status: delRes.status, detail: errText.slice(0, 200) }))
      return jsonResponse(
        { ok: false, error: `Gagal menghapus file dari R2 (HTTP ${delRes.status}).` },
        502,
        rl.headers
      )
    }

    return jsonResponse({ ok: true, key }, 200, rl.headers)
  } catch (err) {
    console.error(JSON.stringify({ event: 'upload_r2_delete_error', error: err?.message || String(err) }))
    return jsonResponse({ ok: false, error: 'Terjadi kesalahan saat menghapus file di R2.' }, 500, rl.headers)
  }
}
