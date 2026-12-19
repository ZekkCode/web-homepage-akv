import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import TurnstileWidget, { isTurnstileClientEnabled } from './TurnstileWidget.jsx'

const ADMIN_ROUTE = import.meta.env.VITE_ADMIN_ROUTE || '/admin-akv'

/**
 * Cloudflare Turnstile Entry Gate (cookie HttpOnly 6 jam).
 * - Prerendered HTML tetap utuh di belakang overlay sehingga Googlebot & SEO tidak terganggu.
 * - Otomatis nonaktif di localhost atau saat VITE_TURNSTILE_SITE_KEY belum diatur.
 * - Skip pada rute /admin* (portal admin punya Turnstile sendiri di halaman login).
 */
export default function TurnstileEntryGate() {
  const location = useLocation()
  const [visible, setVisible] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const enabled = isTurnstileClientEnabled()
  const isAdminPath =
    location.pathname.startsWith(ADMIN_ROUTE) ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/login')

  useEffect(() => {
    if (!enabled || isAdminPath) {
      setVisible(false)
      return undefined
    }
    // Jangan blokir crawler / prerender bot
    if (typeof navigator !== 'undefined' && /googlebot|bingbot|yandex|baiduspider|facebookexternalhit|twitterbot|whatsapp/i.test(navigator.userAgent || '')) {
      return undefined
    }
    let active = true
    fetch('/api/turnstile-verify', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return
        setVisible(Boolean(data.required))
      })
      .catch(() => {
        if (active) setVisible(false)
      })
    return () => {
      active = false
    }
  }, [enabled, isAdminPath])

  if (!visible) return null

  const handleToken = async (token) => {
    if (!token) return
    setVerifying(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/turnstile-verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ token }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Verifikasi gagal. Silakan coba ulang.')
        setResetKey((k) => k + 1)
        return
      }
      setVisible(false)
    } catch {
      setErrorMsg('Koneksi terputus saat verifikasi. Coba lagi sebentar.')
      setResetKey((k) => k + 1)
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="akv-turnstile-gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-akv-navy/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-akv-navy/15 bg-white p-6 text-center shadow-panel sm:p-7">
        <img
          src="/assets/logo-akv-sm.webp"
          alt="AKV - Arah Karya Visual"
          className="mx-auto h-9 w-auto select-none"
          width="120"
          height="71"
        />
        <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.12em] text-akv-blue">
          Proteksi Keamanan AKV
        </p>
        <h2 id="akv-turnstile-gate-title" className="mt-1.5 text-xl font-extrabold text-akv-navy">
          Verifikasi Pengunjung Cepat
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-akv-navy/70">
          Satu verifikasi singkat untuk melindungi situs dari trafik bot otomatis. Berlaku selama 6 jam di perangkat ini.
        </p>

        <div className="mt-5 flex justify-center">
          <TurnstileWidget
            resetKey={resetKey}
            onToken={handleToken}
            onError={() => setErrorMsg('Verifikasi Cloudflare bermasalah. Coba muat ulang.')}
          />
        </div>

        {verifying && (
          <p className="mt-3 text-xs font-bold text-akv-royal">
            Memverifikasi sesi aman...
          </p>
        )}
        {errorMsg && (
          <p role="alert" className="mt-3 rounded-xl bg-akv-pale px-3 py-2 text-xs font-bold text-akv-royal">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  )
}
