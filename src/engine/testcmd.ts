import type { Shell } from './shell'
import { globToRegex, POSIX_CLASS } from './glob'

interface T { s: string; pat: string }

function run(sh: Shell, t: T[], dbl: boolean): boolean {
  let p = 0
  const peek = () => t[p]?.s
  const isBin = (s: string | undefined) => !!s && ['=', '==', '!=', '<', '>', '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '-nt', '-ot', '-ef', '=~'].includes(s)
  const fileTest = (op: string, arg: string): boolean => {
    if (arg === '') return false
    const abs = sh.abs(arg)
    const n = sh.fs.lookup(abs, !['-L', '-h'].includes(op))
    switch (op) {
      case '-e': return !!n
      case '-f': return n?.t === 'f' && !n.fifo
      case '-p': return !!n?.fifo
      case '-d': return n?.t === 'd'
      case '-L': case '-h': return n?.t === 'l'
      case '-s': return !!n && sh.fs.size(n) > 0
      case '-r': return !!n && sh.fs.can(n, sh.user, 'r')
      case '-w': return !!n && sh.fs.can(n, sh.user, 'w')
      case '-x': return !!n && sh.fs.can(n, sh.user, 'x')
    }
    return false
  }
  const num = (s: string) => {
    if (!/^\s*-?\d+\s*$/.test(s)) throw new Error(`${s}: integer expression expected`)
    return Number(s)
  }
  function primary(): boolean {
    const x = peek()
    if (x === undefined) throw new Error('argument expected')
    if (x === '(') {
      p++
      const v = or()
      if (peek() !== ')') throw new Error("expected `)'")
      p++
      return v
    }
    if (x === '!') { p++; return !primary() }
    const next = t[p + 1]
    // "-f" is a plain string when a binary operator follows
    if (/^-[a-zA-Z]$/.test(x) && next && !(isBin(next.s) && p + 2 < t.length)) {
      if (x === '-z' || x === '-n') { p += 2; return x === '-z' ? next.s === '' : next.s !== '' }
      if (x === '-v') { p += 2; return sh.getVar(next.s) !== undefined }
      if (/^-[efdLhsrwxp]$/.test(x)) { p += 2; return fileTest(x, next.s) }
    }
    const a = t[p++]
    const op = peek()
    if (isBin(op)) {
      p++
      const b = t[p++]
      if (!b) throw new Error('argument expected')
      switch (op) {
        case '=': case '==': return dbl ? globToRegex(b.pat).test(a.s) : a.s === b.s
        case '!=': return dbl ? !globToRegex(b.pat).test(a.s) : a.s !== b.s
        case '<': return a.s < b.s
        case '>': return a.s > b.s
        case '-eq': return num(a.s) === num(b.s)
        case '-ne': return num(a.s) !== num(b.s)
        case '-lt': return num(a.s) < num(b.s)
        case '-le': return num(a.s) <= num(b.s)
        case '-gt': return num(a.s) > num(b.s)
        case '-ge': return num(a.s) >= num(b.s)
        case '-nt': return (sh.fs.lookup(sh.abs(a.s))?.mt ?? 0) > (sh.fs.lookup(sh.abs(b.s))?.mt ?? 0)
        case '-ot': return (sh.fs.lookup(sh.abs(a.s))?.mt ?? 0) < (sh.fs.lookup(sh.abs(b.s))?.mt ?? 0)
        case '-ef': return sh.abs(a.s) === sh.abs(b.s)
        case '=~': {
          let re: RegExp
          try { re = new RegExp(b.s.replace(/\[:(\w+):\]/g, (m, k) => POSIX_CLASS[k] ?? m)) } catch { throw new Error('invalid regex') }
          const m = re.exec(a.s)
          sh.arrays.BASH_REMATCH = m ? [...m].map(v => v ?? '') : []
          return !!m
        }
      }
    }
    return a.s !== ''
  }
  const and = (): boolean => {
    let v = primary()
    while (peek() === '&&' || peek() === '-a') { p++; const r = primary(); v = v && r }
    return v
  }
  const or = (): boolean => {
    let v = and()
    while (peek() === '||' || peek() === '-o') { p++; const r = and(); v = v || r }
    return v
  }
  const r = or()
  if (p < t.length) throw new Error(dbl ? `syntax error in conditional expression: unexpected token \`${t[p].s}'` : 'too many arguments')
  return r
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

/** Right operand of =~: \x is kept, quoted text is literal, variables are expanded. */
async function regexOperand(sh: Shell, raw: string): Promise<string> {
  let out = ''
  for (const seg of raw.match(/\\.|'[^']*'|"(?:[^"\\]|\\.)*"|\$\{[^}]*\}|\$\w+|[^\\'"$]+|\$/g) ?? []) {
    if (seg.startsWith('\\')) out += seg
    else if (seg.startsWith("'")) out += escRe(seg.slice(1, -1))
    else if (seg.startsWith('"')) out += escRe(await sh.expandStr(seg))
    else if (seg.startsWith('$') && seg.length > 1) out += await sh.expandStr(seg)
    else out += seg
  }
  return out
}

export async function evalDbl(sh: Shell, args: string[]): Promise<number> {
  const t: T[] = []
  for (const [i, a] of args.entries()) {
    if (args[i - 1] === '=~') { const r = await regexOperand(sh, a); t.push({ s: r, pat: r }); continue }
    t.push({ s: await sh.expandStr(a), pat: await sh.expandPat(a) })
  }
  try { return run(sh, t, true) ? 0 : 1 } catch (e) { sh.cur.err.write(`bash: [[: ${(e as Error).message}\n`); return 2 }
}

export function evalTest(sh: Shell, args: string[], bracket: boolean): number {
  let a = args
  if (bracket) {
    if (a[a.length - 1] !== ']') { sh.cur.err.write("bash: [: missing `]'\n"); return 2 }
    a = a.slice(0, -1)
  }
  if (!a.length) return 1
  const name = bracket ? '[' : 'test'
  const fail = (m: string) => { sh.cur.err.write(`bash: ${name}: ${m}\n`); return 2 }
  const BIN = ['=', '==', '!=', '<', '>', '-eq', '-ne', '-lt', '-le', '-gt', '-ge', '-nt', '-ot', '-ef']
  // POSIX: the meaning depends on the number of arguments
  if (a.length === 1) return a[0] !== '' ? 0 : 1
  if (a.length === 2) {
    if (a[0] === '!') return a[1] === '' ? 0 : 1
    if (!/^-[a-zA-Z]$/.test(a[0])) return fail(`${a[0]}: unary operator expected`)
    if (!/^-[zneffdLhsrwxvp]$/.test(a[0])) return fail(`${a[0]}: unary operator expected`)
  }
  if (a.length === 3 && !BIN.includes(a[1]) && a[0] !== '!' && !(a[0] === '(' && a[2] === ')') && !(/^-[a-zA-Z]$/.test(a[0]))) return fail(`${a[1]}: binary operator expected`)
  try { return run(sh, a.map(s => ({ s, pat: s })), false) ? 0 : 1 } catch (e) { sh.cur.err.write(`bash: ${bracket ? '[' : 'test'}: ${(e as Error).message}\n`); return 2 }
}
