import { describe, expect, it } from 'vitest'
import { allTopics } from '../content'
import { isChoice } from '../content/types'
import { dueTopics, enroll, grade, INTERVALS, isDone, learned, mergeRev, nextLabel, reviewTasks, type Rev } from './review'

const topic = allTopics()[0]
const all = (n: number) => new Set(topic.tasks.slice(0, n).map(t => t.id))

describe('spaced review', () => {
  it('a topic counts as learned at 70% of tasks solved', () => {
    const need = Math.ceil(topic.tasks.length * 0.7)
    expect(learned(topic, all(need - 1))).toBe(false)
    expect(learned(topic, all(need))).toBe(true)
  })

  it('a learned topic is scheduled for tomorrow and not added twice', () => {
    const rev = enroll({}, [topic], all(topic.tasks.length), 100, 1)
    expect(rev[topic.id]).toEqual({ s: 0, d: 101, u: 1 })
    expect(enroll(rev, [topic], all(topic.tasks.length), 200)).toBe(rev)
    expect(dueTopics(rev, [topic], 100)).toEqual([])
    expect(dueTopics(rev, [topic], 101)).toEqual([topic])
  })

  it('intervals 1, 3, 7, 21, then the topic is mastered', () => {
    let rev: Rev = { [topic.id]: { s: 0, d: 101, u: 0 } }
    let day = 101
    const gaps: number[] = []
    for (let i = 0; i < INTERVALS.length; i++) {
      rev = grade(rev, topic.id, true, day, i + 1)
      if (!isDone(rev[topic.id])) { gaps.push(rev[topic.id].d - day); day = rev[topic.id].d }
    }
    expect(gaps).toEqual([3, 7, 21])
    expect(isDone(rev[topic.id])).toBe(true)
    expect(nextLabel(rev[topic.id], day)).toBe('закреплено')
    expect(dueTopics(rev, [topic], day + 100)).toEqual([])
  })

  it('"did not recall" restarts the cycle from tomorrow', () => {
    const rev = grade({ [topic.id]: { s: 2, d: 110, u: 0 } }, topic.id, false, 110, 5)
    expect(rev[topic.id]).toEqual({ s: 0, d: 111, u: 5 })
  })

  it('merge keeps the newer entry', () => {
    const a: Rev = { x: { s: 1, d: 5, u: 10 }, y: { s: 0, d: 3, u: 1 } }
    const b: Rev = { x: { s: 0, d: 2, u: 5 }, y: { s: 2, d: 9, u: 7 }, z: { s: 0, d: 1, u: 1 } }
    expect(mergeRev(a, b)).toEqual({ x: a.x, y: b.y, z: b.z })
  })

  it('every topic yields 3 tasks, different on different days', () => {
    for (const t of allTopics()) {
      const ks = reviewTasks(t, 1)
      expect(ks.length, t.id).toBe(Math.min(3, t.tasks.length))
      expect(new Set(ks.map(k => k.id)).size).toBe(ks.length)
      expect(ks.filter(k => !isChoice(k)).length, t.id).toBeGreaterThan(0)
    }
    const days = new Set(Array.from({ length: 7 }, (_, d) => reviewTasks(topic, d).map(k => k.id).join()))
    expect(days.size).toBeGreaterThan(1)
  })
})
