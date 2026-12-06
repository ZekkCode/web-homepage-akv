import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useContent, waLink } from '../data/store.js'
import { useLocale, t } from '../data/i18n.js'
import Icon from './ui/Icon.jsx'

/**
 * Tombol konsultasi WhatsApp mengambang ringkas di pojok kanan bawah.
 * Menggunakan ikon bulat kompak agar tidak menutupi judul atau teks saat scroll.
 */
export default function FloatingWa() {
  useContent()
  const locale = useLocale()
  const reduce = useReducedMotion()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 220)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const label = t(locale, 'floatingWa.ariaLabel')

  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          href={waLink(t(locale, 'wa.default'))}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={t(locale, 'floatingWa.label')}
          initial={reduce ? false : { opacity: 0, y: 14, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          /* taste-skill-ignore */
          className="fixed bottom-4 right-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-akv-blue text-white shadow-panel transition-colors transition-transform duration-150 ease-out hover:bg-akv-blue-dark active:scale-[0.96] sm:bottom-6 sm:right-6 sm:h-12 sm:w-12"
        >
          <Icon name="whatsapp" size={20} />
        </motion.a>
      )}
    </AnimatePresence>
  )
}
