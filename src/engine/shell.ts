import { VFS, FsError, normalize, dirname } from './vfs'
import { parse, Incomplete, SyntaxErr, type Cmd, type Seq, type Simple, type Redir, type Assign } from './syntax'
import { evalArith } from './arith'
import { braceExpand, expandGlob, globToRegex, hasGlob } from './glob'
import { COMMANDS } from './commands'
import { evalDbl } from './testcmd'

export interface Writer { write(s: string): void; tty?: boolean }
export class Stdin {
  constructor(public text: string, public pos = 0) {}
  line(): string | null {
    if (this.pos >= this.text.length) return null
    let e = this.text.indexOf('\n', this.pos)
    if (e < 0) e = this.text.length
    const l = this.text.slice(this.pos, e)
    this.pos = e + 1
    return l
  }
  rest(): string { const r = this.text.slice(this.pos); this.pos = this.text.length; return r }
}
export interface Io { in: Stdin | null; out: Writer; err: Writer }
export interface Ctx { sh: Shell; name: string; args: string[]; io: Io; stdin: Stdin | null; out: Writer; err: Writer }
export type CmdFn = (c: Ctx) => Promise<number> | number

export interface TerminalIO {
  /** timeoutMs is read -t: return null when it expires. */
  readLine(prompt: string, silent?: boolean, timeoutMs?: number): Promise<string | null>
  clear(): void
  edit(path: string, content: string, mode: 'vi' | 'nano' | 'less'): Promise<string | null>
}
export interface Job { id: number; pid: number; text: string; state: 'Running' | 'Stopped' | 'Done'; start: number; code?: number; until?: number }

export class Exit extends Error { constructor(public code: number) { super('exit') } }
/** Expansion error (set -u, ${x:?}): ends a script but not an interactive shell. */
export class AbortLine extends Exit {}
class Ret extends Error { constructor(public code: number) { super('return') } }
class Brk extends Error { constructor(public n: number) { super('break') } }
class Cont extends Error { constructor(public n: number) { super('continue') } }
export { Ret, Brk, Cont }

export interface Chunk { s: string; e: boolean }
export interface RunResult { chunks: Chunk[]; status: number; cleared?: boolean }
interface Part { s: string; q: boolean; sp?: boolean; brk?: boolean }
interface Runtime { steps: number; abort: '' | 'int' | 'stop'; pidCounter: number; lastBg: number; io: TerminalIO; jobs: Job[]; pkgs: Set<string>; procs: Map<number, string>; start: number; notices: string[] }

const nullWriter: Writer = { write() {} }
export const bufWriter = (): Writer & { s: string } => {
  const w = { s: '', write(x: string) { w.s += x } }
  return w
}
const DEFAULT_IO: TerminalIO = { readLine: async () => null, clear() {}, edit: async () => null }

/** Word for set -x tracing: quoted if it has spaces or special characters. */
const xq = (w: string) => (w === '' ? "''" : /[\s'"\\$`*?[\]{}()<>|&;!#~]/.test(w) ? "'" + w.replace(/'/g, "'\\''") + "'" : w)

export class Shell {
  fs: VFS
  cwd = '/home/learner'
  user = 'learner'
  vars: Record<string, string> = {}
  arrays: Record<string, string[]> = {}
  assoc: Record<string, Record<string, string>> = {}
  exported = new Set<string>()
  aliases: Record<string, string> = {}
  funcs: Record<string, Cmd> = {}
  /** Function source text, for declare -f and type. */
  funcText: Record<string, string> = {}
  /** Line number of the running command in a script ($LINENO, error messages). */
  lineno = 1
  hist: string[] = []
  status = 0
  dirStack: string[] = []
  params: string[] = []
  scriptName = 'bash'
  umask = 0o022
  opts = { e: false, u: false, x: false }
  frames: { locals: Map<string, string | undefined> }[] = []
  rt: Runtime
  cur: Io = { in: null, out: nullWriter, err: nullWriter }
  noErrexit = 0
  lastTranscript: Chunk[] = []
  sudoUntil = 0
  subStatus: number | null = null
  /** Login stack: su/sudo -i and ssh (for ssh it keeps the local fs and host). */
  userStack: { user: string; cwd: string; home: string; fs?: VFS; host?: string }[] = []

  constructor(fs: VFS, rt?: Runtime) {
    this.fs = fs
    this.rt = rt ?? { steps: 0, abort: '', pidCounter: 4300, lastBg: 0, io: DEFAULT_IO, jobs: [], pkgs: new Set(['bash', 'coreutils', 'nano', 'vim', 'openssh-client', 'curl', 'tar', 'gzip', 'git']), procs: new Map(), start: Date.now(), notices: [] }
    if (!rt) this.initEnv()
  }

  set io(x: TerminalIO) { this.rt.io = x }
  get io() { return this.rt.io }
  get notices() { return this.rt.notices }

  initEnv() {
    Object.assign(this.vars, {
      HOME: '/home/learner', USER: 'learner', LOGNAME: 'learner', SHELL: '/bin/bash', HOSTNAME: 'linux', PWD: this.cwd, OLDPWD: '',
      PATH: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games', LANG: 'en_US.UTF-8', TERM: 'xterm-256color', EDITOR: 'nano',
      PS1: '\\[\\e[01;32m\\]\\u@\\h\\[\\e[00m\\]:\\[\\e[01;34m\\]\\w\\[\\e[00m\\]\\$ ', PS2: '> ', PS4: '+ ', IFS: ' \t\n', UID: '1000', BASH: '/bin/bash', BASH_VERSION: '5.2.21(1)-release', PPID: '4241', OPTIND: '1',
    })
    for (const k of ['HOME', 'USER', 'LOGNAME', 'SHELL', 'PWD', 'PATH', 'LANG', 'TERM', 'EDITOR']) this.exported.add(k)
  }

  /** Shell copy for a subshell or pipeline stage. */
  bashpid = 0
  fork(): Shell {
    const s = new Shell(this.fs, this.rt)
    s.cwd = this.cwd; s.user = this.user
    s.bashpid = -1 // subshell: its own BASHPID is assigned on first access
    s.vars = { ...this.vars }
    s.arrays = structuredClone(this.arrays); s.assoc = structuredClone(this.assoc)
    s.exported = new Set(this.exported); s.aliases = { ...this.aliases }; s.funcs = { ...this.funcs }; s.funcText = { ...this.funcText }; s.lineno = this.lineno
    s.hist = this.hist; s.dirStack = [...this.dirStack]; s.params = [...this.params]; s.scriptName = this.scriptName
    s.umask = this.umask; s.integer = new Set(this.integer); s.readonly = new Set(this.readonly); s.opts = { ...this.opts }; s.frames = this.frames.map(f => ({ locals: new Map(f.locals) }))
    s.status = this.status; s.cur = this.cur
    s.sudoUntil = this.sudoUntil; s.userStack = this.userStack
    return s
  }

  get home() { return this.vars.HOME ?? '/home/learner' }
  abs(p: string) { return normalize(p, this.cwd, this.home) }

  // ───────── variables ─────────
  special(name: string): string | undefined {
    switch (name) {
      case '?': return String(this.status)
      case '#': return String(this.params.length)
      case '$': return '4242'
      case 'BASHPID': if (this.bashpid < 0) this.bashpid = ++this.rt.pidCounter; return String(this.bashpid || 4242)
      case '!': return String(this.rt.lastBg || '')
      case '0': return this.scriptName
      case '-': return ''
      case 'RANDOM': return String(Math.floor(Math.random() * 32768))
      case 'SECONDS': return String(Math.floor((Date.now() - this.rt.start) / 1000))
      case 'LINENO': return String(this.lineno)
      case 'UID': return this.user === 'root' ? '0' : '1000'
    }
    if (/^\d+$/.test(name)) return this.params[Number(name) - 1]
    return undefined
  }
  getVar(name: string): string | undefined {
    const sp = this.special(name)
    if (sp !== undefined) return sp
    if (name in this.vars) return this.vars[name]
    if (this.arrays[name]) return this.arrays[name][0]
    return undefined
  }
  setVar(name: string, v: string) {
    if (this.readonly.has(name)) return
    if (this.arrays[name]) this.arrays[name][0] = v
    else this.vars[name] = v
    if (name === 'PWD' || name === 'HOME') return
  }
  list(name: string): string[] {
    if (name === '@' || name === '*') return [...this.params]
    if (this.arrays[name]) return this.arrays[name].filter(x => x !== undefined)
    if (this.assoc[name]) return Object.values(this.assoc[name])
    const v = this.getVar(name)
    return v === undefined ? [] : [v]
  }
  async idxOf(sub: string): Promise<string> { return this.expandStr(sub) }
  arith(src: string): number {
    const sub = (n: string) => /^([A-Za-z_]\w*)\[(.*)\]$/.exec(n)
    const idx = (name: string, k: string): number => {
      let i = k.trim() === '' ? 0 : this.arith(k)
      if (i < 0) i += (this.arrays[name] ?? []).length
      return i
    }
    return evalArith(src, {
      get: n => {
        const m = sub(n)
        if (!m) return this.getVar(n) ?? ''
        if (this.assoc[m[1]]) return this.assoc[m[1]][m[2]] ?? ''
        const a = this.arrays[m[1]]
        const i = idx(m[1], m[2])
        return a ? a[i] ?? '' : i === 0 ? this.vars[m[1]] ?? '' : ''
      },
      set: (n, v) => {
        const m = sub(n)
        if (!m) { this.setVar(n, String(v)); return }
        if (this.assoc[m[1]]) { this.assoc[m[1]][m[2]] = String(v); return }
        if (!this.arrays[m[1]]) this.arrays[m[1]] = m[1] in this.vars ? [this.vars[m[1]]] : []
        this.arrays[m[1]][idx(m[1], m[2])] = String(v)
      },
    })
  }

  // ───────── word expansion ─────────
  /** Process substitution: <(cmd) is a file with the command output; >(cmd) is a file the command reads later (simplified: only created). */
  async procSub(src: string, input: boolean): Promise<string> {
    const rt = this.rt as typeof this.rt & { fd?: number }
    rt.fd = rt.fd && rt.fd > 20 ? rt.fd - 1 : 63
    const path = '/dev/fd/' + rt.fd
    const text = input ? await this.cmdSub(src) : ''
    this.fs.mkdirp('/dev/fd', 'root')
    this.fs.write(path, input && text ? text + '\n' : '', 'root', false, 0o666)
    return path
  }

  async cmdSub(src: string): Promise<string> {
    const sub = this.fork()
    const out = bufWriter()
    try {
      const seq = parse(src, {})
      sub.status = 0
      try { await sub.runSeq(seq, { in: this.cur.in, out, err: this.cur.err }) } catch (e) { if (!(e instanceof Exit)) throw e; sub.status = e.code }
    } catch (e) {
      if (e instanceof Incomplete || e instanceof SyntaxErr) this.cur.err.write(`bash: ${(e as Error).message || 'syntax error'}\n`)
      else throw e
    }
    this.subStatus = sub.status
    return out.s.replace(/\n+$/, '')
  }

  /** Double-quoted string: $, ` and \ are expanded. */
  async dq(s: string): Promise<Part[]> {
    const out: Part[] = []
    let lit = ''
    const flush = () => { if (lit) { out.push({ s: lit, q: true }); lit = '' } }
    for (let i = 0; i < s.length; i++) {
      const c = s[i]
      if (c === '\\' && i + 1 < s.length && '$`"\\\n'.includes(s[i + 1])) { if (s[i + 1] !== '\n') lit += s[i + 1]; i++ }
      else if (c === '$' || c === '`') {
        const [parts, end] = await this.dollar(s, i, true)
        if (end === i) { lit += c; continue }
        flush(); out.push(...parts); i = end - 1
      } else lit += c
    }
    flush()
    return out
  }

  /** Expand $... at position i. Returns the parts and the index after the construct. */
  async dollar(s: string, i: number, q: boolean): Promise<[Part[], number]> {
    if (s[i] === '`') {
      let j = i + 1
      for (; j < s.length && s[j] !== '`'; j++) if (s[j] === '\\') j++
      const body = s.slice(i + 1, j).replace(/\\([`$\\])/g, '$1')
      return [[{ s: await this.cmdSub(body), q, sp: !q }], j + 1]
    }
    const n = s[i + 1]
    if (n === '(' && s[i + 2] === '(') {
      let depth = 0, j = i + 1
      for (; j < s.length; j++) { if (s[j] === '(') depth++; else if (s[j] === ')' && --depth === 0) break }
      const expr = await this.expandStr(s.slice(i + 3, j - 1))
      let v = 0
      // an error in $(( )) aborts the command, as in bash
      try { v = this.arith(expr) } catch (e) { this.cur.err.write(`bash: ${expr.trimStart()}: ${(e as Error).message}\n`); throw new AbortLine(1) }
      return [[{ s: String(v), q, sp: !q }], j + 1]
    }
    if (n === '(') {
      let depth = 0, j = i + 1
      for (; j < s.length; j++) {
        const c = s[j]
        if (c === '\\') j++
        else if (c === "'") j = s.indexOf("'", j + 1)
        else if (c === '"') { for (j++; j < s.length && s[j] !== '"'; j++) if (s[j] === '\\') j++ }
        else if (c === '(') depth++
        else if (c === ')' && --depth === 0) break
      }
      return [[{ s: await this.cmdSub(s.slice(i + 2, j)), q, sp: !q }], j + 1]
    }
    if (n === '{') {
      let depth = 0, j = i + 1
      for (; j < s.length; j++) {
        const c = s[j]
        if (c === '\\') j++
        else if (c === '{') depth++
        else if (c === '}' && --depth === 0) break
      }
      return [await this.paramExp(s.slice(i + 2, j), q), j + 1]
    }
    const m = /^(?:[A-Za-z_][A-Za-z0-9_]*|[0-9]|[@*?#$!-])/.exec(s.slice(i + 1))
    if (!m) return [[], i]
    return [await this.paramExp(m[0], q), i + 1 + m[0].length]
  }

  listParts(items: string[], q: boolean, joinStar: boolean): Part[] {
    if (joinStar) return [{ s: items.join(' '), q, sp: !q }]
    const out: Part[] = []
    items.forEach((it, k) => {
      if (k) out.push({ s: '', q, brk: true })
      out.push({ s: it, q, sp: !q })
    })
    if (!items.length && q) out.push({ s: '', q, sp: false, brk: false })
    return out
  }

  async paramExp(inner: string, q: boolean): Promise<Part[]> {
    const one = (s: string): Part[] => [{ s, q, sp: !q }]
    if (inner[0] === '#' && inner.length > 1 && /^[A-Za-z_0-9@*]/.test(inner[1])) {
      const nm = inner.slice(1)
      const mm = /^([A-Za-z_]\w*)\[([@*])\]$/.exec(nm)
      if (mm) return one(String(this.list(mm[1]).length))
      const mi = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(nm)
      if (mi) return one(String(((await this.elem(mi[1], mi[2])) ?? '').length))
      return one(String((this.getVar(nm) ?? '').length))
    }
    if (inner[0] === '!' && inner.length > 1) {
      const nm = inner.slice(1)
      const mm = /^([A-Za-z_]\w*)\[[@*]\]$/.exec(nm)
      if (mm) {
        const keys = this.assoc[mm[1]] ? Object.keys(this.assoc[mm[1]]) : (this.arrays[mm[1]] ?? []).map((_, i) => String(i))
        return this.listParts(keys, q, false)
      }
      const mp = /^([A-Za-z_]\w*)([*@])$/.exec(nm)
      if (mp) {
        const names = [...new Set([...Object.keys(this.vars), ...Object.keys(this.arrays), ...Object.keys(this.assoc)])].filter(k => k.startsWith(mp[1])).sort()
        return mp[2] === '@' ? this.listParts(names, q, false) : one(names.join(' '))
      }
      return one(this.getVar(this.getVar(nm) ?? '') ?? '')
    }
    const m = /^([A-Za-z_][A-Za-z0-9_]*|[0-9]+|[@*?#$!-])(?:\[([^\]]*)\])?([\s\S]*)$/.exec(inner)
    if (!m) { this.cur.err.write(`bash: \${${inner}}: bad substitution\n`); this.status = 1; return [] }
    const [, name, sub, op] = m
    const isList = name === '@' || name === '*' || sub === '@' || sub === '*'
    const star = name === '*' || sub === '*'
    let items: string[] = []
    let val: string | undefined
    if (isList) items = this.list(name === '@' || name === '*' ? name : name)
    else if (sub !== undefined) val = await this.elem(name, sub)
    else val = this.getVar(name)
    const unset = isList ? (name === '@' || name === '*' ? this.params.length === 0 : items.length === 0) : val === undefined
    const empty = isList ? items.length === 0 : (val ?? '') === ''
    if (this.opts.u && !op && unset && !/^[?#$!@*-]$/.test(name)) { this.cur.err.write(`bash: ${name}: unbound variable\n`); throw new AbortLine(1) }
    const wordOf = async (w: string) => this.expandStr(w)
    if (!op) return isList ? this.listParts(items, q, star && q) : one(val ?? '')
    const c1 = op[0]
    if (c1 === ':' && /^:[-=?+]/.test(op) || /^[-=?+]/.test(op)) {
      const colon = op[0] === ':'
      const kind = op[colon ? 1 : 0]
      const rest = op.slice(colon ? 2 : 1)
      const bad = colon ? unset || empty : unset
      if (kind === '-') return bad ? one(await wordOf(rest)) : isList ? this.listParts(items, q, star && q) : one(val ?? '')
      if (kind === '+') return bad ? one('') : one(await wordOf(rest))
      if (kind === '=') {
        if (!bad) return one(val ?? '')
        const w = await wordOf(rest)
        if (sub !== undefined) await this.assignElem(name, sub, w); else this.setVar(name, w)
        return one(w)
      }
      if (bad) { this.cur.err.write(`bash: ${name}: ${rest ? await wordOf(rest) : 'parameter null or not set'}\n`); throw new AbortLine(1) }
      return one(val ?? '')
    }
    const apply = async (f: (s: string) => string | Promise<string>): Promise<Part[]> =>
      isList ? this.listParts(await Promise.all(items.map(x => f(x))), q, star && q) : one(await f(val ?? ''))
    if (c1 === '#' || c1 === '%') {
      const longest = op[1] === c1
      const pat = await this.expandPat(op.slice(longest ? 2 : 1))
      return apply(s => trimPat(s, pat, c1 === '#', longest))
    }
    if (c1 === '/') {
      let rest = op.slice(1)
      let mode = ''
      if (rest[0] === '/' || rest[0] === '#' || rest[0] === '%') { mode = rest[0]; rest = rest.slice(1) }
      let k = -1
      for (let i = 0; i < rest.length; i++) { if (rest[i] === '\\') i++; else if (rest[i] === '/') { k = i; break } }
      const pat = await this.expandPat(k < 0 ? rest : rest.slice(0, k))
      const rep = k < 0 ? '' : await this.expandStr(rest.slice(k + 1))
      return apply(s => replacePat(s, pat, rep, mode))
    }
    if (c1 === '^' || c1 === ',') {
      const all = op[1] === c1
      return apply(s => (c1 === '^' ? (all ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1)) : all ? s.toLowerCase() : s.charAt(0).toLowerCase() + s.slice(1)))
    }
    if (c1 === ':') {
      const [a, b] = op.slice(1).split(':')
      let off = this.arith(await this.expandStr(a.trim()))
      const len = b === undefined ? undefined : this.arith(await this.expandStr(b.trim()))
      if (isList) {
        if (off < 0) off += items.length
        return this.listParts(items.slice(off, len === undefined ? undefined : off + len), q, star && q)
      }
      const s = val ?? ''
      if (off < 0) off = Math.max(0, s.length + off)
      return one(len === undefined ? s.slice(off) : len < 0 ? s.slice(off, s.length + len) : s.slice(off, off + len))
    }
    this.cur.err.write(`bash: \${${inner}}: bad substitution\n`)
    return []
  }

  async elem(name: string, sub: string): Promise<string | undefined> {
    if (this.assoc[name]) return this.assoc[name][await this.expandStr(sub)]
    const k = await this.expandStr(sub)
    let i: number
    try { i = this.arith(k) } catch { i = 0 }
    const a = this.arrays[name]
    if (a) return a[i < 0 ? a.length + i : i]
    return i === 0 ? this.vars[name] : undefined
  }
  async assignElem(name: string, sub: string, v: string, append = false) {
    if (this.assoc[name]) {
      const k = await this.expandStr(sub)
      this.assoc[name][k] = append ? (this.assoc[name][k] ?? '') + v : v
      return
    }
    if (!this.arrays[name]) this.arrays[name] = name in this.vars ? [this.vars[name]] : []
    let i = this.arith(await this.expandStr(sub))
    if (i < 0) i += this.arrays[name].length
    this.arrays[name][i] = append ? (this.arrays[name][i] ?? '') + v : v
  }

  async partsOf(raw: string): Promise<Part[]> {
    const out: Part[] = []
    let lit = ''
    const flush = () => { if (lit) { out.push({ s: lit, q: false }); lit = '' } }
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i]
      if ((c === '<' || c === '>') && raw[i + 1] === '(') {
        flush()
        let d = 0
        let j = i + 1
        for (; j < raw.length; j++) { if (raw[j] === '(') d++; else if (raw[j] === ')' && --d === 0) break }
        out.push({ s: await this.procSub(raw.slice(i + 2, j), c === '<'), q: true })
        i = j
      }
      else if (c === '$' && raw[i + 1] === "'") {
        flush()
        let j = i + 2
        let s = ''
        const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' }
        while (j < raw.length && raw[j] !== "'") {
          if (raw[j] === '\\' && j + 1 < raw.length) {
            const e = raw[j + 1]
            const hex = /^x([0-9a-fA-F]{1,2})/.exec(raw.slice(j + 1))
            const oct = /^0?([0-7]{1,3})/.exec(raw.slice(j + 1))
            const uni = /^[uU]([0-9a-fA-F]{1,8})/.exec(raw.slice(j + 1))
            if (e in ESC) { s += ESC[e]; j += 2 }
            else if (hex) { s += String.fromCharCode(parseInt(hex[1], 16)); j += 1 + hex[0].length }
            else if (uni) { s += String.fromCodePoint(parseInt(uni[1], 16)); j += 1 + uni[0].length }
            else if (oct && /[0-7]/.test(e)) { s += String.fromCharCode(parseInt(oct[1], 8)); j += 1 + oct[0].length }
            else { s += '\\' + e; j += 2 }
          } else s += raw[j++]
        }
        out.push({ s, q: true })
        i = j
      }
      else if (c === '\\') { flush(); out.push({ s: raw[++i] ?? '\\', q: true }) }
      else if (c === "'") { flush(); const e = raw.indexOf("'", i + 1); out.push({ s: raw.slice(i + 1, e), q: true }); i = e }
      else if (c === '"') {
        flush()
        let j = i + 1
        for (; j < raw.length && raw[j] !== '"'; j++) {
          if (raw[j] === '\\') j++
          else if (raw[j] === '$' && (raw[j + 1] === '(' || raw[j + 1] === '{')) {
            let d = 0
            const o = raw[j + 1], cl = o === '(' ? ')' : '}'
            for (j++; j < raw.length; j++) { if (raw[j] === o) d++; else if (raw[j] === cl && --d === 0) break }
          } else if (raw[j] === '`') { j = raw.indexOf('`', j + 1) }
        }
        const body = raw.slice(i + 1, j)
        const ps = await this.dq(body)
        if (!ps.length) out.push({ s: '', q: true })
        out.push(...ps)
        i = j
      } else if (c === '$' || c === '`') {
        flush()
        const [parts, end] = await this.dollar(raw, i, false)
        if (end === i) lit += c
        else { out.push(...parts); i = end - 1 }
      } else if (c === '~' && i === 0 && (raw.length === 1 || raw[1] === '/' || /^~[A-Za-z_][\w-]*(\/|$)/.test(raw))) {
        const m = /^~([A-Za-z_][\w-]*)?/.exec(raw)!
        const u = m[1]
        out.push({ s: u ? (u === 'root' ? '/root' : '/home/' + u) : this.home, q: true })
        i += m[0].length - 1
      } else lit += c
    }
    flush()
    return out
  }

  /** Expand a word with field splitting and globbing. */
  async expandWord(raw: string): Promise<string[]> {
    const res: string[] = []
    for (const b of braceExpand(raw)) {
      const parts = await this.partsOf(b)
      const fields: { plain: string; pat: string; glob: boolean; has: boolean }[] = []
      let cur = { plain: '', pat: '', glob: false, has: false }
      const push = () => { fields.push(cur); cur = { plain: '', pat: '', glob: false, has: false } }
      const ifs = this.vars.IFS ?? ' \t\n'
      for (const p of parts) {
        if (p.brk) { push(); continue }
        if (p.sp) {
          const re = new RegExp(`[${ifs.replace(/[\]\\^-]/g, '\\$&')}]+`)
          const chunks = p.s.split(re)
          chunks.forEach((chunk, k) => {
            if (k > 0) { if (cur.has) push() }
            if (chunk) { cur.plain += chunk; cur.pat += chunk; cur.glob ||= hasGlob(chunk); cur.has = true }
          })
          continue
        }
        cur.plain += p.s
        cur.pat += p.q ? p.s.replace(/[\\*?[]/g, '\\$&') : p.s
        if (!p.q && hasGlob(p.s)) cur.glob = true
        cur.has = true
      }
      if (cur.has) push()
      for (const f of fields) {
        if (f.glob) {
          const m = expandGlob(this.fs, f.pat, this.cwd)
          if (m.length) { res.push(...m); continue }
        }
        res.push(f.plain)
      }
    }
    return res
  }
  async expandStr(raw: string): Promise<string> {
    return (await this.partsOf(raw)).map(p => (p.brk ? ' ' : p.s)).join('')
  }
  /** Pattern: quoted characters are escaped. */
  async expandPat(raw: string): Promise<string> {
    return (await this.partsOf(raw)).map(p => (p.brk ? ' ' : p.q ? p.s.replace(/[\\*?[]/g, '\\$&') : p.s)).join('')
  }

  // ───────── execution ─────────
  async tick() {
    if (++this.rt.steps > 400000) throw new Error('Execution stopped: too many steps (infinite loop?)')
    if (this.rt.abort) { const a = this.rt.abort; throw new Interrupt(a) }
    if (this.rt.steps % 300 === 0) await new Promise(r => setTimeout(r, 0))
  }

  async runSeq(seq: Seq, io: Io): Promise<number> {
    let code = this.status
    for (const ao of seq) {
      await this.tick()
      if (ao.bg) { code = await this.background(ao, io); this.status = code; continue }
      code = await this.runAndOr(ao, io)
      this.status = code
    }
    return code
  }

  async background(ao: Seq[number], io: Io): Promise<number> {
    const text = ao.first.cmds.map(cmdText).join(' | ')
    const first = ao.first.cmds[0]
    const name = first.t === 'simple' ? first.words[0] : ''
    const long = ['sleep', 'ping', 'top', 'watch', 'yes', 'tail', 'nano', 'vi', 'vim', 'cat'].includes(name ?? '')
    const id = (this.rt.jobs.reduce((m, j) => Math.max(m, j.id), 0)) + 1
    const pid = ++this.rt.pidCounter
    this.rt.lastBg = pid
    const job: Job = { id, pid, text: text + ' &', state: long ? 'Running' : 'Done', start: Date.now() }
    this.rt.jobs.push(job)
    this.rt.procs.set(pid, text)
    // a background sleep N "ends" after N seconds; wait relies on this
    if (name === 'sleep' && first.t === 'simple') { const sec = Number(first.words[1]); if (sec >= 0) job.until = job.start + sec * 1000 }
    if (this.scriptName === 'bash') io.err.write(`[${id}] ${pid}\n`) // in scripts bash does not report background jobs
    if (!long) {
      const sub = this.fork()
      try { job.code = await sub.runAndOr({ ...ao, bg: false }, io) } catch (e) { if (!(e instanceof Exit)) throw e; job.code = e.code }
      this.rt.procs.delete(pid)
    }
    return 0
  }

  async runAndOr(ao: Seq[number], io: Io): Promise<number> {
    const guard = ao.rest.length > 0
    if (guard) this.noErrexit++
    let code: number
    try { code = await this.runPipeline(ao.first, io, !guard) } finally { if (guard) this.noErrexit-- }
    this.status = code
    for (let i = 0; i < ao.rest.length; i++) {
      const [op, pl] = ao.rest[i]
      if ((op === '&&' && code !== 0) || (op === '||' && code === 0)) continue
      const last = i === ao.rest.length - 1
      if (!last) this.noErrexit++
      try { code = await this.runPipeline(pl, io, last) } finally { if (!last) this.noErrexit-- }
      this.status = code
    }
    return code
  }

  async runPipeline(pl: Seq[number]['first'], io: Io, errexitOk: boolean): Promise<number> {
    if (pl.timed) {
      const t0 = Date.now()
      const code = await this.runPipeline({ ...pl, timed: false }, io, errexitOk)
      const s = (Date.now() - t0) / 1000
      io.err.write(`\nreal\t${Math.floor(s / 60)}m${(s % 60).toFixed(3)}s\nuser\t0m0.001s\nsys\t0m0.000s\n`)
      return code
    }
    let code: number
    if (pl.cmds.length === 1) code = await this.runCmd(pl.cmds[0], io)
    else {
      let input = io.in
      code = 0
      for (let i = 0; i < pl.cmds.length; i++) {
        const last = i === pl.cmds.length - 1
        const buf = bufWriter()
        const sub = this.fork()
        try { code = await sub.runCmd(pl.cmds[i], { in: input, out: last ? io.out : buf, err: io.err }) } catch (e) { if (e instanceof Exit) code = e.code; else throw e }
        input = new Stdin(buf.s)
      }
    }
    if (pl.neg) code = code === 0 ? 1 : 0
    this.status = code
    if (this.opts.e && code !== 0 && !this.noErrexit && errexitOk && !pl.neg) throw new Exit(code)
    return code
  }

  async runCmd(cmd: Cmd, io: Io): Promise<number> {
    this.cur = io
    switch (cmd.t) {
      case 'simple': return this.runSimple(cmd, io)
      case 'arith': {
        if (cmd.line !== undefined) this.lineno = cmd.line
        if (this.opts.x) io.err.write(`${await this.ps4()}(( ${cmd.expr.trim()} ))\n`)
        try { return this.arith(await this.expandStr(cmd.expr)) !== 0 ? 0 : 1 } catch (e) { io.err.write(`bash: ((: ${(e as Error).message}\n`); return 1 }
      }
      case 'dbl': {
        if (cmd.line !== undefined) this.lineno = cmd.line
        if (this.opts.x) { const ws: string[] = []; for (const a of cmd.args) ws.push(await this.expandStr(a)); io.err.write(`${await this.ps4()}[[ ${ws.join(' ')} ]]\n`) }
        return evalDbl(this, cmd.args)
      }
      case 'func': this.funcs[cmd.name] = cmd.body; if (cmd.text) this.funcText[cmd.name] = cmd.text; return 0
    }
    const r = await this.applyRedirs(cmd.redirs, io)
    if (!r) return 1
    const body = async (): Promise<number> => {
      switch (cmd.t) {
        case 'group': {
          if (!cmd.sub) return this.runSeq(cmd.body, r)
          const sub = this.fork()
          try { return await sub.runSeq(cmd.body, r) } catch (e) { if (e instanceof Exit) return e.code; throw e }
        }
        case 'if': {
          for (const [c, b] of cmd.conds) {
            this.noErrexit++
            let ok: number
            try { ok = await this.runSeq(c, r) } finally { this.noErrexit-- }
            if (ok === 0) return this.runSeq(b, r)
          }
          return cmd.else ? this.runSeq(cmd.else, r) : 0
        }
        case 'for': {
          let items: string[] = []
          if (cmd.words === null) items = [...this.params]
          else for (const w of cmd.words) items.push(...(await this.expandWord(w)))
          return this.loop(async () => { for (const it of items) { this.setVar(cmd.name, it); if ((await this.iter(cmd.body, r)) === 'brk') break } })
        }
        case 'cfor': {
          return this.loop(async () => {
            this.arith(cmd.init || '0')
            while (!cmd.cond.trim() || this.arith(cmd.cond) !== 0) {
              if ((await this.iter(cmd.body, r)) === 'brk') break
              this.arith(cmd.step || '0')
            }
          })
        }
        case 'while': {
          return this.loop(async () => {
            for (;;) {
              this.noErrexit++
              let c: number
              try { c = await this.runSeq(cmd.cond, r) } finally { this.noErrexit-- }
              if ((c === 0) === cmd.until) break
              if ((await this.iter(cmd.body, r)) === 'brk') break
            }
          })
        }
        case 'case': {
          const w = await this.expandStr(cmd.word)
          let fall = false
          let rc = 0
          for (const it of cmd.items) {
            let hit = fall
            if (!hit) for (const p of it.pats) if (globToRegex(await this.expandPat(p)).test(w)) { hit = true; break }
            if (!hit) continue
            rc = await this.runSeq(it.body, r)
            fall = it.term === ';&'
            if (it.term === ';&' || it.term === ';;&') continue
            return rc
          }
          return rc
        }
      }
      return 0
    }
    return body()
  }

  private lastLoop = 0
  async loop(fn: () => Promise<void>): Promise<number> {
    this.status = 0
    try { await fn() } catch (e) {
      if (e instanceof Brk) { if (e.n > 1) throw new Brk(e.n - 1) }
      else throw e
    }
    return this.status
  }
  async iter(body: Seq, io: Io): Promise<'' | 'brk'> {
    await this.tick()
    try { await this.runSeq(body, io) } catch (e) {
      if (e instanceof Cont) { if (e.n > 1) throw new Cont(e.n - 1); return '' }
      if (e instanceof Brk) { if (e.n > 1) throw new Brk(e.n - 1); return 'brk' }
      throw e
    }
    return ''
  }

  async assign(a: Assign) {
    if (this.readonly.has(a.name)) { this.cur.err.write(`bash: ${a.name}: readonly variable\n`); this.subStatus = 1; return }
    if (a.arr) {
      const items: string[] = []
      for (const w of a.arr) {
        const m = /^\[([^\]]+)\]=(.*)$/s.exec(w)
        if (m && this.assoc[a.name]) { this.assoc[a.name][await this.expandStr(m[1])] = await this.expandStr(m[2]); continue }
        items.push(...(await this.expandWord(w)))
      }
      if (this.assoc[a.name]) return
      if (a.append) this.arrays[a.name] = [...(this.arrays[a.name] ?? (a.name in this.vars ? [this.vars[a.name]] : [])), ...items]
      else { this.arrays[a.name] = items; delete this.vars[a.name] }
      return
    }
    const v = await this.expandStr(a.value)
    if (a.idx !== undefined) return this.assignElem(a.name, a.idx, v, a.append)
    if (this.integer.has(a.name)) { try { this.setVar(a.name, String(this.arith(v))) } catch { this.setVar(a.name, '0') } return }
    if (a.append) {
      if (this.arrays[a.name]) this.arrays[a.name][0] = (this.arrays[a.name][0] ?? '') + v
      else this.vars[a.name] = (this.vars[a.name] ?? '') + v
    } else this.setVar(a.name, v)
  }
  integer = new Set<string>()
  /** Read-only variables (readonly, declare -r). */
  readonly = new Set<string>()
  /** trap handlers: signal to command. */
  traps: Record<string, string> = {}
  /** Position inside a bundle of options for getopts (-abc). */
  optpos = 1
  optLastInd = 1

  async runSimple(cmd: Simple, io: Io): Promise<number> {
    if (cmd.line !== undefined) this.lineno = cmd.line
    this.cur = io
    const words: string[] = []
    this.subStatus = null
    for (const w of cmd.words) words.push(...(await this.expandWord(w)))
    const r = await this.applyRedirs(cmd.redirs, io)
    if (!r) return 1
    if (!words.length) {
      for (const a of cmd.assigns) {
        await this.assign(a)
        if (this.opts.x) io.err.write(`${await this.ps4()}${a.name}=${xq(this.vars[a.name] ?? '')}\n`)
      }
      return this.subStatus ?? 0
    }
    const saved: [string, string | undefined, boolean][] = []
    for (const a of cmd.assigns) {
      saved.push([a.name, this.vars[a.name], this.exported.has(a.name)])
      await this.assign(a)
      this.exported.add(a.name)
    }
    try {
      if (this.opts.x) io.err.write(await this.ps4() + words.map(xq).join(' ') + '\n')
      return await this.invoke(words, r)
    } finally {
      for (const [n, v, ex] of saved) { if (v === undefined) delete this.vars[n]; else this.vars[n] = v; if (!ex) this.exported.delete(n) }
    }
  }

  async invoke(words: string[], io: Io): Promise<number> {
    const [name, ...args] = words
    const fn = this.funcs[name]
    if (fn) return this.callFunc(fn, args, io, name)
    const builtin = COMMANDS[name]
    if (builtin) {
      try {
        return await builtin({ sh: this, name, args, io, stdin: io.in, out: io.out, err: io.err })
      } catch (e) {
        if (e instanceof FsError) { io.err.write(`${name}: ${e.path ? e.path + ': ' : ''}${e.msg}\n`); return 1 }
        throw e
      }
    }
    // file by path or in PATH
    let path = ''
    if (name.includes('/')) path = this.abs(name)
    else for (const d of (this.vars.PATH ?? '').split(':')) {
      const p = normalize(name, d || '.')
      const n = this.fs.lookup(p)
      if (n?.t === 'f') { path = p; break }
    }
    if (!path) { io.err.write(`bash: ${name}: command not found\n`); return 127 }
    const n = this.fs.lookup(path)
    if (!n) { io.err.write(`bash: ${name}: No such file or directory\n`); return 127 }
    if (n.t === 'd') { io.err.write(`bash: ${name}: Is a directory\n`); return 126 }
    if (!this.fs.can(n, this.user, 'x') || !this.fs.canTraverse(path, this.user)) { io.err.write(`bash: ${name}: Permission denied\n`); return 126 }
    return this.runScriptFile(path, args, io, false, name.includes('/') ? name : path)
  }

  async runScriptFile(path: string, args: string[], io: Io, inline: boolean, shown = path): Promise<number> {
    let text: string
    try { text = this.fs.read(path, this.user) } catch (e) {
      if (e instanceof FsError) { io.err.write(`bash: ${shown}: ${e.msg}\n`); return 126 }
      throw e
    }
    if (text.startsWith('ELF\n')) {
      try { const p = JSON.parse(text.slice(4)) as { out?: string; code?: number; obj?: string }; if (p.obj) { io.err.write(`bash: ${shown}: cannot execute binary file: Exec format error\n`); return 126 } io.out.write(p.out ?? ''); return p.code ?? 0 } catch { /* package stub */ return 0 }
    }
    if (/^\0|^(TAR|GZ|BZ|ZIP)\d/.test(text)) { io.err.write(`bash: ${shown}: cannot execute binary file: Exec format error\n`); return 126 }
    const sh = inline ? this : this.fork()
    if (!inline || shown !== 'bash') {
      const base = io.err
      const errW: Writer = { write: (s: string) => base.write(s.replace(/^bash: (?!line \d)/gm, () => `${shown}: line ${sh.lineno}: `)) }
      io = { ...io, err: errW }
    }
    const oldParams = sh.params, oldName = sh.scriptName
    if (!inline) { sh.params = args; sh.scriptName = shown } else if (args.length) sh.params = args
    try { return await sh.evalText(text, io, shown) } catch (e) {
      if (e instanceof Exit) return e.code
      if (e instanceof Ret) return e.code
      throw e
    } finally {
      if (inline) { sh.params = oldParams; sh.scriptName = oldName } else await sh.runExitTrap(io)
    }
  }

  /** The EXIT trap fires when the script ends (including via exit). */
  async runExitTrap(io: Io) {
    const t = this.traps.EXIT
    if (!t) return
    delete this.traps.EXIT
    const st = this.status
    try { await this.evalText(t, io, 'trap') } catch (e) { if (!(e instanceof Exit)) throw e }
    this.status = st
  }

  /** Prefix of trace lines (set -x): the expanded PS4. */
  async ps4(): Promise<string> {
    const raw = this.vars.PS4 ?? '+ '
    if (!raw.includes('$')) return raw
    const x = this.opts.x
    this.opts.x = false
    try { return await this.expandStr(raw) } finally { this.opts.x = x }
  }

  async evalText(text: string, io: Io, label = 'bash'): Promise<number> {
    let seq: Seq
    const script = { warnings: [] as string[] }
    try { seq = parse(text, this.rtAliasesForScripts(), script); for (const w of script.warnings) io.err.write(`${label}: ${w}\n`) } catch (e) {
      if (e instanceof Incomplete) {
        const lines = text.replace(/\n$/, '').split('\n').length
        if (e.message && e.at !== undefined) io.err.write(`${label}: line ${text.slice(0, e.at).split('\n').length}: ${e.message}\n`)
        io.err.write(`${label}: line ${lines + 1}: syntax error: unexpected end of file\n`)
        return 2
      }
      if (e instanceof SyntaxErr) {
        if (e.at === undefined) { io.err.write(`${label}: ${e.message}\n`); return 2 }
        const ln = text.slice(0, e.at).split('\n').length
        io.err.write(`${label}: line ${ln}: ${e.message}\n${label}: line ${ln}: \`${(text.split('\n')[ln - 1] ?? '').trim()}'\n`)
        return 2
      }
      throw e
    }
    return this.runSeq(seq, io)
  }
  rtAliasesForScripts() { return {} }

  async callFunc(body: Cmd, args: string[], io: Io, name = ''): Promise<number> {
    if (this.frames.length > 100) { io.err.write('bash: maximum function nesting level exceeded\n'); return 1 }
    const frame = { locals: new Map<string, string | undefined>() }
    this.frames.push(frame)
    const old = this.params
    const oldFn = this.arrays.FUNCNAME
    this.arrays.FUNCNAME = [name, ...(oldFn ?? [])]
    this.params = args
    try { return await this.runCmd(body, io) } catch (e) {
      if (e instanceof Ret) return e.code
      throw e
    } finally {
      this.params = old
      if (oldFn) this.arrays.FUNCNAME = oldFn; else delete this.arrays.FUNCNAME
      this.frames.pop()
      for (const [k, v] of frame.locals) { if (v === undefined) delete this.vars[k]; else this.vars[k] = v }
    }
  }

  async applyRedirs(redirs: Redir[], io: Io): Promise<Io | null> {
    if (!redirs.length) return io
    const r: Io = { ...io }
    for (const d of redirs) {
      let target = d.op === '<<' ? '' : await this.expandStr(d.target)
      // the file name after > < >> must expand to exactly one word, as in bash
      if (d.op !== '<<' && d.op !== '<<<' && /[$*?`[]/.test(d.target)) {
        const ws = await this.expandWord(d.target)
        if (ws.length !== 1) { io.err.write(`bash: ${d.target}: ambiguous redirect\n`); return null }
        target = ws[0]
      }
      if (d.op === '<<<') { r.in = new Stdin((await this.expandStr(d.target)) + '\n'); continue }
      if (d.op === '<<') {
        const body = d.quoted ? d.body ?? '' : (await this.dq(d.body ?? '')).map(p => p.s).join('')
        r.in = new Stdin(body); continue
      }
      if (d.op === '>&' || d.op === '<&') {
        if (target === '1') { if (d.fd === 2) r.err = r.out } else if (target === '2') { if (d.fd === 1) r.out = r.err } else if (target === '-') { /* close */ }
        else if (/^\d+$/.test(target)) { /* other descriptors are not supported */ }
        else if (d.op === '>&') { const w = this.fileWriter(target, false); if (!w) return null; r.out = w; r.err = w }
        continue
      }
      if (d.op === '<') {
        const p = this.abs(target)
        try { r.in = new Stdin(this.fs.read(p, this.user)) } catch (e) {
          if (e instanceof FsError) { io.err.write(`bash: ${target}: ${e.msg}\n`); return null }
          throw e
        }
        continue
      }
      const append = d.op === '>>' || d.op === '&>>'
      const w = this.fileWriter(target, append, io)
      if (!w) return null
      if (d.op === '&>' || d.op === '&>>') { r.out = w; r.err = w }
      else if (d.fd === 2) r.err = w
      else r.out = w
    }
    return r
  }

  fileWriter(target: string, append: boolean, io: Io = this.cur): Writer | null {
    if (target === '/dev/null') return nullWriter
    if (target === '/dev/stdout') return io.out
    if (target === '/dev/stderr') return io.err
    const p = this.abs(target)
    try {
      if (!append || !this.fs.lookup(p)) this.fs.write(p, '', this.user, false, 0o666 & ~this.umask)
      else this.fs.write(p, '', this.user, true)
    } catch (e) {
      if (e instanceof FsError) { io.err.write(`bash: ${target}: ${e.msg}\n`); return null }
      throw e
    }
    return { write: s => { try { this.fs.write(p, s, this.user, true) } catch { /* file was removed meanwhile */ } } }
  }

  // ───────── interactive input ─────────
  expandHistory(line: string): { line: string; changed: boolean; error?: string } {
    if (!line.includes('!') && !line.startsWith('^')) return { line, changed: false }
    let changed = false
    let error: string | undefined
    let out = ''
    let inSingle = false
    const h = this.hist
    if (line.startsWith('^')) {
      const m = /^\^([^^]*)\^([^^]*)\^?$/.exec(line)
      const last = h[h.length - 1]
      if (m && last !== undefined && last.includes(m[1])) return { line: last.replace(m[1], m[2]), changed: true }
      return { line, changed: false, error: `${line}: substitution failed` }
    }
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === "'") inSingle = !inSingle
      if (c === '\\') { out += c + (line[++i] ?? ''); continue }
      if (c !== '!' || inSingle) { out += c; continue }
      if (line[i - 1] === '{' && line[i - 2] === '$') { out += c; continue } // ${!name}, ${!prefix*}
      const rest = line.slice(i + 1)
      let m: RegExpExecArray | null
      if (rest[0] === '!') { const v = h[h.length - 1]; if (v === undefined) { error = '!!: event not found'; break } out += v; i++; changed = true }
      else if (rest[0] === '$') { const v = h[h.length - 1]; if (v === undefined) { error = '!$: event not found'; break } const ws = v.trim().split(/\s+/); out += ws[ws.length - 1]; i++; changed = true }
      else if (rest[0] === '*') { const v = h[h.length - 1]; if (v === undefined) { error = '!*: event not found'; break } out += v.trim().split(/\s+/).slice(1).join(' '); i++; changed = true }
      else if ((m = /^(-?\d+)/.exec(rest))) {
        const n = Number(m[1])
        const v = n < 0 ? h[h.length + n] : h[n - 1]
        if (v === undefined) { error = `!${m[1]}: event not found`; break }
        out += v; i += m[1].length; changed = true
      } else if ((m = /^([A-Za-z_./][^\s;&|<>()]*)/.exec(rest))) {
        let v: string | undefined
        for (let k = h.length - 1; k >= 0; k--) if (h[k].startsWith(m[1])) { v = h[k]; break }
        if (v === undefined) { error = `!${m[1]}: event not found`; break }
        out += v; i += m[1].length; changed = true
      } else out += c
    }
    return error ? { line, changed: false, error } : { line: out, changed }
  }

  isIncomplete(text: string): boolean {
    try { parse(text, this.aliases); return false } catch (e) { return e instanceof Incomplete }
  }

  /** Run a line the way the terminal does. */
  async run(text: string, live?: { write(s: string, e: boolean): void }): Promise<RunResult> {
    const chunks: Chunk[] = []
    const mk = (e: boolean): Writer => ({ tty: true, write: s => { if (!s) return; chunks.push({ s, e }); live?.write(s, e) } })
    const io: Io = { in: null, out: mk(false), err: mk(true) }
    let line = text
    // history expands only on the first line: heredoc bodies and continuations are left alone
    const nl = line.indexOf('\n')
    const hx = this.expandHistory(nl < 0 ? line : line.slice(0, nl))
    if (hx.error) { io.err.write(`bash: ${hx.error}\n`); this.status = 1; return { chunks, status: 1 } }
    if (hx.changed) { io.out.write(hx.line + '\n'); line = hx.line + (nl < 0 ? '' : line.slice(nl)) }
    if (line.trim() && !(line.startsWith(' ')) && this.hist[this.hist.length - 1] !== line.replace(/\n$/, '')) this.hist.push(line.replace(/\n$/, ''))
    this.rt.abort = ''
    let cleared = false
    const baseIo = this.rt.io
    this.rt.io = { readLine: (p, s, t) => baseIo.readLine(p, s, t), edit: (a, b, m) => baseIo.edit(a, b, m), clear: () => { cleared = true; baseIo.clear() } }
    try {
      let seq: Seq
      try { seq = parse(line, this.aliases) } catch (e) {
        if (e instanceof SyntaxErr || e instanceof Incomplete) { io.err.write(`bash: ${e instanceof Incomplete ? 'syntax error: unexpected end of file' : e.message}\n`); this.status = 2; return { chunks, status: 2 } }
        throw e
      }
      this.rt.steps = 0
      await this.runSeq(seq, io)
    } catch (e) {
      if (e instanceof AbortLine) { this.status = e.code }
      else if (e instanceof Exit) { this.status = e.code; io.out.write('logout\n') }
      else if (e instanceof Interrupt) {
        if (e.kind === 'stop') {
          const id = this.rt.jobs.reduce((m, j) => Math.max(m, j.id), 0) + 1
          const text = line.trim()
          this.rt.jobs.push({ id, pid: ++this.rt.pidCounter, text, state: 'Stopped', start: Date.now() })
          io.out.write(`^Z\n[${id}]+  Stopped                 ${text}\n`)
        } else io.out.write('^C\n')
        this.status = e.kind === 'stop' ? 148 : 130
      }
      else if (e instanceof Ret || e instanceof Brk || e instanceof Cont) { /* outside a function or loop */ }
      else if (e instanceof FsError) { io.err.write(`bash: ${e.path}: ${e.msg}\n`); this.status = 1 }
      else if (e instanceof Error) { io.err.write(`bash: ${e.message}\n`); this.status = 1 }
      else throw e
    } finally {
      this.rt.io = baseIo
      this.vars.PWD = this.cwd
      for (const n of this.rt.notices.splice(0)) io.out.write(n + '\n')
    }
    this.lastTranscript = chunks
    return { chunks, status: this.status, cleared }
  }

  /** The complete prompt: PS1 with ANSI colors. */
  prompt(which: 'PS1' | 'PS2' = 'PS1'): string {
    const ps = this.vars[which] ?? ''
    const home = this.home
    const w = this.cwd === home ? '~' : this.cwd.startsWith(home + '/') ? '~' + this.cwd.slice(home.length) : this.cwd
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return ps.replace(/\\(.)/g, (_, c: string) => {
      switch (c) {
        case 'u': return this.user
        case 'h': case 'H': return this.vars.HOSTNAME ?? 'linux'
        case 'w': return w
        case 'W': return this.cwd === '/' ? '/' : this.cwd === home ? '~' : this.cwd.slice(this.cwd.lastIndexOf('/') + 1)
        case '$': return this.user === 'root' ? '#' : '$'
        case 't': return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
        case 'T': return `${pad(now.getHours() % 12 || 12)}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
        case '@': return `${pad(now.getHours() % 12 || 12)}:${pad(now.getMinutes())}`
        case 'A': return `${pad(now.getHours())}:${pad(now.getMinutes())}`
        case 'd': return now.toDateString().slice(0, 10)
        case 'n': return '\n'
        case 'e': return '\x1b'
        case 'a': return '\x07'
        case 's': return 'bash'
        case 'v': case 'V': return '5.2'
        case 'j': return String(this.rt.jobs.filter(j => j.state !== 'Done').length)
        case '!': case '#': return String(this.hist.length + 1)
        case '[': case ']': return ''
        case '\\': return '\\'
        default: return '\\' + c
      }
    })
  }

  /** Wait that can be interrupted with Ctrl-C/Ctrl-Z. */
  async sleep(ms: number): Promise<void> {
    await new Promise<void>(res => {
      const t = setTimeout(done, ms)
      const iv = setInterval(() => { if (this.rt.abort) done() }, 40)
      function done() { clearTimeout(t); clearInterval(iv); res() }
    })
    if (this.rt.abort) throw new Interrupt(this.rt.abort)
  }

  interrupt(kind: 'int' | 'stop') { this.rt.abort = kind }
}

export class Interrupt extends Error { constructor(public kind: 'int' | 'stop' | '') { super('interrupt') } }

export const cmdText = (c: Cmd): string => (c.t === 'simple' ? [...c.assigns.map(a => a.name + '=' + a.value), ...c.words].join(' ') : c.t === 'group' ? '{ ... }' : c.t)

function trimPat(s: string, pat: string, prefix: boolean, longest: boolean): string {
  const re = globToRegex(pat)
  if (prefix) {
    const range = longest ? [...Array(s.length + 1).keys()].reverse() : [...Array(s.length + 1).keys()]
    for (const k of range) if (re.test(s.slice(0, k))) return s.slice(k)
  } else {
    const range = longest ? [...Array(s.length + 1).keys()] : [...Array(s.length + 1).keys()].reverse()
    for (const k of range) if (re.test(s.slice(k))) return s.slice(0, k)
  }
  return s
}
function replacePat(s: string, pat: string, rep: string, mode: string): string {
  if (!pat) return s
  const src = globToRegex(pat, false).source
  if (mode === '#') return new RegExp('^(?:' + src + ')', 's').test(s) ? rep + s.replace(new RegExp('^(?:' + src.replace('[\\s\\S]*', '[\\s\\S]*?') + ')', 's'), '') : s
  if (mode === '%') {
    for (let k = 0; k <= s.length; k++) if (globToRegex(pat).test(s.slice(k))) return s.slice(0, k) + rep
    return s
  }
  const re = new RegExp(src.replace(/\[\\s\\S\]\*(?!\?)/g, '[\\s\\S]*'), mode === '/' ? 'gs' : 's')
  return s.replace(re, () => rep)
}

export { dirname }
