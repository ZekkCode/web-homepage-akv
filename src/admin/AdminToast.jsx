import Icon from '../components/ui/Icon.jsx'

/**
 * Floating Toast 3-State untuk aksi Admin (loading / success / error).
 */
export default function AdminToast({ toast, onDismiss }) {
  if (!toast?.message) return null
  const tone = toast.state || 'success'

  const styleMap = {
    loading: 'border-akv-navy/20 bg-akv-navy text-white',
    success: 'border-akv-blue bg-akv-blue text-white',
    error: 'border-akv-royal bg-white text-akv-navy',
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="admin-toast"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border-2 px-4 py-3 text-xs font-extrabold shadow-panel transition-all ${styleMap[tone] || styleMap.success}`}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
          tone === 'error' ? 'bg-akv-light text-akv-royal' : 'bg-white/20 text-white'
        }`}
      >
        <Icon name={tone === 'loading' ? 'clock' : tone === 'error' ? 'shield' : 'check'} size={13} />
      </span>
      <span className="leading-snug">{toast.message}</span>
      {tone !== 'loading' && onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className={`ml-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
            tone === 'error' ? 'text-akv-navy/60 hover:text-akv-navy' : 'text-white/80 hover:text-white'
          }`}
        >
          Tutup
        </button>
      )}
    </div>
  )
}
