// Lexer and parser for a bash subset. Incomplete input throws Incomplete (the terminal shows "> ").
/** Incomplete input. at is the position of the opening quote (for "unexpected EOF while looking for matching"). */
export class Incomplete extends Error { constructor(msg = '', public at?: number) { super(msg) } }
export class SyntaxErr extends Error { constructor(msg: string, public at?: number) { super(msg) } }

export type Tok = (
  | { k: 'w'; v: string }
  | { k: 'op'; v: string; fd?: number; delim?: string; quoted?: boolean; strip?: boolean; body?: string }
  | { k: 'nl' }
  | { k: 'arith'; v: string }
) & { at?: number }

export interface Redir { fd: number; op: string; target: string; body?: string; quoted?: boolean }
export interface Assign { name: string; idx?: string; value: string; arr?: string[]; append: boolean }
export interface Simple { t: 'simple'; assigns: Assign[]; words: string[]; redirs: Redir[]; line?: number }
export type Cmd =
  | Simple
  | { t: 'if'; conds: [Seq, Seq][]; else?: Seq; redirs: Redir[] }
  | { t: 'for'; name: string; words: string[] | null; body: Seq; redirs: Redir[] }
  | { t: 'cfor'; init: string; cond: string; step: string; body: Seq; redirs: Redir[] }
  | { t: 'while'; cond: Seq; body: Seq; until: boolean; redirs: Redir[] }
  | { t: 'case'; word: string; items: { pats: string[]; body: Seq; term?: string }[]; redirs: Redir[] }
  | { t: 'func'; name: string; body: Cmd; text?: string }
  | { t: 'group'; body: Seq; sub: boolean; redirs: Redir[] }
  | { t: 'dbl'; args: string[]; line?: number }
  | { t: 'arith'; expr: string; line?: number }
export interface Pipeline { cmds: Cmd[]; neg: boolean; timed?: boolean }
export interface AndOr { first: Pipeline; rest: [string, Pipeline][]; bg: boolean }
export type Seq = AndOr[]

const OPS = ['<<<', '&&', '||', ';;&', ';;', ';&', '&>>', '&>', '>>', '<<-', '<<', '>&', '<&', '|', '&', ';', '(', ')', '<', '>']
const RESERVED_KEEP = new Set(['then', 'do', 'else', 'elif', 'if', 'while', 'until', '!', '{', 'time'])
const ASSIGN = /^([A-Za-z_][A-Za-z0-9_]*)(\[[^\]]*\])?(\+?)=([\s\S]*)$/

/** Index after a $(...), ${...} or `...` construct starting at i (src[i] is '$' or '`'). */
function skipDollar(s: string, i: number): number {
  if (s[i] === '`') {
    for (let j = i + 1; j < s.length; j++) {
      if (s[j] === '\\') j++
      else if (s[j] === '`') return j + 1
    }
    throw new Incomplete()
  }
  const open = s[i + 1]
  if (open !== '(' && open !== '{') return i + 1
  const close = open === '(' ? ')' : '}'
  let depth = 0
  for (let j = i + 1; j < s.length; j++) {
    const c = s[j]
    if (c === '\\') j++
    else if (c === "'") {
      const e = s.indexOf("'", j + 1)
      if (e < 0) throw new Incomplete()
      j = e
    } else if (c === '"') {
      let k = j + 1
      for (; k < s.length && s[k] !== '"'; k++) {
        if (s[k] === '\\') k++
        else if (s[k] === '$' || s[k] === '`') k = skipDollar(s, k) - 1
      }
      if (k >= s.length) throw new Incomplete()
      j = k
    } else if (c === '$' && (s[j + 1] === '(' || s[j + 1] === '{')) {
      j = skipDollar(s, j) - 1
    } else if (c === open) depth++
    else if (c === close && --depth === 0) return j + 1
  }
  throw new Incomplete()
}

/** Script mode: an unterminated here-document ends with the file (with a warning), as in bash. */
let LENIENT: { warnings: string[] } | null = null

export function lex(src: string, aliases: Record<string, string> = {}, seen: string[] = []): Tok[] {
  const toks: Tok[] = []
  const pending: Extract<Tok, { k: 'op' }>[] = []
  let awaiting: Extract<Tok, { k: 'op' }> | null = null
  let cmdPos = true
  let inDbl = false
  let i = 0
  const n = src.length
  let marked = 0
  let iterStart = 0
  const mark = () => { for (let k = marked; k < toks.length; k++) toks[k].at ??= iterStart; marked = toks.length }
  while (i < n) {
    mark()
    iterStart = i
    const c = src[i]
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; continue }
    if (c === '#') { while (i < n && src[i] !== '\n') i++; continue }
    if (c === '\n') {
      if (awaiting) throw new SyntaxErr('syntax error near unexpected token `newline\'')
      toks.push({ k: 'nl' })
      i++
      for (const h of pending) {
        const lines: string[] = []
        const opLine = src.slice(0, i).split('\n').length - 1
        for (;;) {
          if (i >= n) {
            if (!LENIENT) throw new Incomplete()
            LENIENT.warnings.push(`line ${src.replace(/\n$/, '').split('\n').length}: warning: here-document at line ${opLine} delimited by end-of-file (wanted \`${h.delim}')`)
            break
          }
          let e = src.indexOf('\n', i)
          if (e < 0) e = n
          let line = src.slice(i, e)
          i = e + 1
          if (h.strip) line = line.replace(/^\t+/, '')
          if (line === h.delim) break
          lines.push(line)
          if (e >= n && !LENIENT) throw new Incomplete()
        }
        h.body = lines.length ? lines.join('\n') + '\n' : ''
      }
      pending.length = 0
      cmdPos = true
      continue
    }
    if (c === '(' && src[i + 1] === '(' && (cmdPos || (toks[toks.length - 1] as Tok | undefined)?.k === 'w' && (toks[toks.length - 1] as { v: string }).v === 'for')) {
      let depth = 0
      let j = i
      for (; j < n; j++) {
        if (src[j] === '(') depth++
        else if (src[j] === ')' && --depth === 0) break
      }
      if (j >= n || src[j - 1] !== ')') throw new Incomplete()
      toks.push({ k: 'arith', v: src.slice(i + 2, j - 1) })
      i = j + 1
      cmdPos = false
      continue
    }
    if (inDbl && toks.length && toks[toks.length - 1].k === 'w' && (toks[toks.length - 1] as { v: string }).v === '=~') {
      let j = i
      let d = 0
      let rx = ''
      while (j < n) {
        const ch = src[j]
        if (ch === '\\') { rx += ch + (src[j + 1] ?? ''); j += 2; continue }
        if (ch === "'" || ch === '"') { const e = src.indexOf(ch, j + 1); if (e < 0) throw new Incomplete(); rx += src.slice(j, e + 1); j = e + 1; continue }
        if (ch === '(') d++
        else if (ch === ')') { if (d === 0) break; d-- }
        else if (d === 0 && (ch === ' ' || ch === '\t' || ch === '\n')) break
        rx += ch; j++
      }
      toks.push({ k: 'w', v: rx })
      i = j
      continue
    }
    if (inDbl) {
      const two = src.slice(i, i + 2)
      const op = two === '&&' || two === '||' ? two : '()<>'.includes(c) ? c : ''
      if (op) { toks.push({ k: 'w', v: op }); i += op.length; continue }
    }
    let op = ''
    const psub = !inDbl && (src.startsWith('<(', i) || src.startsWith('>(', i))
    if (!inDbl && !psub) for (const o of OPS) if (src.startsWith(o, i)) { op = o; break }
    if (op) {
      const t: Extract<Tok, { k: 'op' }> = { k: 'op', v: op }
      toks.push(t)
      i += op.length
      if (op === '<<' || op === '<<-') { t.strip = op === '<<-'; t.v = '<<'; awaiting = t }
      cmdPos = ['|', '||', '&&', ';', '&', '(', ';;', ';;&', ';&'].includes(op) ? true : cmdPos
      continue
    }
    let w = ''
    let quotedAny = false
    while (i < n) {
      const ch = src[i]
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') break
      if (!inDbl && (ch === '<' || ch === '>') && src[i + 1] === '(') {
        const e = skipParen(src, i + 1)
        w += src.slice(i, e); i = e; quotedAny = true; continue
      }
      if (!inDbl && '|&;()<>'.includes(ch)) {
        if (ch === '(' && /^[A-Za-z_][A-Za-z0-9_]*\+?=$/.test(w)) {
          const e = skipParen(src, i)
          w += src.slice(i, e)
          i = e
          continue
        }
        if (ch === '(' && w.endsWith('=') === false && /^\d+$/.test(w) === false && src[i + 1] === ')' && cmdPos) break
        break
      }
      if (inDbl && (ch === ')' || ch === ';')) break
      if (ch === '\\') {
        if (i + 1 >= n) throw new Incomplete()
        w += ch + src[i + 1]; i += 2; quotedAny = true; continue
      }
      if (ch === '$' && src[i + 1] === "'" && !inDbl) {
        let j = i + 2
        while (j < n && src[j] !== "'") j += src[j] === '\\' ? 2 : 1
        if (j >= n) throw new Incomplete()
        w += src.slice(i, j + 1); i = j + 1; quotedAny = true; continue
      }
      if (ch === "'") {
        const e = src.indexOf("'", i + 1)
        if (e < 0) throw new Incomplete("unexpected EOF while looking for matching `''", i)
        w += src.slice(i, e + 1); i = e + 1; quotedAny = true; continue
      }
      if (ch === '"') {
        let j = i + 1
        for (; j < n && src[j] !== '"'; j++) {
          if (src[j] === '\\') j++
          else if (src[j] === '$' || src[j] === '`') j = skipDollar(src, j) - 1
        }
        if (j >= n) throw new Incomplete('unexpected EOF while looking for matching `"\'', i)
        w += src.slice(i, j + 1); i = j + 1; quotedAny = true; continue
      }
      if (ch === '$' || ch === '`') {
        const e = skipDollar(src, i)
        w += src.slice(i, e); i = e; continue
      }
      w += ch; i++
    }
    if (!w && i < n && !inDbl) { throw new SyntaxErr(`syntax error near unexpected token \`${src[i]}'`, i) }
    if (!w) { i++; continue }
    // descriptor number before a redirection: 2>file
    if (/^\d+$/.test(w) && (src[i] === '>' || src[i] === '<') && !inDbl) {
      let o = ''
      for (const x of OPS) if (src.startsWith(x, i) && '<>'.includes(x[0]) || src.startsWith(x, i) && x === '&>') { o = x; break }
      if (o) {
        const t: Extract<Tok, { k: 'op' }> = { k: 'op', v: o, fd: Number(w) }
        toks.push(t); i += o.length
        if (o === '<<') awaiting = t
        continue
      }
    }
    if (awaiting) {
      awaiting.delim = w.replace(/['"\\]/g, '')
      awaiting.quoted = quotedAny
      pending.push(awaiting)
      awaiting = null
      continue
    }
    if (cmdPos && !quotedAny && /^[A-Za-z0-9_.+-]+$/.test(w) && aliases[w] !== undefined && !seen.includes(w) && !inDbl) {
      const sub = lex(aliases[w], aliases, [...seen, w])
      toks.push(...sub.map(t => ({ ...t, at: iterStart })))
      cmdPos = false
      continue
    }
    toks.push({ k: 'w', v: w })
    if (w === '[[' && cmdPos) inDbl = true
    else if (w === ']]' && inDbl) inDbl = false
    if (RESERVED_KEEP.has(w) && !quotedAny) cmdPos = true
    else if (ASSIGN.test(w) && cmdPos) cmdPos = true
    else cmdPos = false
  }
  mark()
  if (awaiting || pending.length) throw new Incomplete()
  return toks
}

function skipParen(s: string, i: number): number {
  let depth = 0
  for (let j = i; j < s.length; j++) {
    const c = s[j]
    if (c === '\\') j++
    else if (c === "'") { j = s.indexOf("'", j + 1); if (j < 0) throw new Incomplete() }
    else if (c === '"') { j = s.indexOf('"', j + 1); if (j < 0) throw new Incomplete() }
    else if (c === '(') depth++
    else if (c === ')' && --depth === 0) return j + 1
  }
  throw new Incomplete()
}

/** Parse words inside an array a=(x "y z"). */
function arrayWords(inner: string): string[] {
  return lex(inner).filter((t): t is { k: 'w'; v: string } => t.k === 'w').map(t => t.v)
}

class Parser {
  /** Syntax error with the position of the current token. */
  serr(msg: string): SyntaxErr { return new SyntaxErr(msg, this.peek()?.at ?? (this.src ? this.src.length : undefined)) }
  p = 0
  constructor(public t: Tok[], public src = '') {}
  /** Line number (1-based) for a position in the source text. */
  lineAt(at: number | undefined): number | undefined { return at === undefined ? undefined : this.src.slice(0, at).split('\n').length }
  /** Source text from position a to the start of the next token. */
  textFrom(a: number | undefined): string | undefined {
    if (a === undefined) return undefined
    const next = this.t[this.p]?.at
    return this.src.slice(a, next ?? this.src.length).replace(/[\s;]+$/, '')
  }
  peek(): Tok | undefined { return this.t[this.p] }
  isW(v: string): boolean { const x = this.peek(); return !!x && x.k === 'w' && x.v === v }
  isOp(v: string): boolean { const x = this.peek(); return !!x && x.k === 'op' && x.v === v }
  eof(): boolean { return this.p >= this.t.length }
  skipNl() { while (this.peek()?.k === 'nl') this.p++ }
  expectW(v: string) {
    this.skipNl()
    if (this.eof()) throw new Incomplete()
    if (!this.isW(v)) throw this.serr(`syntax error: expected '${v}'`)
    this.p++
  }

  seq(stop: string[]): Seq {
    const out: Seq = []
    for (;;) {
      while (this.peek()?.k === 'nl' || this.isOp(';')) this.p++
      if (this.eof()) break
      const x = this.peek()!
      if (x.k === 'w' && stop.includes(x.v)) break
      if (x.k === 'op' && (x.v === ')' || x.v === ';;' || x.v === ';;&' || x.v === ';&')) break
      const ao = this.andor()
      if (this.isOp('&')) { this.p++; ao.bg = true }
      out.push(ao)
    }
    return out
  }

  andor(): AndOr {
    const first = this.pipeline()
    const rest: [string, Pipeline][] = []
    while (this.isOp('&&') || this.isOp('||')) {
      const op = (this.peek() as { v: string }).v
      this.p++
      this.skipNl()
      if (this.eof()) throw new Incomplete()
      rest.push([op, this.pipeline()])
    }
    return { first, rest, bg: false }
  }

  pipeline(): Pipeline {
    let neg = false
    let timed = false
    if (this.isW('time') && this.t[this.p + 1] && !(this.t[this.p + 1].k === 'w' && /^-/.test((this.t[this.p + 1] as { v: string }).v))) { timed = true; this.p++ }
    if (this.isW('!')) { neg = true; this.p++ }
    const cmds = [this.command()]
    while (this.isOp('|')) {
      this.p++
      this.skipNl()
      if (this.eof()) throw new Incomplete()
      cmds.push(this.command())
    }
    return timed ? { cmds, neg, timed } : { cmds, neg }
  }

  redirs(into: Redir[]) {
    for (;;) {
      const x = this.peek()
      if (!x || x.k !== 'op' || !['<', '>', '>>', '<<<', '<<', '>&', '<&', '&>', '&>>'].includes(x.v)) break
      this.p++
      if (x.v === '<<') { into.push({ fd: x.fd ?? 0, op: '<<', target: x.delim ?? '', body: x.body ?? '', quoted: x.quoted }); continue }
      const target = this.peek()
      if (!target) throw new Incomplete()
      if (target.k !== 'w') throw this.serr('syntax error near redirection')
      this.p++
      into.push({ fd: x.fd ?? (x.v.startsWith('<') ? 0 : 1), op: x.v, target: target.v })
    }
  }

  command(): Cmd {
    const x = this.peek()
    if (!x) throw new Incomplete()
    if (x.k === 'arith') { this.p++; return { t: 'arith', expr: x.v, line: this.lineAt(x.at) } }
    if (x.k === 'op' && x.v === '(') {
      this.p++
      const body = this.seq([])
      if (!this.isOp(')')) { if (this.eof()) throw new Incomplete(); throw this.serr('syntax error: expected )') }
      this.p++
      const redirs: Redir[] = []
      this.redirs(redirs)
      return { t: 'group', body, sub: true, redirs }
    }
    if (x.k === 'w') {
      const v = x.v
      if (v === '[[') {
        const line = this.lineAt(x.at)
        this.p++
        const args: string[] = []
        while (!this.isW(']]')) {
          const y = this.peek()
          if (!y) throw new Incomplete()
          if (y.k !== 'w') throw this.serr('syntax error in [[ ]]')
          args.push(y.v); this.p++
        }
        this.p++
        return { t: 'dbl', args, line }
      }
      if (v === 'if') return this.parseIf()
      if (v === 'while' || v === 'until') {
        this.p++
        const cond = this.seq(['do'])
        this.expectW('do')
        const body = this.seq(['done'])
        this.expectW('done')
        const redirs: Redir[] = []; this.redirs(redirs)
        return { t: 'while', cond, body, until: v === 'until', redirs }
      }
      if (v === 'for') return this.parseFor()
      if (v === 'case') return this.parseCase()
      if (v === '{') {
        this.p++
        const body = this.seq(['}'])
        this.expectW('}')
        const redirs: Redir[] = []; this.redirs(redirs)
        return { t: 'group', body, sub: false, redirs }
      }
      if (v === 'function') {
        this.p++
        const name = this.peek()
        if (!name || name.k !== 'w') throw new Incomplete()
        this.p++
        if (this.isOp('(')) { this.p++; if (!this.isOp(')')) throw this.serr('syntax error'); this.p++ }
        this.skipNl()
        const start = this.t[this.p - 1 - (this.t[this.p - 1]?.k === 'op' ? 2 : 0)]?.at
        const body = this.command()
        return { t: 'func', name: name.v, body, text: this.textFrom(start) }
      }
      if (['then', 'fi', 'do', 'done', 'esac', 'elif', 'else', '}'].includes(v)) throw this.serr(`syntax error near unexpected token \`${v}'`)
      const nx = this.t[this.p + 1]
      if (nx && nx.k === 'op' && nx.v === '(' && /^[A-Za-z_][\w.-]*$/.test(v) && this.t[this.p + 2]?.k === 'op' && (this.t[this.p + 2] as { v: string }).v === ')') {
        const start = this.t[this.p]?.at
        this.p += 3
        this.skipNl()
        if (this.eof()) throw new Incomplete()
        const body = this.command()
        return { t: 'func', name: v, body, text: this.textFrom(start) }
      }
    }
    return this.simple()
  }

  parseIf(): Cmd {
    this.p++
    const conds: [Seq, Seq][] = []
    let els: Seq | undefined
    let cond = this.seq(['then'])
    this.expectW('then')
    let body = this.seq(['elif', 'else', 'fi'])
    conds.push([cond, body])
    for (;;) {
      this.skipNl()
      if (this.eof()) throw new Incomplete()
      if (this.isW('elif')) {
        this.p++
        cond = this.seq(['then'])
        this.expectW('then')
        body = this.seq(['elif', 'else', 'fi'])
        conds.push([cond, body])
      } else if (this.isW('else')) {
        this.p++
        els = this.seq(['fi'])
      } else break
    }
    this.expectW('fi')
    const redirs: Redir[] = []; this.redirs(redirs)
    return { t: 'if', conds, else: els, redirs }
  }

  parseFor(): Cmd {
    this.p++
    const x = this.peek()
    if (!x) throw new Incomplete()
    if (x.k === 'arith') {
      this.p++
      const [init = '', cond = '', step = ''] = x.v.split(';')
      while (this.peek()?.k === 'nl' || this.isOp(';')) this.p++
      this.expectW('do')
      const body = this.seq(['done'])
      this.expectW('done')
      const redirs: Redir[] = []; this.redirs(redirs)
      return { t: 'cfor', init, cond, step, body, redirs }
    }
    if (x.k !== 'w') throw this.serr('syntax error after for')
    this.p++
    let words: string[] | null = null
    if (this.isW('in')) {
      this.p++
      words = []
      while (this.peek()?.k === 'w') { words.push((this.peek() as { v: string }).v); this.p++ }
    }
    while (this.peek()?.k === 'nl' || this.isOp(';')) this.p++
    this.expectW('do')
    const body = this.seq(['done'])
    this.expectW('done')
    const redirs: Redir[] = []; this.redirs(redirs)
    return { t: 'for', name: x.v, words, body, redirs }
  }

  parseCase(): Cmd {
    this.p++
    const w = this.peek()
    if (!w) throw new Incomplete()
    if (w.k !== 'w') throw this.serr('syntax error after case')
    this.p++
    this.skipNl()
    this.expectW('in')
    const items: { pats: string[]; body: Seq; term?: string }[] = []
    for (;;) {
      this.skipNl()
      if (this.eof()) throw new Incomplete()
      if (this.isW('esac')) { this.p++; break }
      if (this.isOp('(')) this.p++
      const pats: string[] = []
      for (;;) {
        const y = this.peek()
        if (!y) throw new Incomplete()
        if (y.k !== 'w') throw this.serr(`syntax error near unexpected token \`${y.k === 'op' ? y.v : 'newline'}'`)
        pats.push(y.v); this.p++
        if (this.isOp('|')) { this.p++; continue }
        break
      }
      if (!this.isOp(')')) { if (this.eof()) throw new Incomplete(); throw this.serr('syntax error: expected )') }
      this.p++
      const body = this.seq(['esac'])
      items.push({ pats, body })
      if (this.isOp(';;') || this.isOp(';;&') || this.isOp(';&')) { const tk = this.peek(); items[items.length - 1].term = tk && tk.k !== 'nl' ? tk.v : ';;'; this.p++ }
    }
    const redirs: Redir[] = []; this.redirs(redirs)
    return { t: 'case', word: w.v, items, redirs }
  }

  simple(): Simple {
    const s: Simple = { t: 'simple', assigns: [], words: [], redirs: [], line: this.lineAt(this.peek()?.at) }
    for (;;) {
      const x = this.peek()
      if (!x) break
      if (x.k === 'w') {
        if (!s.words.length) {
          const m = ASSIGN.exec(x.v)
          if (m) {
            this.p++
            const a: Assign = { name: m[1], idx: m[2]?.slice(1, -1), append: m[3] === '+', value: m[4] }
            if (m[4].startsWith('(') && m[4].endsWith(')')) a.arr = arrayWords(m[4].slice(1, -1))
            s.assigns.push(a)
            continue
          }
        }
        s.words.push(x.v); this.p++
      } else if (x.k === 'op' && ['<', '>', '>>', '<<<', '<<', '>&', '<&', '&>', '&>>'].includes(x.v)) {
        this.redirs(s.redirs)
      } else break
    }
    if (!s.words.length && !s.assigns.length && !s.redirs.length) {
      const x = this.peek()
      throw this.serr(`syntax error near unexpected token \`${x?.k === 'op' ? x.v : 'newline'}'`)
    }
    return s
  }
}

export function parse(src: string, aliases: Record<string, string> = {}, script?: { warnings: string[] }): Seq {
  LENIENT = script ?? null
  let toks: Tok[]
  try { toks = lex(src, aliases) } finally { LENIENT = null }
  const p = new Parser(toks, src)
  const seq = p.seq([])
  if (!p.eof()) {
    const x = p.peek()!
    throw p.serr(`syntax error near unexpected token \`${x.k === 'w' ? x.v : x.k === 'op' ? x.v : 'newline'}'`)
  }
  return seq
}
