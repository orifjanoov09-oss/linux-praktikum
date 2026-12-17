import type { CmdFn, Ctx } from '../shell'
import { FsError, E, newDir, newFile, normalize, basename, dirname, modeString, nowSec, tick, type Node } from '../vfs'
import { globToRegex } from '../glob'
import { getopt, usageErr, inputs, lines, pad } from './util'
import { toRegex } from './text'

const USERS: Record<string, { uid: number; gid: number }> = {
  root: { uid: 0, gid: 0 }, learner: { uid: 1000, gid: 1000 }, alice: { uid: 1001, gid: 1001 }, bob: { uid: 1002, gid: 1002 }, 'www-data': { uid: 33, gid: 33 },
}
export const GROUPS: Record<string, number> = { root: 0, users: 100, learner: 1000, alice: 1001, bob: 1002, 'www-data': 33, sudo: 27, staff: 50 }
export { USERS }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function fmtDate(mt: number): string {
  const d = new Date(mt * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  const old = nowSec() - mt > 182 * 86400
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${old ? ' ' + d.getUTCFullYear() : p(d.getUTCHours()) + ':' + p(d.getUTCMinutes())}`
}

const inodes = new WeakMap<Node, number>()
let inodeSeq = 131000
const inodeOf = (n: Node) => { let i = inodes.get(n); if (!i) { i = ++inodeSeq; inodes.set(n, i) } return i }

function linkCounts(c: Ctx): Map<Node, number> {
  const m = new Map<Node, number>()
  c.sh.fs.walk('/', (_, n) => { if (n.t !== 'd') m.set(n, (m.get(n) ?? 0) + 1); else { m.set(n, 2 + Object.values(n.k!).filter(x => x.t === 'd').length) } })
  return m
}

const COLORS = { d: '01;34', l: '01;36', x: '01;32', arc: '01;31' }
function colorize(name: string, n: Node): string {
  let code = ''
  if (n.t === 'd') code = COLORS.d
  else if (n.t === 'l') code = COLORS.l
  else if (n.m & 0o111) code = COLORS.x
  else if (/\.(tar|tgz|gz|zip|bz2|xz|deb)$/.test(name)) code = COLORS.arc
  return code ? `\x1b[${code}m${name}\x1b[0m` : name
}
const quoteName = (s: string) => (/[\s'"$&;()*?[\]<>|!]/.test(s) ? `'${s.replace(/'/g, "'\\''")}'` : s)
const plainLen = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '').length

/** Date by a strftime format (subset), for ls --time-style. */
function strftime(mt: number, f: string): string {
  const d = new Date(mt * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  const map: Record<string, string> = {
    Y: String(d.getUTCFullYear()), m: p(d.getUTCMonth() + 1), d: p(d.getUTCDate()), H: p(d.getUTCHours()), M: p(d.getUTCMinutes()), S: p(d.getUTCSeconds()),
    b: MONTHS[d.getUTCMonth()], e: String(d.getUTCDate()).padStart(2), '%': '%',
  }
  map.F = `${map.Y}-${map.m}-${map.d}`; map.T = `${map.H}:${map.M}:${map.S}`; map.R = `${map.H}:${map.M}`
  return f.replace(/%([YmdHMSbeFTR%])/g, (_, k) => map[k])
}

export const ls: CmdFn = async c => {
  const tsArg = c.args.find(a => a.startsWith('--time-style='))
  if (tsArg) c = { ...c, args: c.args.filter(a => a !== tsArg) }
  const ts = tsArg?.slice('--time-style='.length)
  const style = ts === undefined ? undefined : ts.startsWith('+') ? ts.slice(1) : ts === 'long-iso' ? '%F %R' : ts === 'full-iso' ? '%F %T.000000000 +0000' : ts === 'iso' ? '%m-%d %R' : undefined
  if (ts !== undefined && style === undefined) { c.err.write(`ls: invalid argument '${ts}' for 'time style'\n`); return 2 }
  const when = (mt: number) => (style !== undefined ? strftime(mt, style) : fmtDate(mt))
  const o = getopt(c.args, 'aAlhdRSt1rFiGpUXfcuLsn', '', { all: 'a', 'almost-all': 'A', 'human-readable': 'h', directory: 'd', recursive: 'R', color: 'G', reverse: 'r', classify: 'F', inode: 'i' })
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  const color = o.o.G !== undefined && o.o.G !== 'never' && (c.out.tty || o.o.G === 'always')
  const long = !!o.o.l || !!o.o.n
  const tty = !!c.out.tty
  let targets = o.rest.length ? o.rest : ['.']
  let status = 0
  const counts = long ? linkCounts(c) : new Map<Node, number>()
  const size = (n: Node) => {
    const b = sh.fs.size(n)
    if (!o.o.h) return String(b)
    if (b < 1024) return String(b)
    const u = ['K', 'M', 'G', 'T']
    let v = b / 1024, i = 0
    while (v >= 1024 && i < 3) { v /= 1024; i++ }
    return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u[i]
  }
  let W = { l: 1, o: 0, g: 0, s: 1 }
  const fmtEntry = (name: string, n: Node, path: string): string => {
    let shown = color ? colorize(name, n) : tty ? quoteName(name) : name
    if (o.o.F && !(o.o.p && n.t !== 'd')) shown += n.t === 'd' ? '/' : n.t === 'l' ? '@' : n.m & 0o111 ? '*' : ''
    else if (o.o.p && n.t === 'd') shown += '/'
    if (o.o.i) shown = `${inodeOf(n)} ${shown}`
    if (!long) return shown
    const target = n.t === 'l' ? ` -> ${n.to}` : ''
    const own = o.o.n ? String(USERS[n.o]?.uid ?? 1000) : n.o
    const grp = o.o.n ? String(GROUPS[n.g] ?? 100) : n.g
    void path
    return `${modeString(n)} ${pad(counts.get(n) ?? 1, W.l)} ${own.padEnd(W.o)} ${grp.padEnd(W.g)} ${pad(size(n), W.s)} ${when(n.mt)} ${shown}${target}`
  }
  const sorted = (names: [string, Node][]): [string, Node][] => {
    const r = [...names]
    if (!o.o.U && !o.o.f) {
      r.sort((a, b) => a[0].replace(/^\./, '').toLowerCase().localeCompare(b[0].replace(/^\./, '').toLowerCase(), 'en') || (a[0] < b[0] ? -1 : 1))
      if (o.o.S) r.sort((a, b) => sh.fs.size(b[1]) - sh.fs.size(a[1]))
      if (o.o.t) r.sort((a, b) => b[1].mt - a[1].mt)
      if (o.o.X) r.sort((a, b) => (/\.[^.]*$/.exec(a[0])?.[0] ?? '').localeCompare(/\.[^.]*$/.exec(b[0])?.[0] ?? ''))
    }
    if (o.o.r) r.reverse()
    return r
  }
  const render = (items: [string, Node][], path: string): string => {
    if (long) {
      const own = (n: Node) => (o.o.n ? String(USERS[n.o]?.uid ?? 1000) : n.o)
      const grp = (n: Node) => (o.o.n ? String(GROUPS[n.g] ?? 100) : n.g)
      W = {
        l: Math.max(1, ...items.map(([, n]) => String(counts.get(n) ?? 1).length)), o: Math.max(0, ...items.map(([, n]) => own(n).length)),
        g: Math.max(0, ...items.map(([, n]) => grp(n).length)), s: Math.max(1, ...items.map(([, n]) => size(n).length)),
      }
    }
    const rows = items.map(([nm, n]) => fmtEntry(nm, n, path))
    if (long || !tty || o.o['1']) return rows.map(r => r + '\n').join('')
    if (!rows.length) return ''
    const w = Math.max(...rows.map(plainLen)) + 2
    const cols = Math.max(1, Math.floor(80 / w))
    const nrows = Math.ceil(rows.length / cols)
    let out = ''
    for (let r = 0; r < nrows; r++) {
      let line = ''
      for (let k = 0; k < cols; k++) {
        const i = k * nrows + r
        if (i >= rows.length) break
        line += rows[i] + ' '.repeat(k === cols - 1 || i + nrows >= rows.length ? 0 : w - plainLen(rows[i]))
      }
      out += line.replace(/\s+$/, '') + '\n'
    }
    return out
  }
  const blocks = (items: [string, Node][]) => items.reduce((s, [, n]) => s + (n.t === 'd' ? 4 : Math.ceil(sh.fs.size(n) / 4096) * 4), 0)
  const listDir = (abs: string, label: string, header: boolean, out: string[], gap = false) => {
    const d = sh.fs.lookup(abs)!
    if (!sh.fs.can(d, sh.user, 'r') || !sh.fs.canTraverse(abs, sh.user)) { c.err.write(`ls: cannot open directory '${label}': Permission denied\n`); status = 2; return }
    let ents = Object.entries(d.k!) as [string, Node][]
    if (!o.o.a && !o.o.A) ents = ents.filter(([n]) => !n.startsWith('.'))
    if (o.o.a) ents = [['.', d], ['..', sh.fs.lookup(dirname(abs)) ?? d], ...ents]
    ents = sorted(ents)
    // the blank line separates listings, so a directory that could not be opened leaves none
    if (gap) out.push('\n')
    if (header) out.push(`${label}:\n`)
    if (long || o.o.s) out.push(`total ${blocks(ents)}\n`)
    out.push(render(ents, abs))
    if (o.o.R) for (const [n, node] of ents) if (node.t === 'd' && n !== '.' && n !== '..') listDir((abs === '/' ? '' : abs) + '/' + n, (label === '.' ? '.' : label.replace(/\/$/, '')) + '/' + n, true, out, true)
  }
  const files: [string, Node][] = []
  const dirs: [string, string][] = []
  for (const t of targets) {
    const abs = sh.abs(t)
    // a trailing slash asks for what a link points to
    const slash = t.endsWith('/')
    const n = sh.fs.lookup(abs, slash || (!o.o.d && (!long || o.o.L === true)))
    if (!n) { c.err.write(`ls: cannot access '${t}': No such file or directory\n`); status = 2; continue }
    if (slash && n.t !== 'd') { c.err.write(`ls: cannot access '${t}': Not a directory\n`); status = 2; continue }
    if (n.t === 'd' && !o.o.d) dirs.push([t, abs])
    else if (n.t === 'l' && !o.o.d && !long && sh.fs.lookup(abs)?.t === 'd') dirs.push([t, abs])
    else files.push([t, n])
  }
  const out: string[] = []
  if (files.length) out.push(render(sorted(files), ''))
  dirs.sort((a, b) => (a[0] < b[0] ? -1 : 1))
  dirs.forEach(([label, abs], i) => {
    listDir(abs, label, dirs.length + files.length > 1 || !!o.o.R, out, out.length > 0)
  })
  c.out.write(out.join(''))
  return status
}

export const cat: CmdFn = async c => {
  const o = getopt(c.args, 'nbsAEeTvt')
  if (o.bad) return usageErr(c, o.bad)
  const inp = await inputs(c, o.rest)
  let n = 0
  let blankPrev = false
  let out = ''
  for (const f of inp) {
    let text = f.text
    if (!o.o.n && !o.o.b && !o.o.s && !o.o.A && !o.o.E && !o.o.T && !o.o.e && !o.o.t) { out += text; continue }
    const ls = text.split('\n')
    const endsNl = text.endsWith('\n')
    if (endsNl) ls.pop()
    ls.forEach((l, i) => {
      const blank = l === ''
      if (o.o.s && blank && blankPrev) return
      blankPrev = blank
      let s = l
      if (o.o.T || o.o.A || o.o.t) s = s.replace(/\t/g, '^I')
      if (o.o.E || o.o.A || o.o.e) s += '$'
      if (o.o.b ? !blank : o.o.n) s = pad(++n, 6) + '\t' + s
      out += s + (i < ls.length - 1 || endsNl ? '\n' : '')
    })
    text = ''
  }
  c.out.write(out)
  return 0
}

function confirm(c: Ctx, q: string): Promise<boolean> {
  return c.sh.io.readLine(q + ' ').then(a => /^y/i.test(a ?? ''))
}

function cloneNode(n: Node): Node { return structuredClone(n) }

export const cp: CmdFn = async c => {
  const o = getopt(c.args, 'rRaivufnpTlsd', 't', { recursive: 'r', interactive: 'i', verbose: 'v', force: 'f', archive: 'a', update: 'u', 'no-clobber': 'n', preserve: 'p', 'target-directory': 't' })
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  const rec = o.o.r || o.o.R || o.o.a
  let srcs = o.rest.slice(0, -1)
  let dest = o.rest[o.rest.length - 1]
  if (o.o.t) { srcs = o.rest; dest = String(o.o.t) }
  if (o.rest.length < 2 && !o.o.t) { c.err.write(o.rest.length ? `cp: missing destination file operand after '${o.rest[0]}'\nTry 'cp --help' for more information.\n` : "cp: missing file operand\nTry 'cp --help' for more information.\n"); return 1 }
  const dabs = sh.abs(dest)
  const dnode = sh.fs.lookup(dabs)
  if (srcs.length > 1 && dnode?.t !== 'd') { c.err.write(`cp: target '${dest}' is not a directory\n`); return 1 }
  let st = 0
  for (const s of srcs) {
    const sabs = sh.abs(s)
    const sn = sh.fs.lookup(sabs, !o.o.a && !o.o.d)
    if (!sn) { c.err.write(`cp: cannot stat '${s}': No such file or directory\n`); st = 1; continue }
    if (sn.t === 'd' && !rec) { c.err.write(`cp: -r not specified; omitting directory '${s}'\n`); st = 1; continue }
    const target = dnode?.t === 'd' ? (dabs === '/' ? '' : dabs) + '/' + basename(sabs) : dabs
    if (target === sabs) { c.err.write(`cp: '${s}' and '${dest}' are the same file\n`); st = 1; continue }
    if (target.startsWith(sabs + '/')) { c.err.write(`cp: cannot copy a directory, '${s}', into itself, '${dest}/${basename(sabs)}'\n`); st = 1; continue }
    const existing = sh.fs.lookup(target, false)
    if (existing && o.o.n) continue
    if (existing && o.o.u && existing.mt >= sn.mt) continue
    if (existing && o.o.i && !(await confirm(c, `cp: overwrite '${dnode?.t === 'd' ? dest + '/' + basename(sabs) : dest}'?`))) continue
    try {
      if (existing && existing.t === 'd' && sn.t !== 'd') throw new FsError(E.isdir, target)
      if (sn.t !== 'd' && !sh.fs.can(sn, sh.user, 'r')) throw new FsError(E.perm, s)
      const copy = (src: Node, dst: string, top: boolean) => {
        const n = cloneNode(src)
        if (!o.o.p && !o.o.a) { n.o = sh.user; n.g = sh.user === 'root' ? 'root' : 'users'; n.mt = tick(); if (src.t !== 'd' || top) n.m = src.t === 'f' ? src.m & ~sh.umask & 0o777 | (src.m & 0o111 ? 0 : 0) : src.m }
        else if (!o.o.p || o.o.a) n.mt = o.o.a || o.o.p ? src.mt : tick()
        if (src.t === 'd') {
          n.k = {}
          const ex = sh.fs.lookup(dst)
          if (!ex) sh.fs.put(dst, n, sh.user)
          for (const [k, v] of Object.entries(src.k!)) copy(v, dst + '/' + k, false)
        } else {
          if (existing && top) { const ex = sh.fs.lookup(dst)!; if (!sh.fs.can(ex, sh.user, 'w')) throw new FsError(E.perm, dst); ex.c = n.c; ex.mt = n.mt; return }
          sh.fs.put(dst, n, sh.user)
        }
      }
      copy(sn, target, true)
      if (o.o.v) c.out.write(`'${s}' -> '${dnode?.t === 'd' ? dest.replace(/\/$/, '') + '/' + basename(sabs) : dest}'\n`)
    } catch (e) {
      if (e instanceof FsError) { c.err.write(`cp: cannot create regular file '${dest}': ${e.msg}\n`); st = 1 } else throw e
    }
  }
  return st
}

export const mv: CmdFn = async c => {
  const o = getopt(c.args, 'ivfnuT', 't', { interactive: 'i', verbose: 'v', force: 'f', 'no-clobber': 'n', update: 'u', 'target-directory': 't' })
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  let srcs = o.rest.slice(0, -1)
  let dest = o.rest[o.rest.length - 1]
  if (o.o.t) { srcs = o.rest; dest = String(o.o.t) }
  if (o.rest.length < 2 && !o.o.t) { c.err.write(o.rest.length ? `mv: missing destination file operand after '${o.rest[0]}'\nTry 'mv --help' for more information.\n` : "mv: missing file operand\nTry 'mv --help' for more information.\n"); return 1 }
  const dabs = sh.abs(dest)
  const dnode = sh.fs.lookup(dabs)
  if (srcs.length > 1 && dnode?.t !== 'd') { c.err.write(`mv: target '${dest}' is not a directory\n`); return 1 }
  let st = 0
  for (const s of srcs) {
    const sabs = sh.abs(s)
    const sn = sh.fs.lookup(sabs, false)
    if (!sn) { c.err.write(`mv: cannot stat '${s}': No such file or directory\n`); st = 1; continue }
    const target = dnode?.t === 'd' ? (dabs === '/' ? '' : dabs) + '/' + basename(sabs) : dabs
    if (target === sabs) { c.err.write(`mv: '${s}' and '${dest}' are the same file\n`); st = 1; continue }
    if (target.startsWith(sabs + '/')) { c.err.write(`mv: cannot move '${s}' to a subdirectory of itself, '${dest}/${basename(sabs)}'\n`); st = 1; continue }
    const ex = sh.fs.lookup(target, false)
    if (ex && o.o.n) continue
    if (ex && o.o.u && ex.mt >= sn.mt) continue
    if (ex && o.o.i && !(await confirm(c, `mv: overwrite '${dnode?.t === 'd' ? dest + '/' + basename(sabs) : dest}'?`))) continue
    try {
      if (ex?.t === 'd' && sn.t !== 'd') throw new FsError('cannot overwrite directory with non-directory', target)
      if (ex?.t === 'd' && ex.k && Object.keys(ex.k).length && dnode?.t !== 'd') throw new FsError(E.notempty, target)
      sh.fs.remove(sabs, sh.user)
      sh.fs.put(target, sn, sh.user)
      if (o.o.v) c.out.write(`renamed '${s}' -> '${dnode?.t === 'd' ? dest.replace(/\/$/, '') + '/' + basename(sabs) : dest}'\n`)
    } catch (e) {
      if (e instanceof FsError) { c.err.write(`mv: cannot move '${s}' to '${dest}': ${e.msg}\n`); st = 1 } else throw e
    }
  }
  return st
}

export const rm: CmdFn = async c => {
  const o = getopt(c.args, 'rRfivdI', '', { recursive: 'r', force: 'f', interactive: 'i', verbose: 'v', dir: 'd', 'no-preserve-root': 'N' })
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  if (!o.rest.length) { if (o.o.f) return 0; c.err.write("rm: missing operand\nTry 'rm --help' for more information.\n"); return 1 }
  const rec = o.o.r || o.o.R
  let st = 0
  const del = async (abs: string, label: string): Promise<void> => {
    const n = sh.fs.lookup(abs, false)!
    if (n.t === 'd') {
      if (!rec && !o.o.d) { c.err.write(`rm: cannot remove '${label}': Is a directory\n`); st = 1; return }
      if (!rec && o.o.d && Object.keys(n.k!).length) { c.err.write(`rm: cannot remove '${label}': Directory not empty\n`); st = 1; return }
      if (o.o.i && !(await confirm(c, `rm: descend into directory '${label}'?`))) return
      for (const k of Object.keys(n.k!)) await del((abs === '/' ? '' : abs) + '/' + k, label.replace(/\/$/, '') + '/' + k)
      if (o.o.i && !(await confirm(c, `rm: remove directory '${label}'?`))) return
    } else if (o.o.i && !(await confirm(c, `rm: remove ${n.c === '' ? 'regular empty file' : n.t === 'l' ? 'symbolic link' : 'regular file'} '${label}'?`))) return
    try {
      const parent = sh.fs.lookup(dirname(abs))!
      if (!o.o.f && sh.user !== 'root' && n.t !== 'd' && !sh.fs.can(n, sh.user, 'w') && !o.o.i && sh.fs.can(parent, sh.user, 'w') && n.t === 'f') {
        if (!(await confirm(c, `rm: remove write-protected regular file '${label}'?`))) return
      }
      sh.fs.remove(abs, sh.user)
      if (o.o.v) c.out.write(`removed '${label}'\n`)
    } catch (e) { if (e instanceof FsError) { c.err.write(`rm: cannot remove '${label}': ${e.msg}\n`); st = 1 } else throw e }
  }
  for (const t of o.rest) {
    const abs = sh.abs(t)
    if (abs === '/' && rec) { c.err.write("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n"); st = 1; continue }
    if (/(^|\/)\.\.?$/.test(t)) { c.err.write(`rm: refusing to remove '.' or '..' directory: skipping '${t}'\n`); st = 1; continue }
    if (!sh.fs.lookup(abs, false)) { if (!o.o.f) { c.err.write(`rm: cannot remove '${t}': No such file or directory\n`); st = 1 } continue }
    await del(abs, t)
  }
  return st
}

export const mkfifo: CmdFn = c => {
  const o = getopt(c.args, '', 'm', { mode: 'm' })
  if (o.bad) return usageErr(c, o.bad)
  if (!o.rest.length) { c.err.write("mkfifo: missing operand\nTry 'mkfifo --help' for more information.\n"); return 1 }
  let st = 0
  for (const t of o.rest) {
    const abs = c.sh.abs(t)
    if (c.sh.fs.lookup(abs, false)) { c.err.write(`mkfifo: cannot create fifo '${t}': File exists\n`); st = 1; continue }
    try {
      const n = c.sh.fs.write(abs, '', c.sh.user, false, o.o.m ? parseInt(String(o.o.m), 8) : 0o666 & ~c.sh.umask)
      n.fifo = true
      n.g = c.sh.user === 'root' ? 'root' : n.g
    } catch { c.err.write(`mkfifo: cannot create fifo '${t}': Permission denied\n`); st = 1 }
  }
  return st
}

export const mkdir: CmdFn = c => {
  const o = getopt(c.args, 'pv', 'm', { parents: 'p', verbose: 'v', mode: 'm' })
  if (o.bad) return usageErr(c, o.bad)
  if (!o.rest.length) { c.err.write("mkdir: missing operand\nTry 'mkdir --help' for more information.\n"); return 1 }
  let st = 0
  const mode = o.o.m ? parseInt(String(o.o.m), 8) : 0o777 & ~c.sh.umask
  for (const t of o.rest) {
    const abs = c.sh.abs(t)
    try {
      if (o.o.p) {
        let cur = ''
        for (const p of abs.split('/').filter(Boolean)) {
          cur += '/' + p
          const ex = c.sh.fs.lookup(cur)
          if (!ex) { c.sh.fs.mkdir(cur, c.sh.user, mode); if (o.o.v) c.out.write(`mkdir: created directory '${cur === abs ? t : !t.startsWith('/') && cur.startsWith(c.sh.cwd + '/') ? cur.slice(c.sh.cwd.length + 1) : cur}'\n`) }
          else if (ex.t !== 'd') throw new FsError(E.exist, t)
        }
      } else {
        if (c.sh.fs.lookup(abs, false)) { c.err.write(`mkdir: cannot create directory '${t}': File exists\n`); st = 1; continue }
        const parent = c.sh.fs.lookup(dirname(abs))
        if (!parent) { c.err.write(`mkdir: cannot create directory '${t}': No such file or directory\n`); st = 1; continue }
        if (parent.t !== 'd') { c.err.write(`mkdir: cannot create directory '${t}': Not a directory\n`); st = 1; continue }
        c.sh.fs.mkdir(abs, c.sh.user, mode)
        if (o.o.v) c.out.write(`mkdir: created directory '${t}'\n`)
      }
    } catch (e) { if (e instanceof FsError) { c.err.write(`mkdir: cannot create directory '${t}': ${e.msg}\n`); st = 1 } else throw e }
  }
  return st
}

export const rmdir: CmdFn = c => {
  const o = getopt(c.args, 'pv', '', { parents: 'p' })
  if (!o.rest.length) { c.err.write("rmdir: missing operand\nTry 'rmdir --help' for more information.\n"); return 1 }
  let st = 0
  for (const t of o.rest) {
    let abs = c.sh.abs(t)
    for (;;) {
      const n = c.sh.fs.lookup(abs, false)
      if (!n) { c.err.write(`rmdir: failed to remove '${t}': No such file or directory\n`); st = 1; break }
      if (n.t !== 'd') { c.err.write(`rmdir: failed to remove '${t}': Not a directory\n`); st = 1; break }
      if (Object.keys(n.k!).length) { c.err.write(`rmdir: failed to remove '${t}': Directory not empty\n`); st = 1; break }
      try { c.sh.fs.remove(abs, c.sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`rmdir: failed to remove '${t}': ${e.msg}\n`); st = 1; break } throw e }
      if (!o.o.p) break
      abs = dirname(abs)
      if (abs === '/' || abs === c.sh.cwd) break
    }
  }
  return st
}

export const touch: CmdFn = c => {
  const o = getopt(c.args, 'acm', 'dtr')
  if (!o.rest.length) { c.err.write("touch: missing file operand\nTry 'touch --help' for more information.\n"); return 1 }
  let st = 0
  for (const t of o.rest) {
    const abs = c.sh.abs(t)
    const n = c.sh.fs.lookup(abs)
    try {
      if (!n) {
        if (o.o.c) continue
        c.sh.fs.write(abs, '', c.sh.user, false, 0o666 & ~c.sh.umask)
      } else {
        if (!c.sh.fs.can(n, c.sh.user, 'w') && c.sh.user !== 'root') throw new FsError(E.perm, t)
        n.mt = tick()
      }
      const nn = c.sh.fs.lookup(abs)!
      if (o.o.d) { const d = Date.parse(String(o.o.d)); if (!Number.isNaN(d)) nn.mt = Math.floor(d / 1000) }
      if (o.o.r) { const r = c.sh.fs.lookup(c.sh.abs(String(o.o.r))); if (r) nn.mt = r.mt }
      if (o.o.t) { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/.exec(String(o.o.t)); if (m) nn.mt = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 1000 }
    } catch (e) {
      if (e instanceof FsError) { c.err.write(`touch: cannot touch '${t}': ${e.msg === E.noent ? 'No such file or directory' : e.msg}\n`); st = 1 } else throw e
    }
  }
  return st
}

export const ln: CmdFn = c => {
  const o = getopt(c.args, 'sfvn', '', { symbolic: 's', force: 'f', verbose: 'v' })
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  if (o.rest.length < 1) { c.err.write("ln: missing file operand\nTry 'ln --help' for more information.\n"); return 1 }
  const [target, link = basename(o.rest[0])] = o.rest
  let labs = sh.abs(link)
  const ln_ = sh.fs.lookup(labs)
  if (ln_?.t === 'd') labs = (labs === '/' ? '' : labs) + '/' + basename(target)
  try {
    if (sh.fs.lookup(labs, false)) {
      if (!o.o.f) { c.err.write(`ln: failed to create ${o.o.s ? 'symbolic' : 'hard'} link '${link}': File exists\n`); return 1 }
      sh.fs.remove(labs, sh.user)
    }
    if (o.o.s) sh.fs.symlink(labs, target, sh.user)
    else {
      const t = sh.fs.lookup(sh.abs(target))
      if (!t) { c.err.write(`ln: failed to access '${target}': No such file or directory\n`); return 1 }
      if (t.t === 'd') { c.err.write(`ln: ${target}: hard link not allowed for directory\n`); return 1 }
      sh.fs.put(labs, t, sh.user)
    }
    if (o.o.v) c.out.write(`'${link}' ${o.o.s ? '->' : '=>'} '${target}'\n`)
  } catch (e) { if (e instanceof FsError) { c.err.write(`ln: failed to create ${o.o.s ? 'symbolic' : 'hard'} link '${link}': ${e.msg}\n`); return 1 } throw e }
  return 0
}

function applyMode(spec: string, cur: number, isDir: boolean, umask: number): number | null {
  if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8)
  let m = cur
  for (const clause of spec.split(',')) {
    const r = /^([ugoa]*)([-+=])([rwxXst]*|[ugo])$/.exec(clause)
    if (!r) return null
    const who = r[1] || 'a'
    const op = r[2]
    let bits = 0
    const src = r[3]
    if (/^[ugo]$/.test(src)) {
      const sh = src === 'u' ? 6 : src === 'g' ? 3 : 0
      const perm = (cur >> sh) & 7
      for (const w of who === 'a' ? 'ugo' : who) bits |= perm << (w === 'u' ? 6 : w === 'g' ? 3 : 0)
    } else {
      for (const w of who === 'a' ? 'ugo' : who) {
        const sh = w === 'u' ? 6 : w === 'g' ? 3 : 0
        for (const ch of src) {
          if (ch === 'r') bits |= 4 << sh
          else if (ch === 'w') bits |= 2 << sh
          else if (ch === 'x' || (ch === 'X' && (isDir || cur & 0o111))) bits |= 1 << sh
          else if (ch === 's') bits |= w === 'u' ? 0o4000 : w === 'g' ? 0o2000 : 0
          else if (ch === 't') bits |= 0o1000
        }
      }
    }
    const mask = (who === 'a' ? 0o777 : [...who].reduce((a, w) => a | (7 << (w === 'u' ? 6 : w === 'g' ? 3 : 0)), 0)) | 0o7000
    void umask
    if (op === '+') m |= bits
    else if (op === '-') m &= ~bits
    else m = (m & ~(mask & 0o777 | (src.includes('s') || src.includes('t') ? 0o7000 : 0))) | bits
  }
  return m
}

export const chmod: CmdFn = c => {
  const o = getopt(c.args, 'Rvcf', '', { recursive: 'R', verbose: 'v' })
  const rest = o.rest.length ? o.rest : []
  // a negative mode (-x) is parsed as an option: put it back
  const args = c.args.filter(a => !(a.startsWith('-') && !/^-[Rvcf]+$/.test(a) && a !== '--' && !a.startsWith('--')))
  const modeArg = c.args.find(a => /^[-+=ugoa]*[-+=][rwxXst]*([,][-+=ugoa]*[-+=][rwxXst]*)*$/.test(a) && /[-+=]/.test(a) && a.length > 1 && !/^-[Rvcf]+$/.test(a)) ?? rest[0]
  void args
  if (!modeArg) { c.err.write("chmod: missing operand\nTry 'chmod --help' for more information.\n"); return 1 }
  const files = c.args.filter(a => a !== modeArg && !/^-[Rvcf]+$/.test(a) && !a.startsWith('--'))
  if (!files.length) { c.err.write(`chmod: missing operand after '${modeArg}'\nTry 'chmod --help' for more information.\n`); return 1 }
  let st = 0
  const apply = (abs: string, label: string) => {
    const n = c.sh.fs.lookup(abs)
    if (!n) { c.err.write(`chmod: cannot access '${label}': No such file or directory\n`); st = 1; return }
    if (c.sh.user !== 'root' && n.o !== c.sh.user) { c.err.write(`chmod: changing permissions of '${label}': Operation not permitted\n`); st = 1; return }
    const nm = applyMode(modeArg, n.m, n.t === 'd', c.sh.umask)
    if (nm === null) { c.err.write(`chmod: invalid mode: '${modeArg}'\nTry 'chmod --help' for more information.\n`); st = 1; return }
    const old = n.m
    n.m = nm
    if (o.o.v) c.out.write(`mode of '${label}' ${old === nm ? 'retained as' : 'changed from ' + (old & 0o7777).toString(8).padStart(4, '0') + ' (' + modeString({ ...n, m: old }).slice(1) + ') to'} ${(nm & 0o7777).toString(8).padStart(4, '0')} (${modeString(n).slice(1)})\n`)
    if (o.o.R && n.t === 'd') for (const k of Object.keys(n.k!)) apply((abs === '/' ? '' : abs) + '/' + k, label + '/' + k)
  }
  for (const f of files) apply(c.sh.abs(f), f)
  return st
}

function chown_(kind: 'chown' | 'chgrp'): CmdFn {
  return c => {
    const o = getopt(c.args, 'Rvh')
    const [spec, ...files] = o.rest
    if (!spec || !files.length) { c.err.write(`${kind}: missing operand${spec ? ` after '${spec}'` : ''}\nTry '${kind} --help' for more information.\n`); return 1 }
    let user: string | undefined, group: string | undefined
    if (kind === 'chgrp') group = spec
    else { const [u, g] = spec.split(/[:.]/); user = u || undefined; group = g || undefined }
    if (user && !(user in USERS)) { c.err.write(`chown: invalid user: '${spec}'\nTry 'chown --help' for more information.\n`); return 1 }
    if (group && !(group in GROUPS)) { c.err.write(`${kind}: invalid group: '${spec}'\nTry '${kind} --help' for more information.\n`); return 1 }
    let st = 0
    const apply = (abs: string, label: string) => {
      const n = c.sh.fs.lookup(abs, false)
      if (!n) { c.err.write(`${kind}: cannot access '${label}': No such file or directory\n`); st = 1; return }
      const allowedGroup = kind === 'chgrp' || (!user && group)
      if (c.sh.user !== 'root' && !(allowedGroup && n.o === c.sh.user && ['users', c.sh.user].includes(group ?? ''))) {
        c.err.write(`${kind}: changing ${kind === 'chown' && user ? 'ownership' : 'group'} of '${label}': Operation not permitted\n`); st = 1; return
      }
      if (user) n.o = user
      if (group) n.g = group
      if (o.o.R && n.t === 'd') for (const k of Object.keys(n.k!)) apply((abs === '/' ? '' : abs) + '/' + k, label + '/' + k)
    }
    for (const f of files) apply(c.sh.abs(f), f)
    return st
  }
}
export const chown = chown_('chown')
export const chgrp = chown_('chgrp')

export const stat: CmdFn = c => {
  const o = getopt(c.args, 'Lf', 'c', { format: 'c', 'dereference': 'L' })
  let st = 0
  for (const f of o.rest) {
    const n = c.sh.fs.lookup(c.sh.abs(f), !!o.o.L)
    if (!n) { c.err.write(`stat: cannot statx '${f}': No such file or directory\n`); st = 1; continue }
    const type = n.t === 'd' ? 'directory' : n.t === 'l' ? 'symbolic link' : n.c === '' ? 'regular empty file' : 'regular file'
    const ts = (t: number) => new Date(t * 1000).toISOString().replace('T', ' ').replace('Z', '000000 +0000').replace(/(\.\d{3})\d*/, '$1000000')
    if (o.o.c) {
      c.out.write(String(o.o.c).replace(/%([nsaAUGFyYiuh])/g, (_, k: string) => ({
        n: f, s: String(c.sh.fs.size(n)), a: (n.m & 0o7777).toString(8), A: modeString(n), U: n.o, G: n.g, F: type, y: ts(n.mt), Y: String(n.mt), i: String(inodeOf(n)), u: String(USERS[n.o]?.uid ?? 0), h: '1',
      } as Record<string, string>)[k]) + '\n')
      continue
    }
    const sz = c.sh.fs.size(n)
    c.out.write(`  File: ${f}${n.t === 'l' ? ` -> ${n.to}` : ''}\n  Size: ${String(sz).padEnd(10)}\tBlocks: ${String(Math.ceil(sz / 4096) * 8).padEnd(10)} IO Block: 4096   ${type}\nDevice: 801h/2049d\tInode: ${String(inodeOf(n)).padEnd(10)} Links: 1\nAccess: (${(n.m & 0o7777).toString(8).padStart(4, '0')}/${modeString(n)})  Uid: (${String(USERS[n.o]?.uid ?? 0).padStart(5)}/${n.o.padStart(8)})   Gid: (${String(GROUPS[n.g] ?? 0).padStart(5)}/${n.g.padStart(8)})\nAccess: ${ts(n.mt)}\nModify: ${ts(n.mt)}\nChange: ${ts(n.mt)}\n Birth: -\n`)
  }
  return st
}

export function describe(c: Ctx, abs: string): string {
  const n = c.sh.fs.lookup(abs, false)
  if (!n) return 'cannot open (No such file or directory)'
  if (n.t === 'd') return 'directory'
  if (n.t === 'l') return `symbolic link to ${n.to}`
  if (n.fifo) return 'fifo (named pipe)'
  const t = n.c ?? ''
  if (t === '') return 'empty'
  if (t.startsWith('GZ1\n')) return 'gzip compressed data, from Unix'
  if (t.startsWith('BZ1\n')) return 'bzip2 compressed data, block size = 900k'
  if (t.startsWith('TAR1\n')) return 'POSIX tar archive (GNU)'
  if (t.startsWith('ZIP1\n')) return 'Zip archive data, at least v2.0 to extract'
  if (t.startsWith('ELF\n{"obj"')) return 'ELF 64-bit LSB relocatable, x86-64, version 1 (SYSV), not stripped'
  if (t.startsWith('ELF\n')) return 'ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked'
  if (t.startsWith('JPG\n')) return 'JPEG image data, JFIF standard 1.01'
  if (t.startsWith('PNG\n')) return 'PNG image data, 640 x 480, 8-bit/color RGB, non-interlaced'
  if (t.startsWith('%PDF')) return 'PDF document, version 1.4'
  if (/^#!.*\bbash\b/.test(t)) return 'Bourne-Again shell script, ASCII text executable'
  if (/^#!.*\b(sh|dash)\b/.test(t)) return 'POSIX shell script, ASCII text executable'
  if (/^#!.*python/.test(t)) return 'Python script, ASCII text executable'
  if (/^<!DOCTYPE html|^<html/i.test(t)) return 'HTML document, ASCII text'
  const nonAscii = /[^\x00-\x7f]/.test(t)
  const crlf = /\r\n/.test(t)
  const longLines = t.split('\n').some(l => l.length > 300)
  let d = nonAscii ? 'Unicode text, UTF-8 text' : 'ASCII text'
  if (longLines) d += ', with very long lines (' + Math.max(...t.split('\n').map(l => l.length)) + ')'
  if (/^\s*#\s*include\b|^\s*(int|void)\s+main\s*\(/m.test(t)) d = 'C source, ' + d
  else if (/^[\w.-]+\s*:.*\n\t/m.test(t)) d = 'makefile script, ' + d
  if (crlf) d += ', with CRLF line terminators'
  if (!t.endsWith('\n')) d += ', with no line terminators'.replace(', with no line terminators', t.includes('\n') ? '' : ', with no line terminators')
  return d
}

export const file: CmdFn = c => {
  const o = getopt(c.args, 'bLi', '', { brief: 'b', mime: 'i' })
  if (!o.rest.length) { c.err.write('Usage: file [OPTION...] [FILE...]\n'); return 1 }
  for (const f of o.rest) {
    const abs = c.sh.abs(f)
    let d = describe(c, abs)
    if (o.o.i) { const n = c.sh.fs.lookup(abs); d = n?.t === 'd' ? 'inode/directory; charset=binary' : n?.c === '' ? 'inode/x-empty; charset=binary' : 'text/plain; charset=us-ascii' }
    c.out.write(o.o.b ? d + '\n' : `${f}: ${d}\n`)
  }
  return 0
}

export const basenameCmd: CmdFn = c => {
  const o = getopt(c.args, 'as', 's', { suffix: 's' })
  if (!o.rest.length) { c.err.write("basename: missing operand\nTry 'basename --help' for more information.\n"); return 1 }
  const names = o.o.a || o.o.s ? o.rest : [o.rest[0]]
  const suf = o.o.s ? String(o.o.s) : o.rest[1] && !o.o.a ? o.rest[1] : ''
  for (const n of names) {
    let b = basename(n.replace(/\/+$/, '') || '/')
    if (suf && b.endsWith(suf) && b !== suf) b = b.slice(0, -suf.length)
    c.out.write(b + '\n')
  }
  return 0
}
export const dirnameCmd: CmdFn = c => {
  if (!c.args.length) { c.err.write("dirname: missing operand\nTry 'dirname --help' for more information.\n"); return 1 }
  for (const a of c.args) c.out.write((a.includes('/') ? (dirname(a.replace(/\/+$/, '')) || '/') : '.') + '\n')
  return 0
}
export const realpath: CmdFn = c => {
  const o = getopt(c.args, 'me')
  let st = 0
  for (const a of o.rest) {
    let abs = c.sh.abs(a)
    // resolve symlinks along the path
    const parts = abs.split('/').filter(Boolean)
    let cur = ''
    for (const p of parts) {
      cur += '/' + p
      const n = c.sh.fs.lookup(cur, false)
      if (n?.t === 'l') cur = normalize(n.to!, dirname(cur))
    }
    abs = cur || '/'
    if (!o.o.m && !c.sh.fs.lookup(abs)) { c.err.write(`realpath: ${a}: No such file or directory\n`); st = 1; continue }
    c.out.write(abs + '\n')
  }
  return st
}
export const readlink: CmdFn = c => {
  const o = getopt(c.args, 'fem')
  let st = 0
  for (const a of o.rest) {
    const n = c.sh.fs.lookup(c.sh.abs(a), false)
    if (o.o.f) { c.out.write(c.sh.abs(n?.t === 'l' ? normalize(n.to!, dirname(c.sh.abs(a))) : a) + '\n'); continue }
    if (n?.t !== 'l') { st = 1; continue }
    c.out.write(n.to + '\n')
  }
  return st
}

export const tee: CmdFn = async c => {
  const o = getopt(c.args, 'ai')
  const inp = await inputs(c, [])
  const text = inp[0].text
  let st = 0
  for (const f of o.rest) {
    try { c.sh.fs.write(c.sh.abs(f), text, c.sh.user, !!o.o.a, 0o666 & ~c.sh.umask) } catch (e) { if (e instanceof FsError) { c.err.write(`tee: ${f}: ${e.msg}\n`); st = 1 } else throw e }
  }
  c.out.write(text)
  return st
}

export const mktemp: CmdFn = c => {
  const o = getopt(c.args, 'dqu', 'p', { directory: 'd' })
  const tmpl = o.rest[0] ?? 'tmp.XXXXXXXXXX'
  const name = tmpl.replace(/X+$/, m => Array.from({ length: m.length }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join(''))
  const abs = name.includes('/') ? c.sh.abs(name) : (o.o.p ? c.sh.abs(String(o.o.p)) : '/tmp') + '/' + name
  if (o.o.d) c.sh.fs.mkdir(abs, c.sh.user, 0o700)
  else c.sh.fs.write(abs, '', c.sh.user, false, 0o600)
  c.out.write(abs + '\n')
  return 0
}

// ───────── find ─────────
interface FNode { p: string; n: Node; depth: number }
type Pred = (f: FNode) => boolean | Promise<boolean>

export const find: CmdFn = async c => {
  const sh = c.sh
  const args = [...c.args]
  const paths: string[] = []
  while (args.length && !/^(-.+|!|\(|\))$/.test(args[0])) paths.push(args.shift()!)
  if (!paths.length) paths.push('.')
  let maxdepth = Infinity, mindepth = 0
  let hasAction = false
  let p = 0
  const execs: { cmd: string[]; plus: boolean; batch: string[] }[] = []
  const sizeMatch = (spec: string, n: Node) => {
    const m = /^([+-]?)(\d+)([cwbkMG]?)$/.exec(spec)
    if (!m) throw new Error(`find: invalid argument '${spec}' to '-size'`)
    const unit = { c: 1, w: 2, b: 512, k: 1024, M: 1048576, G: 1073741824, '': 512 }[m[3] as 'c']
    const sz = sh.fs.size(n)
    const units = Math.ceil(sz / unit)
    const v = Number(m[2])
    return m[1] === '+' ? units > v : m[1] === '-' ? units < v : units === v
  }
  const numCmp = (spec: string, val: number) => {
    const m = /^([+-]?)(\d+)$/.exec(spec)
    if (!m) throw new Error(`find: invalid argument '${spec}'`)
    const v = Number(m[2])
    return m[1] === '+' ? val > v : m[1] === '-' ? val < v : val === v
  }
  const out = (s: string) => c.out.write(s)
  function primary(): Pred {
    const t = args[p++]
    if (t === undefined) throw new Error('find: expected an expression')
    const need = () => { const v = args[p++]; if (v === undefined) throw new Error(`find: missing argument to '${t}'`); return v }
    switch (t) {
      case '(': { const e = orExpr(); if (args[p++] !== ')') throw new Error('find: unmatched ( '); return e }
      case '!': case '-not': { const e = primary(); return async f => !(await e(f)) }
      case '-name': { const re = globToRegex(need()); return f => re.test(f.p === '.' ? '.' : f.p.slice(f.p.lastIndexOf('/') + 1)) }
      case '-iname': { const re = new RegExp(globToRegex(need()).source, 'is'); return f => re.test(f.p.slice(f.p.lastIndexOf('/') + 1)) }
      case '-path': case '-wholename': { const re = globToRegex(need()); return f => re.test(f.p) }
      case '-regex': case '-iregex': { const ci = t === '-iregex'; const re = new RegExp('^(?:' + toRegex(need(), false).source + ')$', ci ? 'i' : ''); return f => re.test(f.p) } // like GNU find: the pattern matches the whole path, BRE syntax with \| \( \)
      case '-type': { const ty = need(); return f => ({ f: 'f', d: 'd', l: 'l' } as Record<string, string>)[ty] === f.n.t }
      case '-size': { const s = need(); return f => sizeMatch(s, f.n) }
      case '-empty': return f => (f.n.t === 'f' ? (f.n.c ?? '') === '' : f.n.t === 'd' && !Object.keys(f.n.k!).length)
      case '-mtime': { const s = need(); return f => numCmp(s, Math.floor((nowSec() - f.n.mt) / 86400)) }
      case '-mmin': { const s = need(); return f => numCmp(s, Math.floor((nowSec() - f.n.mt) / 60)) }
      case '-newer': { const ref = sh.fs.lookup(sh.abs(need())); return f => !!ref && f.n.mt > ref.mt }
      case '-perm': {
        const s = need()
        const spec = s.replace(/^[-/]/, '')
        const mode = /^[0-7]+$/.test(spec) ? parseInt(spec, 8) : (applyMode(spec, 0, false, 0) ?? 0) // u+x, g+w … as in chmod
        return f => (s.startsWith('-') ? (f.n.m & mode) === mode : s.startsWith('/') ? (f.n.m & mode) !== 0 : (f.n.m & 0o7777) === mode)
      }
      case '-user': { const u = need(); return f => f.n.o === u }
      case '-group': { const g = need(); return f => f.n.g === g }
      case '-executable': return f => sh.fs.can(f.n, sh.user, 'x')
      case '-readable': return f => sh.fs.can(f.n, sh.user, 'r')
      case '-writable': return f => sh.fs.can(f.n, sh.user, 'w')
      case '-maxdepth': maxdepth = Number(need()); return () => true
      case '-mindepth': mindepth = Number(need()); return () => true
      case '-true': return () => true
      case '-false': return () => false
      case '-print': hasAction = true; return f => { out(f.p + '\n'); return true }
      case '-print0': hasAction = true; return f => { out(f.p + '\0'); return true }
      case '-ls': hasAction = true; return f => { out(`${String(inodeOf(f.n)).padStart(7)} ${String(Math.ceil(sh.fs.size(f.n) / 1024)).padStart(4)} ${modeString(f.n)} 1 ${f.n.o} ${f.n.g} ${String(sh.fs.size(f.n)).padStart(8)} ${fmtDate(f.n.mt)} ${f.p}\n`); return true }
      case '-prune': return f => { pruned.add(f.p); return true }
      case '-delete': hasAction = true; return f => { try { sh.fs.remove(sh.abs(f.p), sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`find: cannot delete '${f.p}': ${e.msg}\n`); return false } throw e } return true }
      case '-exec': case '-execdir': case '-ok': {
        hasAction = true
        const cmd: string[] = []
        while (args[p] !== undefined && args[p] !== ';' && args[p] !== '+') cmd.push(args[p++])
        const plus = args[p++] === '+'
        const rec = { cmd, plus, batch: [] as string[] }
        execs.push(rec)
        return async f => {
          if (rec.plus) { rec.batch.push(f.p); return true }
          const argv = cmd.map(a => a.replaceAll('{}', f.p))
          if (t === '-ok') { c.out.write(`< ${argv.join(' ')} ... ${f.p} > ? `); const a = await sh.io.readLine(''); if (!/^y/i.test(a ?? '')) return false }
          const code = await sh.invoke(argv, c.io)
          return code === 0
        }
      }
      default: throw new Error(`find: unknown predicate '${t}'`)
    }
  }
  const pruned = new Set<string>()
  function andExpr(): Pred {
    const list: Pred[] = [primary()]
    while (p < args.length && args[p] !== '-o' && args[p] !== '-or' && args[p] !== ')') {
      if (args[p] === '-a' || args[p] === '-and') p++
      list.push(primary())
    }
    return async f => { for (const e of list) if (!(await e(f))) return false; return true }
  }
  function orExpr(): Pred {
    const list: Pred[] = [andExpr()]
    while (args[p] === '-o' || args[p] === '-or') { p++; list.push(andExpr()) }
    return async f => { for (const e of list) if (await e(f)) return true; return false }
  }
  let expr: Pred
  try {
    expr = args.length ? orExpr() : () => true
    if (p < args.length) throw new Error(`find: paths must precede expression: '${args[p]}'`)
  } catch (e) { c.err.write(`${(e as Error).message}\n`); return 1 }
  let st = 0
  for (const root of paths) {
    const abs = sh.abs(root)
    if (!sh.fs.lookup(abs, false)) { c.err.write(`find: ‘${root}’: No such file or directory\n`); st = 1; continue }
    const visit = async (p: string, label: string, depth: number): Promise<void> => {
      const n = sh.fs.lookup(p, false)!
      if (depth > maxdepth) return
      const f = { p: label, n, depth }
      if (depth >= mindepth) {
        const r = await expr(f)
        if (!hasAction && r) out(label + '\n')
      }
      if (n.t === 'd' && !pruned.has(label) && depth < maxdepth) {
        if (!sh.fs.can(n, sh.user, 'r')) { c.err.write(`find: ‘${label}’: Permission denied\n`); st = 1; return }
        for (const k of Object.keys(n.k!).sort()) await visit((p === '/' ? '' : p) + '/' + k, (label.endsWith('/') ? label : label + '/') + k, depth + 1)
      }
    }
    await visit(abs, root, 0)
  }
  for (const e of execs) if (e.plus && e.batch.length) {
    const argv = e.cmd.flatMap(a => (a === '{}' ? e.batch : [a]))
    const code = await sh.invoke(argv, c.io)
    if (code) st = 1
  }
  return st
}

export const tree: CmdFn = c => {
  const o = getopt(c.args, 'adfL', 'L', { all: 'a' })
  const root = o.rest[0] ?? '.'
  const abs = c.sh.abs(root)
  const n = c.sh.fs.lookup(abs)
  if (!n) { c.out.write(`${root} [error opening dir]\n\n0 directories, 0 files\n`); return 2 }
  const maxd = o.o.L ? Number(o.o.L) : Infinity
  let dirs = 0, files = 0
  c.out.write(root + '\n')
  const rec = (node: Node, prefix: string, depth: number) => {
    if (node.t !== 'd' || depth >= maxd) return
    let names = Object.keys(node.k!).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    if (!o.o.a) names = names.filter(x => !x.startsWith('.'))
    if (o.o.d) names = names.filter(x => node.k![x].t === 'd')
    names.forEach((nm, i) => {
      const ch = node.k![nm]
      const last = i === names.length - 1
      c.out.write(`${prefix}${last ? '└── ' : '├── '}${nm}${ch.t === 'l' ? ' -> ' + ch.to : ''}\n`)
      if (ch.t === 'd') { dirs++; rec(ch, prefix + (last ? '    ' : '│   '), depth + 1) } else files++
    })
  }
  rec(n, '', 0)
  c.out.write(`\n${dirs} director${dirs === 1 ? 'y' : 'ies'}${o.o.d ? '' : `, ${files} file${files === 1 ? '' : 's'}`}\n`)
  return 0
}

export const du: CmdFn = c => {
  const o = getopt(c.args, 'hscakxb', 'd', { 'human-readable': 'h', summarize: 's', total: 'c', 'max-depth': 'd', 'apparent-size': 'b' })
  const targets = o.rest.length ? o.rest : ['.']
  const human = (kb: number) => {
    if (kb < 1024) return kb + 'K'
    const u = ['K', 'M', 'G']
    let v = kb, i = 0
    while (v >= 1024 && i < 2) { v /= 1024; i++ }
    return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u[i]
  }
  const fmt = (b: number) => (o.o.b ? String(b) : o.o.h ? human(b) : String(b))
  const maxd = o.o.d !== undefined ? Number(o.o.d) : o.o.s ? 0 : Infinity
  let total = 0
  let st = 0
  for (const t of targets) {
    const abs = c.sh.abs(t)
    if (!c.sh.fs.lookup(abs, false)) { c.err.write(`du: cannot access '${t}': No such file or directory\n`); st = 1; continue }
    const rec = (p: string, label: string, depth: number): number => {
      const n = c.sh.fs.lookup(p, false)!
      let kb = n.t === 'd' ? 4 : Math.max(0, Math.ceil(c.sh.fs.size(n) / 4096) * 4)
      if (o.o.b) kb = c.sh.fs.size(n)
      if (n.t === 'd') for (const k of Object.keys(n.k!).sort()) kb += rec((p === '/' ? '' : p) + '/' + k, label.replace(/\/$/, '') + '/' + k, depth + 1)
      if ((n.t === 'd' && depth <= maxd) || (o.o.a && depth <= maxd) || depth === 0) c.out.write(`${fmt(kb)}\t${label}\n`)
      return kb
    }
    total += rec(abs, t, 0)
  }
  if (o.o.c) c.out.write(`${fmt(total)}\ttotal\n`)
  return st
}

export const locate: CmdFn = c => {
  const o = getopt(c.args, 'icbn', 'n')
  if (!o.rest.length) { c.err.write('locate: no pattern to search for specified\n'); return 1 }
  const pats = o.rest.map(p => (/[*?[]/.test(p) ? globToRegex(p) : new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), o.o.i ? 'i' : '')))
  const hits: string[] = []
  c.sh.fs.walk('/', p => { if (p !== '/' && pats.some(re => re.test(p))) hits.push(p) })
  if (o.o.c) { c.out.write(hits.length + '\n'); return hits.length ? 0 : 1 }
  const lim = o.o.n ? Number(o.o.n) : Infinity
  hits.slice(0, lim).forEach(h => c.out.write(h + '\n'))
  return hits.length ? 0 : 1
}

export const filesCommands: Record<string, CmdFn> = {
  ls, cat, cp, mv, rm, mkdir, mkfifo, rmdir, touch, ln, chmod, chown, chgrp, stat, file, basename: basenameCmd, dirname: dirnameCmd,
  realpath, readlink, tee, mktemp, find, tree, du, locate,
}
void [newDir, newFile, lines]
