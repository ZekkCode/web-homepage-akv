import {
  hashIdentifier,
  isUpstashConfigured,
  readCachedValue,
  upstashCommand,
  writeCachedValue,
} from './shield.js'

const IDEMPOTENCY_NAMESPACE = 'akv-idem'
const DEFAULT_TTL_SEC = 15 * 60 // 15 menit anti-dobel order

export function normalizeIdempotencyKey(raw = '') {
  const clean = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9:_-]/g, '')
    .slice(0, 96)
  return clean.length >= 8 ? clean : ''
}

export async function getIdempotentResponse(scope, rawKey) {
  const key = normalizeIdempotencyKey(rawKey)
  if (!key) return null
  const hashed = `akv:idem:${scope}:${hashIdentifier(key)}`

  if (isUpstashConfigured()) {
    const res = await upstashCommand(['GET', hashed])
    if (res.ok && typeof res.result === 'string' && res.result) {
      try {
        return JSON.parse(res.result)
      } catch {
        // lanjut fallback
      }
    }
  }

  return await readCachedValue(IDEMPOTENCY_NAMESPACE, hashed)
}

export async function saveIdempotentResponse(scope, rawKey, payload, ttlSec = DEFAULT_TTL_SEC) {
  const key = normalizeIdempotencyKey(rawKey)
  if (!key || !payload) return
  const hashed = `akv:idem:${scope}:${hashIdentifier(key)}`

  if (isUpstashConfigured()) {
    await upstashCommand(['SET', hashed, JSON.stringify(payload), 'EX', String(ttlSec)])
  }

  await writeCachedValue(IDEMPOTENCY_NAMESPACE, hashed, payload, { ttlSec })
}
