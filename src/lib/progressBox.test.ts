import { describe, expect, it } from 'vitest'
import { COMMANDS } from '../engine/commands'
import { bumpWeak, emptyProgress, load, mergeProgressData, save, switchOwner, type Store } from './progressBox'

const memory = (): Store => {
  const m = new Map<string, string>()
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v) }, removeItem: k => { m.delete(k) } }
}
const p = (...solved: string[]) => ({ ...emptyProgress(), solved })

describe('progress per owner', () => {
  it('a second account does not receive the first account’s progress', () => {
    const store = memory()
    save(store, { owner: null, progress: p('guest') })
    const a = switchOwner(store, 'A')
    expect(a.progress.solved).toEqual(['guest'])
    save(store, { owner: 'A', progress: p('guest', 'a1') })
    expect(switchOwner(store, null).progress.solved).toEqual([])
    expect(switchOwner(store, 'B').progress.solved).toEqual([])
    expect(load(store, 'A').solved).toEqual(['guest', 'a1'])
  })
})

describe('merging weak spots and streak days', () => {
  it('syncing the same data twice changes nothing', () => {
    const a = { ...emptyProgress(), weak: { grep: { n: 2, u: 5, t: 'x' } }, days: [10, 11] }
    const once = mergeProgressData(a, a)
    expect(mergeProgressData(once, a)).toEqual(once)
    expect(once.weak.grep.n).toBe(2)
    expect(once.days).toEqual([11, 10])
  })
})

describe('weak spots stay small enough to sync', () => {
  it('records real commands only and keeps the latest 100', () => {
    let weak = {}
    for (let i = 0; i < 400; i++) weak = bumpWeak(weak, `typo${i}`, 't', false, i)
    for (const [i, c] of Object.keys(COMMANDS).entries()) weak = bumpWeak(weak, c, 't', false, i)
    expect(Object.keys(weak).length).toBeLessThanOrEqual(100)
    expect(Object.keys(weak).every(k => Object.hasOwn(COMMANDS, k))).toBe(true)
  })
})
