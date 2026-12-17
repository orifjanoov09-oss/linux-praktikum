import { mainCommand } from './daily'
// Spaced repetition: a topic solved to 70% comes back after 1, 3, 7 and 21 days.
import type { Task, Topic } from '../content/types'
import { isChoice } from '../content/types'
import { translate, type Key, type Vars } from '../i18n'

/** Days between reviews; after the last one the topic counts as learned for good. */
export const INTERVALS = [1, 3, 7, 21]
/** s: reviews passed in a row, d: day of the next one, u: last change time (used when merging). */
export interface RevEntry { s: number; d: number; u: number }
export type Rev = Record<string, RevEntry>

/** Day number in local time: changes at the user's midnight, not at UTC midnight. */
export const today = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 60000) / 86400000)

/** A topic is learned once at least 70% of its tasks are solved. */
export const learned = (topic: Topic, solved: Set<string>) => {
  const n = topic.tasks.filter(t => solved.has(t.id)).length
  return topic.tasks.length > 0 && n >= Math.ceil(topic.tasks.length * 0.7)
}

/** Schedules learned topics that are not scheduled yet. Returns the same object when nothing changed. */
export function enroll(rev: Rev, topics: Topic[], solved: Set<string>, day = today(), now = Date.now()): Rev {
  let out: Rev | null = null
  for (const t of topics) {
    if (rev[t.id] || !learned(t, solved)) continue
    out ??= { ...rev }
    out[t.id] = { s: 0, d: day + INTERVALS[0], u: now }
  }
  return out ?? rev
}

export const isDone = (e: RevEntry) => e.s >= INTERVALS.length

/** Topics due today, overdue first. */
export const dueTopics = (rev: Rev, topics: Topic[], day = today()) =>
  topics.filter(t => rev[t.id] && !isDone(rev[t.id]) && rev[t.id].d <= day).sort((a, b) => rev[a.id].d - rev[b.id].d)

/** Review outcome: remembered moves to the next interval, otherwise the cycle restarts tomorrow. */
export function grade(rev: Rev, topicId: string, ok: boolean, day = today(), now = Date.now()): Rev {
  const cur = rev[topicId] ?? { s: 0, d: day, u: now }
  const s = ok ? cur.s + 1 : 0
  const d = s >= INTERVALS.length ? day : day + INTERVALS[ok ? s : 0]
  return { ...rev, [topicId]: { s, d, u: now } }
}

/** Merges schedules from two devices: the newer entry wins per topic. */
export function mergeRev(a: Rev = {}, b: Rev = {}): Rev {
  const out: Rev = { ...a }
  for (const [k, v] of Object.entries(b)) if (!out[k] || v.u > out[k].u) out[k] = v
  return out
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
const rotate = <T,>(xs: T[], seed: number) => (xs.length ? [...xs.slice(seed % xs.length), ...xs.slice(0, seed % xs.length)] : xs)

/** Three review tasks: one question and two practical ones ("do" and "fix" first). They vary by day. */
export function reviewTasks(topic: Topic, day = today(), weak: Record<string, { n: number }> = {}): Task[] {
  const seed = hash(topic.id + ':' + day)
  const choice = rotate(topic.tasks.filter(isChoice), seed)
  const strong = rotate(topic.tasks.filter(t => !isChoice(t) && (t.stage === 'do' || t.stage === 'fix')), seed)
  const other = rotate(topic.tasks.filter(t => !isChoice(t) && t.stage !== 'do' && t.stage !== 'fix'), seed)
  // tasks that practise a command the learner stumbles on come first (the sort keeps the daily order)
  const weight = (t: Task) => (isChoice(t) ? 0 : weak[mainCommand(t.solution[0])]?.n ?? 0)
  const term = [...strong, ...other].sort((a, b) => weight(b) - weight(a)).slice(0, 2)
  const picked = [...choice.slice(0, 1), ...term]
  // topics with little practice are topped up with questions
  for (const t of choice.slice(1)) if (picked.length < 3) picked.push(t)
  return picked
}

/** When a topic comes back, as a dictionary key; null when it is not scheduled. */
export function nextWhen(e: RevEntry | undefined, day = today()): { key: Key; vars?: Vars } | null {
  if (!e) return null
  if (isDone(e)) return { key: 'review.when.done' }
  const n = e.d - day
  return n <= 0 ? { key: 'review.when.today' } : n === 1 ? { key: 'review.when.tomorrow' } : { key: 'review.when.inDays', vars: { n } }
}

type T = (key: Key, vars?: Vars) => string
const ruT: T = (key, vars) => translate('ru', key, vars)

/** Interval label for the UI; pass the current translator (Russian is only a fallback for non-UI callers). */
export const nextLabel = (e: RevEntry | undefined, day = today(), t: T = ruT) => {
  const w = nextWhen(e, day)
  return w ? t(w.key, w.vars) : ''
}
