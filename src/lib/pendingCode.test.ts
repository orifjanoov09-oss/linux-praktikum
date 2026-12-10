import { describe, expect, it } from 'vitest'
import { addSend, CODE_TTL, fresh, RESEND_GAP, validFor, validUntil, waitBeforeResend } from './pendingCode'

const t0 = 1_000_000_000

describe('pending e-mail code', () => {
  it('a sent code stays usable for 15 minutes, then is forgotten', () => {
    const p = addSend(null, 'a@b.uz', 'reset', t0)
    expect(validFor(p, 'A@B.uz ', 'reset', t0 + CODE_TTL - 1)).not.toBeNull()
    expect(validFor(p, 'a@b.uz', 'reset', t0 + CODE_TTL)).toBeNull()
    expect(validFor(p, 'a@b.uz', 'signup', t0)).toBeNull()
    expect(validFor(p, 'other@b.uz', 'reset', t0)).toBeNull()
    expect(validUntil(p)).toBe(t0 + CODE_TTL)
  })

  it('a new code may be requested only after the gap: at most 2 in 15 minutes', () => {
    let p = addSend(null, 'a@b.uz', 'reset', t0)
    expect(waitBeforeResend(p, t0 + 1000)).toBe(RESEND_GAP - 1000)
    expect(waitBeforeResend(p, t0 + RESEND_GAP)).toBe(0)
    p = addSend(p, 'a@b.uz', 'reset', t0 + RESEND_GAP)
    expect(p.sent).toHaveLength(2)
    // a third send would only be allowed once 15 minutes have passed since the first one
    expect(t0 + 2 * RESEND_GAP - t0).toBeGreaterThan(CODE_TTL)
    expect(validUntil(p)).toBe(t0 + RESEND_GAP + CODE_TTL)
  })

  it('another address or purpose starts over; stale sends are dropped', () => {
    const p = addSend(null, 'a@b.uz', 'reset', t0)
    expect(addSend(p, 'c@d.uz', 'reset', t0 + 5).sent).toEqual([t0 + 5])
    expect(addSend(p, 'a@b.uz', 'signup', t0 + 5).sent).toEqual([t0 + 5])
    expect(fresh(p, t0 + CODE_TTL + 1)).toBeNull()
    expect(waitBeforeResend(null)).toBe(0)
  })
})
