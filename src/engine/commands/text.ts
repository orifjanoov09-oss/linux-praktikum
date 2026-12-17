import type { CmdFn, Ctx } from '../shell'
import { FsError } from '../vfs'
import { getopt, usageErr, inputs, lines, pad } from './util'

/** Word character, including Cyrillic (JS \\w only knows Latin). */
export const WCH = '[A-Za-z0-9_\\u0400-\\u04FF]'
const NWCH = '[^A-Za-z0-9_\\u0400-\\u04FF]'
const BOUND = `(?:(?<=${WCH})(?!${WCH})|(?<!${WCH})(?=${WCH}))`

/** POSIX BRE/ERE regular expression to JS RegExp. */
export function toRegex(pat: string, ere: boolean, flags = ''): RegExp {
  let r = ''
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i]
    if (c === '\\' && i + 1 < pat.length) {
      const n = pat[++i]
      if (!ere && '(){}|+?'.includes(n)) r += n
      else if (n === '<') r += `(?<!${WCH})(?=${WCH})`
      else if (n === '>') r += `(?<=${WCH})(?!${WCH})`
      else if (n === 'w') r += WCH
      else if (n === 'W') r += NWCH
      else if (n === 'b') r += BOUND
      else if (n === 'B') r += `(?!${BOUND})`
      else if (n === 's' || n === 'S' || n === 'd') r += '\\' + n
      else r += /[0-9]/.test(n) ? '\\' + n : n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
    } else if (c === '[') {
      let j = i + 1
      if (pat[j] === '^') j++
      if (pat[j] === ']') j++
      while (j < pat.length && pat[j] !== ']') { if (pat[j] === '[' && pat[j + 1] === ':') j = pat.indexOf(':]', j) + 1; j++ }
      let body = pat.slice(i + 1, j)
      body = body.replace(/\[:(\w+):\]/g, (_, k) => ({ alpha: 'a-zA-Z\u0430-\u044f\u0410-\u042f\u0451\u0401', digit: '0-9', alnum: 'a-zA-Z\u0430-\u044f\u0410-\u042f\u0451\u04010-9', upper: 'A-Z\u0410-\u042f\u0401', lower: 'a-z\u0430-\u044f\u0451', space: '\\s', punct: '!-\\/:-@\\[-`{-~', blank: ' \\t', xdigit: '0-9a-fA-F' } as Record<string, string>)[k] ?? '')
      body = body.replace(/\\/g, '\\\\').replace(/\\\\([sdwSDW])/g, '\\$1')
      r += '[' + body + ']'
      i = j
    } else if (!ere && '(){}|+?'.includes(c)) r += '\\' + c
    else if (c === '^' && !ere && i > 0 && !/^[(|]$/.test(pat[i - 1] ?? '')) r += '\\^'
    else if (c === '$' && !ere && i < pat.length - 1 && !/^[)|]|\\$/.test(pat.slice(i + 1, i + 2))) r += '\\$'
    else if (c === '*' && !ere && (i === 0 || pat[i - 1] === '(')) r += '\\*'
    else if (c === '/') r += '\\/'
    else r += c
  }
  try { return new RegExp(r, flags) } catch { throw new Error(`Invalid regular expression: ${pat}`) }
}

// ───────── grep ─────────
const grepImpl = (mode: 'g' | 'e' | 'f'): CmdFn => async c => {
  const o = getopt(c.args, 'ivcnlLrRwxEFHhosqPzIaT', 'eAfBCm', { 'ignore-case': 'i', 'invert-match': 'v', count: 'c', 'line-number': 'n', 'files-with-matches': 'l', recursive: 'r', 'word-regexp': 'w', 'line-regexp': 'x', 'extended-regexp': 'E', 'fixed-strings': 'F', 'with-filename': 'H', 'no-filename': 'h', 'only-matching': 'o', quiet: 'q', color: 'G', colour: 'G', 'max-count': 'm', 'after-context': 'A', 'before-context': 'B', context: 'C', regexp: 'e', 'files-without-match': 'L', silent: 'q', 'perl-regexp': 'P' }, '')
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  let pats = o.m.e ?? []
  let files = o.rest
  if (!pats.length) {
    if (!files.length) { c.err.write(`Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n`); return 2 }
    pats = [files.shift()!]
  }
  if (o.o.f) { try { pats = lines(sh.fs.read(sh.abs(String(o.o.f)), sh.user)) } catch { c.err.write(`grep: ${o.o.f}: No such file or directory\n`); return 2 } }
  pats = pats.flatMap(p => p.split('\n'))
  const fixed = mode === 'f' || !!o.o.F
  const ere = mode === 'e' || !!o.o.E || !!o.o.P
  let re: RegExp
  try {
    const parts = pats.map(p => {
      let s = fixed ? p.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') : toRegex(p, ere).source
      if (o.o.w) s = `(?<!${WCH})(?:${s})(?!${WCH})`
      if (o.o.x) s = `^(?:${s})$`
      return s
    })
    re = new RegExp(parts.length > 1 ? parts.map(p => `(?:${p})`).join('|') : parts[0] ?? '', (o.o.i ? 'i' : '') + 'g')
  } catch (e) { c.err.write(`grep: ${(e as Error).message.includes('Unmatched') || (e as Error).message.includes('Invalid') ? 'Unmatched ( or \\(' : (e as Error).message}\n`); return 2 }
  const rec = o.o.r || o.o.R
  const color = o.o.G !== undefined && o.o.G !== 'never' && (c.out.tty || o.o.G === 'always')
  const ctxA = Number(o.o.A ?? o.o.C ?? 0), ctxB = Number(o.o.B ?? o.o.C ?? 0)
  const maxc = o.o.m !== undefined ? Number(o.o.m) : Infinity
  // list of sources
  const sources: { name: string; text: string }[] = []
  let err = false
  const addFile = (abs: string, label: string) => {
    const n = sh.fs.lookup(abs)
    if (!n) { if (!o.o.s) c.err.write(`grep: ${label}: No such file or directory\n`); err = true; return }
    if (n.t === 'd') {
      if (rec) { for (const k of Object.keys(n.k!).sort()) addFile((abs === '/' ? '' : abs) + '/' + k, label.replace(/\/$/, '') + '/' + k) }
      else if (!o.o.s) c.err.write(`grep: ${label}: Is a directory\n`)
      return
    }
    try { sources.push({ name: label, text: sh.fs.read(abs, sh.user) }) } catch (e) { if (e instanceof FsError) { if (!o.o.s) c.err.write(`grep: ${label}: ${e.msg}\n`); err = true } else throw e }
  }
  if (!files.length) {
    if (rec) addFile(sh.cwd, '.')
    else sources.push(...(await inputs(c, [])).map(s => ({ ...s, name: '(standard input)' })))
  } else for (const f of files) { if (f === '-') sources.push({ name: '(standard input)', text: c.stdin?.rest() ?? '' }); else addFile(sh.abs(f), f) }
  const multi = (files.length > 1 || (rec && !!files.length) || (rec && !files.length)) && !o.o.h || !!o.o.H
  let any = false
  const cs = (s: string, code: string) => (color ? `\x1b[${code}m\x1b[K${s}\x1b[m\x1b[K` : s)
  const sep = color ? '\x1b[36m\x1b[K:\x1b[m\x1b[K' : ':'
  for (const src of sources) {
    const ls = lines(src.text)
    let count = 0
    const printed = new Set<number>()
    const emit = (i: number, isMatch: boolean) => {
      printed.add(i)
      let l = ls[i]
      if (isMatch && color && !o.o.v) l = l.replace(re, m => `\x1b[01;31m\x1b[K${m}\x1b[m\x1b[K`)
      const pre = (multi ? cs(src.name, '35') + (isMatch ? sep : '-') : '') + (o.o.n ? cs(String(i + 1), '32') + (isMatch ? sep : '-') : '')
      c.out.write(pre + l + '\n')
    }
    let lastPrinted = -1
    for (let i = 0; i < ls.length && count < maxc; i++) {
      re.lastIndex = 0
      const hit = re.test(ls[i]) !== !!o.o.v
      re.lastIndex = 0
      if (!hit) continue
      count++
      any = true
      if (o.o.q) return 0
      if (o.o.l || o.o.L || o.o.c) continue
      if (o.o.o && !o.o.v) {
        let m: RegExpExecArray | null
        re.lastIndex = 0
        while ((m = re.exec(ls[i]))) {
          if (m[0] === '') { re.lastIndex++; continue } // empty match: move on, like GNU grep
          c.out.write((multi ? src.name + ':' : '') + (o.o.n ? i + 1 + ':' : '') + (color ? `\x1b[01;31m\x1b[K${m[0]}\x1b[m\x1b[K` : m[0]) + '\n')
        }
        continue
      }
      if (ctxB || ctxA) {
        if (lastPrinted >= 0 && i - ctxB > lastPrinted + 1) c.out.write('--\n')
        for (let k = Math.max(lastPrinted + 1, i - ctxB); k < i; k++) if (!printed.has(k)) emit(k, false)
      }
      if (!printed.has(i)) emit(i, true)
      lastPrinted = i
      for (let k = 1; k <= ctxA && i + k < ls.length; k++) {
        re.lastIndex = 0
        if (re.test(ls[i + k]) !== !!o.o.v) break
        re.lastIndex = 0
        if (!printed.has(i + k)) { emit(i + k, false); lastPrinted = i + k }
      }
    }
    if (o.o.c) c.out.write((multi ? src.name + ':' : '') + count + '\n')
    if (o.o.l && count) c.out.write(src.name + '\n')
    if (o.o.L && !count) c.out.write(src.name + '\n')
  }
  return any ? 0 : err ? 2 : 1
}

// ───────── head / tail ─────────
export const head: CmdFn = async c => {
  const o = getopt(c.args, 'qv', 'nc', { lines: 'n', bytes: 'c', quiet: 'q' }, 'n')
  if (o.bad) return usageErr(c, o.bad)
  const inp = await inputs(c, o.rest)
  const n = o.o.n !== undefined ? Number(o.o.n) : 10
  inp.forEach((f, i) => {
    if ((inp.length > 1 && !o.o.q) || o.o.v) c.out.write(`${i ? '\n' : ''}==> ${f.name} <==\n`)
    if (o.o.c) { c.out.write(f.text.slice(0, Number(o.o.c))); return }
    const ls = lines(f.text)
    c.out.write((n < 0 ? ls.slice(0, n) : ls.slice(0, n)).join('\n') + (ls.length ? '\n' : ''))
  })
  return 0
}
export const tail: CmdFn = async c => {
  const o = getopt(c.args, 'qvf', 'nc', { lines: 'n', bytes: 'c', follow: 'f' }, 'n')
  if (o.bad) return usageErr(c, o.bad)
  const inp = await inputs(c, o.rest)
  const spec = String(o.o.n ?? '10')
  inp.forEach((f, i) => {
    if (inp.length > 1 && !o.o.q) c.out.write(`${i ? '\n' : ''}==> ${f.name} <==\n`)
    if (o.o.c) { c.out.write(f.text.slice(-Number(o.o.c))); return }
    const ls = lines(f.text)
    const r = spec.startsWith('+') ? ls.slice(Number(spec.slice(1)) - 1) : ls.slice(Math.max(0, ls.length - Number(spec)))
    c.out.write(r.join('\n') + (r.length ? '\n' : ''))
  })
  if (o.o.f) await c.sh.sleep(3600_000)
  return 0
}

export const wc: CmdFn = async c => {
  const o = getopt(c.args, 'lwcmL', '', { lines: 'l', words: 'w', bytes: 'c', chars: 'm' })
  if (o.bad) return usageErr(c, o.bad)
  const inp = await inputs(c, o.rest)
  const any = o.o.l || o.o.w || o.o.c || o.o.m || o.o.L
  const rows = inp.map(f => {
    const t = f.text
    return { name: f.name === '-' ? '' : f.name, l: (t.match(/\n/g) ?? []).length, w: (t.match(/\S+/g) ?? []).length, c: new TextEncoder().encode(t).length, m: [...t].length, L: Math.max(0, ...t.split('\n').map(x => x.length)) }
  })
  const tot = rows.reduce((a, r) => ({ name: 'total', l: a.l + r.l, w: a.w + r.w, c: a.c + r.c, m: a.m + r.m, L: Math.max(a.L, r.L) }), { name: 'total', l: 0, w: 0, c: 0, m: 0, L: 0 })
  const all = rows.length > 1 ? [...rows, tot] : rows
  const width = any && !(Number(!!o.o.l) + Number(!!o.o.w) + Number(!!o.o.c) + Number(!!o.o.m) + Number(!!o.o.L) > 1) && all.length === 1 ? 0 : Math.max(...all.flatMap(r => [r.l, r.w, r.c].map(v => String(v).length)))
  for (const r of all) {
    const cols: number[] = []
    if (!any || o.o.l) cols.push(r.l)
    if (!any || o.o.w) cols.push(r.w)
    if (!any || o.o.m) cols.push(r.m)
    if (!any || o.o.c) { if (!o.o.m || o.o.c) cols.push(r.c) }
    if (o.o.L) cols.push(r.L)
    if (o.o.m && !o.o.c) { /* characters instead of bytes */ }
    const shown = !any ? [r.l, r.w, r.c] : cols
    c.out.write(shown.map(v => pad(v, width || 0)).join(' ') + (r.name ? ' ' + r.name : '') + '\n')
  }
  return 0
}

// ───────── sort / uniq / cut / paste / tr ─────────
export const sort: CmdFn = async c => {
  const o = getopt(c.args, 'nrufbhVMcsRz', 'kto', { 'numeric-sort': 'n', reverse: 'r', unique: 'u', 'ignore-case': 'f', 'key': 'k', 'field-separator': 't', 'human-numeric-sort': 'h', 'version-sort': 'V', output: 'o', 'ignore-leading-blanks': 'b', 'month-sort': 'M' })
  if (o.bad) return usageErr(c, o.bad)
  const inp = await inputs(c, o.rest)
  let ls = inp.flatMap(f => lines(f.text))
  const sep = o.o.t !== undefined ? String(o.o.t) : null
  const keys = (o.m.k ?? []).map(k => {
    const m = /^(\d+)(?:\.(\d+))?(?:,(\d+)(?:\.(\d+))?)?([a-zA-Z]*)$/.exec(k)
    return m ? { s: Number(m[1]), e: m[3] ? Number(m[3]) : Number(m[1]), flags: m[5] } : { s: 1, e: 1, flags: '' }
  })
  const field = (l: string, s: number, e: number) => {
    const parts = sep !== null ? l.split(sep) : l.split(/(?<=\S)(?=\s)/).map(x => x)
    if (sep !== null) return parts.slice(s - 1, e).join(sep)
    const toks = l.match(/\s*\S*/g)!.filter(x => x !== '')
    return toks.slice(s - 1, e).join('')
  }
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
  const hnum = (s: string) => { const m = /^\s*([-+]?\d+(?:\.\d+)?)([KMGTkmgt]?)/.exec(s); return m ? Number(m[1]) * ({ '': 1, K: 1e3, M: 1e6, G: 1e9, T: 1e12 } as Record<string, number>)[m[2].toUpperCase()] : 0 }
  const gflags = ['n', 'h', 'M', 'V', 'f', 'b'].filter(k => o.o[k]).join('')
  const cmpOne = (a: string, b: string, f0: string) => {
    const f = f0 || gflags
    if (f.includes('b')) { a = a.replace(/^\s+/, ''); b = b.replace(/^\s+/, '') }
    if (f.includes('n')) { const x = parseFloat(a) || 0, y = parseFloat(b) || 0; return x - y }
    if (f.includes('h')) return hnum(a) - hnum(b)
    if (f.includes('M')) return MONTHS.indexOf(a.trim().slice(0, 3).toUpperCase()) - MONTHS.indexOf(b.trim().slice(0, 3).toUpperCase())
    if (f.includes('V')) return a.localeCompare(b, 'en', { numeric: true })
    if (f.includes('f')) { a = a.toUpperCase(); b = b.toUpperCase() }
    // C locale: byte-wise comparison
    return a < b ? -1 : a > b ? 1 : 0
  }
  const cmp = (a: string, b: string): number => {
    if (keys.length) {
      for (const k of keys) {
        let r = cmpOne(field(a, k.s, k.e), field(b, k.s, k.e), k.flags)
        if (k.flags.includes('r')) r = -r
        if (r) return r
      }
      return o.o.r ? 0 : 0
    }
    return cmpOne(a, b, '')
  }
  if (o.o.c) { for (let i = 1; i < ls.length; i++) if (cmp(ls[i - 1], ls[i]) > 0) { c.err.write(`sort: -:${i + 1}: disorder: ${ls[i]}\n`); return 1 } return 0 }
  ls = ls.map((l, i) => [l, i] as [string, number]).sort((x, y) => cmp(x[0], y[0]) || (keys.length && !o.o.s ? (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0) : 0) || x[1] - y[1]).map(x => x[0])
  if (o.o.r) ls.reverse()
  if (o.o.u) ls = ls.filter((l, i) => i === 0 || cmp(ls[i - 1], l) !== 0)
  const text = ls.map(l => l + '\n').join('')
  if (o.o.o) { c.sh.fs.write(c.sh.abs(String(o.o.o)), text, c.sh.user); return 0 }
  c.out.write(text)
  return 0
}

export const uniq: CmdFn = async c => {
  const o = getopt(c.args, 'cdui', 'fsw', { count: 'c', repeated: 'd', unique: 'u', 'ignore-case': 'i' })
  if (o.bad) return usageErr(c, o.bad)
  const inp = await inputs(c, o.rest.slice(0, 1))
  const ls = lines(inp[0]?.text ?? '')
  const key = (l: string) => { let k = l; if (o.o.f) k = k.split(/\s+/).slice(Number(o.o.f)).join(' '); if (o.o.s) k = k.slice(Number(o.o.s)); if (o.o.i) k = k.toLowerCase(); return k }
  const groups: { l: string; n: number }[] = []
  for (const l of ls) { const g = groups[groups.length - 1]; if (g && key(g.l) === key(l)) g.n++; else groups.push({ l, n: 1 }) }
  for (const g of groups) {
    if (o.o.d && g.n < 2) continue
    if (o.o.u && g.n > 1) continue
    c.out.write((o.o.c ? pad(g.n, 7) + ' ' : '') + g.l + '\n')
  }
  return 0
}

function ranges(spec: string): ((i: number) => boolean) {
  const rs = spec.split(',').map(p => { const m = /^(\d*)(-?)(\d*)$/.exec(p)!; return { a: m[1] ? Number(m[1]) : 1, b: m[2] ? (m[3] ? Number(m[3]) : Infinity) : Number(m[1]) } })
  return i => rs.some(r => i >= r.a && i <= r.b)
}
export const cut: CmdFn = async c => {
  const o = getopt(c.args, 's', 'dfcb', { delimiter: 'd', fields: 'f', characters: 'c', bytes: 'b', 'only-delimited': 's', 'output-delimiter': 'O' })
  if (o.bad) return usageErr(c, o.bad)
  if (!o.o.f && !o.o.c && !o.o.b) { c.err.write('cut: you must specify a list of bytes, characters, or fields\nTry \'cut --help\' for more information.\n'); return 1 }
  const inp = await inputs(c, o.rest)
  const delim = o.o.d !== undefined ? String(o.o.d) : '\t'
  const sel = ranges(String(o.o.f ?? o.o.c ?? o.o.b))
  for (const f of inp) for (const l of lines(f.text)) {
    if (o.o.f) {
      if (!l.includes(delim)) { if (!o.o.s) c.out.write(l + '\n'); continue }
      c.out.write(l.split(delim).filter((_, i) => sel(i + 1)).join(delim) + '\n')
    } else c.out.write([...l].filter((_, i) => sel(i + 1)).join('') + '\n')
  }
  return 0
}
export const paste: CmdFn = async c => {
  const o = getopt(c.args, 's', 'd')
  const d = o.o.d ? String(o.o.d) : '\t'
  const inp = await inputs(c, o.rest)
  const cols = inp.map(f => lines(f.text))
  if (o.o.s) { for (const col of cols) c.out.write(col.join(d) + '\n'); return 0 }
  const n = Math.max(0, ...cols.map(x => x.length))
  for (let i = 0; i < n; i++) c.out.write(cols.map(col => col[i] ?? '').join(d) + '\n')
  return 0
}
function expandSet(s: string): string[] {
  const out: string[] = []
  s = s.replace(/\[:(\w+):\]/g, (_, k) => ({ lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digit: '0123456789', alpha: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', alnum: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', space: ' \t\n\r', punct: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' } as Record<string, string>)[k] ?? '')
  for (let i = 0; i < s.length; i++) {
    let ch = s[i]
    if (ch === '\\' && i + 1 < s.length) { const n = s[++i]; ch = n === 'n' ? '\n' : n === 't' ? '\t' : n === 'r' ? '\r' : n }
    if (s[i + 1] === '-' && i + 2 < s.length) {
      const e = s[i + 2]
      for (let k = ch.charCodeAt(0); k <= e.charCodeAt(0); k++) out.push(String.fromCharCode(k))
      i += 2
    } else out.push(ch)
  }
  return out
}
export const tr: CmdFn = async c => {
  const o = getopt(c.args, 'dsc', '', { delete: 'd', 'squeeze-repeats': 's', complement: 'c' })
  const [a, b] = o.rest
  if (!a) { c.err.write("tr: missing operand\nTry 'tr --help' for more information.\n"); return 1 }
  const text = (await inputs(c, [])).map(f => f.text).join('')
  let A = expandSet(a)
  const B = b ? expandSet(b) : []
  const inA = (ch: string) => (o.o.c ? !A.includes(ch) : A.includes(ch))
  let out = ''
  let prev = ''
  for (const ch of text) {
    let r: string | null = ch
    if (inA(ch)) {
      if (o.o.d) r = null
      else if (B.length) r = o.o.c ? B[B.length - 1] : B[Math.min(A.indexOf(ch), B.length - 1)]
    }
    if (r !== null && o.o.s && r === prev && (b ? inA(ch) : inA(ch))) continue
    if (r !== null) { out += r; prev = r } else prev = ''
  }
  c.out.write(out)
  A = []
  return 0
}

// ───────── sed ─────────
interface SedCmd { a1?: SedAddr; a2?: SedAddr; neg: boolean; cmd: string; re?: RegExp; rep?: string; g?: boolean; p?: boolean; text?: string; map?: [string, string]; pnum?: number; label?: string }
type SedAddr = { n?: number; re?: RegExp; last?: boolean; step?: [number, number] }
function parseSed(script: string, ere: boolean): SedCmd[] {
  const cmds: SedCmd[] = []
  let i = 0
  const s = script
  const ws = () => { while (i < s.length && /[\s;]/.test(s[i])) i++ }
  const addr = (): SedAddr | undefined => {
    if (s[i] === '$') { i++; return { last: true } }
    const m = /^(\d+)(?:~(\d+))?/.exec(s.slice(i))
    if (m) { i += m[0].length; return m[2] ? { step: [Number(m[1]), Number(m[2])] } : { n: Number(m[1]) } }
    if (s[i] === '/' || s[i] === '\\') {
      const d = s[i] === '\\' ? s[++i] : '/'
      i++
      let pat = ''
      while (i < s.length && s[i] !== d) { if (s[i] === '\\' && s[i + 1] === d) { pat += d; i += 2; continue } pat += s[i++] }
      i++
      let fl = ''
      if (s[i] === 'I') { fl = 'i'; i++ }
      return { re: toRegex(pat, ere, fl) }
    }
  }
  while (true) {
    ws()
    if (i >= s.length) break
    const cmd: SedCmd = { neg: false, cmd: '' }
    cmd.a1 = addr()
    if (cmd.a1 && s[i] === ',') { i++; cmd.a2 = addr() }
    while (s[i] === ' ') i++
    if (s[i] === '!') { cmd.neg = true; i++ }
    while (s[i] === ' ') i++
    const ch = s[i++]
    if (ch === undefined) throw new Error('missing command')
    cmd.cmd = ch
    if (ch === 's') {
      const d = s[i++]
      let pat = '', rep = ''
      while (i < s.length && s[i] !== d) { if (s[i] === '\\' && s[i + 1] === d) { pat += d; i += 2; continue } if (s[i] === '\\') { pat += s[i] + s[i + 1]; i += 2; continue } pat += s[i++] }
      i++
      while (i < s.length && s[i] !== d) { if (s[i] === '\\' && s[i + 1] === d) { rep += d; i += 2; continue } if (s[i] === '\\') { rep += s[i] + s[i + 1]; i += 2; continue } rep += s[i++] }
      i++
      let fl = ''
      while (i < s.length && /[gpiIm0-9w]/.test(s[i])) { if (s[i] === 'g') cmd.g = true; else if (s[i] === 'p') cmd.p = true; else if (s[i] === 'i' || s[i] === 'I') fl += 'i'; else if (/\d/.test(s[i])) cmd.pnum = Number(s[i]); i++ }
      cmd.re = toRegex(pat, ere, fl + 'g')
      cmd.rep = rep
    } else if (ch === 'y') {
      const d = s[i++]
      let a = '', b = ''
      while (i < s.length && s[i] !== d) a += s[i++]
      i++
      while (i < s.length && s[i] !== d) b += s[i++]
      i++
      cmd.map = [a, b]
    } else if (ch === 'a' || ch === 'i' || ch === 'c') {
      while (s[i] === ' ') i++
      if (s[i] === '\\') { i++; if (s[i] === '\n') i++ }
      let t = ''
      while (i < s.length && s[i] !== '\n') t += s[i++]
      cmd.text = t
    } else if (ch === '{' || ch === '}' || 'dDpPnNqghGHxl=bt'.includes(ch)) {
      if (ch === 'b' || ch === 't') { let l = ''; while (i < s.length && !/[;\n}]/.test(s[i])) l += s[i++]; cmd.label = l.trim() }
    } else throw new Error(`unknown command: \`${ch}'`)
    cmds.push(cmd)
  }
  return cmds
}

function sedRun(cmds: SedCmd[], text: string, quiet: boolean, sep: string | null): string {
  const ls = lines(text)
  const out: string[] = []
  const state = cmds.map(() => ({ active: false }))
  let hold = ''
  const endsNl = text.endsWith('\n') || text === ''
  void sep
  for (let ln = 0; ln < ls.length; ln++) {
    let ps = ls[ln]
    const last = ln === ls.length - 1
    let deleted = false
    let subst = false
    const matchAddr = (a: SedAddr): boolean => (a.last ? last : a.n !== undefined ? ln + 1 === a.n : a.step ? (ln + 1 - a.step[0]) % a.step[1] === 0 && ln + 1 >= a.step[0] : a.re ? (a.re.lastIndex = 0, a.re.test(ps)) : false)
    const sel = (cmd: SedCmd, k: number): boolean => {
      let r: boolean
      if (!cmd.a1) r = true
      else if (!cmd.a2) r = matchAddr(cmd.a1)
      else if (state[k].active) {
        r = true
        if (cmd.a2.n !== undefined ? ln + 1 >= cmd.a2.n : matchAddr(cmd.a2)) state[k].active = false
      } else if (matchAddr(cmd.a1)) {
        r = true
        if (cmd.a2.n !== undefined ? cmd.a2.n > ln + 1 : !(cmd.a2.re ? false : cmd.a2.last && last)) state[k].active = true
      } else r = false
      return cmd.neg ? !r : r
    }
    const append: string[] = []
    let pc = 0
    let steps = 0
    while (pc < cmds.length && steps++ < 10000) {
      const cmd = cmds[pc]
      const k = pc
      pc++
      if (cmd.cmd === '}') continue
      if (cmd.cmd === '{') {
        if (!sel(cmd, k)) { let depth = 1; while (pc < cmds.length && depth) { if (cmds[pc].cmd === '{') depth++; if (cmds[pc].cmd === '}') depth--; pc++ } }
        continue
      }
      if (!sel(cmd, k)) continue
      switch (cmd.cmd) {
        case 's': {
          let n = 0
          const re = cmd.re!
          re.lastIndex = 0
          const res = ps.replace(re, (...m: unknown[]) => {
            n++
            const groups = m.slice(0, -2) as string[]
            if (cmd.pnum && n !== cmd.pnum) return groups[0]
            if (!cmd.g && !cmd.pnum && n > 1) return groups[0]
            if (cmd.pnum && !cmd.g && n > cmd.pnum) return groups[0]
            // replacement with GNU sed case switches: \U \L (until \E), \u \l (one letter)
            let outS = ''
            let mode: '' | 'U' | 'L' = ''
            let one: '' | 'u' | 'l' = ''
            const put = (t: string) => {
              for (const ch of t) {
                let x = mode === 'U' ? ch.toUpperCase() : mode === 'L' ? ch.toLowerCase() : ch
                if (one) { x = one === 'u' ? x.toUpperCase() : x.toLowerCase(); one = '' }
                outS += x
              }
            }
            const rep = cmd.rep!
            for (let k = 0; k < rep.length; k++) {
              const ch = rep[k]
              if (ch === '&') put(groups[0])
              else if (ch === '\\' && k + 1 < rep.length) {
                const e = rep[++k]
                if (/\d/.test(e)) put(groups[Number(e)] ?? '')
                else if (e === 'U' || e === 'L') mode = e
                else if (e === 'E') mode = ''
                else if (e === 'u' || e === 'l') one = e
                else put(e === 'n' ? '\n' : e === 't' ? '\t' : e)
              } else put(ch)
            }
            return outS
          })
          if (res !== ps || n > 0) { ps = res; subst = n > 0 }
          if (subst && cmd.p) out.push(ps)
          break
        }
        case 'y': { const [a, b] = cmd.map!; ps = [...ps].map(ch => { const i = a.indexOf(ch); return i >= 0 ? b[i] : ch }).join(''); break }
        case 'd': deleted = true; pc = cmds.length; break
        case 'D': deleted = true; pc = cmds.length; break
        case 'p': out.push(ps); break
        case 'P': out.push(ps.split('\n')[0]); break
        case 'n': if (!quiet) out.push(ps); if (ln + 1 < ls.length) ps = ls[++ln]; else { deleted = true; pc = cmds.length } break
        case 'q': if (!quiet) out.push(ps); return out.map(x => x + '\n').join('')
        case 'a': append.push(cmd.text ?? ''); break
        case 'i': out.push(cmd.text ?? ''); break
        case 'c': out.push(cmd.text ?? ''); deleted = true; pc = cmds.length; break
        case '=': out.push(String(ln + 1)); break
        case 'g': ps = hold; break
        case 'G': ps += '\n' + hold; break
        case 'h': hold = ps; break
        case 'H': hold += '\n' + ps; break
        case 'x': { const t = ps; ps = hold; hold = t; break }
        case 'b': if (cmd.label) { const j = cmds.findIndex(x => x.cmd === ':' && x.label === cmd.label); pc = j >= 0 ? j : cmds.length } else pc = cmds.length; break
        case 't': if (subst) { subst = false; if (cmd.label) { const j = cmds.findIndex(x => x.cmd === ':' && x.label === cmd.label); pc = j >= 0 ? j : cmds.length } else pc = cmds.length } break
      }
    }
    if (!deleted && !quiet) out.push(ps)
    out.push(...append)
  }
  return out.map(x => x + '\n').join('').slice(0, endsNl ? undefined : -1)
}

export const sed: CmdFn = async c => {
  const o = getopt(c.args, 'nEriszu', 'ef', { quiet: 'n', silent: 'n', 'regexp-extended': 'E', expression: 'e', 'in-place': 'i', file: 'f' })
  if (o.bad) return usageErr(c, o.bad)
  const files = [...o.rest]
  let script = (o.m.e ?? []).join('\n')
  if (o.o.f) script = c.sh.fs.read(c.sh.abs(String(o.o.f)), c.sh.user)
  else if (!o.m.e) { if (!files.length) { c.err.write('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n'); return 1 } script = files.shift()! }
  let cmds: SedCmd[]
  try { cmds = parseSed(script, !!(o.o.E || o.o.r)) } catch (e) { c.err.write(`sed: -e expression #1, char ${script.length}: ${(e as Error).message}\n`); return 1 }
  const inplace = o.o.i !== undefined
  if (inplace) {
    let st = 0
    for (const f of files) {
      const abs = c.sh.abs(f)
      try { const t = c.sh.fs.read(abs, c.sh.user); c.sh.fs.write(abs, sedRun(cmds, t, !!o.o.n, null), c.sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`sed: can't read ${f}: ${e.msg === 'No such file or directory' ? 'No such file or directory' : e.msg}\n`); st = 2 } else throw e }
    }
    return st
  }
  const inp = await inputs(c, files)
  c.out.write(sedRun(cmds, inp.map(f => f.text).join(''), !!o.o.n, null))
  return 0
}

// ───────── awk (subset) ─────────
export const awk: CmdFn = async c => {
  const o = getopt(c.args, '', 'Fvf', {})
  let prog = o.rest.shift() ?? ''
  if (o.o.f) prog = c.sh.fs.read(c.sh.abs(String(o.o.f)), c.sh.user)
  const inp = await inputs(c, o.rest)
  const vars: Record<string, string | number> = { OFS: ' ', ORS: '\n', FS: o.o.F !== undefined ? String(o.o.F).replace(/^\\t$/, '\t') : ' ', NR: 0, NF: 0 }
  for (const v of o.m.v ?? []) { const [k, ...r] = v.split('='); vars[k] = r.join('=') }
  try {
    const rules = parseAwk(prog)
    const text = inp.map(f => f.text).join('')
    const rt = new AwkRuntime(rules, vars, c)
    await rt.run(text)
  } catch (e) { c.err.write(`awk: ${(e as Error).message}\n`); return 2 }
  return 0
}

interface AwkRule { kind: 'begin' | 'end' | 'main'; pat?: string; body: string }
function parseAwk(src: string): AwkRule[] {
  const rules: AwkRule[] = []
  let i = 0
  const blk = (): string => {
    let d = 0, j = i
    for (; j < src.length; j++) { if (src[j] === '"') { j++; while (src[j] !== '"') { if (src[j] === '\\') j++; j++ } } else if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break }
    const b = src.slice(i + 1, j)
    i = j + 1
    return b
  }
  while (i < src.length) {
    while (i < src.length && /[\s;]/.test(src[i])) i++
    if (i >= src.length) break
    if (src.startsWith('BEGIN', i)) { i += 5; while (src[i] !== '{') i++; rules.push({ kind: 'begin', body: blk() }) }
    else if (src.startsWith('END', i)) { i += 3; while (src[i] !== '{') i++; rules.push({ kind: 'end', body: blk() }) }
    else if (src[i] === '{') rules.push({ kind: 'main', body: blk() })
    else {
      let j = i
      let inRe = false
      while (j < src.length && (src[j] !== '{' || inRe) && src[j] !== '\n') { if (src[j] === '/' && src[j - 1] !== '\\') inRe = !inRe; j++ }
      const pat = src.slice(i, j).trim()
      i = j
      while (i < src.length && /\s/.test(src[i])) i++
      rules.push({ kind: 'main', pat, body: src[i] === '{' ? blk() : 'print' })
    }
  }
  return rules
}

class AwkRuntime {
  vars: Record<string, string | number>
  arrays: Record<string, Record<string, string | number>> = {}
  fields: string[] = []
  line = ''
  constructor(public rules: AwkRule[], vars: Record<string, string | number>, public c: Ctx) { this.vars = vars }
  async run(text: string) {
    for (const r of this.rules) if (r.kind === 'begin') this.exec(r.body)
    for (const l of lines(text)) {
      this.vars.NR = Number(this.vars.NR) + 1
      this.setLine(l)
      for (const r of this.rules) if (r.kind === 'main' && this.matches(r.pat)) this.exec(r.body)
    }
    for (const r of this.rules) if (r.kind === 'end') this.exec(r.body)
  }
  setLine(l: string) {
    this.line = l
    const fs = String(this.vars.FS)
    this.fields = fs === ' ' ? l.trim().split(/\s+/).filter(Boolean) : l.split(fs.length === 1 ? fs : new RegExp(fs))
    this.vars.NF = this.fields.length
  }
  matches(pat?: string): boolean {
    if (!pat) return true
    const m = /^\/(.*)\/$/.exec(pat)
    if (m) return new RegExp(m[1]).test(this.line)
    return this.truthy(this.eval(pat))
  }
  truthy(v: string | number) { return typeof v === 'number' ? v !== 0 : v !== '' && v !== '0' }
  num(v: string | number) { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isNaN(n) ? 0 : n }
  out(s: string) { this.c.out.write(s) }
  exec(body: string) {
    for (const stmt of this.splitStatements(body)) this.stmt(stmt.trim())
  }
  splitStatements(b: string): string[] {
    const out: string[] = []
    let cur = '', d = 0, q = false
    for (let i = 0; i < b.length; i++) {
      const ch = b[i]
      if (ch === '"' && b[i - 1] !== '\\') q = !q
      if (!q) { if (ch === '{' || ch === '(') d++; if (ch === '}' || ch === ')') d-- }
      if (!q && d === 0 && (ch === ';' || ch === '\n')) { if (cur.trim()) out.push(cur); cur = ''; continue }
      cur += ch
    }
    if (cur.trim()) out.push(cur)
    return out
  }
  stmt(s: string) {
    if (!s) return
    let m: RegExpExecArray | null
    if ((m = /^if\s*\((.*?)\)\s*([\s\S]*?)(?:\s+else\s+([\s\S]*))?$/.exec(s)) && s.startsWith('if')) {
      const cond = this.truthy(this.eval(m[1]))
      const body = (cond ? m[2] : m[3] ?? '').trim()
      if (body) this.exec(body.startsWith('{') ? body.slice(1, -1) : body)
      return
    }
    if ((m = /^for\s*\(\s*(\w+)\s+in\s+(\w+)\s*\)\s*([\s\S]*)$/.exec(s))) {
      for (const k of Object.keys(this.arrays[m[2]] ?? {})) { this.vars[m[1]] = k; const b = m[3].trim(); this.exec(b.startsWith('{') ? b.slice(1, -1) : b) }
      return
    }
    if ((m = /^for\s*\(([^;]*);([^;]*);([^)]*)\)\s*([\s\S]*)$/.exec(s))) {
      this.eval(m[1])
      let guard = 0
      while (this.truthy(this.eval(m[2])) && guard++ < 100000) { const b = m[4].trim(); this.exec(b.startsWith('{') ? b.slice(1, -1) : b); this.eval(m[3]) }
      return
    }
    if ((m = /^printf\s+([\s\S]*)$/.exec(s))) { const a = this.splitArgs(m[1].replace(/^\((.*)\)$/s, '$1')); this.out(this.fmt(String(this.eval(a[0])), a.slice(1).map(x => this.eval(x)))); return }
    if ((m = /^print(?:\s+([\s\S]*))?$/.exec(s))) {
      const redir = m[1] ? /^(.*?)\s*(>>?)\s*("[^"]*")\s*$/.exec(m[1]) : null
      const args = m[1] === undefined ? [] : this.splitArgs(redir ? redir[1] : m[1])
      const text = (args.length ? args.map(a => this.str(this.eval(a))).join(String(this.vars.OFS)) : this.line) + String(this.vars.ORS)
      if (redir) { const f = this.c.sh.abs(String(this.eval(redir[3]))); this.c.sh.fs.write(f, text, this.c.sh.user, redir[2] === '>>' || true) } else this.out(text)
      return
    }
    if (s === 'next') return
    this.eval(s)
  }
  splitArgs(s: string): string[] {
    const out: string[] = []
    let cur = '', d = 0, q = false
    for (let i = 0; i < s.length; i++) {
      const ch = s[i]
      if (ch === '"' && s[i - 1] !== '\\') q = !q
      if (!q) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d-- }
      if (!q && d === 0 && ch === ',') { out.push(cur); cur = ''; continue }
      cur += ch
    }
    out.push(cur)
    return out.map(x => x.trim())
  }
  str(v: string | number) { return typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6)))) : v }
  fmt(f: string, args: (string | number)[]): string {
    let i = 0
    return f.replace(/%([-+0 #]*)(\d+)?(?:\.(\d+))?([sdifcxo%])|\\([nt\\"])/g, (m, fl, w, p, t, esc) => {
      if (esc) return esc === 'n' ? '\n' : esc === 't' ? '\t' : esc
      if (t === '%') return '%'
      const a = args[i++] ?? ''
      let s = t === 's' ? this.str(a) : t === 'c' ? this.str(a).charAt(0) : t === 'f' ? this.num(a).toFixed(p === undefined ? 6 : Number(p)) : t === 'x' ? Math.trunc(this.num(a)).toString(16) : t === 'o' ? Math.trunc(this.num(a)).toString(8) : String(Math.trunc(this.num(a)))
      if (t === 's' && p !== undefined) s = s.slice(0, Number(p))
      if (w) s = (fl ?? '').includes('-') ? s.padEnd(Number(w)) : (fl ?? '').includes('0') && t !== 's' ? s.padStart(Number(w), '0') : s.padStart(Number(w))
      return s
    })
  }
  // Expressions: translate to JS and evaluate.
  eval(expr: string): string | number {
    let e = expr.trim()
    if (!e) return ''
    const self = this
    const strs: string[] = []
    e = e.replace(/"((?:[^"\\]|\\.)*)"/g, (_, s: string) => { strs.push(s.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\')); return `__s${strs.length - 1}__` })
    const regs: string[] = []
    e = e.replace(/(~|!~)\s*\/((?:[^/\\]|\\.)*)\//g, (_, op: string, r: string) => { regs.push(r); return `${op === '~' ? '__m' : '__nm'}(__r${regs.length - 1}__)` })
    e = e.replace(/(^|[(,&|!]\s*)\/((?:[^/\\]|\\.)*)\//g, (_, pre: string, r: string) => { regs.push(r); return `${pre}__mm(__r${regs.length - 1}__)` })
    e = e.replace(/\$(\w+|\([^)]*\)|\$\w+)/g, (_, x: string) => `__f(${x.startsWith('(') ? x : /^\d+$/.test(x) ? x : x})`)
    e = e.replace(/\b(length)\s*\(\s*\)/g, '__len()').replace(/\blength\b(?!\s*\()/g, '__len()')
    e = e.replace(/\b(\w+)\[([^\]]+)\]/g, (_, n: string, k: string) => `__a("${n}",${k})`)
    e = e.replace(/\bNF\b/g, '__v("NF")').replace(/\bNR\b/g, '__v("NR")')
    e = e.replace(/\b(?!(?:__\w+|toupper|tolower|substr|index|split|sprintf|int|sqrt|length|sub|gsub|match)\b)([A-Za-z_]\w*)\b(?!\s*[(\w"])/g, (m) => `__v("${m}")`)
    // variable assignments
    e = e.replace(/__v\("(\w+)"\)\s*(\+|-|\*|\/)?=\s*([^=][^;]*)$/, (_, n: string, op: string | undefined, rhs: string) => `__set("${n}","${op ?? ''}",(${rhs}))`)
    e = e.replace(/__a\("(\w+)",([^)]*)\)\s*(\+|-|\*|\/)?=\s*([^=][^;]*)$/, (_, n: string, k: string, op: string | undefined, rhs: string) => `__aset("${n}",${k},"${op ?? ''}",(${rhs}))`)
    e = e.replace(/__v\("(\w+)"\)\+\+/g, '__inc("$1")').replace(/__a\("(\w+)",([^)]*)\)\+\+/g, '__ainc("$1",$2)')
    e = e.replace(/\b(toupper|tolower|substr|index|sprintf|int|sqrt)\(/g, '__$1(')
    e = e.replace(/(?<![=!<>])==(?!=)/g, '==')
    e = e.replace(/__s(\d+)__/g, (_, i: string) => JSON.stringify(strs[Number(i)]))
    e = e.replace(/__r(\d+)__/g, (_, i: string) => JSON.stringify(regs[Number(i)]))
    const env = {
      __f: (n: number) => (n === 0 ? self.line : self.fields[n - 1] ?? ''),
      __v: (n: string) => self.vars[n] ?? '',
      __set: (n: string, op: string, v: string | number) => { const cur = self.num(self.vars[n] ?? 0); const nv = op === '+' ? cur + self.num(v) : op === '-' ? cur - self.num(v) : op === '*' ? cur * self.num(v) : op === '/' ? cur / self.num(v) : v; self.vars[n] = nv; if (n === 'FS' && false) self.setLine(self.line); return nv },
      __inc: (n: string) => { const v = self.num(self.vars[n] ?? 0); self.vars[n] = v + 1; return v },
      __a: (n: string, k: string | number) => (self.arrays[n] ??= {})[String(k)] ?? '',
      __aset: (n: string, k: string | number, op: string, v: string | number) => { const a = (self.arrays[n] ??= {}); const cur = self.num(a[String(k)] ?? 0); const nv = op === '+' ? cur + self.num(v) : op === '-' ? cur - self.num(v) : op === '*' ? cur * self.num(v) : op === '/' ? cur / self.num(v) : v; a[String(k)] = nv; return nv },
      __ainc: (n: string, k: string | number) => { const a = (self.arrays[n] ??= {}); const v = self.num(a[String(k)] ?? 0); a[String(k)] = v + 1; return v },
      __len: () => self.line.length,
      __m: (r: string) => (x: string) => new RegExp(r).test(String(x)),
      __mm: (r: string) => new RegExp(r).test(self.line),
      __toupper: (s: string) => String(s).toUpperCase(), __tolower: (s: string) => String(s).toLowerCase(),
      __substr: (s: string, a: number, l?: number) => String(s).substr(Math.max(0, a - 1), l), __index: (s: string, t: string) => String(s).indexOf(t) + 1,
      __int: (x: string | number) => Math.trunc(self.num(x)), __sqrt: (x: string | number) => Math.sqrt(self.num(x)), __sprintf: (f: string, ...a: (string | number)[]) => self.fmt(f, a),
      length: (s: string) => String(s).length,
      split: (s: string, name: string, sep?: string) => { const parts = String(s).split(sep ?? ' '); self.arrays[name] = Object.fromEntries(parts.map((p, i) => [String(i + 1), p])); return parts.length },
    }
    // JS has no concatenation by whitespace: insert +"" between adjacent operands
    e = e.replace(/(__s\d+__|"[^"]*"|\))\s+(?=__f|__v|__a|"|\()/g, '$1 + ')
    e = e.replace(/\b(\d+(?:\.\d+)?|__f\([^)]*\)|__v\("\w+"\)|__a\("\w+",[^)]*\))\s+(?=__f\(|__v\(|__a\(|")/g, '$1 + ')
    // the expression runs as JavaScript: nothing but our own helpers may be reachable from it
    const code = e.replace(/"(?:[^"\\]|\\.)*"/g, '""')
    if (/[\\`'\[\]{}]|\.(?!\d)/.test(code) || (code.match(/[A-Za-z_$][\w$]*/g) ?? []).some(w => !Object.hasOwn(env, w)))
      throw new Error(`could not evaluate expression '${expr.trim()}'`)
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function(...Object.keys(env), `"use strict"; return (${e})`)
      const r = fn(...Object.values(env))
      return typeof r === 'boolean' ? (r ? 1 : 0) : r === undefined ? '' : r
    } catch (err) {
      throw new Error(`could not evaluate expression '${expr.trim()}'`)
    }
  }
}

// ───────── misc ─────────
export const nl: CmdFn = async c => {
  const o = getopt(c.args, '', 'bnwsv', {})
  const inp = await inputs(c, o.rest)
  const sep = o.o.s !== undefined ? String(o.o.s) : '\t'
  const w = Number(o.o.w ?? 6)
  let n = Number(o.o.v ?? 1) - 1
  const num = (k: number) => (o.o.n === 'ln' ? String(k).padEnd(w) : o.o.n === 'rz' ? String(k).padStart(w, '0') : String(k).padStart(w))
  for (const f of inp) for (const l of lines(f.text)) c.out.write(l === '' && o.o.b !== 'a' ? ' '.repeat(w) + sep.replace(/./g, ' ') + '\n' : `${num(++n)}${sep}${l}\n`)
  return 0
}
export const tac: CmdFn = async c => { for (const f of await inputs(c, c.args)) c.out.write(lines(f.text).reverse().map(l => l + '\n').join('')); return 0 }
export const rev: CmdFn = async c => { for (const f of await inputs(c, c.args)) for (const l of lines(f.text)) c.out.write([...l].reverse().join('') + '\n'); return 0 }
export const fold: CmdFn = async c => {
  const o = getopt(c.args, 's', 'w')
  const w = Number(o.o.w ?? 80)
  for (const f of await inputs(c, o.rest)) for (const l of lines(f.text)) {
    let s = l
    if (!s) c.out.write('\n')
    while (s.length > w) {
      let cut = w
      if (o.o.s) { const sp = s.lastIndexOf(' ', w); if (sp > 0) cut = sp + 1 }
      c.out.write(s.slice(0, cut) + '\n'); s = s.slice(cut)
    }
    if (s) c.out.write(s + '\n')
  }
  return 0
}
export const fmt: CmdFn = async c => {
  const o = getopt(c.args, '', 'w')
  const w = Number(o.o.w ?? 75)
  const text = (await inputs(c, o.rest)).map(f => f.text).join('')
  const paras = text.split(/\n\s*\n/).filter(p => p.trim())
  paras.forEach((para, i) => {
    const words = para.split(/\s+/).filter(Boolean)
    let line = ''
    for (const wd of words) { if (line && line.length + 1 + wd.length > w) { c.out.write(line + '\n'); line = wd } else line = line ? line + ' ' + wd : wd }
    if (line) c.out.write(line + '\n')
    if (i < paras.length - 1) c.out.write('\n') // paragraphs are separated by one blank line
  })
  return 0
}
export const pr: CmdFn = async c => {
  const o = getopt(c.args, 'tdm', 'lwhn', {}, 'c')
  const text = (await inputs(c, o.rest)).map(f => f.text).join('')
  const perPage = Math.max(1, Number(o.o.l ?? 66))
  const width = Math.max(10, Number(o.o.w ?? 72))
  const cols = Math.max(1, Number(o.o.c ?? 1))
  // a page shorter than 11 lines has no header or footer, as in GNU pr
  const plain = !!o.o.t || perPage <= 10
  const bodyLen = plain ? perPage : perPage - 10
  let body = lines(text)
  if (o.o.d) body = body.flatMap(l => [l, ''])
  const title = o.o.h ? String(o.o.h) : o.rest[0] ?? ''
  const date = '2026-11-23 12:00'
  const perSheet = bodyLen * cols
  const pages = Math.max(1, Math.ceil(body.length / perSheet))
  const colW = Math.floor((width - (cols - 1)) / cols)
  for (let pg = 0; pg < pages; pg++) {
    const chunk = body.slice(pg * perSheet, (pg + 1) * perSheet)
    if (!plain) {
      const right = `Page ${pg + 1}`
      const gap = Math.max(1, width - date.length - title.length - right.length)
      const l = Math.floor(gap / 2)
      c.out.write(`\n\n${date}${' '.repeat(l)}${title}${' '.repeat(gap - l)}${right}\n\n\n`)
    }
    const rows = cols === 1 ? chunk.length : Math.min(bodyLen, Math.ceil(chunk.length / cols))
    const out: string[] = []
    for (let r = 0; r < rows; r++) {
      if (cols === 1) { out.push(chunk[r]); continue }
      const parts: string[] = []
      for (let k = 0; k < cols; k++) { const cell = chunk[k * rows + r]; if (cell !== undefined) parts.push(cell.slice(0, colW - 1).padEnd(colW)) }
      out.push(parts.join(' ').replace(/\s+$/, ''))
    }
    c.out.write(out.map(x => x + '\n').join(''))
    if (!plain) c.out.write('\n'.repeat(Math.max(0, bodyLen - rows) + 5))
  }
  return 0
}
export const expand: CmdFn = async c => { for (const f of await inputs(c, c.args.filter(a => !a.startsWith('-')))) c.out.write(f.text.replace(/\t/g, '        ')); return 0 }
export const seq: CmdFn = c => {
  // negative numbers are not options: seq 5 -1 1
  const isNum = (x: string) => /^-?\d+(\.\d+)?$/.test(x)
  const o = getopt(c.args.map(x => (isNum(x) ? '\u0000' + x : x)), 'w', 'sf')
  o.rest = o.rest.map(x => x.replace(/^\u0000/, ''))
  const nums = o.rest.map(Number)
  const [a, s, b] = nums.length === 1 ? [1, 1, nums[0]] : nums.length === 2 ? [nums[0], 1, nums[1]] : [nums[0], nums[1], nums[2]]
  if (nums.some(Number.isNaN) || !nums.length) { c.err.write(`seq: invalid floating point argument: '${o.rest[0] ?? ''}'\n`); return 1 }
  const out: string[] = []
  const prec = Math.max(...o.rest.map(x => (x.split('.')[1] ?? '').length))
  for (let v = a; s > 0 ? v <= b + 1e-9 : v >= b - 1e-9; v += s) out.push(prec ? v.toFixed(prec) : String(v))
  const w = o.o.w ? Math.max(...out.map(x => x.length)) : 0
  c.out.write(out.map(x => x.padStart(w, '0')).join(String(o.o.s ?? '\n')) + (o.o.s ? '\n' : '\n'))
  return 0
}
export const yes: CmdFn = c => { const s = (c.args.join(' ') || 'y') + '\n'; c.out.write(s.repeat(c.out.tty ? 200 : 1000)); return 0 } // shortcut: finite output instead of endless

export const diff: CmdFn = async c => {
  const o = getopt(c.args, 'uqibBwrs', 'U', { unified: 'u', brief: 'q', 'ignore-case': 'i' })
  const [fa, fb] = o.rest
  if (!fa || !fb) { c.err.write("diff: missing operand after '" + (fa ?? 'diff') + "'\ndiff: Try 'diff --help' for more information.\n"); return 2 }
  let a: string[], b: string[]
  try { a = lines(c.sh.fs.read(c.sh.abs(fa), c.sh.user)); b = lines(c.sh.fs.read(c.sh.abs(fb), c.sh.user)) } catch (e) { if (e instanceof FsError) { c.err.write(`diff: ${e.path === c.sh.abs(fa) ? fa : fb}: ${e.msg}\n`); return 2 } throw e }
  const norm = (s: string) => (o.o.i ? s.toLowerCase() : s)
  // LCS
  const n = a.length, m = b.length
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = norm(a[i]) === norm(b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const ops: { t: ' ' | '-' | '+'; l: string }[] = []
  let i = 0, j = 0
  while (i < n && j < m) { if (norm(a[i]) === norm(b[j])) { ops.push({ t: ' ', l: a[i] }); i++; j++ } else if (L[i + 1][j] >= L[i][j + 1]) ops.push({ t: '-', l: a[i++] }); else ops.push({ t: '+', l: b[j++] }) }
  while (i < n) ops.push({ t: '-', l: a[i++] })
  while (j < m) ops.push({ t: '+', l: b[j++] })
  if (!ops.some(x => x.t !== ' ')) return 0
  if (o.o.q) { c.out.write(`Files ${fa} and ${fb} differ\n`); return 1 }
  if (o.o.u) {
    const ctx = o.o.U ? Number(o.o.U) : 3
    c.out.write(`--- ${fa}\n+++ ${fb}\n`)
    const idx = ops.map((x, k) => (x.t !== ' ' ? k : -1)).filter(k => k >= 0)
    let k = 0
    while (k < idx.length) {
      let start = Math.max(0, idx[k] - ctx), end = Math.min(ops.length, idx[k] + ctx + 1)
      let q = k + 1
      while (q < idx.length && idx[q] - ctx <= end) { end = Math.min(ops.length, idx[q] + ctx + 1); q++ }
      const hunk = ops.slice(start, end)
      const aStart = ops.slice(0, start).filter(x => x.t !== '+').length + 1
      const bStart = ops.slice(0, start).filter(x => x.t !== '-').length + 1
      const aLen = hunk.filter(x => x.t !== '+').length, bLen = hunk.filter(x => x.t !== '-').length
      c.out.write(`@@ -${aStart},${aLen} +${bStart},${bLen} @@\n`)
      for (const x of hunk) c.out.write(x.t + x.l + '\n')
      k = q
      start = 0
    }
    return 1
  }
  // default format
  let p = 0
  let la = 0, lb = 0
  while (p < ops.length) {
    if (ops[p].t === ' ') { la++; lb++; p++; continue }
    const dels: string[] = [], adds: string[] = []
    const sa = la + 1, sb = lb + 1
    while (p < ops.length && ops[p].t !== ' ') { if (ops[p].t === '-') { dels.push(ops[p].l); la++ } else { adds.push(ops[p].l); lb++ } p++ }
    const rng = (s: number, cnt: number) => (cnt > 1 ? `${s},${s + cnt - 1}` : String(s))
    const kind = dels.length && adds.length ? 'c' : dels.length ? 'd' : 'a'
    c.out.write(`${kind === 'a' ? sa - 1 : rng(sa, dels.length)}${kind}${kind === 'd' ? sb - 1 : rng(sb, adds.length)}\n`)
    for (const l of dels) c.out.write('< ' + l + '\n')
    if (kind === 'c') c.out.write('---\n')
    for (const l of adds) c.out.write('> ' + l + '\n')
  }
  return 1
}
export const comm: CmdFn = async c => {
  const o = getopt(c.args, '123')
  const [fa, fb] = o.rest
  const a = lines(c.sh.fs.read(c.sh.abs(fa), c.sh.user)), b = lines(c.sh.fs.read(c.sh.abs(fb), c.sh.user))
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && a[i] < b[j])) { if (!o.o['1']) c.out.write(a[i] + '\n'); i++ }
    else if (i >= a.length || b[j] < a[i]) { if (!o.o['2']) c.out.write((o.o['1'] ? '' : '\t') + b[j] + '\n'); j++ }
    else { if (!o.o['3']) c.out.write((o.o['1'] ? '' : '\t') + (o.o['2'] ? '' : '\t') + a[i] + '\n'); i++; j++ }
  }
  return 0
}
export const join: CmdFn = async c => {
  const o = getopt(c.args, '', 't12')
  const [fa, fb] = o.rest
  const sep = o.o.t ? String(o.o.t) : ' '
  const A = lines(c.sh.fs.read(c.sh.abs(fa), c.sh.user)).map(l => l.split(sep)), B = lines(c.sh.fs.read(c.sh.abs(fb), c.sh.user)).map(l => l.split(sep))
  for (const x of A) for (const y of B) if (x[0] === y[0]) c.out.write([x[0], ...x.slice(1), ...y.slice(1)].join(sep) + '\n')
  return 0
}
export const column: CmdFn = async c => {
  const o = getopt(c.args, 't', 'sno')
  const text = (await inputs(c, o.rest)).map(f => f.text).join('')
  const ls = lines(text)
  if (!o.o.t) { c.out.write(ls.join('\n') + '\n'); return 0 }
  const sep = o.o.s ? new RegExp(`[${String(o.o.s).replace(/[\]\\^-]/g, '\\$&')}]`) : /\s+/
  const rows = ls.map(l => l.split(sep))
  const widths: number[] = []
  rows.forEach(r => r.forEach((cell, i) => { widths[i] = Math.max(widths[i] ?? 0, cell.length) }))
  for (const r of rows) c.out.write(r.map((cell, i) => (i === r.length - 1 ? cell : cell.padEnd(widths[i] + 2))).join('') + '\n')
  return 0
}
export const cmp: CmdFn = c => {
  const [fa, fb] = c.args
  const a = c.sh.fs.read(c.sh.abs(fa), c.sh.user), b = c.sh.fs.read(c.sh.abs(fb), c.sh.user)
  if (a === b) return 0
  let i = 0
  while (a[i] === b[i]) i++
  c.out.write(`${fa} ${fb} differ: byte ${i + 1}, line ${(a.slice(0, i).match(/\n/g) ?? []).length + 1}\n`)
  return 1
}

export const xargs: CmdFn = async c => {
  const o = getopt(c.args, '0rtp', 'nIdLs', { 'max-args': 'n', 'null': '0', 'no-run-if-empty': 'r', 'replace': 'I', delimiter: 'd' }, '', true)
  const cmd = o.rest.length ? o.rest : ['echo']
  const text = (await inputs(c, [])).map(f => f.text).join('')
  let items: string[]
  if (o.o['0']) items = text.split('\0').filter(Boolean)
  else if (o.o.d) items = text.split(String(o.o.d)).filter(Boolean)
  else if (o.o.I) items = lines(text).map(l => l.trim()).filter(Boolean)
  else items = (text.match(/"[^"]*"|'[^']*'|\\.|\S+/g) ?? []).map(t => t.replace(/^["']|["']$/g, '').replace(/\\(.)/g, '$1'))
  if (!items.length && o.o.r) return 0
  const n = o.o.n ? Number(o.o.n) : o.o.L ? Number(o.o.L) : Infinity
  let st = 0
  const run = async (argv: string[]) => {
    if (o.o.t) c.err.write(argv.join(' ') + '\n')
    const code = await c.sh.invoke(argv, c.io)
    if (code) st = code === 255 ? 124 : 123
  }
  if (o.o.I) { const rep = String(o.o.I); for (const it of items) await run(cmd.map(a => a.replaceAll(rep, it))); return st }
  if (!items.length) { await run(cmd); return st }
  for (let i = 0; i < items.length; i += n) await run([...cmd, ...items.slice(i, i + n)])
  return st
}

export const textCommands: Record<string, CmdFn> = {
  grep: grepImpl('g'), egrep: grepImpl('e'), fgrep: grepImpl('f'), head, tail, wc, sort, uniq, cut, paste, tr, sed, awk, gawk: awk, nl, tac, rev, fold, fmt, pr, expand, seq, yes, diff, comm, join, column, cmp, xargs,
}
