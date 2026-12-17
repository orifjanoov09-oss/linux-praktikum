import { describe, expect, it } from 'vitest'
import { quests } from './quests'
import { Session } from '../lib/session'

const io = { readLine: async () => 'pw', clear() {}, edit: async () => null }

describe('quests', () => {
  for (const q of quests('ru')) it(q.id, async () => {
    const s = await new Session(q.scene.files, {}, io).start()
    for (const step of q.scene.steps) {
      expect(s.passed(step.checks), 'passed in advance: ' + step.goal).toBe(false)
      for (const line of step.solution) await s.run(line)
      expect(s.evaluate(step.checks).filter(r => !r.ok).map(r => r.label), `${step.goal} :: ${s.outs.at(-1)}`).toEqual([])
    }
  })
  it('the disk quest also works from inside app', async () => {
    const q = quests('ru').find(x => x.id === 'quest-disk')!
    const s = await new Session(q.scene.files, {}, io).start()
    await s.run('cd app')
    const inside = ['du -sh *', 'find . -type f -size +100k', 'gzip logs/big.log', 'rm cache/*', 'du -sh .']
    for (const [i, step] of q.scene.steps.entries()) {
      await s.run(inside[i])
      expect(s.evaluate(step.checks).filter(r => !r.ok).map(r => r.label), `${step.goal} :: ${s.outs.at(-1)}`).toEqual([])
    }
  })
  it('the Uzbek text is Latin script', () => {
    for (const q of quests('uz')) expect(JSON.stringify([q.title, q.intro, q.scene.steps.map(s => [s.goal, s.hint])])).not.toMatch(/[а-яё]/i)
  })
})
