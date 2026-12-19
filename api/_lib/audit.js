import {
  fetchWithTimeout,
  getClientIp,
  getOrCreateRequestId,
  getSupabaseServerConfig,
  hashIdentifier,
  logStructured,
  redactSensitiveFields,
} from './shield.js'

/**
 * Catat jejak audit aksi Owner ke public.admin_audit_logs secara non-blocking.
 */
export async function writeAdminAuditLog(request, auth, { action, target = '', meta = {} }) {
  const requestId = getOrCreateRequestId(request)
  const ipHash = hashIdentifier(getClientIp(request))
  const safeMeta = redactSensitiveFields(meta)
  const actorEmail = String(auth?.email || 'unknown').toLowerCase()

  logStructured('info', 'admin_audit', {
    requestId,
    actor: actorEmail,
    action,
    target,
    meta: safeMeta,
  })

  const supabase = getSupabaseServerConfig()
  if (!supabase.configured || !auth?.token) return { ok: false, skipped: true }

  try {
    const res = await fetchWithTimeout(
      `${supabase.url}/rest/v1/admin_audit_logs`,
      {
        method: 'POST',
        headers: {
          apikey: supabase.key,
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          actor_email: actorEmail,
          action: String(action || '').slice(0, 80),
          target: String(target || '').slice(0, 140),
          meta: safeMeta || {},
          ip_hash: ipHash,
          request_id: requestId,
        }),
      },
      3500
    )
    return { ok: res.ok }
  } catch {
    return { ok: false }
  }
}
