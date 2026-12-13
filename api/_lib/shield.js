import crypto from 'node:crypto'
import { getCache, ipAddress } from '@vercel/functions'

const DEFAULT_ADMIN_EMAILS = ['zakariamujur6@gmail.com']
const LOCAL_RL_MAX_KEYS = 2000
const localRateStore = new Map()
const localDataCache = new Map()

function pruneMapIfFull(map, maxSize) {
  if (map.size < maxSize) return
  const now = Date.now()
  for (const [key, entry] of map.entries()) {
    if (!entry || entry.expiresAt <= now) {
      map.delete(key)
    }
  }
  while (map.size >= maxSize) {
    const oldestKey = map.keys().next().value
    if (oldestKey === undefined) break
    map.delete(oldestKey)
  }
}

export function getAllowedAdminEmails() {
  const raw = process.env.ADMIN_EMAILS || ''
  const parsed = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return parsed.length > 0 ? parsed : DEFAULT_ADMIN_EMAILS
}

export function getSupabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '')
  const key = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim()
  return { url, key, configured: Boolean(url && key) }
}

export function getClientIp(request) {
  try {
    const vercelIp = ipAddress(request)
    if (vercelIp) return String(vercelIp).trim()
  } catch {
    // Fallback ke pembacaan header standar saat dijalankan lokal
  }

  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp) return cfIp.trim()

  const vercelFwd = request.headers.get('x-vercel-forwarded-for')
  if (vercelFwd) return vercelFwd.split(',')[0].trim()

  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp.trim()

  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()

  return '127.0.0.1'
}

export function hashIdentifier(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex').slice(0, 20)
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  })
}

export function checkPayloadSize(request, maxBytes) {
  const rawLen = request.headers.get('content-length')
  if (!rawLen) return { ok: true }
  const len = Number(rawLen)
  if (Number.isFinite(len) && len > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `Ukuran payload melebihi batas maksimal (${Math.round(maxBytes / 1024)} KB).`,
    }
  }
  return { ok: true }
}

export function checkSameOrigin(request) {
  const secFetchSite = (request.headers.get('sec-fetch-site') || '').toLowerCase()
  if (secFetchSite === 'cross-site') {
    return { ok: false, status: 403, error: 'Permintaan lintas situs (cross-site) tidak diizinkan.' }
  }

  const origin = request.headers.get('origin') || ''
  if (!origin) return { ok: true }

  try {
    const originHost = new URL(origin).hostname.toLowerCase()
    const reqUrl = new URL(request.url)
    const reqHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || reqUrl.hostname)
      .split(':')[0]
      .toLowerCase()

    const allowedHosts = new Set([
      reqHost,
      'akv.zakariamp.id',
      'localhost',
      '127.0.0.1',
    ])

    // Tambahkan hanya hostname deployment proyek Vercel ini sendiri (bukan wildcard *.vercel.app)
    for (const envHost of [
      process.env.VERCEL_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
    ]) {
      const clean = String(envHost || '')
        .trim()
        .replace(/^https?:\/\//i, '')
        .split('/')[0]
        .split(':')[0]
        .toLowerCase()
      if (clean) allowedHosts.add(clean)
    }

    const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
    for (const h of extraOrigins) allowedHosts.add(h)

    if (allowedHosts.has(originHost)) {
      return { ok: true }
    }

    return { ok: false, status: 403, error: 'Origin permintaan tidak terdaftar.' }
  } catch {
    return { ok: false, status: 400, error: 'Header Origin tidak valid.' }
  }
}

function getRuntimeCacheSafe(namespace) {
  if (!process.env.VERCEL) return null
  try {
    return getCache({ namespace })
  } catch {
    return null
  }
}

export async function readCachedValue(namespace, key) {
  const runtimeCache = getRuntimeCacheSafe(namespace)
  if (runtimeCache) {
    try {
      const value = await runtimeCache.get(key)
      if (value !== undefined && value !== null) return value
    } catch {
      // Fallback ke memori lokal
    }
  }
  const local = localDataCache.get(`${namespace}:${key}`)
  if (local && local.expiresAt > Date.now()) return local.value
  return null
}

export async function writeCachedValue(namespace, key, value, { ttlSec = 60, tags = [] } = {}) {
  pruneMapIfFull(localDataCache, 250)
  localDataCache.set(`${namespace}:${key}`, {
    value,
    expiresAt: Date.now() + ttlSec * 1000,
  })

  const runtimeCache = getRuntimeCacheSafe(namespace)
  if (runtimeCache) {
    try {
      await runtimeCache.set(key, value, { ttl: ttlSec, tags })
    } catch {
      // Abaikan kegagalan cache runtime non-fatal
    }
  }
}

export async function clearLocalCacheNamespace(namespace) {
  const prefix = `${namespace}:`
  for (const key of localDataCache.keys()) {
    if (key.startsWith(prefix)) localDataCache.delete(key)
  }
}

/**
 * Multi-layer fixed-window rate limiter.
 * Memakai Vercel Runtime Cache (persisten antar-invocation di region) dengan cerminan
 * in-memory berkapasitas terbatas agar tetap aman saat dev lokal atau saat Runtime Cache dingin.
 */
export async function checkRateLimit(request, { bucket, limit, windowSec, keySuffix = '' }) {
  const ipHash = hashIdentifier(getClientIp(request))
  const nowSec = Math.floor(Date.now() / 1000)
  const windowId = Math.floor(nowSec / windowSec)
  const resetSec = (windowId + 1) * windowSec
  const retryAfterSec = Math.max(1, resetSec - nowSec)
  const cacheKey = `${bucket}:${keySuffix ? `${hashIdentifier(keySuffix)}:` : ''}${ipHash}:${windowId}`

  let count = 0
  const localExisting = localRateStore.get(cacheKey)
  if (localExisting && localExisting.expiresAt > Date.now()) {
    count = localExisting.count
  }

  const runtimeCache = getRuntimeCacheSafe('akv-rl')
  if (runtimeCache) {
    try {
      const remoteCount = await runtimeCache.get(cacheKey)
      if (typeof remoteCount === 'number' && Number.isFinite(remoteCount)) {
        count = Math.max(count, remoteCount)
      }
    } catch {
      // Gunakan penghitung lokal bila Runtime Cache sedang tidak terjangkau
    }
  }

  const nextCount = count + 1
  pruneMapIfFull(localRateStore, LOCAL_RL_MAX_KEYS)
  localRateStore.set(cacheKey, {
    count: nextCount,
    expiresAt: resetSec * 1000 + 2000,
  })

  if (runtimeCache) {
    try {
      await runtimeCache.set(cacheKey, nextCount, { ttl: retryAfterSec + 5 })
    } catch {
      // Non-fatal
    }
  }

  const allowed = nextCount <= limit
  const remaining = Math.max(0, limit - nextCount)
  const headers = {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': String(resetSec),
  }
  if (!allowed) {
    headers['Retry-After'] = String(retryAfterSec)
  }

  return {
    allowed,
    count: nextCount,
    limit,
    remaining,
    resetSec,
    retryAfterSec,
    headers,
  }
}

export function resetLocalRateLimitsForTests() {
  localRateStore.clear()
  localDataCache.clear()
}

export function fetchWithTimeout(url, options = {}, timeoutMs = 6000, clientSignal = null) {
  const signals = []
  if (typeof AbortSignal?.timeout === 'function') {
    signals.push(AbortSignal.timeout(timeoutMs))
  }
  if (clientSignal) {
    signals.push(clientSignal)
  }

  let signal
  if (signals.length > 1 && typeof AbortSignal?.any === 'function') {
    signal = AbortSignal.any(signals)
  } else if (signals.length === 1) {
    signal = signals[0]
  } else {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer))
  }

  return fetch(url, { ...options, signal })
}

export function createCircuitBreaker({ name, failureThreshold = 3, cooldownMs = 30000 }) {
  let failures = 0
  let openUntil = 0

  return {
    isOpen() {
      if (openUntil === 0) return false
      if (Date.now() >= openUntil) {
        openUntil = 0
        failures = 0
        return false
      }
      return true
    },
    recordSuccess() {
      failures = 0
      openUntil = 0
    },
    recordFailure(reason = '') {
      failures += 1
      if (failures >= failureThreshold) {
        openUntil = Date.now() + cooldownMs
        console.error(
          JSON.stringify({
            event: 'circuit_open',
            breaker: name,
            failures,
            cooldownMs,
            reason: String(reason || '').slice(0, 160),
          })
        )
      }
    },
    snapshot() {
      return {
        name,
        open: this.isOpen(),
        failures,
        reopensInMs: openUntil > Date.now() ? openUntil - Date.now() : 0,
      }
    },
  }
}

function isPlausibleJwt(token) {
  if (!token || token.length < 40 || token.length > 4096) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  return parts.every((segment) => /^[A-Za-z0-9_-]{8,}$/.test(segment))
}

/** Verifikasi JWT admin dengan pra-validasi struktur & batas gagal-auth per IP. */
export async function verifyAdminJwt(request) {
  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''

  if (!token || !isPlausibleJwt(token)) {
    const failLimit = await checkRateLimit(request, {
      bucket: 'admin-auth-fail',
      limit: 10,
      windowSec: 300,
    })
    if (!failLimit.allowed) {
      return {
        ok: false,
        status: 429,
        error: 'Terlalu banyak percobaan autentikasi gagal. Coba lagi beberapa menit lagi.',
        headers: failLimit.headers,
      }
    }
    return {
      ok: false,
      status: 401,
      error: 'Token login admin tidak ditemukan atau format tidak valid.',
      headers: failLimit.headers,
    }
  }

  const { url: supabaseUrl, key: supabaseKey, configured } = getSupabaseServerConfig()
  if (!configured) {
    return { ok: false, status: 500, error: 'Konfigurasi Supabase server belum lengkap.' }
  }

  try {
    const res = await fetchWithTimeout(
      `${supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${token}`,
        },
      },
      5000,
      request.signal
    )

    if (!res.ok) {
      const failLimit = await checkRateLimit(request, {
        bucket: 'admin-auth-fail',
        limit: 10,
        windowSec: 300,
      })
      if (!failLimit.allowed) {
        return {
          ok: false,
          status: 429,
          error: 'Terlalu banyak percobaan autentikasi gagal. Coba lagi beberapa menit lagi.',
          headers: failLimit.headers,
        }
      }
      return { ok: false, status: 401, error: 'Sesi admin tidak valid atau sudah kedaluwarsa.' }
    }

    const user = await res.json()
    if (!user?.id) return { ok: false, status: 401, error: 'Akun admin tidak terverifikasi.' }

    const email = String(user.email || '').trim().toLowerCase()
    const allowed = getAllowedAdminEmails()
    if (!email || !allowed.includes(email)) {
      return { ok: false, status: 403, error: 'Akun ini tidak memiliki izin pengelola AKV.' }
    }

    return { ok: true, user }
  } catch (err) {
    console.error(JSON.stringify({ event: 'admin_auth_error', error: err?.message || String(err) }))
    return { ok: false, status: 502, error: 'Gagal memverifikasi sesi admin.' }
  }
}
