import { describe, expect, it } from 'vitest'
import { commandsIn, refCommands, refRows, searchCommands, searchRows } from './reference'

describe('reference', () => {
  it('extracts commands from a line', () => {
    expect(commandsIn('LANG=C sort data | uniq -c; sudo apt install bc && echo $(date)')).toEqual(['sort', 'uniq', 'apt', 'echo', 'date'])
    expect(commandsIn('for f in *.txt; do mv "$f" x; done')).toEqual(['for', 'do', 'mv', 'done'])
  })

  it('every chapter has syntax rows, search matches by words', () => {
    const rows = refRows()
    expect(rows.length).toBeGreaterThan(300)
    expect(searchRows(rows, 'ассоциативн').length).toBeGreaterThan(0)
    expect(searchRows(rows, 'ёлка-несуществующая')).toEqual([])
    expect(searchRows(rows, '').length).toBe(rows.length)
  })

  it('command index: grep is studied in several topics, exact match first', () => {
    const cmds = refCommands()
    const grep = cmds.find(c => c.name === 'grep')!
    expect(grep.places.length).toBeGreaterThan(3)
    expect(searchCommands(cmds, 'ls')[0].name).toBe('ls')
    expect(cmds.some(c => c.name === 'mkfifo')).toBe(true)
  })
})
