/**
 * Order Finite State Machine (FSM) untuk 6 tahap progres AKV:
 * 1: Brief Diterima
 * 2: Konfirmasi DP & Antrean
 * 3: Konsep & Alur
 * 4: Proses Produksi & Finishing
 * 5: Pratinjau & Revisi
 * 6: Selesai & File Master
 *
 * Aturan transisi:
 * - Boleh tetap di tahap sama (update catatan/estimasi)
 * - Boleh maju ke tahap lebih tinggi (1..6)
 * - Boleh mundur maksimal 1 tahap bila admin salah klik
 * - Menolak loncatan mundur acak > 1 tahap dengan kode 409 INVALID_STAGE_TRANSITION
 */

export const MIN_STAGE = 1
export const MAX_STAGE = 6

export function validateStageTransition(currentStepRaw, nextStepRaw) {
  const current = Math.min(MAX_STAGE, Math.max(MIN_STAGE, Math.round(Number(currentStepRaw) || 1)))
  const next = Math.round(Number(nextStepRaw))

  if (!Number.isFinite(next) || next < MIN_STAGE || next > MAX_STAGE) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_STAGE_VALUE',
      error: `Tahap progres harus berada di antara ${MIN_STAGE} sampai ${MAX_STAGE}.`,
    }
  }

  if (next < current - 1) {
    return {
      ok: false,
      status: 409,
      code: 'INVALID_STAGE_TRANSITION',
      error: `Transisi tahap ${current} ke ${next} ditolak (maksimal mundur 1 tahap agar alur lacak tetap konsisten).`,
    }
  }

  return { ok: true, from: current, to: next }
}
