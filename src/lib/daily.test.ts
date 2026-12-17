import { describe, expect, it } from 'vitest'
import { dailyTask, mainCommand, streak } from './daily'

describe('daily streak', () => {
  it('counts days in a row, today still open', () => {
    expect(streak([], 100)).toBe(0)
    expect(streak([99, 98, 96], 100)).toBe(2)
    expect(streak([100, 99], 100)).toBe(2)
    expect(streak([98], 100)).toBe(0)
  })
  it('names the practised command', () => {
    expect(mainCommand('sudo apt install tree')).toBe('apt')
    expect(mainCommand('ls|wc -l')).toBe('ls')
  })
})

describe('task of the day', () => {
  const task = (id: string) => ({ id, stage: 'do' as const, goal: '', checks: [], hints: [], solution: ['ls'] })
  const chapter = { id: 1, title: '', summary: '', book: 'shotts' as const, topics: [{ id: 't', title: '', lead: '', model: [], examples: [], tasks: Array.from({ length: 10 }, (_, i) => task('k' + i)) }] }
  it('is one the learner has not solved yet', () => {
    const solved = new Set(['k0', 'k1', 'k2', 'k3', 'k4'])
    for (let day = 0; day < 40; day++) expect(solved.has(dailyTask([chapter], solved, day)!.task.id)).toBe(false)
  })
})
