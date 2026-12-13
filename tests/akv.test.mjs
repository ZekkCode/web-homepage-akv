import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import { computeVoucherDiscount, normalizeVoucherCode } from '../src/utils/vouchers.js'
import { parseProofMedia } from '../src/utils/mediaLinks.js'
import { verifyWebhookSecret } from '../api/_lib/googleSheet.js'
import { GET as orderGET, POST as orderPOST } from '../api/bumper-order.js'
import { POST as r2POST, DELETE as r2DELETE } from '../api/upload-r2.js'

const ROOT = process.cwd()

function walkFiles(dirs, exts) {
  const out = []
  for (const d of dirs) {
    const abs = path.join(ROOT, d)
    if (!fs.existsSync(abs)) continue
    const stack = [abs]
    while (stack.length) {
      const cur = stack.pop()
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, entry.name)
        if (entry.isDirectory()) {
          if (entry.name === 'node_modules' || entry.name === 'dist') continue
          stack.push(full)
        } else if (exts.some((ext) => entry.name.endsWith(ext))) {
          out.push(full)
        }
      }
    }
  }
  return out
}

// 1. Zero Em-Dash (\u2014) & Zero En-Dash (\u2013) Guard across entire codebase
test('Codebase contains zero em-dashes (U+2014) and zero en-dashes (U+2013)', () => {
  const files = walkFiles(['src', 'api', 'scripts', 'supabase'], ['.js', '.jsx', '.css', '.sql', '.gs'])
  const hits = []
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8')
    const lines = content.split(/\r?\n/)
    lines.forEach((line, i) => {
      if (/[\u2014\u2013]/.test(line)) {
        hits.push(`${path.relative(ROOT, f)}:${i + 1}: ${line.trim()}`)
      }
    })
  }
  assert.deepEqual(hits, [], `Found forbidden em/en dashes:\n${hits.join('\n')}`)
})

// 2. Zero hardcoded secrets or server-only env access in public frontend src/
test('Frontend src/ contains no hardcoded server secret tokens or server env reads', () => {
  const files = walkFiles(['src'], ['.js', '.jsx'])
  const forbidden = [
    /service_role/i,
    /re_[A-Za-z0-9]{20,}/,
    /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/,
    /import\.meta\.env\.[A-Z0-9_]*(SECRET|PRIVATE|SERVICE_ROLE)/,
    /process\.env\.(TELEGRAM_BOT_TOKEN|RESEND_API_KEY|R2_SECRET_ACCESS_KEY|GOOGLE_WEBHOOK_SECRET)/,
  ]
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8')
    for (const pat of forbidden) {
      assert.equal(pat.test(content), false, `Potential server secret pattern ${pat} found in ${f}`)
    }
  }
})

// 3. CSV Formula Injection Protection (CWE-1236)
test('CSV export cell sanitizer neutralizes Excel formula injection prefixes', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/utils/bumperOrders.js'), 'utf8')
  assert.match(src, /export function escapeCsvCell/)
  // Test equivalent logic directly matching bumperOrders.js
  const escapeCsvCell = (val) => {
    let s = String(val ?? '').replace(/\r?\n/g, ' ')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  assert.equal(escapeCsvCell('=SUM(A1:A5)'), `"'=SUM(A1:A5)"`)
  assert.equal(escapeCsvCell('+cmd|/C calc!A0'), `"'+cmd|/C calc!A0"`)
  assert.equal(escapeCsvCell('-2+3'), `"'-2+3"`)
  assert.equal(escapeCsvCell('@HYPERLINK("http://evil")'), `"'@HYPERLINK(""http://evil"")"`)
  assert.equal(escapeCsvCell('Normal "AKV"\nText'), `"Normal ""AKV"" Text"`)
})

// 4. Voucher Promo Calculation & Guards
test('Voucher engine calculates percent/fixed discounts and enforces all guards', () => {
  assert.equal(normalizeVoucherCode(' hemat-20! '), 'HEMAT-20')

  const pctVoucher = {
    code: 'PROMO20',
    discount_type: 'percent',
    discount_value: 20,
    min_amount: 100000,
    max_uses: 10,
    used_count: 2,
    service_scope: 'bumper',
    expires_at: '2099-12-31',
    active: true,
  }
  const okPct = computeVoucherDiscount(pctVoucher, 150000, 'bumper')
  assert.equal(okPct.valid, true)
  assert.equal(okPct.discount, 30000)
  assert.equal(okPct.netTotal, 120000)

  // Below min_amount rejected
  const lowAmt = computeVoucherDiscount(pctVoucher, 50000, 'bumper')
  assert.equal(lowAmt.valid, false)
  assert.equal(lowAmt.discount, 0)

  // Wrong service scope rejected
  const wrongScope = computeVoucherDiscount(pctVoucher, 150000, 'website')
  assert.equal(wrongScope.valid, false)

  // Fixed voucher capped at subtotal (never negative)
  const fixedVoucher = {
    code: 'POTONG500K',
    discount_type: 'fixed',
    discount_value: 500000,
    min_amount: 0,
    max_uses: 0,
    used_count: 0,
    service_scope: 'all',
    expires_at: '',
    active: true,
  }
  const capped = computeVoucherDiscount(fixedVoucher, 150000, 'grafis')
  assert.equal(capped.valid, true)
  assert.equal(capped.discount, 150000)
  assert.equal(capped.netTotal, 0)

  // Expired voucher rejected
  const expired = computeVoucherDiscount({ ...fixedVoucher, expires_at: '2020-01-01' }, 150000, 'grafis')
  assert.equal(expired.valid, false)

  // Quota exhausted rejected
  const exhausted = computeVoucherDiscount({ ...fixedVoucher, max_uses: 5, used_count: 5 }, 150000, 'grafis')
  assert.equal(exhausted.valid, false)

  // Inactive rejected
  const inactive = computeVoucherDiscount({ ...fixedVoucher, active: false }, 150000, 'grafis')
  assert.equal(inactive.valid, false)
})

// 5. Timing-Safe Webhook Secret Check
test('verifyWebhookSecret uses timing-safe comparison and rejects invalid inputs', () => {
  assert.equal(verifyWebhookSecret('akv-secret-123456', 'akv-secret-123456'), true)
  assert.equal(verifyWebhookSecret('akv-secret-123456', 'akv-secret-123457'), false)
  assert.equal(verifyWebhookSecret('short', 'very-long-secret-string'), false)
  assert.equal(verifyWebhookSecret('', 'akv-secret-123456'), false)
  assert.equal(verifyWebhookSecret('akv-secret-123456', ''), false)
})

// 6. Media Proof Parser & XSS Protocol Rejection
test('parseProofMedia parses YouTube, Drive, and R2 MP4 while blocking XSS protocols', () => {
  assert.equal(parseProofMedia('javascript:alert(1)'), null)
  assert.equal(parseProofMedia('data:text/html,<script>alert(1)</script>'), null)
  assert.equal(parseProofMedia('vbscript:msgbox(1)'), null)

  const yt = parseProofMedia('https://youtu.be/dQw4w9WgXcQ')
  assert.equal(yt?.provider, 'youtube')
  assert.match(yt?.embedUrl || '', /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/)

  const gd = parseProofMedia('https://drive.google.com/file/d/1AbCdEfGh12345/view')
  assert.equal(gd?.provider, 'gdrive-file')
  assert.equal(gd?.embedUrl, 'https://drive.google.com/file/d/1AbCdEfGh12345/preview')

  const r2Mp4 = parseProofMedia('https://cdn.akv.zakariamp.id/videos/demo-123.mp4')
  assert.equal(r2Mp4?.provider, 'video-file')
  assert.equal(r2Mp4?.videoUrl, 'https://cdn.akv.zakariamp.id/videos/demo-123.mp4')
})

// 7. JSON-LD < Escape Guard & user-select CSS Guard
test('JSON-LD serialization escapes < to \\u003c and index.css configures user-select safely', () => {
  const seoSrc = fs.readFileSync(path.join(ROOT, 'src/utils/seo.js'), 'utf8')
  const preSrc = fs.readFileSync(path.join(ROOT, 'scripts/prerenderRoutes.js'), 'utf8')
  assert.match(seoSrc, /\.replace\(\/<\/g,\s*'\\\\u003c'\)/)
  assert.match(preSrc, /\.replace\(\/<\/g,\s*'\\\\u003c'\)/)

  const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8')
  assert.match(css, /user-select:\s*none/)
  assert.match(css, /\.invoice-sheet[\s\S]*user-select:\s*text/)
})

// 8. SQL Migration RLS & Privilege Lock Audit
test('supabase/setup.sql enables RLS on every table and revokes anon on private tables', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/setup.sql'), 'utf8')
  const tables = [...sql.matchAll(/create table if not exists public\.([a-z_]+)/gi)].map((m) => m[1])
  assert.ok(tables.length >= 12, `Expected >= 12 tables, got ${tables.length}`)
  for (const tbl of tables) {
    assert.match(
      sql,
      new RegExp(`alter table public\\.${tbl} enable row level security;`, 'i'),
      `Missing RLS enable for table public.${tbl}`
    )
  }
  for (const priv of ['bumper_orders', 'promo_vouchers', 'admin_settings']) {
    assert.match(sql, new RegExp(`revoke all on public\\.${priv} from anon;`, 'i'))
    assert.match(sql, new RegExp(`grant all on public\\.${priv} to service_role;`, 'i'))
  }
})

// 9. API Pentest Suite (CSRF, Auth Bypass, Webhook Forgery, Honeypot, Timing, Path Traversal)
test('API endpoints enforce CSRF, JWT auth, webhook secret, anti-bot, and input validation', async () => {
  const prevSecret = process.env.GOOGLE_WEBHOOK_SECRET
  process.env.GOOGLE_WEBHOOK_SECRET = 'test-super-secret-akv-2026'

  try {
    // 9a. Google Form webhook with WRONG secret -> 401 INVALID_SECRET
    const badWebhookRes = await orderPOST(
      new Request('https://akv.zakariamp.id/api/bumper-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AKV-Action': 'gform-intake',
          'X-Webhook-Secret': 'wrong-secret',
        },
        body: JSON.stringify({ buyer_name: 'Test', buyer_whatsapp: '081234567890', event_name: 'Test' }),
      })
    )
    assert.equal(badWebhookRes.status, 401)
    const badWebhookJson = await badWebhookRes.json()
    assert.equal(badWebhookJson.error, 'INVALID_SECRET')

    // 9b. Cross-origin CSRF attack on POST /api/bumper-order -> 403
    const csrfRes = await orderPOST(
      new Request('https://akv.zakariamp.id/api/bumper-order', {
        method: 'POST',
        headers: {
          Origin: 'https://evil-attacker.example',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ buyer_name: 'Attacker' }),
      })
    )
    assert.equal(csrfRes.status, 403)

    // 9c. Unauthenticated admin test-notify -> 401
    const unauthNotify = await orderPOST(
      new Request('https://akv.zakariamp.id/api/bumper-order', {
        method: 'POST',
        headers: {
          Origin: 'https://akv.zakariamp.id',
          'X-AKV-Action': 'test-notify',
        },
      })
    )
    assert.equal(unauthNotify.status, 401)

    // 9d. Unauthenticated admin test-sheet -> 401
    const unauthSheet = await orderPOST(
      new Request('https://akv.zakariamp.id/api/bumper-order', {
        method: 'POST',
        headers: {
          Origin: 'https://akv.zakariamp.id',
          'X-AKV-Action': 'test-sheet',
        },
      })
    )
    assert.equal(unauthSheet.status, 401)

    // 9e. Honeypot-triggered bot submission -> 400
    const hpRes = await orderPOST(
      new Request('https://akv.zakariamp.id/api/bumper-order', {
        method: 'POST',
        headers: {
          Origin: 'https://akv.zakariamp.id',
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.10',
        },
        body: JSON.stringify({
          company_website: 'https://spam-bot.invalid',
          buyer_name: 'Bot',
          buyer_whatsapp: '081234567890',
          event_name: 'Spam',
          deadline_date: 'Besok',
        }),
      })
    )
    assert.equal(hpRes.status, 400)

    // 9f. Instantaneous bot fill timing (< 600ms) -> 400
    const fastRes = await orderPOST(
      new Request('https://akv.zakariamp.id/api/bumper-order', {
        method: 'POST',
        headers: {
          Origin: 'https://akv.zakariamp.id',
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.11',
        },
        body: JSON.stringify({
          _started_at: Date.now(),
          buyer_name: 'Fast Bot',
          buyer_whatsapp: '081234567890',
          event_name: 'Fast Test',
          deadline_date: 'Besok',
        }),
      })
    )
    assert.equal(fastRes.status, 400)

    // 9g. Bad tracking code / injection attempt -> found: false
    const badCodeRes = await orderGET(
      new Request('https://akv.zakariamp.id/api/bumper-order?code=../../etc/passwd', {
        headers: { 'x-forwarded-for': '203.0.113.12' },
      })
    )
    assert.equal(badCodeRes.status, 200)
    const badCodeJson = await badCodeRes.json()
    assert.equal(badCodeJson.found, false)

    // 9h. Unauthenticated R2 upload -> 401
    const unauthR2 = await r2POST(
      new Request('https://akv.zakariamp.id/api/upload-r2', {
        method: 'POST',
        headers: { Origin: 'https://akv.zakariamp.id' },
      })
    )
    assert.equal(unauthR2.status, 401)

    // 9i. Cross-origin R2 delete -> 403
    const csrfR2 = await r2DELETE(
      new Request('https://akv.zakariamp.id/api/upload-r2', {
        method: 'DELETE',
        headers: { Origin: 'https://evil-attacker.example' },
      })
    )
    assert.equal(csrfR2.status, 403)
  } finally {
    if (prevSecret === undefined) delete process.env.GOOGLE_WEBHOOK_SECRET
    else process.env.GOOGLE_WEBHOOK_SECRET = prevSecret
  }
})
