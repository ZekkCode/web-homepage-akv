import { useCallback, useEffect, useState } from 'react'
import Icon from '../components/ui/Icon.jsx'
import { supabase } from '../utils/supabase.js'
import { adminResyncPendingSheets } from '../utils/bumperOrders.js'

const inputCls =
  'w-full rounded-xl border-2 border-akv-navy/12 bg-white px-3.5 py-2 text-sm font-medium text-akv-navy transition-colors focus:border-akv-blue focus:outline-none'

async function authHeaders() {
  const headers = { Accept: 'application/json', 'Content-Type': 'application/json' }
  try {
    const { data } = await supabase.auth.getSession()
    const token = data?.session?.access_token
    if (token) headers.Authorization = `Bearer ${token}`
  } catch {
    // Tetap gunakan cookie HttpOnly jika tersedia
  }
  return headers
}

const FLAG_LABELS = {
  order_form_open: 'Kill Switch Form Order (/order & /order-bumper)',
  turnstile_entry_gate: 'Cloudflare Turnstile Entry Gate (Cookie 6 Jam)',
  manual_payment_enabled: 'Instruksi & Konfirmasi Transfer Manual di Invoice',
  google_sheet_sync: 'Sinkron Otomatis Google Sheet (After + Outbox)',
  promo_popup_enabled: 'Pop-up Promo Publik',
}

export default function SystemOpsPanel({ toast }) {
  const [loading, setLoading] = useState(true)
  const [sloData, setSloData] = useState(null)
  const [flags, setFlags] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [paySettings, setPaySettings] = useState({
    manual_payment_bank_label: '',
    manual_payment_account_name: 'Zakaria Mujur Prasetyo',
    manual_payment_instructions: '',
  })
  const [savingFlag, setSavingFlag] = useState('')
  const [savingPay, setSavingPay] = useState(false)
  const [resyncing, setResyncing] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const headers = await authHeaders()
      const [sloRes, flagRes, payRes, auditRes] = await Promise.all([
        fetch('/api/admin-ops?resource=slo', { credentials: 'same-origin', headers }),
        fetch('/api/admin-ops?resource=flags', { credentials: 'same-origin', headers }),
        fetch('/api/admin-ops?resource=payment-settings', { credentials: 'same-origin', headers }),
        fetch('/api/admin-ops?resource=audit-logs', { credentials: 'same-origin', headers }),
      ])
      const [sloJson, flagJson, payJson, auditJson] = await Promise.all([
        sloRes.json().catch(() => null),
        flagRes.json().catch(() => null),
        payRes.json().catch(() => null),
        auditRes.json().catch(() => null),
      ])

      if (!sloRes.ok && sloJson?.error) {
        setErrorMsg(sloJson.error)
      }
      if (sloJson?.ok) setSloData(sloJson)
      if (flagJson?.ok && Array.isArray(flagJson.flags)) setFlags(flagJson.flags)
      if (payJson?.ok && payJson.settings) {
        setPaySettings({
          manual_payment_bank_label: payJson.settings.manual_payment_bank_label || '',
          manual_payment_account_name: payJson.settings.manual_payment_account_name || 'Zakaria Mujur Prasetyo',
          manual_payment_instructions: payJson.settings.manual_payment_instructions || '',
        })
      }
      if (auditJson?.ok && Array.isArray(auditJson.logs)) setAuditLogs(auditJson.logs)
    } catch {
      setErrorMsg('Endpoint /api/admin-ops hanya aktif saat dijalankan di server API / Vercel.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleSaveFlag = async (flag) => {
    setSavingFlag(flag.key)
    toast?.loading(`Menyimpan saklar ${flag.key}...`)
    try {
      const headers = await authHeaders()
      const res = await fetch('/api/admin-ops?resource=flags', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          key: flag.key,
          enabled: Boolean(flag.enabled),
          rollout_percent: Number(flag.rollout_percent ?? 100),
          description: flag.description || '',
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        toast?.error(data?.error || 'Gagal memperbarui feature flag.')
        return
      }
      if (Array.isArray(data.flags)) setFlags(data.flags)
      toast?.success(`Feature flag ${flag.key} diperbarui.`)
    } finally {
      setSavingFlag('')
    }
  }

  const handleSavePaymentSettings = async (e) => {
    e.preventDefault()
    setSavingPay(true)
    toast?.loading('Menyimpan instruksi pembayaran manual...')
    try {
      const headers = await authHeaders()
      const res = await fetch('/api/admin-ops?resource=payment-settings', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify(paySettings),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        toast?.error(data?.error || 'Gagal menyimpan instruksi pembayaran.')
        return
      }
      toast?.success('Instruksi transfer manual tersimpan & langsung aktif di Invoice privat.')
    } finally {
      setSavingPay(false)
    }
  }

  const handleResyncSheets = async () => {
    setResyncing(true)
    toast?.loading('Menyinkronkan ulang order Google Sheet tertunda...')
    try {
      const res = await adminResyncPendingSheets()
      if (!res.ok) {
        toast?.error(res.error || 'Gagal sync ulang Google Sheet.')
        return
      }
      toast?.success(
        `Sync selesai: ${res.synced} berhasil, ${res.failed} gagal dari ${res.processed} order tertunda.`
      )
      loadAll()
    } finally {
      setResyncing(false)
    }
  }

  const slo = sloData?.slo || null

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-akv-navy">Sistem, Keamanan &amp; Kontrol Fitur</h1>
          <p className="mt-1 text-sm text-akv-navy/60">
            Pantau kesehatan SLO 99,9%, Circuit Breaker, Feature Flags &amp; Kill Switch, Instruksi Transfer Manual, Outbox Sheet, dan Audit Log Owner.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResyncSheets}
            disabled={resyncing}
            className="btn-primary !py-2 !text-xs disabled:opacity-60"
          >
            <Icon name="check" size={14} />
            {resyncing ? 'Menyinkronkan...' : `Sync Ulang Sheet Tertunda (${sloData?.pendingSheetSyncCount || 0})`}
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="btn-secondary !py-2 !text-xs disabled:opacity-60"
          >
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-akv-blue/25 bg-white p-4 text-xs font-bold text-akv-royal">
          {errorMsg}
        </div>
      )}

      {/* 1. SLO & Error Budget 99.9% + Status Infrastruktur */}
      <section className="rounded-2xl border border-akv-navy/10 bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <h2 className="text-base font-extrabold text-akv-navy">Status Server, SLO 99,9% &amp; Error Budget</h2>
          {sloData?.owner && (
            <span className="rounded-full bg-akv-light px-3 py-1 text-[11px] font-extrabold text-akv-royal">
              Owner: {sloData.owner.email} · {String(sloData.owner.aal || 'aal1').toUpperCase()}
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-akv-pale p-3.5">
            <p className="text-[11px] font-bold text-akv-navy/60">Ketersediaan SLO</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-akv-blue">
              {slo ? `${slo.availabilityPercent}%` : '100%'}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-akv-navy/60">
              Target 99,9% (43,2 mnt/bln)
            </p>
          </div>
          <div className="rounded-xl bg-akv-pale p-3.5">
            <p className="text-[11px] font-bold text-akv-navy/60">Latensi p50 / p95</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-akv-navy">
              {slo ? `${slo.p50Ms}ms / ${slo.p95Ms}ms` : '-'}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-akv-navy/60">
              Total req: {slo?.totalRequests || 0} (5xx: {slo?.serverErrors || 0})
            </p>
          </div>
          <div className="rounded-xl bg-akv-pale p-3.5">
            <p className="text-[11px] font-bold text-akv-navy/60">Rate Limiter &amp; Pooler</p>
            <p className="mt-1 text-sm font-extrabold text-akv-navy">
              {slo?.rateLimiter === 'upstash-redis' ? 'Upstash Redis' : 'LRU 25.000 IP'}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-akv-navy/60">
              {slo?.poolerMode || 'supavisor-https'} · {slo?.region || 'sin1'}
            </p>
          </div>
          <div className="rounded-xl bg-akv-pale p-3.5">
            <p className="text-[11px] font-bold text-akv-navy/60">Antrean Operasional</p>
            <p className="mt-1 text-sm font-extrabold tabular-nums text-akv-royal">
              {sloData?.pendingTransferCount || 0} transfer · {sloData?.pendingSheetSyncCount || 0} sheet
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-akv-navy/60">
              Budget sisa: {slo ? `${slo.errorBudgetRemainingPercent}%` : '100%'}
            </p>
          </div>
        </div>

        {slo?.circuitBreakers && Object.keys(slo.circuitBreakers).length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-akv-navy/60">Circuit Breakers:</span>
            {Object.entries(slo.circuitBreakers).map(([name, st]) => (
              <span
                key={name}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-extrabold ${
                  st.state === 'closed'
                    ? 'bg-akv-light text-akv-royal'
                    : 'bg-akv-navy text-white'
                }`}
              >
                {name}: {st.state}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 2. Feature Flags, Canary Rollout & Kill Switch */}
      <section className="rounded-2xl border border-akv-navy/10 bg-white p-5 shadow-soft">
        <h2 className="text-base font-extrabold text-akv-navy">
          Feature Flags, Canary Rollout (0-100%) &amp; Kill Switch
        </h2>
        <p className="mt-1 text-xs text-akv-navy/65">
          Matikan <code className="font-mono font-bold text-akv-royal">order_form_open</code> sebagai Emergency Kill Switch saat antrean produksi penuh (tanpa redeploy).
        </p>

        <div className="mt-4 space-y-3">
          {flags.map((flag) => (
            <div
              key={flag.key}
              className="flex flex-col justify-between gap-3 rounded-xl border border-akv-navy/10 bg-akv-pale/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-akv-royal">{flag.key}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      flag.enabled ? 'bg-akv-blue text-white' : 'bg-white text-akv-navy/60 border border-akv-navy/15'
                    }`}
                  >
                    {flag.enabled ? 'AKTIF' : 'NONAKTIF'}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold text-akv-navy">
                  {FLAG_LABELS[flag.key] || flag.description || flag.key}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-akv-navy">
                  <input
                    type="checkbox"
                    checked={Boolean(flag.enabled)}
                    onChange={(e) =>
                      setFlags((prev) =>
                        prev.map((f) => (f.key === flag.key ? { ...f, enabled: e.target.checked } : f))
                      )
                    }
                    className="h-4 w-4 accent-akv-blue"
                  />
                  <span>Aktif</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-akv-navy">
                  <span className="tabular-nums text-akv-navy/70">Canary {flag.rollout_percent}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Number(flag.rollout_percent ?? 100)}
                    onChange={(e) =>
                      setFlags((prev) =>
                        prev.map((f) =>
                          f.key === flag.key ? { ...f, rollout_percent: Number(e.target.value) } : f
                        )
                      )
                    }
                    className="w-24 accent-akv-blue"
                  />
                </label>

                <button
                  type="button"
                  disabled={savingFlag === flag.key}
                  onClick={() => handleSaveFlag(flag)}
                  className="btn-primary !px-3.5 !py-1.5 !text-xs disabled:opacity-60"
                >
                  {savingFlag === flag.key ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Instruksi Pembayaran Transfer Manual (Dinamis Tanpa Redeploy) */}
      <form
        onSubmit={handleSavePaymentSettings}
        className="rounded-2xl border border-akv-navy/10 bg-white p-5 shadow-soft"
      >
        <h2 className="text-base font-extrabold text-akv-navy">
          Instruksi Pembayaran Transfer Manual (Dinamis Tanpa Redeploy)
        </h2>
        <p className="mt-1 text-xs text-akv-navy/65">
          Instruksi ini hanya ditampilkan di halaman Invoice privat bertoken (<code className="font-mono">/invoice/:code?t=...</code>) dan tidak pernah tampil di halaman publik maupun Lacak Order.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-akv-navy/75">Nama Bank / E-Wallet / QRIS</span>
            <input
              type="text"
              className={inputCls}
              value={paySettings.manual_payment_bank_label}
              onChange={(e) => setPaySettings((p) => ({ ...p, manual_payment_bank_label: e.target.value }))}
              placeholder="Contoh: Bank BCA / SeaBank / QRIS AKV"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-akv-navy/75">Nama Penerima Rekening (a.n.)</span>
            <input
              type="text"
              className={inputCls}
              value={paySettings.manual_payment_account_name}
              onChange={(e) => setPaySettings((p) => ({ ...p, manual_payment_account_name: e.target.value }))}
              placeholder="Contoh: Zakaria Mujur Prasetyo"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-xs font-bold text-akv-navy/75">
              Nomor Rekening &amp; Instruksi Transfer (kosongkan jika hanya ingin kirim lewat WA)
            </span>
            <textarea
              rows={4}
              className={inputCls}
              value={paySettings.manual_payment_instructions}
              onChange={(e) => setPaySettings((p) => ({ ...p, manual_payment_instructions: e.target.value }))}
              placeholder={'Contoh:\nBCA: 1234-5678-90 a.n. Zakaria Mujur Prasetyo\nCantumkan Kode Order di berita transfer, lalu isi form Konfirmasi Transfer di bawah.'}
            />
          </label>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={savingPay}
            className="btn-primary !px-5 !py-2 !text-xs disabled:opacity-60"
          >
            {savingPay ? 'Menyimpan...' : 'Simpan Instruksi Pembayaran'}
          </button>
        </div>
      </form>

      {/* 4. Audit Log Owner */}
      <section className="rounded-2xl border border-akv-navy/10 bg-white p-5 shadow-soft">
        <h2 className="text-base font-extrabold text-akv-navy">Audit Log Aktivitas Owner</h2>
        <p className="mt-1 text-xs text-akv-navy/65">
          Mencatat login, verifikasi 2FA, perubahan saklar fitur, verifikasi transfer, dan resync Google Sheet (maksimal 40 terbaru).
        </p>

        {auditLogs.length === 0 ? (
          <p className="mt-4 rounded-xl bg-akv-pale p-4 text-xs font-semibold text-akv-navy/60">
            Belum ada catatan audit log (pastikan tabel <code className="font-mono">admin_audit_logs</code> sudah dibuat lewat <code className="font-mono">supabase/setup.sql</code>).
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-akv-navy/10 text-[11px] uppercase tracking-wider text-akv-navy/55">
                  <th className="py-2 pr-3">Waktu</th>
                  <th className="py-2 pr-3">Aksi</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2 pr-3">Aktor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-akv-navy/8">
                {auditLogs.map((row) => (
                  <tr key={row.id || `${row.created_at}-${row.action}`}>
                    <td className="whitespace-nowrap py-2 pr-3 font-mono text-[11px] text-akv-navy/70">
                      {String(row.created_at || '').slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="py-2 pr-3 font-mono font-bold text-akv-royal">{row.action}</td>
                    <td className="py-2 pr-3 font-semibold text-akv-navy">{row.target || '-'}</td>
                    <td className="py-2 pr-3 text-akv-navy/70">{row.actor_email || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
