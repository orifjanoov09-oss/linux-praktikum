/**
 * Remembers which e-mailed code is still valid in this browser, so the login page can ask for it again
 * after a reload or a return visit instead of sending a new one (a new code cancels the previous one).
 * Only the address and the send times are stored, never the code.
 */

/** How long a code works; matches "Email OTP expiration" in Supabase (900 s). */
export const CODE_TTL = 15 * 60_000
/** Minimum gap between two e-mails to one address; matches "Minimum interval per user" (451 s): at most 2 in 15 minutes. */
export const RESEND_GAP = 451_000

export type CodeKind = 'reset' | 'signup'
export interface PendingCode { email: string; kind: CodeKind; sent: number[] }

const KEY = 'lp.code'
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Drops send times older than the code lifetime; null when nothing is left. */
export function fresh(p: PendingCode | null, now = Date.now()): PendingCode | null {
  if (!p) return null
  const sent = p.sent.filter(t => now - t < CODE_TTL)
  return sent.length ? { ...p, sent } : null
}

/** Records one more e-mail; a different address or purpose starts a new record. */
export function addSend(p: PendingCode | null, email: string, kind: CodeKind, now = Date.now()): PendingCode {
  const prev = fresh(p, now)
  const keep = prev && same(prev.email, email) && prev.kind === kind ? prev.sent : []
  return { email: email.trim(), kind, sent: [...keep, now].slice(-2) }
}

/** The pending code for this address and purpose, if it still works. */
export function validFor(p: PendingCode | null, email: string, kind: CodeKind, now = Date.now()): PendingCode | null {
  const f = fresh(p, now)
  return f && f.kind === kind && same(f.email, email) ? f : null
}

/** Until when the latest code works. */
export const validUntil = (p: PendingCode) => Math.max(...p.sent) + CODE_TTL

/** Milliseconds until a new e-mail may be sent (0 = now). */
export function waitBeforeResend(p: PendingCode | null, now = Date.now()): number {
  const f = fresh(p, now)
  if (!f) return 0
  return Math.max(0, Math.max(...f.sent) + RESEND_GAP - now)
}

export function loadPending(now = Date.now()): PendingCode | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PendingCode | null
    if (!raw || typeof raw.email !== 'string' || !Array.isArray(raw.sent)) return null
    return fresh(raw, now)
  } catch { return null }
}

export function savePending(p: PendingCode | null) {
  try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY) } catch { /* private mode */ }
}
