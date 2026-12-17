import { COMMANDS } from '../engine/commands'
import { mergeRev, type Rev } from './review'

/**
 * Progress is kept per owner in this browser: guest work under one key, every account under its own.
 * A single shared key let the previous account's progress be merged into the next one that signed in.
 */
/** A command the learner stumbles on: mistakes left, last change, the task where it happened. */
export interface Weak { n: number; u: number; t: string }
export type WeakMap = Record<string, Weak>
export interface Progress { solved: string[]; exams: string[]; rev: Rev; weak: WeakMap; days: number[] }
export interface Box { owner: string | null; progress: Progress }
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const emptyProgress = (): Progress => ({ solved: [], exams: [], rev: {}, weak: {}, days: [] })
export const union = (a: string[], b: string[]) => [...new Set([...a, ...b])]
/** The newer entry wins per command: adding counts would double them on every sync. */
export function mergeWeak(a: WeakMap = {}, b: WeakMap = {}): WeakMap {
  const out: WeakMap = { ...a }
  for (const [k, v] of Object.entries(b)) if (!out[k] || v.u > out[k].u) out[k] = v
  return newest(out)
}
/** The server refuses an oversized row, which would stop all syncing: only the latest entries are kept. */
const WEAK_LIMIT = 100
const newest = (w: WeakMap): WeakMap => Object.keys(w).length <= WEAK_LIMIT ? w : Object.fromEntries(Object.entries(w).sort((a, b) => b[1].u - a[1].u).slice(0, WEAK_LIMIT))

/** One failure or success with a real command; anything else (typos, made-up names) is not recorded. */
export function bumpWeak(weak: WeakMap, cmd: string, taskId: string, ok: boolean, now = Date.now()): WeakMap {
  const cur = weak[cmd]
  if (!Object.hasOwn(COMMANDS, cmd) || (ok && !cur?.n)) return weak
  return newest({ ...weak, [cmd]: { n: Math.min(99, Math.max(0, (cur?.n ?? 0) + (ok ? -1 : 1))), u: now, t: ok ? cur!.t : taskId } })
}
export const mergeDays = (a: number[] = [], b: number[] = []) => [...new Set([...a, ...b])].sort((x, y) => y - x).slice(0, 90)
export const mergeProgressData = (a: Progress, b: Progress): Progress => ({
  solved: union(a.solved, b.solved), exams: union(a.exams, b.exams), rev: mergeRev(a.rev, b.rev),
  weak: mergeWeak(a.weak, b.weak), days: mergeDays(a.days, b.days),
})

const keyFor = (owner: string | null) => (owner ? `lp.progress.${owner}` : 'lp.progress')

export function load(store: Store, owner: string | null): Progress {
  try { return { ...emptyProgress(), ...JSON.parse(store.getItem(keyFor(owner)) ?? '{}') } } catch { return emptyProgress() }
}

export function save(store: Store, { owner, progress }: Box) {
  try { store.setItem(keyFor(owner), JSON.stringify(progress)) } catch { /* private mode */ }
}

/** Signing in takes the guest's work along (once); signing out leaves the account's work under its own key. */
export function switchOwner(store: Store, owner: string | null): Box {
  if (!owner) return { owner, progress: load(store, null) }
  const box = { owner, progress: mergeProgressData(load(store, owner), load(store, null)) }
  try {
    store.setItem(keyFor(owner), JSON.stringify(box.progress))
    store.removeItem(keyFor(null))
  } catch { /* private mode: keep the guest copy */ }
  return box
}
