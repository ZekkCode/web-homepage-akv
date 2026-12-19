/**
 * AKV Disaster Recovery Backup Snapshot Script.
 * Menjalankan ekspor JSON seluruh tabel bisnis Supabase + checksum SHA-256 ke private/backups/.
 *
 * Cara pakai:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run backup
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const TABLES = [
  'site_content',
  'articles',
  'bumper_orders',
  'promo_vouchers',
  'admin_settings',
  'admin_roles',
  'feature_flags',
  'admin_audit_logs',
]

function loadDotEnvIfPresent() {
  const envPath = path.join(process.cwd(), '.env')
  if (!fs.existsSync(envPath)) return
  const raw = fs.readFileSync(envPath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m) continue
    const key = m[1]
    if (process.env[key]) continue
    let val = m[2].trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    process.env[key] = val
  }
}

async function exportTable(url, serviceKey, table) {
  const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=10000`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: 'application/json',
    },
  })
  if (!res.ok) {
    return { ok: false, status: res.status, rows: [] }
  }
  const rows = await res.json().catch(() => [])
  return { ok: true, status: res.status, rows: Array.isArray(rows) ? rows : [] }
}

async function main() {
  loadDotEnvIfPresent()
  const supabaseUrl = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/$/, '')
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()

  if (!supabaseUrl || !serviceKey) {
    console.error('[backup] Wajib set SUPABASE_URL (atau VITE_SUPABASE_URL) dan SUPABASE_SERVICE_ROLE_KEY.')
    process.exit(1)
  }

  const snapshot = {
    project: 'akv.zakariamp.id',
    exportedAt: new Date().toISOString(),
    tables: {},
    summary: {},
  }

  for (const table of TABLES) {
    const result = await exportTable(supabaseUrl, serviceKey, table)
    snapshot.tables[table] = result.rows
    snapshot.summary[table] = {
      ok: result.ok,
      count: result.rows.length,
      status: result.status,
    }
    console.log(`[backup] ${table}: ${result.ok ? `${result.rows.length} rows` : `skipped (HTTP ${result.status})`}`)
  }

  const outDir = path.join(process.cwd(), 'private', 'backups')
  fs.mkdirSync(outDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const jsonFile = path.join(outDir, `akv-backup-${stamp}.json`)
  const checksumFile = `${jsonFile}.sha256`

  const payload = JSON.stringify(snapshot, null, 2)
  const sha256 = crypto.createHash('sha256').update(payload, 'utf8').digest('hex')

  fs.writeFileSync(jsonFile, payload, 'utf8')
  fs.writeFileSync(checksumFile, `${sha256}  ${path.basename(jsonFile)}\n`, 'utf8')

  console.log(`[backup] Tersimpan: ${path.relative(process.cwd(), jsonFile)}`)
  console.log(`[backup] SHA-256 : ${sha256}`)
}

main().catch((err) => {
  console.error('[backup] Gagal:', err?.message || err)
  process.exit(1)
})
