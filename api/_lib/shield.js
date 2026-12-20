import crypto from 'node:crypto'
import { getCache, ipAddress } from '@vercel/functions'

const DEFAULT_ADMIN_EMAILS = ['zakariamujur6@gmail.com']
const LOCAL_RL_MAX_KEYS = 25000 // LRU fallback 25.000 IP unik
const LOCAL_CACHE_MAX_KEYS = 500
const localRateStore = new Map()
const localDataCache = new Map()
const registeredBreakers = new Map()

export const AUTH_COOKIE_ACCESS = 'akv_admin_at'
export const AUTH_COOKIE_REFRESH = 'akv_admin_rt'
export const TURNSTILE_COOKIE_NAME = 'akv_human_ok'

// ---------- SLO & Error Budget Tracker (target 99.9%, budget 43.2 mnt/bulan) ----------
const sloState = {
  startedAt: Date.now(),
  totalRequests: 0,
  error5xx: 0,
  latenciesMs: [],
}

export function recordRequestSlo(statusCode, durationMs) {
  sloState.totalRequests += 1
  if (Number(statusCode) >= 500) sloState.error5xx += 1
  const ms = Math.max(0, Math.round(Number(durationMs) || 0))
  sloState.latenciesMs.push(ms)
  if (sloState.latenciesMs.length > 500) sloState.latenciesMs.shift()
}

function percentile(sorted, p) {
  if (!sorted.length) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return sorted[idx]
}

export function getSloSnapshot() {
  const sorted = [...sloState.latenciesMs].sort((a, b) => a - b)
  const total = sloState.totalRequests
  const okRate = total > 0 ? ((total - sloState.error5xx) / total) * 100 : 100
  const budgetTarget = 99.9
  const errorRate = 100 - okRate
  const budgetRemainingPct = Math.max(0, Math.min(100, ((0.1 - errorRate) / 0.1) * 100))
  return {
    targetAvailabilityPct: budgetTarget,
    monthlyBudgetMinutes: 43.2,
    observedAvailabilityPct: Number(okRate.toFixed(3)),
    errorBudgetRemainingPct: Number(budgetRemainingPct.toFixed(1)),
    totalRequests: total,
    error5xxCount: sloState.error5xx,
    p50LatencyMs: percentile(sorted, 50),
    p95LatencyMs: percentile(sorted, 95),
    uptimeSec: Math.round((Date.now() - sloState.startedAt) / 1000),
    upstashConfigured: isUpstashConfigured(),
    poolerMode: 'supavisor-https',
    circuitBreakers: [...registeredBreakers.values()].map((b) => b.snapshot()),
  }
}

// ---------- Request Correlation ID & Structured Logging (PII/Secret Redacted) ----------
export function getOrCreateRequestId(request) {
  const incoming = String(
    request?.headers?.get?.('x-request-id') || request?.headers?.get?.('x-vercel-id') || ''
  )
    .trim()
    .slice(0, 64)
  if (incoming) return incoming
  try {
    return crypto.randomUUID()
  } catch {
    return `akv-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`
  }
}

const SECRET_KEY_PATTERN = /(token|secret|password|authorization|apikey|api_key|cookie|credential|whatsapp|phone)/i

export function redactSensitiveFields(obj, depth = 0) {
  if (depth > 4 || obj === null || obj === undefined) return obj
  if (typeof obj === 'string') {
    return obj
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
      .replace(/sb_(secret|publishable)_[A-Za-z0-9_-]+/gi, '[REDACTED_KEY]')
      .replace(/re_[A-Za-z0-9]{12,}/g, '[REDACTED_RESEND]')
      .slice(0, 400)
  }
  if (Array.isArray(obj)) return obj.slice(0, 20).map((it) => redactSensitiveFields(it, depth + 1))
  if (typeof obj !== 'object') return obj
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    out[k] = SECRET_KEY_PATTERN.test(k) ? '[REDACTED]' : redactSensitiveFields(v, depth + 1)
  }
  return out
}

export function logStructured(level, event, details = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    region: process.env.VERCEL_REGION || 'local',
    ...redactSensitiveFields(details),
  }
  const line = JSON.stringify(entry)
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
  return entry
}

// ---------- LRU Map Helpers ----------
function lruTouch(map, key, value, maxSize) {
  if (map.has(key)) map.delete(key)
  map.set(key, value)
  if (map.size <= maxSize) return
  const now = Date.now()
  for (const [k, entry] of map.entries()) {
    if (entry && entry.expiresAt <= now) map.delete(k)
    if (map.size <= maxSize) return
  }
  while (map.size > maxSize) {
    const oldestKey = map.keys().next().value
    if (oldestKey === undefined) break
    map.delete(oldestKey)
  }
}

// ---------- Upstash Redis REST Client (Distributed Rate Limit & Idempotency) ----------
export function isUpstashConfigured() {
  return Boolean(
    String(process.env.UPSTASH_REDIS_REST_URL || '').trim() &&
      String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim()
  )
}

export async function upstashCommand(commandParts, timeoutMs = 2000) {
  const url = String(process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '')
  const token = String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim()
  if (!url || !token) return { ok: false, skipped: true }
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(commandParts),
      },
      timeoutMs
    )
    if (!res.ok) return { ok: false, status: res.status }
    const data = await res.json().catch(() => null)
    return { ok: true, result: data?.result }
  } catch {
    return { ok: false, error: 'upstash_unreachable' }
  }
}

export async function upstashPipeline(commands, timeoutMs = 2000) {
  const url = String(process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '')
  const token = String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim()
  if (!url || !token) return { ok: false, skipped: true }
  try {
    const res = await fetchWithTimeout(
      `${url}/pipeline`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(commands),
      },
      timeoutMs
    )
    if (!res.ok) return { ok: false, status: res.status }
    const data = await res.json().catch(() => null)
    return { ok: true, results: Array.isArray(data) ? data : [] }
  } catch {
    return { ok: false, error: 'upstash_unreachable' }
  }
}

// ---------- Config & Cookie Helpers ----------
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
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  const readReplicaUrl = String(process.env.SUPABASE_READ_REPLICA_URL || '').trim().replace(/\/$/, '')
  return {
    url,
    readUrl: readReplicaUrl || url,
    key,
    serviceRoleKey,
    configured: Boolean(url && key),
  }
}

export function parseCookies(request) {
  const raw = request?.headers?.get?.('cookie') || ''
  const out = {}
  if (!raw) return out
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const k = part.slice(0, idx).trim()
    const v = part.slice(idx + 1).trim()
    if (!k) continue
    try {
      out[k] = decodeURIComponent(v)
    } catch {
      out[k] = v
    }
  }
  return out
}

export function buildCookieHeader(name, value, { maxAge = 0, path = '/', httpOnly = true, sameSite = 'Lax', secure } = {}) {
  const isProd = secure !== undefined ? Boolean(secure) : Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production')
  const parts = [`${name}=${encodeURIComponent(String(value ?? ''))}`, `Path=${path}`, `SameSite=${sameSite}`]
  if (typeof maxAge === 'number') parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`)
  if (httpOnly) parts.push('HttpOnly')
  if (isProd) parts.push('Secure')
  return parts.join('; ')
}

export function getClientIp(request) {
  try {
    const vercelIp = ipAddress(request)
    if (vercelIp) return String(vercelIp).trim()
  } catch {
    // Fallback lokal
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
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  if (extraHeaders instanceof Headers) {
    extraHeaders.forEach((v, k) => {
      if (k.toLowerCase() === 'set-cookie') headers.append(k, v)
      else headers.set(k, v)
    })
  } else if (extraHeaders && typeof extraHeaders === 'object') {
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (v === undefined || v === null) continue
      if (k.toLowerCase() === 'set-cookie' && Array.isArray(v)) {
        v.forEach((cookieStr) => headers.append('Set-Cookie', cookieStr))
      } else {
        headers.set(k, String(v))
      }
    }
  }
  return Response.json(data, { status, headers })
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

export function getRequestHost(request) {
  try {
    const reqUrl = new URL(request.url)
    return (request.headers.get('x-forwarded-host') || request.headers.get('host') || reqUrl.hostname)
      .split(':')[0]
      .toLowerCase()
  } catch {
    return 'karyavisual.arahin.biz.id'
  }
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
    const reqHost = getRequestHost(request)

    const allowedHosts = new Set([
      reqHost,
      'karyavisual.arahin.biz.id',
      'akv.zakariamp.id',
      'localhost',
      '127.0.0.1',
    ])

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

// ---------- Cache Layer (Runtime Cache + LRU Local) ----------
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
  lruTouch(
    localDataCache,
    `${namespace}:${key}`,
    { value, expiresAt: Date.now() + ttlSec * 1000 },
    LOCAL_CACHE_MAX_KEYS
  )

  const runtimeCache = getRuntimeCacheSafe(namespace)
  if (runtimeCache) {
    try {
      await runtimeCache.set(key, value, { ttl: ttlSec, tags })
    } catch {
      // Non-fatal
    }
  }
}

export async function clearLocalCacheNamespace(namespace) {
  const prefix = `${namespace}:`
  for (const key of localDataCache.keys()) {
    if (key.startsWith(prefix)) localDataCache.delete(key)
  }
}

// ---------- Distributed Rate Limiter (Upstash Redis -> Runtime Cache -> 25k LRU) ----------
export async function checkRateLimit(request, { bucket, limit, windowSec, keySuffix = '' }) {
  const ipHash = hashIdentifier(getClientIp(request))
  const nowSec = Math.floor(Date.now() / 1000)
  const windowId = Math.floor(nowSec / windowSec)
  const resetSec = (windowId + 1) * windowSec
  const retryAfterSec = Math.max(1, resetSec - nowSec)
  const cacheKey = `akv:rl:${bucket}:${keySuffix ? `${hashIdentifier(keySuffix)}:` : ''}${ipHash}:${windowId}`

  let count = null
  let provider = 'lru'

  // 1) Upstash Redis REST (terdistribusi lintas instance / region)
  if (isUpstashConfigured()) {
    const pipe = await upstashPipeline([
      ['INCR', cacheKey],
      ['EXPIRE', cacheKey, String(retryAfterSec + 5)],
    ])
    const redisVal = Number(pipe?.results?.[0]?.result)
    if (pipe.ok && Number.isFinite(redisVal) && redisVal > 0) {
      count = redisVal
      provider = 'upstash'
    }
  }

  // 2) Fallback Vercel Runtime Cache + LRU 25.000 IP
  if (count === null) {
    let baseCount = 0
    const localExisting = localRateStore.get(cacheKey)
    if (localExisting && localExisting.expiresAt > Date.now()) {
      baseCount = localExisting.count
    }

    const runtimeCache = getRuntimeCacheSafe('akv-rl')
    if (runtimeCache) {
      try {
        const remoteCount = await runtimeCache.get(cacheKey)
        if (typeof remoteCount === 'number' && Number.isFinite(remoteCount)) {
          baseCount = Math.max(baseCount, remoteCount)
          provider = 'runtime-cache'
        }
      } catch {
        // Gunakan penghitung LRU lokal
      }
    }

    count = baseCount + 1
    lruTouch(
      localRateStore,
      cacheKey,
      { count, expiresAt: resetSec * 1000 + 2000 },
      LOCAL_RL_MAX_KEYS
    )

    if (runtimeCache) {
      try {
        await runtimeCache.set(cacheKey, count, { ttl: retryAfterSec + 5 })
      } catch {
        // Non-fatal
      }
    }
  }

  const allowed = count <= limit
  const remaining = Math.max(0, limit - count)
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
    count,
    limit,
    remaining,
    resetSec,
    retryAfterSec,
    provider,
    headers,
  }
}

export function resetLocalRateLimitsForTests() {
  localRateStore.clear()
  localDataCache.clear()
}

// ---------- Bulkhead Load Shedder (503 ORDER_BUSY) ----------
export function createLoadShedder({ name = 'order', maxInflight = 150 } = {}) {
  let inflight = 0
  return {
    tryAcquire() {
      const cap = Math.max(1, Number(process.env.ORDER_MAX_INFLIGHT) || maxInflight)
      if (inflight >= cap) {
        return { acquired: false, inflight, cap }
      }
      inflight += 1
      let released = false
      return {
        acquired: true,
        inflight,
        cap,
        release() {
          if (!released) {
            released = true
            inflight = Math.max(0, inflight - 1)
          }
        },
      }
    },
    snapshot() {
      return { name, inflight, cap: Math.max(1, Number(process.env.ORDER_MAX_INFLIGHT) || maxInflight) }
    },
  }
}

// ---------- Exponential Backoff with Full Jitter ----------
export async function withExponentialBackoff(
  fn,
  { attempts = 3, baseDelayMs = 250, maxDelayMs = 3000, shouldRetry = () => true } = {}
) {
  let lastErr
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn(i)
    } catch (err) {
      lastErr = err
      if (i >= attempts - 1 || !shouldRetry(err, i)) break
      const cap = Math.min(maxDelayMs, baseDelayMs * 2 ** i)
      const jitterDelay = Math.floor(Math.random() * cap)
      await new Promise((r) => setTimeout(r, Math.max(25, jitterDelay)))
    }
  }
  throw lastErr
}

// ---------- Fetch with Timeout & Circuit Breaker ----------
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
  let state = 'closed'

  const breaker = {
    isOpen() {
      if (openUntil === 0) return false
      if (Date.now() >= openUntil) {
        state = 'half_open'
        openUntil = 0
        return false
      }
      state = 'open'
      return true
    },
    recordSuccess() {
      failures = 0
      openUntil = 0
      state = 'closed'
    },
    recordFailure(reason = '') {
      failures += 1
      if (failures >= failureThreshold) {
        openUntil = Date.now() + cooldownMs
        state = 'open'
        logStructured('error', 'circuit_open', {
          breaker: name,
          failures,
          cooldownMs,
          reason: String(reason || '').slice(0, 160),
        })
      }
    },
    snapshot() {
      const open = this.isOpen()
      return {
        name,
        state: open ? 'open' : state,
        open,
        failures,
        reopensInMs: openUntil > Date.now() ? openUntil - Date.now() : 0,
      }
    },
  }

  registeredBreakers.set(name, breaker)
  return breaker
}

// ---------- Cloudflare Turnstile Verification (Siteverify + Hostname Match) ----------
export function isTurnstileConfigured() {
  return Boolean(String(process.env.TURNSTILE_SECRET_KEY || '').trim())
}

export async function verifyTurnstileToken(request, token) {
  const secret = String(process.env.TURNSTILE_SECRET_KEY || '').trim()
  const reqHost = getRequestHost(request)

  // Otomatis nonaktif saat localhost/test atau saat TURNSTILE_SECRET_KEY belum diset
  if (!secret || reqHost === 'localhost' || reqHost === '127.0.0.1') {
    return { ok: true, skipped: true }
  }

  const cleanToken = String(token || '').trim()
  if (!cleanToken || cleanToken.length < 10) {
    return {
      ok: false,
      status: 400,
      error: 'Verifikasi keamanan Cloudflare Turnstile wajib diselesaikan terlebih dahulu.',
    }
  }

  try {
    const form = new URLSearchParams()
    form.set('secret', secret)
    form.set('response', cleanToken)
    form.set('remoteip', getClientIp(request))

    const res = await fetchWithTimeout(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      },
      5000,
      request?.signal
    )

    const body = await res.json().catch(() => null)
    if (!res.ok || !body?.success) {
      logStructured('warn', 'turnstile_verify_failed', {
        codes: body?.['error-codes'] || [],
        host: reqHost,
      })
      return {
        ok: false,
        status: 403,
        error: 'Verifikasi keamanan gagal atau kedaluwarsa. Muat ulang widget lalu coba lagi.',
      }
    }

    const expectedHosts = new Set([
      reqHost,
      'karyavisual.arahin.biz.id',
      'akv.zakariamp.id',
      String(process.env.VERCEL_PROJECT_PRODUCTION_URL || '').replace(/^https?:\/\//i, '').split(':')[0].toLowerCase(),
      String(process.env.VERCEL_URL || '').replace(/^https?:\/\//i, '').split(':')[0].toLowerCase(),
    ].filter(Boolean))

    const verifiedHost = String(body.hostname || '').trim().toLowerCase()
    if (verifiedHost && !expectedHosts.has(verifiedHost)) {
      logStructured('warn', 'turnstile_hostname_mismatch', { verifiedHost, reqHost })
      return {
        ok: false,
        status: 403,
        error: 'Token verifikasi tidak cocok dengan domain situs ini.',
      }
    }

    return { ok: true, hostname: verifiedHost }
  } catch (err) {
    logStructured('error', 'turnstile_network_error', { error: err?.message || String(err) })
    return {
      ok: false,
      status: 503,
      error: 'Layanan verifikasi keamanan sedang sibuk. Coba beberapa detik lagi.',
    }
  }
}

// ---------- JWT Extraction, MFA AAL2 Inspection & Strict Owner Auth ----------
function isPlausibleJwt(token) {
  if (!token || token.length < 40 || token.length > 4096) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  return parts.every((segment) => /^[A-Za-z0-9_-]{8,}$/.test(segment))
}

export function decodeJwtPayload(token) {
  try {
    const parts = String(token || '').split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'))
  } catch {
    return null
  }
}

export function extractAdminToken(request) {
  const authHeader = request?.headers?.get?.('authorization') || ''
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim()
    if (bearer) return bearer
  }
  const cookies = parseCookies(request)
  return String(cookies[AUTH_COOKIE_ACCESS] || '').trim()
}

export function isMfaEnforced() {
  if (String(process.env.ADMIN_REQUIRE_MFA || '').toLowerCase() === 'false') return false
  if (String(process.env.ADMIN_REQUIRE_MFA || '').toLowerCase() === 'true') return true
  // Wajib AAL2 di Vercel Production secara default
  return process.env.VERCEL_ENV === 'production'
}

/**
 * Verifikasi JWT owner secara ketat terhadap server Auth Supabase (/auth/v1/user),
 * mendukung Bearer token maupun HttpOnly cookie, serta menegakkan MFA TOTP (aal2)
 * di production bila requireAal2 = true.
 */
export async function verifyAdminJwt(request, { requireAal2 = false } = {}) {
  const token = extractAdminToken(request)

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
    const metaRole = String(user?.app_metadata?.role || '').trim().toLowerCase()
    const isOwnerAllowed = allowed.includes(email) || metaRole === 'owner'

    if (!isOwnerAllowed) {
      return { ok: false, status: 403, error: 'Akun ini tidak memiliki hak akses Owner AKV.' }
    }

    const jwtPayload = decodeJwtPayload(token)
    const aal = String(jwtPayload?.aal || 'aal1').toLowerCase()
    const factors = Array.isArray(user?.factors) ? user.factors : []
    const verifiedTotp = factors.filter(
      (f) => String(f?.factor_type || '').toLowerCase() === 'totp' && String(f?.status || '').toLowerCase() === 'verified'
    )

    if (requireAal2 && isMfaEnforced() && aal !== 'aal2') {
      return {
        ok: false,
        status: 403,
        code: verifiedTotp.length > 0 ? 'MFA_CHALLENGE_REQUIRED' : 'MFA_ENROLL_REQUIRED',
        error:
          verifiedTotp.length > 0
            ? 'Verifikasi 2FA Authenticator (6 digit TOTP) diperlukan sebelum mengakses panel Owner.'
            : 'Aktifkan 2FA Authenticator (TOTP) terlebih dahulu untuk akun Owner di production.',
      }
    }

    return {
      ok: true,
      token,
      user,
      email,
      role: 'owner',
      aal,
      mfaEnrolled: verifiedTotp.length > 0,
      totpFactorId: verifiedTotp[0]?.id || null,
    }
  } catch (err) {
    logStructured('error', 'admin_jwt_verify_error', { error: err?.message || String(err) })
    return { ok: false, status: 503, error: 'Gagal memverifikasi sesi admin. Coba lagi.' }
  }
}

export async function requireOwnerAal2(request) {
  return verifyAdminJwt(request, { requireAal2: true })
}
