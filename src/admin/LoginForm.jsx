import { useEffect, useState } from 'react'
import { enrollMfaTotp, login, logout, verifyMfaTotp } from './auth.js'
import Icon from '../components/ui/Icon.jsx'
import TurnstileWidget, { isTurnstileClientEnabled } from '../components/TurnstileWidget.jsx'

/**
 * Form login Owner AKV 2-tahap:
 * 1. Kredensial (Email + Password + Cloudflare Turnstile + rate limit 6x/5m).
 * 2. Verifikasi 2FA TOTP Authenticator (AAL2) otomatis di production (termasuk setup QR pertama kali).
 */
export default function LoginForm({ onSuccess, initialMfaState = null }) {
  const [email, setEmail] = useState(initialMfaState?.email || '')
  const [password, setPassword] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileResetKey, setTurnstileResetKey] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // State tahap 2 (MFA TOTP AAL2)
  const [step, setStep] = useState(initialMfaState?.needsMfaStep ? 'mfa' : 'credentials')
  const [mfaEnrolled, setMfaEnrolled] = useState(Boolean(initialMfaState?.mfaEnrolled))
  const [factorId, setFactorId] = useState(initialMfaState?.totpFactorId || '')
  const [qrCode, setQrCode] = useState('')
  const [secret, setSecret] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [enrolling, setEnrolling] = useState(false)

  useEffect(() => {
    if (step !== 'mfa' || mfaEnrolled || factorId) return undefined
    let active = true
    setEnrolling(true)
    setError('')
    enrollMfaTotp().then((res) => {
      if (!active) return
      setEnrolling(false)
      if (!res.ok) {
        setError(res.error || 'Gagal menyiapkan QR Authenticator.')
        return
      }
      setFactorId(res.factorId || '')
      setQrCode(res.qrCode || '')
      setSecret(res.secret || '')
    })
    return () => {
      active = false
    }
  }, [step, mfaEnrolled, factorId])

  const submitCredentials = async (e) => {
    e.preventDefault()
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError('Selesaikan verifikasi keamanan Cloudflare terlebih dahulu.')
      return
    }
    setLoading(true)
    setError('')
    const result = await login(email, password, turnstileToken)
    setLoading(false)
    if (!result.ok) {
      setError(result.error || 'Login gagal. Coba lagi.')
      setTurnstileResetKey((k) => k + 1)
      return
    }
    if (result.needsMfaStep) {
      setMfaEnrolled(Boolean(result.mfaEnrolled))
      setFactorId(result.totpFactorId || '')
      setStep('mfa')
      return
    }
    onSuccess?.()
  }

  const submitMfa = async (e) => {
    e.preventDefault()
    const clean = totpCode.replace(/\D/g, '').slice(0, 6)
    if (clean.length !== 6) {
      setError('Masukkan 6 digit kode dari aplikasi Authenticator.')
      return
    }
    setLoading(true)
    setError('')
    const res = await verifyMfaTotp(factorId, clean)
    setLoading(false)
    if (!res.ok) {
      setError(res.error || 'Kode 2FA tidak valid. Coba lagi.')
      return
    }
    onSuccess?.()
  }

  const handleBackToLogin = async () => {
    await logout()
    setStep('credentials')
    setFactorId('')
    setQrCode('')
    setSecret('')
    setTotpCode('')
    setError('')
    setTurnstileResetKey((k) => k + 1)
  }

  if (step === 'mfa') {
    return (
      <form
        onSubmit={submitMfa}
        className="w-full max-w-sm rounded-feature border-2 border-akv-navy/10 bg-white p-6 shadow-card"
      >
        <p className="mb-1 flex items-center gap-2 text-sm font-extrabold text-akv-navy">
          <Icon name="shield" size={18} className="text-akv-blue" />
          Verifikasi 2FA Owner (AAL2)
        </p>
        <p className="mb-4 text-xs leading-relaxed text-akv-navy/60">
          {mfaEnrolled
            ? 'Masukkan 6 digit kode dari Google Authenticator / Authy untuk membuka dashboard.'
            : 'Scan QR di bawah menggunakan Google Authenticator / Authy, lalu masukkan 6 digit kodenya untuk mengaktifkan 2FA.'}
        </p>

        {!mfaEnrolled && (
          <div className="mb-4 rounded-xl border border-akv-navy/10 bg-akv-pale p-3.5 text-center">
            {enrolling ? (
              <p className="py-6 text-xs font-bold text-akv-navy/60">Menyiapkan QR Authenticator...</p>
            ) : qrCode ? (
              <>
                <img
                  src={qrCode}
                  alt="QR Code 2FA TOTP Owner AKV"
                  className="mx-auto h-44 w-44 rounded-lg bg-white p-2"
                />
                {secret && (
                  <p className="mt-2 break-all font-mono text-[11px] font-bold text-akv-royal">
                    Kode Manual: {secret}
                  </p>
                )}
              </>
            ) : (
              <p className="py-4 text-xs font-semibold text-akv-royal">
                QR belum tersedia. Pastikan MFA TOTP aktif di Supabase Auth.
              </p>
            )}
          </div>
        )}

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-akv-navy/75">Kode 6 Digit Authenticator</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full rounded-xl border-2 border-akv-navy/15 bg-akv-pale px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.3em] text-akv-navy outline-none transition-colors placeholder:text-akv-navy/30 focus:border-akv-blue"
          />
        </label>

        {error && (
          <p role="alert" className="mt-2.5 text-xs font-bold text-akv-blue">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || enrolling || totpCode.length !== 6}
          className="btn-primary mt-4 w-full !py-2.5 !text-sm disabled:opacity-60"
        >
          {loading ? 'Memverifikasi...' : 'Verifikasi 2FA & Masuk'}
        </button>

        <button
          type="button"
          onClick={handleBackToLogin}
          className="mt-3 w-full text-center text-xs font-bold text-akv-navy/55 hover:text-akv-navy hover:underline"
        >
          Ganti akun / kembali ke login
        </button>
      </form>
    )
  }

  return (
    <form
      onSubmit={submitCredentials}
      className="w-full max-w-sm rounded-feature border-2 border-akv-navy/10 bg-white p-6 shadow-card"
    >
      <p className="mb-1 flex items-center gap-2 text-sm font-extrabold text-akv-navy">
        <Icon name="badge" size={18} className="text-akv-blue" />
        Login Owner AKV
      </p>
      <p className="mb-4 text-xs text-akv-navy/55">
        Portal pengelola terlindungi rate limit, Cloudflare Turnstile, dan 2FA Authenticator (AAL2).
      </p>
      <label className="block">
        <span className="sr-only">Email admin</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="username"
          required
          className="w-full rounded-xl border-2 border-akv-navy/15 bg-akv-pale px-4 py-2.5 text-sm font-semibold text-akv-navy outline-none transition-colors placeholder:text-akv-navy/35 focus:border-akv-blue"
        />
      </label>
      <label className="mt-3 block">
        <span className="sr-only">Password admin</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete="current-password"
          required
          className="w-full rounded-xl border-2 border-akv-navy/15 bg-akv-pale px-4 py-2.5 text-sm font-semibold text-akv-navy outline-none transition-colors placeholder:text-akv-navy/35 focus:border-akv-blue"
        />
      </label>

      {isTurnstileClientEnabled() && (
        <div className="mt-3">
          <TurnstileWidget
            resetKey={turnstileResetKey}
            onToken={setTurnstileToken}
            onExpire={() => setTurnstileToken('')}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2.5 text-xs font-bold text-akv-blue">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="btn-primary mt-4 w-full !py-2.5 !text-sm disabled:opacity-60"
      >
        {loading ? 'Memproses...' : 'Masuk Dashboard'}
      </button>
    </form>
  )
}
