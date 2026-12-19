import { useEffect, useRef, useState } from 'react'

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const SITE_KEY = String(import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim()

let scriptLoadPromise = null

export function isLoopbackHost() {
  if (typeof window === 'undefined') return true
  const host = String(window.location?.hostname || '').toLowerCase()
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
}

export function isTurnstileClientEnabled() {
  return Boolean(SITE_KEY) && !isLoopbackHost()
}

function loadTurnstileScript() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (window.turnstile?.render) return Promise.resolve(window.turnstile)
  if (scriptLoadPromise) return scriptLoadPromise

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(window.turnstile || null), { once: true })
      existing.addEventListener('error', () => reject(new Error('Turnstile script failed to load')), { once: true })
      if (window.turnstile?.render) resolve(window.turnstile)
      return
    }
    const script = document.createElement('script')
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve(window.turnstile || null)
    script.onerror = () => {
      scriptLoadPromise = null
      reject(new Error('Turnstile script failed to load'))
    }
    document.head.appendChild(script)
  })
  return scriptLoadPromise
}

/**
 * Reusable Cloudflare Turnstile Widget.
 * - Single global script loader (anti-duplicate).
 * - Auto-disabled on localhost / 127.0.0.1 or when VITE_TURNSTILE_SITE_KEY is unset.
 * - Supports `resetKey` increment after form errors.
 */
export default function TurnstileWidget({
  onToken,
  onExpire,
  onError,
  resetKey = 0,
  theme = 'light',
  size = 'normal',
  className = '',
}) {
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)
  const callbacksRef = useRef({ onToken, onExpire, onError })
  callbacksRef.current = { onToken, onExpire, onError }

  const [loadFailed, setLoadFailed] = useState(false)
  const enabled = isTurnstileClientEnabled()

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false

    loadTurnstileScript()
      .then((api) => {
        if (cancelled || !api?.render || !containerRef.current) return
        if (widgetIdRef.current !== null) {
          try {
            api.remove(widgetIdRef.current)
          } catch {
            // Ignore cleanup failure
          }
          widgetIdRef.current = null
        }
        widgetIdRef.current = api.render(containerRef.current, {
          sitekey: SITE_KEY,
          theme,
          size,
          callback: (token) => {
            callbacksRef.current.onToken?.(token || '')
          },
          'expired-callback': () => {
            callbacksRef.current.onToken?.('')
            callbacksRef.current.onExpire?.()
          },
          'error-callback': () => {
            callbacksRef.current.onToken?.('')
            callbacksRef.current.onError?.()
          },
        })
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true)
          callbacksRef.current.onError?.()
        }
      })

    return () => {
      cancelled = true
      if (widgetIdRef.current !== null && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetIdRef.current)
        } catch {
          // Ignore cleanup failure
        }
        widgetIdRef.current = null
      }
    }
  }, [enabled, theme, size])

  useEffect(() => {
    if (!enabled || !resetKey) return
    if (widgetIdRef.current !== null && window.turnstile?.reset) {
      try {
        window.turnstile.reset(widgetIdRef.current)
        callbacksRef.current.onToken?.('')
      } catch {
        // Ignore reset failure
      }
    }
  }, [enabled, resetKey])

  if (!enabled) return null

  return (
    <div className={className}>
      <div ref={containerRef} className="min-h-[65px]" />
      {loadFailed && (
        <p className="mt-1 text-xs font-semibold text-akv-royal">
          Verifikasi keamanan Cloudflare gagal dimuat. Matikan pemblokir skrip lalu muat ulang halaman.
        </p>
      )}
    </div>
  )
}
