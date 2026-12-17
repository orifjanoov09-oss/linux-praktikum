import { describe, expect, it } from 'vitest'
import { Session } from './session'
import { explain, hintsFor, skeleton } from './smart'

const why = async (line: string) => {
  const s = await new Session({ '/home/learner/Documents/notes.txt': 'x' }).start()
  const r = await s.run(line)
  return explain(r.chunks.filter(c => c.e).map(c => c.s).join(''), s.sh)?.key
}

describe('explaining a mistake', () => {
  it.each([
    ['ды', 'explain.layout'],
    ['LS', 'explain.case'],
    ['cd..', 'explain.space'],
    ['ls-l', 'explain.space'],
    ['gerp x', 'explain.typo'],
    ['cat documents', 'explain.fileCase'],
    ['cat notes.txt', 'explain.elsewhere'],
    ['cat nothing.txt', 'explain.noFile'],
    ['cat /etc/shadow', 'explain.permission'],
  ])('%s', async (line, key) => { expect(await why(line)).toBe(key) })
  it('says nothing about a command that worked', async () => { expect(await why('ls')).toBeUndefined() })
})

describe('hints', () => {
  it('keeps the command and options, hides the arguments', () => {
    expect(skeleton('grep -i error logs/app.log | wc -l')).toBe('grep -i … … | wc -l')
  })
  it('never prints the answer as a hint', () => {
    const t = (key: string, vars?: object) => key + JSON.stringify(vars ?? '')
    const hints = hintsFor({ id: 'x', stage: 'do', goal: '', checks: [], hints: ['ls -l /bin'], solution: ['ls -l /bin'] }, t)
    expect(hints).toEqual(['hint.shape{"shape":"`ls -l …`"}'])
  })
})
