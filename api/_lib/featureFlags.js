import crypto from 'node:crypto'
import {
  fetchWithTimeout,
  getSupabaseServerConfig,
  readCachedValue,
  writeCachedValue,
} from './shield.js'

const FLAGS_CACHE_NS = 'akv-flags'
const FLAGS_CACHE_KEY = 'all-v1'
const FLAGS_TTL_SEC = 30

export const DEFAULT_FEATURE_FLAGS = [
  {
    key: 'order_form_open',
    enabled: true,
    rollout_percent: 100,
    description: 'Kill Switch form order publik (/order & /order-bumper). Matikan bila antrean penuh (503 ORDER_PAUSED).',
  },
  {
    key: 'turnstile_entry_gate',
    enabled: true,
    rollout_percent: 100,
    description: 'Aktifkan Cloudflare Turnstile Entry Gate (cookie HttpOnly 6 jam) pada kunjungan pertama.',
  },
  {
    key: 'manual_payment_enabled',
    enabled: true,
    rollout_percent: 100,
    description: 'Tampilkan instruksi transfer manual & form konfirmasi pembayaran di /invoice/:code?t=<token>.',
  },
  {
    key: 'google_sheet_sync',
    enabled: true,
    rollout_percent: 100,
    description: 'Sinkronisasi otomatis order baru ke Google Spreadsheet lewat Apps Script.',
  },
  {
    key: 'promo_popup_enabled',
    enabled: true,
    rollout_percent: 100,
    description: 'Tampilkan poster popup promo berulang di beranda dan katalog portofolio.',
  },
]

/**
 * Evaluasi Canary Rollout deterministik (0-100%) berbasis SHA-256(key:seed) % 100.
 */
export function evaluateCanaryFlag(flag, seed = 'global') {
  if (!flag || flag.enabled === false) return false
  const pct = Math.min(100, Math.max(0, Math.round(Number(flag.rollout_percent ?? 100))))
  if (pct <= 0) return false
  if (pct >= 100) return true
  const hash = crypto.createHash('sha256').update(`${flag.key}:${String(seed || 'global')}`).digest()
  const bucket = hash.readUInt32BE(0) % 100
  return bucket < pct
}

export async function getAllFeatureFlags({ fresh = false } = {}) {
  if (!fresh) {
    const cached = await readCachedValue(FLAGS_CACHE_NS, FLAGS_CACHE_KEY)
    if (Array.isArray(cached) && cached.length > 0) return cached
  }

  const defaultsMap = new Map(DEFAULT_FEATURE_FLAGS.map((f) => [f.key, { ...f }]))
  const supabase = getSupabaseServerConfig()
  if (supabase.configured) {
    try {
      const res = await fetchWithTimeout(
        `${supabase.readUrl}/rest/v1/feature_flags?select=key,enabled,rollout_percent,description,updated_at&order=key.asc`,
        {
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${supabase.key}`,
            Accept: 'application/json',
          },
        },
        3500
      )
      if (res.ok) {
        const rows = await res.json().catch(() => [])
        if (Array.isArray(rows)) {
          for (const row of rows) {
            if (!row?.key) continue
            const base = defaultsMap.get(row.key) || {
              key: row.key,
              enabled: true,
              rollout_percent: 100,
              description: '',
            }
            defaultsMap.set(row.key, {
              ...base,
              enabled: Boolean(row.enabled),
              rollout_percent: Math.min(100, Math.max(0, Math.round(Number(row.rollout_percent ?? 100)))),
              description: String(row.description || base.description || ''),
              updated_at: row.updated_at || null,
            })
          }
        }
      }
    } catch {
      // Fallback ke nilai bawaan bila tabel feature_flags belum dijalankan
    }
  }

  const list = [...defaultsMap.values()]
  await writeCachedValue(FLAGS_CACHE_NS, FLAGS_CACHE_KEY, list, { ttlSec: FLAGS_TTL_SEC })
  return list
}

export async function isFeatureEnabled(key, seed = 'global') {
  const list = await getAllFeatureFlags()
  const found = list.find((f) => f.key === key)
  if (!found) return true
  return evaluateCanaryFlag(found, seed)
}

export function toPublicFlagsMap(list, seed = 'global') {
  const out = {}
  for (const f of list || []) {
    out[f.key] = evaluateCanaryFlag(f, seed)
  }
  return out
}
