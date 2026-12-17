import { isChoice, type Chapter, type TermTask, type Topic } from '../content/types'

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }

/** One practical task per day from the chapters the learner has reached (the first three for a newcomer). */
export function dailyTask(chapters: Chapter[], solved: ReadonlySet<string>, day: number): { task: TermTask; topic: Topic } | undefined {
  let last = 2
  chapters.forEach((c, i) => { if (c.topics.some(t => t.tasks.some(x => solved.has(x.id)))) last = Math.max(last, i) })
  const pool = chapters.slice(0, last + 1).flatMap(c => c.topics.flatMap(topic => topic.tasks.flatMap(task => (!isChoice(task) && task.stage !== 'repeat' ? [{ task, topic }] : []))))
  const open = pool.filter(x => !solved.has(x.task.id))
  const from = open.length ? open : pool
  return from[hash('day:' + day) % Math.max(1, from.length)]
}

/** Days in a row up to today; a day not played yet does not break the run until it is over. */
export function streak(days: number[], today: number): number {
  const set = new Set(days)
  let d = set.has(today) ? today : today - 1
  let n = 0
  while (set.has(d)) { n++; d-- }
  return n
}

/** The command a task practises: the first word of its solution, `sudo` aside. */
export const mainCommand = (line: string) => line.trim().replace(/^sudo\s+/, '').split(/[\s|;&<>]+/)[0]
