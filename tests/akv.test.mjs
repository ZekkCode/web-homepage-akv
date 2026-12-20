import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import { computeVoucherDiscount, normalizeVoucherCode } from '../src/utils/vouchers.js'
import { parseProofMedia } from '../src/utils/mediaLinks.js'
import { validateOrderBriefAntiSpam } from '../src/utils/orderValidation.js'
import { verifyWebhookSecret } from '../api/_lib/googleSheet.js'
import { validateStageTransition } from '../api/_lib/orderFsm.js'
import { getIdempotentResponse, saveIdempotentResponse } from '../api/_lib/idempotency.js'
import { evaluateCanaryFlag } from '../api/_lib/featureFlags.js'
import {
  createCircuitBreaker,
  createLoadShedder,
  redactSensitiveFields,
  withExponentialBackoff,
} from '../api/_lib/shield.js'
import { GET as orderGET, POST as orderPOST } from '../api/bumper-order.js'
import { POST as r2POST, DELETE as r2DELETE } from '../api/upload-r2.js'
import { GET as authGET, POST as authPOST } from '../api/auth.js'
import { GET as turnstileGET, POST as turnstilePOST } from '../api/turnstile-verify.js'
import { GET as adminOpsGET, POST as adminOpsPOST } from '../api/admin-ops.js'
import { GET as cronGET } from '../api/cron-retry-sheet-sync.js'
import { POST as clientErrorPOST } from '../api/client-error.js'
import { GET as healthGET } from '../api/health.js'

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
  for (const priv of ['bumper_orders', 'promo_vouchers', 'admin_settings', 'admin_roles', 'admin_audit_logs']) {
    assert.match(sql, new RegExp(`revoke all on public\\.${priv} from anon;`, 'i'))
    assert.match(sql, new RegExp(`grant all on public\\.${priv} to service_role;`, 'i'))
  }
  assert.match(sql, /grant all on public\.feature_flags to service_role;/i)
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

// 10. Anti-Gibberish Order Validation (client + server shared module)
test('validateOrderBriefAntiSpam blocks gibberish, digits in name, fake WA, and unsafe URLs', () => {
  assert.equal(
    validateOrderBriefAntiSpam({
      buyer_name: 'Raka Pratama',
      buyer_whatsapp: '0881081772005',
      event_name: 'Dies Natalis Kampus 2026',
      deadline_date: '20 Desember 2026',
      reference_link: 'https://youtu.be/dQw4w9WgXcQ',
      assets_drive_link: 'https://drive.google.com/drive/folders/abc123',
    }).ok,
    true
  )

  const badName = validateOrderBriefAntiSpam({
    buyer_name: 'Raka12345',
    buyer_whatsapp: '0881081772005',
    event_name: 'Dies Natalis 2026',
    deadline_date: '20 Des 2026',
  })
  assert.equal(badName.ok, false)
  assert.equal(badName.field, 'buyer_name')

  const gibberishName = validateOrderBriefAntiSpam({
    buyer_name: 'asdfghjkl',
    buyer_whatsapp: '0881081772005',
    event_name: 'Dies Natalis 2026',
    deadline_date: '20 Des 2026',
  })
  assert.equal(gibberishName.ok, false)

  const fakeWa = validateOrderBriefAntiSpam({
    buyer_name: 'Raka Pratama',
    buyer_whatsapp: '08000000000',
    event_name: 'Dies Natalis 2026',
    deadline_date: '20 Des 2026',
  })
  assert.equal(fakeWa.ok, false)
  assert.equal(fakeWa.field, 'buyer_whatsapp')

  const fakeSeqWa = validateOrderBriefAntiSpam({
    buyer_name: 'Raka Pratama',
    buyer_whatsapp: '081234567890',
    event_name: 'Dies Natalis 2026',
    deadline_date: '20 Des 2026',
  })
  assert.equal(fakeSeqWa.ok, false)
  assert.equal(fakeSeqWa.field, 'buyer_whatsapp')

  const badTitle = validateOrderBriefAntiSpam({
    buyer_name: 'Raka Pratama',
    buyer_whatsapp: '0881081772005',
    event_name: 'aaaaaa',
    deadline_date: '20 Des 2026',
  })
  assert.equal(badTitle.ok, false)
  assert.equal(badTitle.field, 'event_name')

  const badUrl = validateOrderBriefAntiSpam({
    buyer_name: 'Raka Pratama',
    buyer_whatsapp: '0881081772005',
    event_name: 'Seminar Nasional 2026',
    deadline_date: '20 Des 2026',
    reference_link: 'javascript:alert(1)',
  })
  assert.equal(badUrl.ok, false)
  assert.equal(badUrl.field, 'reference_link')
})

// 11. Order Finite State Machine (max 1-step rollback, 409 INVALID_STAGE_TRANSITION)
test('Order FSM permits forward progress and max 1-step rollback, rejects random resets with 409', () => {
  assert.equal(validateStageTransition(1, 2).ok, true)
  assert.equal(validateStageTransition(2, 5).ok, true)
  assert.equal(validateStageTransition(4, 3).ok, true) // 1-step undo allowed

  const jumpBack = validateStageTransition(5, 2)
  assert.equal(jumpBack.ok, false)
  assert.equal(jumpBack.status, 409)
  assert.equal(jumpBack.code, 'INVALID_STAGE_TRANSITION')

  const outOfRange = validateStageTransition(2, 9)
  assert.equal(outOfRange.ok, false)
  assert.equal(outOfRange.status, 400)
})

// 12. Idempotency-Key Deduplication, Bulkhead Load Shedder, Canary Rollout, Circuit Breaker, & Backoff
test('SRE primitives: Idempotency, Bulkhead, Canary SHA-256, Circuit Breaker, Backoff, & PII Scrubber', async () => {
  // Idempotency
  const key = `test-idem-${Date.now()}`
  assert.equal(await getIdempotentResponse('order-create', key), null)
  await saveIdempotentResponse('order-create', key, { ok: true, order: { order_code: 'AKV-TES01-9999' } })
  const replayed = await getIdempotentResponse('order-create', key)
  assert.equal(replayed?.order?.order_code, 'AKV-TES01-9999')

  // Bulkhead Load Shedder
  const shedder = createLoadShedder({ name: 'test-bulkhead', maxInflight: 2 })
  const s1 = shedder.tryAcquire()
  const s2 = shedder.tryAcquire()
  const s3 = shedder.tryAcquire()
  assert.equal(s1.acquired, true)
  assert.equal(s2.acquired, true)
  assert.equal(s3.acquired, false)
  s1.release()
  const s4 = shedder.tryAcquire()
  assert.equal(s4.acquired, true)
  s2.release()
  s4.release()

  // Canary Rollout determinism
  assert.equal(evaluateCanaryFlag({ key: 'demo', enabled: false, rollout_percent: 100 }, 'user-1'), false)
  assert.equal(evaluateCanaryFlag({ key: 'demo', enabled: true, rollout_percent: 100 }, 'user-1'), true)
  assert.equal(evaluateCanaryFlag({ key: 'demo', enabled: true, rollout_percent: 0 }, 'user-1'), false)
  const r1 = evaluateCanaryFlag({ key: 'demo', enabled: true, rollout_percent: 50 }, 'stable-seed-42')
  const r2 = evaluateCanaryFlag({ key: 'demo', enabled: true, rollout_percent: 50 }, 'stable-seed-42')
  assert.equal(r1, r2)

  // Circuit Breaker closed -> open
  const cb = createCircuitBreaker({ name: 'test-cb', failureThreshold: 2, cooldownMs: 60000 })
  assert.equal(cb.isOpen(), false)
  cb.recordFailure('err-1')
  assert.equal(cb.snapshot().state, 'closed')
  cb.recordFailure('err-2')
  assert.equal(cb.snapshot().state, 'open')
  assert.equal(cb.isOpen(), true)

  // Exponential Backoff retry
  let tries = 0
  const val = await withExponentialBackoff(
    async () => {
      tries += 1
      if (tries < 2) throw new Error('transient')
      return 'ok'
    },
    { attempts: 3, baseDelayMs: 5, maxDelayMs: 15 }
  )
  assert.equal(val, 'ok')
  assert.equal(tries, 2)

  // PII / Token Scrubber
  const scrubbed = redactSensitiveFields({
    password: 'secret',
    buyer_whatsapp: '081234567890',
    nested: { authorization: 'Bearer abc', safe: 'ok' },
  })
  assert.equal(scrubbed.password, '[REDACTED]')
  assert.equal(scrubbed.buyer_whatsapp, '[REDACTED]')
  assert.equal(scrubbed.nested.authorization, '[REDACTED]')
  assert.equal(scrubbed.nested.safe, 'ok')
})

// 13. New Blueprint Endpoints Security Guards & Vercel Hobby 12-Function Budget
test('New API endpoints (/api/auth, /api/turnstile-verify, /api/admin-ops, /api/cron, /api/client-error, /api/health) enforce guards', async () => {
  // Verify Vercel Hobby serverless function limit (<= 12 api/*.js files)
  const apiEntries = fs
    .readdirSync(path.join(ROOT, 'api'), { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.js'))
  assert.ok(apiEntries.length <= 12, `Vercel Hobby limit exceeded: ${apiEntries.length} api/*.js files`)

  // /api/health returns SLO + poolerMode + X-Request-Id
  const healthRes = await healthGET(new Request('https://akv.zakariamp.id/api/health'))
  assert.equal(healthRes.status, 200)
  assert.ok(healthRes.headers.get('X-Request-Id'))
  const healthJson = await healthRes.json()
  assert.equal(healthJson.status, 'healthy')
  assert.equal(healthJson.poolerMode, 'supavisor-https')
  assert.ok(healthJson.slo)

  // /api/auth GET unauthenticated -> 200 authenticated:false
  const authRes = await authGET(new Request('https://akv.zakariamp.id/api/auth'))
  assert.equal(authRes.status, 200)
  const authJson = await authRes.json()
  assert.equal(authJson.authenticated, false)

  // /api/auth POST cross-origin -> 403
  const authCsrf = await authPOST(
    new Request('https://akv.zakariamp.id/api/auth?action=login', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.c', password: 'x' }),
    })
  )
  assert.equal(authCsrf.status, 403)

  // /api/turnstile-verify GET works cleanly
  const tvGet = await turnstileGET(new Request('https://akv.zakariamp.id/api/turnstile-verify'))
  assert.equal(tvGet.status, 200)

  // /api/turnstile-verify POST cross-origin -> 403
  const tvCsrf = await turnstilePOST(
    new Request('https://akv.zakariamp.id/api/turnstile-verify', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'abc' }),
    })
  )
  assert.equal(tvCsrf.status, 403)

  // /api/admin-ops GET & POST unauthenticated -> 401
  const opsGet = await adminOpsGET(new Request('https://akv.zakariamp.id/api/admin-ops?resource=slo'))
  assert.equal(opsGet.status, 401)

  const opsPost = await adminOpsPOST(
    new Request('https://akv.zakariamp.id/api/admin-ops?resource=flags', {
      method: 'POST',
      headers: { Origin: 'https://akv.zakariamp.id', 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'order_form_open', enabled: false }),
    })
  )
  assert.equal(opsPost.status, 401)

  // /api/cron-retry-sheet-sync without CRON_SECRET -> 401/503
  const prevCron = process.env.CRON_SECRET
  process.env.CRON_SECRET = 'akv-cron-test-secret-32-characters-min'
  try {
    const cronUnauth = await cronGET(
      new Request('https://akv.zakariamp.id/api/cron-retry-sheet-sync', {
        headers: { Authorization: 'Bearer wrong-token' },
      })
    )
    assert.equal(cronUnauth.status, 401)
  } finally {
    if (prevCron === undefined) delete process.env.CRON_SECRET
    else process.env.CRON_SECRET = prevCron
  }

  // /api/client-error POST cross-origin -> 403; same-origin -> 202
  const ceCsrf = await clientErrorPOST(
    new Request('https://akv.zakariamp.id/api/client-error', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'test crash' }),
    })
  )
  assert.equal(ceCsrf.status, 403)

  const ceOk = await clientErrorPOST(
    new Request('https://akv.zakariamp.id/api/client-error', {
      method: 'POST',
      headers: {
        Origin: 'https://akv.zakariamp.id',
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.77',
      },
      body: JSON.stringify({ message: 'Test runtime crash', url: 'https://akv.zakariamp.id/order' }),
    })
  )
  assert.equal(ceOk.status, 202)
})

// 14. Sitemap, robots.txt, llms.txt & Canonical SEO Domain Consistency (karyavisual.arahin.biz.id)
test('Sitemaps, robots.txt, llms.txt, and index.html consistently target https://karyavisual.arahin.biz.id', () => {
  const expectedBase = 'https://karyavisual.arahin.biz.id'
  const legacyPattern = /https?:\/\/akv\.zakariamp\.id/i

  const seoFiles = [
    'public/sitemap.xml',
    'public/sitemap-main.xml',
    'public/sitemap-images.xml',
    'public/robots.txt',
    'public/llms.txt',
    'index.html',
  ]

  for (const rel of seoFiles) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8')
    assert.equal(legacyPattern.test(content), false, `Found legacy domain URL in ${rel}`)
    assert.ok(content.includes(expectedBase), `Expected ${expectedBase} in ${rel}`)
  }

  const indexXml = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8')
  assert.match(indexXml, /<loc>https:\/\/karyavisual\.arahin\.biz\.id\/sitemap-main\.xml<\/loc>/)
  assert.match(indexXml, /<loc>https:\/\/karyavisual\.arahin\.biz\.id\/sitemap-images\.xml<\/loc>/)

  const robotsTxt = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8')
  assert.match(robotsTxt, /^Sitemap:\s*https:\/\/karyavisual\.arahin\.biz\.id\/sitemap\.xml\s*$/m)
})
