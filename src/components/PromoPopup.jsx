import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from './ui/Icon.jsx'
import { hydratePromoPopups } from '../data/store.js'

const LAST_SHOWN_KEY = 'akv:promo-popup:last-shown'
const ROTATION_INDEX_KEY = 'akv:promo-popup:rotation-index'

function isExternalHref(href) {
  const lower = String(href || '').trim().toLowerCase()
  return (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:')
  )
}

function readStoredNumber(key) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  } catch {
    return null
  }
}

function writeStoredNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value))
  } catch {
    // Abaikan error quota / mode privat browser
  }
}

export default function PromoPopup({
  promo = null,
  promos,
  locale = 'id',
  suppressed = false,
  forceOpen = false,
  firstVisitDelayMs = 8000,
  onClosePreview,
}) {
  const activePromos = useMemo(() => {
    if (forceOpen) {
      if (promo) return [promo]
      return promos ?? []
    }
    const list = promos ?? (promo ? [promo] : [])
    return list.filter((item) => item && item.published !== false && item.image_url)
  }, [forceOpen, promo, promos])

  const [open, setOpen] = useState(false)
  const [dueSlot, setDueSlot] = useState(null)
  const [shownSlot, setShownSlot] = useState(0)
  const [shownPromo, setShownPromo] = useState(null)
  const [cycleSeed, setCycleSeed] = useState(0)
  const [closeReady, setCloseReady] = useState(false)
  const dialogRef = useRef(null)

  const currentPromo = forceOpen ? (promo ?? activePromos[0] ?? null) : shownPromo
  const visible = forceOpen ? Boolean(currentPromo) : open && Boolean(currentPromo)
  const canClose = forceOpen || closeReady
  const isEn = locale === 'en'

  const dismiss = useCallback(() => {
    if (forceOpen) {
      onClosePreview?.()
      return
    }
    writeStoredNumber(LAST_SHOWN_KEY, Date.now())
    setOpen(false)
    setDueSlot(null)
    setCloseReady(false)
    setCycleSeed((n) => n + 1)
  }, [forceOpen, onClosePreview])

  // 1) Jadwalkan popup berikutnya:
  //    - ?preview_promo=1 atau 2 langsung tampil untuk pengecekan cepat
  //    - Kunjungan pertama menunggu firstVisitDelayMs (default 8 detik setelah tidak suppressed)
  //    - Kunjungan berikutnya mengikuti interval_minutes (default 5 menit)
  useEffect(() => {
    if (forceOpen || open || activePromos.length === 0) return

    const params = new URLSearchParams(window.location.search)
    const previewParam = params.get('preview_promo')
    if (previewParam && cycleSeed === 0) {
      const requested = Number(previewParam)
      const slot =
        Number.isFinite(requested) && requested >= 1
          ? (Math.floor(requested) - 1) % activePromos.length
          : 0
      const immediate = window.setTimeout(() => {
        setDueSlot(slot)
      }, 250)
      return () => window.clearTimeout(immediate)
    }

    const storedIndex = readStoredNumber(ROTATION_INDEX_KEY) ?? 0
    const nextSlot = storedIndex % activePromos.length
    const nextPromo = activePromos[nextSlot]
    const intervalMs = Math.max(1, Number(nextPromo.interval_minutes) || 5) * 60_000
    const now = Date.now()
    const lastShown = readStoredNumber(LAST_SHOWN_KEY)

    let waitMs
    if (lastShown === null || lastShown === 0) {
      if (suppressed) return
      waitMs = Math.max(500, firstVisitDelayMs)
    } else {
      const elapsed = now - lastShown
      waitMs = elapsed >= intervalMs ? 1200 : intervalMs - elapsed
    }

    const timer = window.setTimeout(() => {
      hydratePromoPopups()
      setDueSlot(nextSlot)
    }, waitMs)

    return () => window.clearTimeout(timer)
  }, [forceOpen, open, suppressed, activePromos, cycleSeed, firstVisitDelayMs])

  // 2) Tampilkan slot promo terjadwal saat tidak ada modal/intro lain yang aktif
  useEffect(() => {
    if (forceOpen || dueSlot === null || suppressed || activePromos.length === 0) {
      return
    }
    const normalizedSlot = dueSlot % activePromos.length
    const chosen = activePromos[normalizedSlot]
    const nextIndex = (normalizedSlot + 1) % activePromos.length
    const raf = window.requestAnimationFrame(() => {
      writeStoredNumber(LAST_SHOWN_KEY, Date.now())
      writeStoredNumber(ROTATION_INDEX_KEY, nextIndex)
      setShownSlot(normalizedSlot)
      setShownPromo(chosen)
      setOpen(true)
      setDueSlot(null)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [forceOpen, dueSlot, suppressed, activePromos])

  // 3) Jika popup tetap terbuka, ganti poster ke slot berikutnya setiap interval_minutes
  useEffect(() => {
    if (forceOpen || !open || !shownPromo || activePromos.length <= 1) return

    const replaceMs = Math.max(1, Number(shownPromo.interval_minutes) || 5) * 60_000
    const timer = window.setTimeout(() => {
      const nextSlot = (shownSlot + 1) % activePromos.length
      const nextPromo = activePromos[nextSlot]
      const afterNext = (nextSlot + 1) % activePromos.length
      writeStoredNumber(LAST_SHOWN_KEY, Date.now())
      writeStoredNumber(ROTATION_INDEX_KEY, afterNext)
      setShownSlot(nextSlot)
      setShownPromo(nextPromo)
    }, replaceMs)

    return () => window.clearTimeout(timer)
  }, [forceOpen, open, shownPromo, shownSlot, activePromos])

  // 4) Munculkan tombol X super mini & samar setelah 3 detik di popup live
  useEffect(() => {
    if (!visible || forceOpen) return
    const delay = window.setTimeout(() => {
      setCloseReady(true)
    }, 3000)
    return () => window.clearTimeout(delay)
  }, [visible, forceOpen])

  // Tutup dengan tombol Escape setelah tombol close aktif
  useEffect(() => {
    if (!visible) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && canClose) {
        event.preventDefault()
        dismiss()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [visible, canClose, dismiss])

  if (!visible || !currentPromo) return null

  const altText =
    (isEn ? currentPromo.title_en : currentPromo.title_id) ||
    currentPromo.title_id ||
    currentPromo.title_en ||
    'Promo AKV'
  const posterSrc = currentPromo.image_url || '/assets/promo-bumper.webp'
  const href = currentPromo.cta_href || '#kontak'
  const openBlank = Boolean(currentPromo.open_in_new_tab) && isExternalHref(href)

  return (
    <div
      className="promo-popup-backdrop"
      role="presentation"
      onClick={(e) => {
        if (forceOpen && e.target === e.currentTarget) dismiss()
      }}
    >
      <div
        ref={dialogRef}
        className="promo-popup-card"
        role="dialog"
        aria-modal="true"
        aria-label={altText}
      >
        {canClose && (
          <button
            type="button"
            className="promo-popup-close"
            onClick={dismiss}
            aria-label={isEn ? 'Close promo popup' : 'Tutup jendela promo'}
          >
            <Icon name="close" size={5} strokeWidth={1.5} />
          </button>
        )}

        <a
          href={href}
          target={openBlank ? '_blank' : undefined}
          rel={openBlank ? 'noopener noreferrer' : undefined}
          className="promo-popup-poster-link"
          aria-label={altText}
          onClick={() => {
            if (!forceOpen) {
              writeStoredNumber(LAST_SHOWN_KEY, Date.now())
              setOpen(false)
              setDueSlot(null)
              setCloseReady(false)
              setCycleSeed((n) => n + 1)
            }
          }}
        >
          <img
            key={currentPromo.id ?? posterSrc}
            src={posterSrc}
            alt={altText}
            className="promo-popup-poster-img"
            width="880"
            height="1100"
            decoding="async"
          />
        </a>
      </div>
    </div>
  )
}
