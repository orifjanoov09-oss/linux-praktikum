import { describe, expect, it } from 'vitest'
import { Session } from './session'

describe('hiding the error of ls', () => {
  const checks = [{ cmd: '2>\\s*/dev/null' }, { last: '^/etc/hostname$' }]
  it('counts a doubled slash and prints no blank line for the unreadable directory', async () => {
    const s = await new Session().start()
    await s.run('ls /root /etc//hostname 2>/dev/null')
    expect(s.outs.at(-1)).toBe('/etc//hostname\n')
    expect(s.passed(checks)).toBe(true)
  })
})
