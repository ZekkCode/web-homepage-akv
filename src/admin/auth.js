/**
 * Autentikasi Owner AKV:
 * - Server-side /api/auth (rate limit 6x/5 menit + Turnstile + cookie HttpOnly + MFA TOTP AAL2).
 * - Sinkron otomatis dengan Supabase JS client agar panel Admin tetap berjalan mulus.
 * - Fallback aman ke Supabase langsung hanya saat endpoint /api/auth tidak ada (vite preview lokal).
 */
import { supabase } from '../utils/supabase.js'

async function getBearerHeader() {
  try {
    const { data } = await supabase.auth.getSession()
    const token = data?.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

/**
 * Cek sesi Owner + status MFA (AAL2) secara ketat ke /api/auth.
 */
export async function getAdminSession() {
  if (typeof window !== 'undefined') {
    try {
      const authHeader = await getBearerHeader()
      const res = await fetch('/api/auth', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json', ...authHeader },
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.ok) {
          return {
            authenticated: Boolean(data.authenticated),
            email: data.email || '',
            role: data.role || 'owner',
            aal: data.aal || 'aal1',
            mfaRequired: Boolean(data.mfaRequired),
            mfaEnrolled: Boolean(data.mfaEnrolled),
            totpFactorId: data.totpFactorId || null,
            needsMfaStep: Boolean(data.needsMfaStep),
          }
        }
      }
      if (res.status !== 404) {
        return { authenticated: false, needsMfaStep: false }
      }
    } catch {
      // Lanjut fallback preview lokal
    }
  }

  const { data } = await supabase.auth.getUser()
  return {
    authenticated: Boolean(data?.user),
    email: data?.user?.email || '',
    role: 'owner',
    aal: 'aal1',
    mfaRequired: false,
    mfaEnrolled: false,
    totpFactorId: null,
    needsMfaStep: false,
  }
}

/** @returns {Promise<boolean>} */
export async function isAuthed() {
  const session = await getAdminSession()
  return Boolean(session.authenticated && !session.needsMfaStep)
}

/**
 * Login tahap 1 (email + password + Turnstile) lewat /api/auth?action=login.
 */
export async function login(email, password, turnstileToken = '') {
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/auth?action=login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email, password, turnstileToken }),
      })
      if (res.status !== 404) {
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.ok) {
          return { ok: false, error: data?.error || `Login gagal (HTTP ${res.status}).` }
        }
        if (data.access_token && data.refresh_token) {
          await supabase.auth
            .setSession({ access_token: data.access_token, refresh_token: data.refresh_token })
            .catch(() => {})
        }
        return {
          ok: true,
          email: data.email || email,
          aal: data.aal || 'aal1',
          mfaRequired: Boolean(data.mfaRequired),
          mfaEnrolled: Boolean(data.mfaEnrolled),
          totpFactorId: data.totpFactorId || null,
          needsMfaStep: Boolean(data.needsMfaStep),
        }
      }
    } catch {
      // Fallback ke Supabase langsung hanya saat API lokal tidak tersedia
    }
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { ok: false, error: error.message }
  return { ok: true, needsMfaStep: false }
}

/** Mulai pendaftaran Authenticator (QR TOTP) saat login pertama Owner. */
export async function enrollMfaTotp() {
  const authHeader = await getBearerHeader()
  const res = await fetch('/api/auth?action=mfa-enroll', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...authHeader,
    },
    body: '{}',
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok) {
    return { ok: false, error: data?.error || 'Gagal memulai setup 2FA Authenticator.' }
  }
  return {
    ok: true,
    factorId: data.factorId,
    qrCode: data.qrCode || '',
    secret: data.secret || '',
    uri: data.uri || '',
  }
}

/** Verifikasi 6-digit TOTP untuk upgrade sesi ke AAL2. */
export async function verifyMfaTotp(factorId, code) {
  const authHeader = await getBearerHeader()
  const res = await fetch('/api/auth?action=mfa-verify', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...authHeader,
    },
    body: JSON.stringify({ factorId, code }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok) {
    return { ok: false, error: data?.error || 'Kode 6 digit Authenticator salah.' }
  }
  if (data.access_token && data.refresh_token) {
    await supabase.auth
      .setSession({ access_token: data.access_token, refresh_token: data.refresh_token })
      .catch(() => {})
  }
  return { ok: true, aal: data.aal || 'aal2' }
}

export async function logout() {
  try {
    const authHeader = await getBearerHeader()
    await fetch('/api/auth?action=logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...authHeader },
      body: '{}',
    })
  } catch {
    // Non-fatal
  }
  await supabase.auth.signOut().catch(() => {})
}
