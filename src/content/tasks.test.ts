import { describe, it, expect } from 'vitest'
import { isChoice, type Course } from './types'
import { Session } from '../lib/session'
import type { TerminalIO } from '../engine/shell'

const mkIo = (answers: string[] = [], edit?: string): TerminalIO => {
  const q = [...answers]
  // after the given answers input ends (like Ctrl+D); with no answers any password is accepted
  return { readLine: async () => (q.length ? q.shift()! : answers.length ? null : 'pw'), clear() {}, edit: async () => edit ?? null }
}
const plain = (s: string) => s.replace(/\x1b\[[0-9;]*[mK]/g, '')

const courses = import.meta.glob<{ course: Course }>('./*/index.ts', { eager: true })

for (const { course } of Object.values(courses)) describe(`course: ${course.lang}`, () => {
  const chapters = course.parts.flatMap(p => p.chapters).filter(c => !c.soon)

  describe('lessons: theory examples work in the sandbox', () => {
    for (const ch of chapters) for (const topic of ch.topics) for (const ex of topic.examples) {
      if (ex.out === undefined || ex.live) continue
      it(`${topic.id}: ${ex.title}`, async () => {
        const s = await new Session(ch.polygon?.files ?? course.sandbox, { pkgs: ch.polygon?.pkgs }, mkIo()).start()
        const r = await s.run(ex.cmd)
        const got = plain(r.chunks.map(c => c.s).join('')).replace(/[ 	]+/g, ' ')
        // the first line of the example must appear verbatim in the real output
        const first = ex.out!.split('\n')[0].trim().replace(/\s+/g, ' ')
        expect(got, `example "${ex.cmd}"`).toContain(first)
      })
    }
  })

  describe('tasks are solvable and not solved at the start', () => {
    for (const ch of chapters) for (const topic of ch.topics) {
      it(`${topic.id}: 8-12 tasks, all levels`, () => {
        expect(topic.tasks.length).toBeGreaterThanOrEqual(8)
        expect(topic.tasks.length).toBeLessThanOrEqual(12)
      })
      for (const t of topic.tasks) {
        it(`${t.id} (${t.stage})`, async () => {
          if (isChoice(t)) {
            expect(t.answer).toBeLessThan(t.options.length)
            expect(new Set(t.options).size).toBe(t.options.length)
            return
          }
          const s = await new Session(t.files, { cwd: t.cwd, user: t.user, pkgs: t.pkgs }, mkIo(t.answers, t.editResult)).start()
          expect(s.passed(t.checks), 'task passed before the first command').toBe(false)
          if (t.broken) {
            // the wrong command runs in a separate session: it may damage files (like rm * .tmp)
            const b = await new Session(t.files, { cwd: t.cwd, user: t.user, pkgs: t.pkgs }, mkIo(t.answers, t.editResult)).start()
            await b.run(t.broken)
            expect(b.passed(t.checks), 'the wrong command from "find the error" counts as a pass').toBe(false)
          }
          for (const line of t.solution) await s.run(line)
          const bad = s.evaluate(t.checks).filter(r => !r.ok).map(r => r.label)
          expect(bad, `not passed after the solution; output: ${s.outs.join(' | ').slice(0, 300)}`).toEqual([])
        })
      }
      for (const q of topic.quiz ?? []) it(`${topic.id}: question "${q.q.slice(0, 30)}"`, () => expect(q.answer).toBeLessThan(q.options.length))
    }
  })

  describe('exams are solvable step by step', () => {
    for (const p of course.parts) if (p.exam) it(p.exam.title, async () => {
      for (const sc of p.exam!.scenes) {
        let answers: string[] = []
        const s = await new Session(sc.files, { cwd: sc.cwd, pkgs: sc.pkgs }, { ...mkIo(), readLine: async () => answers.shift() ?? 'pw' }).start()
        for (const step of sc.steps) {
          answers = [...(step.answers ?? [])]
          expect(s.passed(step.checks), 'step passed in advance: ' + step.goal).toBe(false)
          for (const line of step.solution) await s.run(line)
          expect(s.evaluate(step.checks).filter(r => !r.ok).map(r => r.label), step.goal).toEqual([])
        }
      }
      for (const q of p.exam!.quiz) expect(q.answer).toBeLessThan(q.options.length)
    })
  })

  describe('chapter scenarios are solvable step by step', () => {
    for (const ch of chapters) if (ch.scenario) it(`chapter ${ch.id}: ${ch.scenario.title}`, async () => {
      const sc = ch.scenario!
      let edit: string | undefined
      let answers: string[] = []
      const io = { ...mkIo(), edit: async () => edit ?? null, readLine: async () => answers.shift() ?? 'pw' }
      const s = await new Session(Object.keys(sc.files).length ? sc.files : course.sandbox, { cwd: sc.cwd, pkgs: sc.pkgs }, io).start()
      for (const step of sc.steps) {
        edit = step.editResult
        answers = [...(step.answers ?? [])]
        expect(s.passed(step.checks), 'step passed in advance: ' + step.goal).toBe(false)
        for (const line of step.solution) await s.run(line)
        expect(s.evaluate(step.checks).filter(r => !r.ok).map(r => r.label), step.goal).toEqual([])
      }
    })
  })
})

describe('translations mirror the Russian course', () => {
  const ru = Object.values(courses).find(c => c.course.lang === 'ru')!.course
  const shape = (c: Course) => c.parts.map(p => ({
    exam: p.exam && { id: p.exam.id, steps: p.exam.scenes.map(s => s.steps.length), quiz: p.exam.quiz.map(q => q.answer) },
    chapters: p.chapters.map(ch => ({ id: ch.id, scenario: ch.scenario?.steps.length, topics: ch.topics.map(t => ({ id: t.id, tasks: t.tasks.map(k => `${k.id}:${k.stage}:${'answer' in k ? k.answer : ''}`) })) })),
  }))
  for (const { course } of Object.values(courses)) if (course.lang !== 'ru') it(course.lang, () => expect(shape(course)).toEqual(shape(ru)))
})
