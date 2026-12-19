import {
  AUTH_COOKIE_ACCESS,
  AUTH_COOKIE_REFRESH,
  buildCookieHeader,
  checkPayloadSize,
  checkRateLimit,
  checkSameOrigin,
  decodeJwtPayload,
  extractAdminToken,
  fetchWithTimeout,
  getAllowedAdminEmails,
  getOrCreateRequestId,
  getSupabaseServerConfig,
  isMfaEnforced,
  isTurnstileConfigured,
  jsonResponse,
  logStructured,
  recordRequestSlo,
  verifyAdminJwt,
  verifyTurnstileToken,
} from './_lib/shield.js'
import { writeAdminAuditLog } from './_lib/audit.js'

const MAX_AUTH_BODY_BYTES = 8 * 1024

function makeSessionCookies(accessToken, refreshToken) {
  return [
    buildCookieHeader(AUTH_COOKIE_ACCESS, accessToken, { maxAge: 3600, httpOnly: true, sameSite: 'Lax' }),
    buildCookieHeader(AUTH_COOKIE_REFRESH, refreshToken || '', { maxAge: 60 * 60 * 24 * 7, httpOnly: true, sameSite: 'Lax' }),
  ]
}

function clearSessionCookies() {
  return [
    buildCookieHeader(AUTH_COOKIE_ACCESS, '', { maxAge: 0, httpOnly: true, sameSite: 'Lax' }),
    buildCookieHeader(AUTH_COOKIE_REFRESH, '', { maxAge: 0, httpOnly: true, sameSite: 'Lax' }),
  ]
}

/**
 * GET /api/auth
 * Verifikasi ketat status sesi Owner langsung ke Supabase Auth (/auth/v1/user) + status MFA AAL2.
 */
export async function GET(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const auth = await verifyAdminJwt(request, { requireAal2: false })
  if (!auth.ok) {
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse(
      {
        ok: true,
        authenticated: false,
        mfaRequired: isMfaEnforced(),
        turnstileConfigured: isTurnstileConfigured(),
      },
      200,
      { 'X-Request-Id': requestId }
    )
  }

  recordRequestSlo(200, Date.now() - started)
  return jsonResponse(
    {
      ok: true,
      authenticated: true,
      email: auth.email,
      role: auth.role,
      aal: auth.aal,
      mfaRequired: isMfaEnforced(),
      mfaEnrolled: auth.mfaEnrolled,
      totpFactorId: auth.totpFactorId,
      needsMfaStep: isMfaEnforced() && auth.aal !== 'aal2',
      turnstileConfigured: isTurnstileConfigured(),
    },
    200,
    { 'X-Request-Id': requestId }
  )
}

/**
 * POST /api/auth
 * Mendukung action: login | mfa-enroll | mfa-verify | logout
 */
export async function POST(request) {
  const started = Date.now()
  const requestId = getOrCreateRequestId(request)

  const originCheck = checkSameOrigin(request)
  if (!originCheck.ok) {
    recordRequestSlo(originCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: originCheck.error }, originCheck.status, { 'X-Request-Id': requestId })
  }

  const sizeCheck = checkPayloadSize(request, MAX_AUTH_BODY_BYTES)
  if (!sizeCheck.ok) {
    recordRequestSlo(sizeCheck.status, Date.now() - started)
    return jsonResponse({ ok: false, error: sizeCheck.error }, sizeCheck.status, { 'X-Request-Id': requestId })
  }

  const url = new URL(request.url)
  const body = await request.json().catch(() => ({}))
  const action = String(url.searchParams.get('action') || body?.action || 'login').trim().toLowerCase()
  const supabase = getSupabaseServerConfig()

  // 1) LOGOUT
  if (action === 'logout') {
    const token = extractAdminToken(request)
    if (token && supabase.configured) {
      await fetchWithTimeout(
        `${supabase.url}/auth/v1/logout`,
        {
          method: 'POST',
          headers: { apikey: supabase.key, Authorization: `Bearer ${token}` },
        },
        3000
      ).catch(() => {})
    }
    recordRequestSlo(200, Date.now() - started)
    return jsonResponse(
      { ok: true },
      200,
      { 'X-Request-Id': requestId, 'Set-Cookie': clearSessionCookies() }
    )
  }

  if (!supabase.configured) {
    recordRequestSlo(503, Date.now() - started)
    return jsonResponse({ ok: false, error: 'Konfigurasi Supabase Auth belum aktif.' }, 503, { 'X-Request-Id': requestId })
  }

  // 2) LOGIN (Rate limit ketat 6 percobaan / 5 menit per IP + Cloudflare Turnstile)
  if (action === 'login') {
    const rl = await checkRateLimit(request, {
      bucket: 'admin-login-attempt',
      limit: 6,
      windowSec: 300,
    })
    if (!rl.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse(
        {
          ok: false,
          error: `Terlalu banyak percobaan login. Tunggu ${rl.retryAfterSec} detik sebelum mencoba lagi.`,
        },
        429,
        { 'X-Request-Id': requestId, ...rl.headers }
      )
    }

    const turnstile = await verifyTurnstileToken(request, body?.turnstileToken)
    if (!turnstile.ok) {
      recordRequestSlo(turnstile.status || 403, Date.now() - started)
      return jsonResponse({ ok: false, error: turnstile.error }, turnstile.status || 403, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }

    const email = String(body?.email || '').trim().toLowerCase()
    const password = String(body?.password || '')
    if (!email || !password) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Email dan password wajib diisi.' }, 400, {
        'X-Request-Id': requestId,
        ...rl.headers,
      })
    }

    try {
      const signInRes = await fetchWithTimeout(
        `${supabase.url}/auth/v1/token?grant_type=password`,
        {
          method: 'POST',
          headers: {
            apikey: supabase.key,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        },
        6000,
        request.signal
      )

      const signInData = await signInRes.json().catch(() => null)
      if (!signInRes.ok || !signInData?.access_token) {
        logStructured('warn', 'admin_login_failed', { requestId, email })
        recordRequestSlo(401, Date.now() - started)
        return jsonResponse(
          { ok: false, error: signInData?.error_description || signInData?.msg || 'Email atau password salah.' },
          401,
          { 'X-Request-Id': requestId, ...rl.headers }
        )
      }

      const user = signInData.user || {}
      const userEmail = String(user.email || email).trim().toLowerCase()
      const allowed = getAllowedAdminEmails()
      const metaRole = String(user?.app_metadata?.role || '').toLowerCase()
      if (!allowed.includes(userEmail) && metaRole !== 'owner') {
        recordRequestSlo(403, Date.now() - started)
        return jsonResponse(
          { ok: false, error: 'Akun ini tidak terdaftar sebagai Owner AKV.' },
          403,
          { 'X-Request-Id': requestId, ...rl.headers }
        )
      }

      const payload = decodeJwtPayload(signInData.access_token)
      const aal = String(payload?.aal || 'aal1').toLowerCase()
      const factors = Array.isArray(user?.factors) ? user.factors : []
      const verifiedTotp = factors.filter(
        (f) => String(f?.factor_type || '').toLowerCase() === 'totp' && String(f?.status || '').toLowerCase() === 'verified'
      )

      const mfaRequired = isMfaEnforced()
      const mfaEnrolled = verifiedTotp.length > 0
      const needsMfaStep = mfaRequired && aal !== 'aal2'

      await writeAdminAuditLog(
        request,
        { email: userEmail, token: signInData.access_token },
        { action: 'admin_login_password', target: userEmail, meta: { aal, mfaEnrolled, needsMfaStep } }
      )

      recordRequestSlo(200, Date.now() - started)
      return jsonResponse(
        {
          ok: true,
          email: userEmail,
          role: 'owner',
          aal,
          mfaRequired,
          mfaEnrolled,
          totpFactorId: verifiedTotp[0]?.id || null,
          needsMfaStep,
          access_token: signInData.access_token,
          refresh_token: signInData.refresh_token || '',
        },
        200,
        {
          'X-Request-Id': requestId,
          'Set-Cookie': makeSessionCookies(signInData.access_token, signInData.refresh_token),
          ...rl.headers,
        }
      )
    } catch (err) {
      logStructured('error', 'admin_login_error', { requestId, error: err?.message || String(err) })
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Layanan autentikasi sedang sibuk. Coba lagi.' }, 503, {
        'X-Request-Id': requestId,
      })
    }
  }

  // 3) MFA ENROLL (Setup QR Authenticator pertama kali)
  if (action === 'mfa-enroll') {
    const auth = await verifyAdminJwt(request, { requireAal2: false })
    if (!auth.ok) {
      recordRequestSlo(auth.status, Date.now() - started)
      return jsonResponse({ ok: false, error: auth.error }, auth.status, { 'X-Request-Id': requestId })
    }

    try {
      const enrollRes = await fetchWithTimeout(
        `${supabase.url}/auth/v1/factors`,
        {
          method: 'POST',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${auth.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            factor_type: 'totp',
            friendly_name: `AKV Owner (${new Date().toISOString().slice(0, 10)})`,
          }),
        },
        6000,
        request.signal
      )
      const data = await enrollRes.json().catch(() => null)
      if (!enrollRes.ok || !data?.id) {
        recordRequestSlo(400, Date.now() - started)
        return jsonResponse(
          { ok: false, error: data?.msg || data?.message || 'Gagal memulai pendaftaran 2FA TOTP.' },
          400,
          { 'X-Request-Id': requestId }
        )
      }

      recordRequestSlo(200, Date.now() - started)
      return jsonResponse(
        {
          ok: true,
          factorId: data.id,
          qrCode: data?.totp?.qr_code || '',
          secret: data?.totp?.secret || '',
          uri: data?.totp?.uri || '',
        },
        200,
        { 'X-Request-Id': requestId }
      )
    } catch (err) {
      logStructured('error', 'mfa_enroll_error', { requestId, error: err?.message || String(err) })
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Gagal menghubungi Supabase MFA.' }, 503, { 'X-Request-Id': requestId })
    }
  }

  // 4) MFA VERIFY (Verifikasi 6-digit TOTP -> upgrade JWT ke AAL2)
  if (action === 'mfa-verify') {
    const rl = await checkRateLimit(request, {
      bucket: 'admin-mfa-verify',
      limit: 8,
      windowSec: 300,
    })
    if (!rl.allowed) {
      recordRequestSlo(429, Date.now() - started)
      return jsonResponse(
        { ok: false, error: 'Terlalu banyak percobaan kode 2FA. Tunggu beberapa menit.' },
        429,
        { 'X-Request-Id': requestId, ...rl.headers }
      )
    }

    const auth = await verifyAdminJwt(request, { requireAal2: false })
    if (!auth.ok) {
      recordRequestSlo(auth.status, Date.now() - started)
      return jsonResponse({ ok: false, error: auth.error }, auth.status, { 'X-Request-Id': requestId })
    }

    const factorId = String(body?.factorId || auth.totpFactorId || '').trim()
    const code = String(body?.code || '').replace(/\D/g, '').slice(0, 6)
    if (!factorId || code.length !== 6) {
      recordRequestSlo(400, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Masukkan 6 digit kode dari aplikasi Authenticator.' }, 400, {
        'X-Request-Id': requestId,
      })
    }

    try {
      const chalRes = await fetchWithTimeout(
        `${supabase.url}/auth/v1/factors/${encodeURIComponent(factorId)}/challenge`,
        {
          method: 'POST',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${auth.token}`,
            'Content-Type': 'application/json',
          },
          body: '{}',
        },
        5000,
        request.signal
      )
      const chalData = await chalRes.json().catch(() => null)
      if (!chalRes.ok || !chalData?.id) {
        recordRequestSlo(400, Date.now() - started)
        return jsonResponse(
          { ok: false, error: chalData?.msg || chalData?.message || 'Gagal membuat challenge 2FA.' },
          400,
          { 'X-Request-Id': requestId }
        )
      }

      const verifyRes = await fetchWithTimeout(
        `${supabase.url}/auth/v1/factors/${encodeURIComponent(factorId)}/verify`,
        {
          method: 'POST',
          headers: {
            apikey: supabase.key,
            Authorization: `Bearer ${auth.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ challenge_id: chalData.id, code }),
        },
        5000,
        request.signal
      )
      const verifyData = await verifyRes.json().catch(() => null)
      if (!verifyRes.ok || !verifyData?.access_token) {
        recordRequestSlo(401, Date.now() - started)
        return jsonResponse(
          { ok: false, error: verifyData?.msg || verifyData?.message || 'Kode 6 digit Authenticator tidak cocok.' },
          401,
          { 'X-Request-Id': requestId, ...rl.headers }
        )
      }

      await writeAdminAuditLog(
        request,
        { email: auth.email, token: verifyData.access_token },
        { action: 'admin_mfa_verified', target: auth.email, meta: { aal: 'aal2' } }
      )

      recordRequestSlo(200, Date.now() - started)
      return jsonResponse(
        {
          ok: true,
          aal: 'aal2',
          access_token: verifyData.access_token,
          refresh_token: verifyData.refresh_token || '',
        },
        200,
        {
          'X-Request-Id': requestId,
          'Set-Cookie': makeSessionCookies(verifyData.access_token, verifyData.refresh_token),
          ...rl.headers,
        }
      )
    } catch (err) {
      logStructured('error', 'mfa_verify_error', { requestId, error: err?.message || String(err) })
      recordRequestSlo(503, Date.now() - started)
      return jsonResponse({ ok: false, error: 'Gagal memverifikasi kode 2FA.' }, 503, { 'X-Request-Id': requestId })
    }
  }

  recordRequestSlo(400, Date.now() - started)
  return jsonResponse({ ok: false, error: 'Action auth tidak dikenal.' }, 400, { 'X-Request-Id': requestId })
}
