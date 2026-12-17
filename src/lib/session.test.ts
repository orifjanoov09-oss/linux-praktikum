import { describe, expect, it } from 'vitest'
import { Session, shown } from './session'

describe('checking a task', () => {
  it('accepts a file named from inside its directory', async () => {
    const s = await new Session({ '/home/learner/Pictures/dog.png': 'x' }).start()
    await s.run('cd Pictures')
    await s.run('file dog.png')
    expect(s.passed([{ cmd: 'file\\s+Pictures/dog\\.png' }])).toBe(true)
    await s.run('file *')
    expect(s.passed([{ cmd: 'file\\s+Pictures/\\*' }])).toBe(true)
    // a lesson about full paths is not satisfied by a short one
    expect(s.passed([{ cmd: 'file\\s+/home/learner/Pictures' }])).toBe(false)
    expect(s.passed([{ cmd: 'file\\s+Pictures/cat\\.png' }])).toBe(false)
  })
  it('does not tick a condition that was true before the first command', () => {
    const ok = (v: boolean) => ({ ok: v, label: { key: 'check.out' as const } })
    expect(shown([ok(true), ok(false)], [true, false]).map(r => r.ok)).toEqual([false, false])
    expect(shown([ok(true), ok(true)], [true, false]).map(r => r.ok)).toEqual([true, true])
  })
})
