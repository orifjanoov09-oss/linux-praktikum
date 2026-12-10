import type { Chapter, Course, Exam } from '../types'
import { SANDBOX } from './sandbox'
import { exam1to6 } from './exam1'
import { exam2 } from './exam2'
import { exam3 } from './exam3'
import { exam4 } from './exam4'

/** Uzbek course. Chapter files export the same names and ids as the Russian ones (tests check the parity). */
const mods = import.meta.glob<Record<string, Chapter>>('./ch*.ts', { eager: true })
const byId = new Map(Object.values(mods).flatMap(m => Object.values(m)).map(c => [c.id, c]))
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => {
  const c = byId.get(a + i)
  if (!c) throw new Error(`Uzbek chapter ${a + i} is missing`)
  return c
})
const part = (id: number, title: string, subtitle: string, chapters: Chapter[], exam: Exam) => ({ id, book: 'shotts' as const, title, subtitle, chapters, exam })

export const course: Course = {
  lang: 'uz',
  sandbox: SANDBOX,
  parts: [
    part(1, 'Shell asoslari', '1–10-boblar', range(1, 10), exam1to6),
    part(2, 'Muhitni sozlash', '11–13-boblar', range(11, 13), exam2),
    part(3, 'Kundalik vazifalar', '14–23-boblar', range(14, 23), exam3),
    part(4, 'Skriptlar', '24–36-boblar', range(24, 36), exam4),
  ],
}
