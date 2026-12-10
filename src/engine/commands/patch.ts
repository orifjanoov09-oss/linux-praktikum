// patch: apply a unified diff -u (and revert with -R).
import type { CmdFn } from '../shell'
import { FsError } from '../vfs'
import { getopt } from './util'

interface Hunk { a: number; lines: string[] }
interface FilePatch { old: string; neu: string; hunks: Hunk[] }

function parse(text: string): FilePatch[] {
  const out: FilePatch[] = []
  const ls = text.split('\n')
  let cur: FilePatch | null = null
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i]
    if (l.startsWith('--- ') && ls[i + 1]?.startsWith('+++ ')) {
      cur = { old: l.slice(4).split('\t')[0].trim(), neu: ls[i + 1].slice(4).split('\t')[0].trim(), hunks: [] }
      out.push(cur); i++; continue
    }
    const m = /^@@ -(\d+)(?:,\d+)? \+\d+(?:,\d+)? @@/.exec(l)
    if (m && cur) {
      const h: Hunk = { a: Number(m[1]), lines: [] }
      for (i++; i < ls.length && /^[ +-]/.test(ls[i]) && !(ls[i].startsWith('--- ') && ls[i + 1]?.startsWith('+++ ')); i++) h.lines.push(ls[i])
      i--
      cur.hunks.push(h)
    }
  }
  return out
}

export const patch: CmdFn = async c => {
  const o = getopt(c.args, 'Rsfun', 'pio', { reverse: 'R', silent: 's', input: 'i', 'dry-run': 'n' })
  const sh = c.sh
  let text: string
  if (o.o.i) {
    try { text = sh.fs.read(sh.abs(String(o.o.i)), sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`patch: **** Can't open patch file ${o.o.i} : ${e.msg}\n`); return 2 } throw e }
  } else if (c.stdin) text = c.stdin.rest()
  else { c.err.write('patch: **** Only garbage was found in the patch input.\n'); return 2 }
  const fps = parse(text)
  if (!fps.length) { c.err.write('patch: **** Only garbage was found in the patch input.\n'); return 2 }
  const strip = Number(o.o.p ?? 0)
  let st = 0
  for (const fp of fps) {
    const raw = o.rest[0] ?? (fp.neu === '/dev/null' ? fp.old : fp.neu)
    const target = o.rest[0] ? raw : raw.split('/').slice(strip).join('/')
    const abs = sh.abs(target)
    let lines: string[]
    try { const t = sh.fs.read(abs, sh.user); lines = t.endsWith('\n') ? t.slice(0, -1).split('\n') : t ? t.split('\n') : [] } catch (e) {
      if (e instanceof FsError) { c.err.write(`can't find file to patch at input line 3\nNo file to patch.  Skipping patch.\npatch: ${target}: ${e.msg}\n`); st = 1; continue } throw e
    }
    c.out.write(`${o.o.n ? 'checking' : 'patching'} file ${target}\n`)
    let offset = 0
    let failed = 0
    o.o.R && fp.hunks.forEach(h => { h.lines = h.lines.map(l => (l[0] === '+' ? '-' : l[0] === '-' ? '+' : ' ') + l.slice(1)) })
    for (const [k, h] of fp.hunks.entries()) {
      const before = h.lines.filter(l => l[0] !== '+').map(l => l.slice(1))
      const after = h.lines.filter(l => l[0] !== '-').map(l => l.slice(1))
      let at = h.a - 1 + offset
      if (before.length === 0) at = Math.max(0, h.a + offset)
      const ok = (p: number) => before.every((l, j) => lines[p + j] === l)
      if (!ok(at)) {
        const near = [...Array(lines.length + 1).keys()].find(p => ok(p))
        if (near === undefined) {
          const reversed = after.every((l, j) => lines[at + j] === l)
          c.out.write(reversed ? `Reversed (or previously applied) patch detected!  Skipping.\n` : '')
          c.out.write(`Hunk #${k + 1} FAILED at ${h.a}.\n`)
          failed++
          continue
        }
        c.out.write(`Hunk #${k + 1} succeeded at ${near + 1} (offset ${near - at} lines).\n`)
        at = near
      }
      lines.splice(at, before.length, ...after)
      offset += after.length - before.length
    }
    if (failed) { c.out.write(`${failed} out of ${fp.hunks.length} hunk${fp.hunks.length > 1 ? 's' : ''} FAILED -- saving rejects to file ${target}.rej\n`); st = 1 }
    if (!o.o.n && failed < fp.hunks.length) sh.fs.write(abs, lines.length ? lines.join('\n') + '\n' : '', sh.user)
  }
  return st
}
