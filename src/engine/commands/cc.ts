// Training C compiler. Understands a small subset of the language: functions, printf/puts/putchar,
// integer variables, return/exit. The program is "run" at build time, and its output
// and exit code are stored in the binary. Errors and warnings follow gcc style.
import type { CmdFn } from '../shell'
import { basename } from '../vfs'
import { getopt } from './util'

interface Unit { file: string; src: string; obj?: string }
interface Fn { name: string; body: string; file: string; obj?: string }
const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'return', 'sizeof', 'do', 'else'])
const LIBC = new Set(['printf', 'puts', 'putchar', 'exit', 'strlen', 'scanf', 'malloc', 'free', 'fprintf', 'sleep', 'abs', 'atoi', 'strcmp', 'strcpy', 'getchar', 'rand', 'srand', 'time'])
const STDIO = new Set(['printf', 'puts', 'putchar', 'fprintf', 'scanf', 'getchar'])

/** Strip comments but keep newlines, so line numbers stay correct. */
function stripComments(s: string): string {
  let out = ''
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '"' || ch === "'") {
      const q = ch
      out += ch
      for (i++; i < s.length && s[i] !== q; i++) { if (s[i] === '\\') out += s[i++]; out += s[i] ?? '' }
      out += s[i] ?? ''
    } else if (s.startsWith('//', i)) { while (i < s.length && s[i] !== '\n') i++; out += '\n' }
    else if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i + 2); const chunk = s.slice(i, e < 0 ? s.length : e + 2); out += chunk.replace(/[^\n]/g, ' '); i = (e < 0 ? s.length : e + 2) - 1 }
    else out += ch
  }
  return out
}

/** Index of the closing bracket for the opening one at position at (strings respected). */
function matchBrace(s: string, at: number, open = '{', close = '}'): number {
  let d = 0
  for (let i = at; i < s.length; i++) {
    const ch = s[i]
    if (ch === '"' || ch === "'") { for (i++; i < s.length && s[i] !== ch; i++) if (s[i] === '\\') i++; continue }
    if (ch === open) d++
    else if (ch === close && --d === 0) return i
  }
  return -1
}

const FN_RE = /^[ \t]*(?:static\s+)?(?:unsigned\s+)?(?:int|void|char|double|float|long|short)\s*\**\s*([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/gm

function functions(u: Unit): Fn[] {
  const src = stripComments(u.src)
  const out: Fn[] = []
  for (const m of src.matchAll(FN_RE)) {
    const open = (m.index ?? 0) + m[0].length - 1
    const close = matchBrace(src, open)
    out.push({ name: m[1], body: src.slice(open + 1, close < 0 ? src.length : close), file: u.file, obj: u.obj })
  }
  return out
}

/** Source check: missing ";", unbalanced brackets, forgotten #include.
 *  Messages are sorted by line; "In function" precedes the first message of a function. */
function check(u: Unit): { errors: string[]; warnings: string[]; text: string } {
  const src = stripComments(u.src)
  const ls = src.split('\n')
  const diags: { line: number; fn: string; err: boolean; text: string[] }[] = []
  let depth = 0
  let fn = ''
  const fnAt: string[] = []
  for (let i = 0; i < ls.length; i++) {
    const line = ls[i]
    const t = line.trim()
    const head = /(?:int|void|char|double|float|long)\s*\**\s*([A-Za-z_]\w*)\s*\(/.exec(t)
    if (depth === 0 && head) fn = head[1]
    fnAt[i] = fn
    if (depth > 0 && t && !t.startsWith('#') && !/[;{},:]$/.test(t) && !/^(if|for|while|else|do|switch)\b/.test(t)) {
      let j = i + 1
      while (j < ls.length && !ls[j].trim()) j++
      const next = (ls[j] ?? '').trim()
      if (!(t.endsWith(')') && next.startsWith('{'))) {
        const tok = /^[A-Za-z_]\w*|^\S/.exec(next)?.[0] ?? '}'
        diags.push({ line: i, fn, err: true, text: [`${u.file}:${i + 1}:${line.length + 1}: error: expected ';' before '${tok}'`, `${String(i + 1).padStart(5)} | ${line}`, `      | ${' '.repeat(line.length)}^`, `      | ${' '.repeat(line.length)};`] })
      }
    }
    for (const ch of line.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '')) { if (ch === '{') depth++; else if (ch === '}') depth-- }
  }
  if (depth > 0) diags.push({ line: ls.length, fn, err: true, text: [`${u.file}:${ls.length}:1: error: expected declaration or statement at end of input`] })
  if (!/#\s*include\s*<stdio\.h>/.test(src)) {
    const seen = new Set<string>()
    ls.forEach((l, i) => {
      for (const m of l.matchAll(/\b([a-z]+)\s*\(/g)) if (STDIO.has(m[1]) && !seen.has(m[1])) {
        seen.add(m[1])
        diags.push({ line: i, fn: fnAt[i] ?? 'main', err: false, text: [`${u.file}:${i + 1}:${(m.index ?? 0) + 1}: warning: implicit declaration of function '${m[1]}' [-Wimplicit-function-declaration]`, `${u.file}:1:1: note: include '<stdio.h>' or provide a declaration of '${m[1]}'`] })
      }
    })
  }
  diags.sort((x, y) => x.line - y.line)
  const out: string[] = []
  let cur = ''
  for (const d of diags) { if (d.fn && d.fn !== cur) { cur = d.fn; out.push(`${u.file}: In function '${d.fn}':`) } out.push(...d.text) }
  return { errors: diags.filter(d => d.err).map(d => d.text[0]), warnings: diags.filter(d => !d.err).map(d => d.text[0]), text: out.join('\n') }
}

// ───────── execution ─────────
const unescape = (s: string) => s.replace(/\\(n|t|"|'|\\|0|r)/g, (_, e) => ({ n: '\n', t: '\t', '"': '"', "'": "'", '\\': '\\', 0: '', r: '\r' } as Record<string, string>)[e])

function splitTop(s: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let d = 0
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '"' || ch === "'") { const e = i; for (i++; i < s.length && s[i] !== ch; i++) if (s[i] === '\\') i++; cur += s.slice(e, i + 1); continue }
    if (ch === '(') d++
    if (ch === ')') d--
    if (ch === sep && d === 0) { out.push(cur); cur = ''; continue }
    cur += ch
  }
  if (cur.trim()) out.push(cur)
  return out
}

type Val = number | string
function evalExpr(e: string, vars: Record<string, Val>): Val {
  e = e.trim()
  if (/^"(?:[^"\\]|\\.)*"$/.test(e)) return unescape(e.slice(1, -1))
  if (/^'(?:[^'\\]|\\.)'$/.test(e)) return unescape(e.slice(1, -1)).charCodeAt(0)
  // integer arithmetic: + - * / % and parentheses
  const toks = e.match(/\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*/%()]/g) ?? []
  let p = 0
  const atom = (): number => {
    const t = toks[p++]
    if (t === '(') { const v = sum(); p++; return v }
    if (t === '-') return -atom()
    if (t !== undefined && /^[A-Za-z_]/.test(t)) { const v = vars[t]; return typeof v === 'number' ? v : Number(v) || 0 }
    return Number(t) || 0
  }
  const prod = (): number => { let v = atom(); while (toks[p] === '*' || toks[p] === '/' || toks[p] === '%') { const op = toks[p++]; const r = atom(); v = op === '*' ? v * r : op === '/' ? (r ? Math.trunc(v / r) : 0) : r ? v % r : 0 } return v }
  const sum = (): number => { let v = prod(); while (toks[p] === '+' || toks[p] === '-') { const op = toks[p++]; const r = prod(); v = op === '+' ? v + r : v - r } return v }
  if (toks.length === 1 && /^[A-Za-z_]/.test(toks[0]) && typeof vars[toks[0]] === 'string') return vars[toks[0]]
  return sum()
}

function cformat(fmt: string, args: Val[]): string {
  let k = 0
  return fmt.replace(/%([-0]?)(\d*)(?:\.(\d+))?(l?[disfcxu]|%)/g, (_, flag: string, w: string, prec: string | undefined, conv: string) => {
    if (conv === '%') return '%'
    const a = args[k++] ?? 0
    conv = conv.replace('l', '')
    let s = conv === 's' ? String(a) : conv === 'c' ? String.fromCharCode(Number(a)) : conv === 'f' ? Number(a).toFixed(prec === undefined ? 6 : Number(prec)) : conv === 'x' ? Math.trunc(Number(a)).toString(16) : String(Math.trunc(Number(a)))
    const width = Number(w || 0)
    if (s.length < width) s = flag === '-' ? s.padEnd(width) : flag === '0' && conv !== 's' ? s.padStart(width, '0') : s.padStart(width)
    return s
  })
}

class Halt { constructor(public code: number) {} }

function run(fns: Map<string, Fn>, name: string, out: string[], depth = 0): number {
  const f = fns.get(name)
  if (!f || depth > 50) return 0
  const vars: Record<string, Val> = {}
  const body = f.body.replace(/"(?:[^"\\]|\\.)*"|[{}]/g, m => (m === '{' || m === '}' ? ';' : m))
  for (const raw of splitTop(body, ';')) {
    const st = raw.trim()
    if (!st) continue
    let m: RegExpExecArray | null
    if ((m = /^return\b\s*([\s\S]*)$/.exec(st))) return m[1].trim() ? Number(evalExpr(m[1], vars)) : 0
    if ((m = /^exit\s*\(([\s\S]*)\)$/.exec(st))) throw new Halt(Number(evalExpr(m[1], vars)))
    if ((m = /^(?:const\s+)?(?:int|long|char|double|float|unsigned)\s*\**\s*([A-Za-z_]\w*)\s*(?:\[\d*\])?\s*=\s*([\s\S]+)$/.exec(st))) { vars[m[1]] = evalExpr(m[2], vars); continue }
    if ((m = /^([A-Za-z_]\w*)\s*(\+\+|--)$/.exec(st))) { vars[m[1]] = Number(vars[m[1]] ?? 0) + (m[2] === '++' ? 1 : -1); continue }
    if ((m = /^([A-Za-z_]\w*)\s*([-+*/]?)=\s*([\s\S]+)$/.exec(st))) { const v = evalExpr(m[3], vars); const o = Number(vars[m[1]] ?? 0); vars[m[1]] = m[2] === '+' ? o + Number(v) : m[2] === '-' ? o - Number(v) : m[2] === '*' ? o * Number(v) : m[2] === '/' ? Math.trunc(o / Number(v)) : v; continue }
    if ((m = /^([A-Za-z_]\w*)\s*\(([\s\S]*)\)$/.exec(st))) {
      const args = splitTop(m[2], ',').map(a => evalExpr(a, vars))
      if (m[1] === 'printf') out.push(cformat(String(args[0] ?? ''), args.slice(1)))
      else if (m[1] === 'puts') out.push(String(args[0] ?? '') + '\n')
      else if (m[1] === 'putchar') out.push(String.fromCharCode(Number(args[0])))
      else if (fns.has(m[1])) run(fns, m[1], out, depth + 1)
    }
  }
  return 0
}

// ───────── gcc command ─────────
export const gcc: CmdFn = c => {
  const sh = c.sh
  const args = c.args.filter(a => !/^-(W\w[\w-]*|O\d?|g\d?|std=.*|l\w+|pedantic|march=.*|static)$/.test(a))
  const o = getopt(args, 'cSEv', 'oIL', {})
  if (o.o.v || c.args.includes('--version')) { c.out.write('gcc (Ubuntu 13.2.0-23ubuntu4) 13.2.0\nCopyright (C) 2023 Free Software Foundation, Inc.\n'); return 0 }
  if (!o.rest.length) { c.err.write(`${c.name}: fatal error: no input files\ncompilation terminated.\n`); return 1 }
  const units: Unit[] = []
  const objs: Unit[] = []
  let bad = false
  for (const f of o.rest) {
    let text: string
    try { text = sh.fs.read(sh.abs(f), sh.user) } catch { c.err.write(`${c.name}: error: ${f}: No such file or directory\n`); bad = true; continue }
    if (/\.c$/.test(f)) units.push({ file: f, src: text })
    else if (/\.o$/.test(f)) {
      try { const j = JSON.parse(text.slice(4)) as { obj: string; src: string }; objs.push({ file: j.obj, src: j.src, obj: f }) } catch { c.err.write(`/usr/bin/ld: ${f}: file not recognized: file format not recognized\ncollect2: error: ld returned 1 exit status\n`); return 1 }
    } else { c.err.write(`/usr/bin/ld: ${f}: file format not recognized; treating as linker script\n/usr/bin/ld: ${f}:1: syntax error\ncollect2: error: ld returned 1 exit status\n`); return 1 }
  }
  if (bad && !units.length && !objs.length) { c.err.write(`${c.name}: fatal error: no input files\ncompilation terminated.\n`); return 1 }
  if (bad) return 1
  let failed = false
  for (const u of units) {
    const r = check(u)
    if (r.text) c.err.write(r.text + '\n')
    if (r.errors.length) failed = true
  }
  if (failed) return 1
  if (o.o.c) {
    for (const u of units) {
      const name = o.o.o && units.length === 1 ? String(o.o.o) : basename(u.file).replace(/\.c$/, '.o')
      sh.fs.write(sh.abs(name), 'ELF\n' + JSON.stringify({ obj: basename(u.file), src: u.src }), sh.user, false, 0o644)
    }
    return 0
  }
  // linking
  const all = [...units.map(u => ({ file: basename(u.file), src: u.src })), ...objs]
  const fns = new Map<string, Fn>()
  const ld: string[] = []
  for (const u of all) for (const f of functions(u)) {
    const prev = fns.get(f.name)
    if (prev) ld.push(`/usr/bin/ld: ${u.file.replace(/\.c$/, '.o')}: in function \`${f.name}':`, `${u.file}:(.text+0x0): multiple definition of \`${f.name}'; ${prev.file.replace(/\.c$/, '.o')}:${prev.file}:(.text+0x0): first defined here`)
    else fns.set(f.name, f)
  }
  if (!fns.has('main')) ld.push("/usr/bin/ld: /usr/lib/x86_64-linux-gnu/Scrt1.o: in function `_start':", "(.text+0x1b): undefined reference to `main'")
  for (const f of fns.values()) {
    const missing = new Set<string>()
    for (const m of f.body.replace(/"(?:[^"\\]|\\.)*"/g, '""').matchAll(/\b([A-Za-z_]\w*)\s*\(/g)) if (!fns.has(m[1]) && !LIBC.has(m[1]) && !KEYWORDS.has(m[1])) missing.add(m[1])
    for (const n of missing) ld.push(`/usr/bin/ld: ${f.obj ?? '/tmp/ccQ3x9Lb.o'}: in function \`${f.name}':`, `${f.file}:(.text+0x${(9 + n.length).toString(16)}): undefined reference to \`${n}'`)
  }
  if (ld.length) { c.err.write(ld.join('\n') + '\ncollect2: error: ld returned 1 exit status\n'); return 1 }
  const out: string[] = []
  let code = 0
  try { code = run(fns, 'main', out) } catch (e) { if (e instanceof Halt) code = e.code; else throw e }
  const exe = String(o.o.o ?? 'a.out')
  sh.fs.write(sh.abs(exe), 'ELF\n' + JSON.stringify({ out: out.join(''), code: code & 255 }), sh.user, false, 0o755)
  return 0
}
