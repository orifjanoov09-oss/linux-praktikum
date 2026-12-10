import type { CmdFn } from '../shell'
import { getopt, inputs } from './util'

/** A bc number: value and digits after the point (result scale). */
interface Num { v: number; s: number }

const trunc = (v: number, s: number) => { const k = 10 ** s; return Math.trunc(v * k + (v >= 0 ? 1e-9 : -1e-9)) / k }
const fmt = (n: Num): string => {
  let t = n.s ? trunc(n.v, n.s).toFixed(n.s) : String(Math.trunc(n.v))
  if (t === '-0' || /^-0\.0*$/.test(t)) t = t.slice(1)
  return t.replace(/^(-?)0\./, '$1.')
}

class BcError extends Error {}

/** Mini bc: scale, variables, + - * / % ^, parentheses, sqrt, print, quit. */
export function runBc(text: string, mathlib: boolean): { out: string; err: string } {
  const vars: Record<string, Num> = {}
  let scale = mathlib ? 20 : 0
  let out = ''
  let err = ''
  // statements separated by ; or a newline (outside quoted strings)
  const stmts: string[] = []
  let cur = '', q = false
  for (const ch of text) {
    if (ch === '"') q = !q
    if (!q && (ch === ';' || ch === '\n')) { stmts.push(cur); cur = ''; continue }
    cur += ch
  }
  stmts.push(cur)

  for (const raw of stmts) {
    const st = raw.replace(/\/\*.*?\*\//g, '').replace(/#.*$/, '').trim()
    if (!st) continue
    if (st === 'quit') break
    try {
      const toks = st.match(/"[^"]*"|\d*\.?\d+|[A-Za-z_]\w*|\*\*|[-+*/%^(),=]|\S/g) ?? []
      let p = 0
      const peek = () => toks[p]
      const eat = (t?: string) => { const x = toks[p++]; if (t !== undefined && x !== t) throw new BcError(); return x }
      const prim = (): Num => {
        const t = eat()
        if (t === undefined) throw new BcError()
        if (t === '(') { const v = expr(); eat(')'); return v }
        if (t === '-') { const v = unary(); return { v: -v.v, s: v.s } }
        if (/^\d*\.?\d+$/.test(t)) return { v: Number(t), s: (t.split('.')[1] ?? '').length }
        if (t === 'sqrt') { eat('('); const a = expr(); eat(')'); if (a.v < 0) throw new BcError('Runtime error (func=(main), adr=5): Square root of a negative number'); const s = Math.max(scale, a.s); return { v: trunc(Math.sqrt(a.v), s), s } }
        if (t === 'scale' && peek() !== '=') return { v: scale, s: 0 }
        if (/^[A-Za-z_]\w*$/.test(t)) return vars[t] ?? { v: 0, s: 0 }
        throw new BcError()
      }
      const pow = (): Num => {
        const b = prim()
        if (peek() === '^') {
          p++
          const e = unary()
          const n = Math.trunc(e.v)
          const s = n >= 0 ? Math.min(b.s * n, Math.max(scale, b.s)) : scale
          return { v: trunc(b.v ** n, s), s }
        }
        return b
      }
      const unary = (): Num => { if (peek() === '-') { p++; const v = unary(); return { v: -v.v, s: v.s } } return pow() }
      const term = (): Num => {
        let a = unary()
        while (peek() === '*' || peek() === '/' || peek() === '%') {
          const op = eat(); const b = unary()
          if (op === '*') { const s = Math.min(a.s + b.s, Math.max(scale, a.s, b.s)); a = { v: trunc(a.v * b.v, s), s } }
          else if (b.v === 0) throw new BcError('Runtime error (func=(main), adr=6): Divide by zero')
          else if (op === '/') a = { v: trunc(a.v / b.v, scale), s: scale }
          else { const qv = trunc(a.v / b.v, scale); const s = Math.max(scale + b.s, a.s); a = { v: trunc(a.v - qv * b.v, s), s } }
        }
        return a
      }
      const expr = (): Num => {
        let a = term()
        while (peek() === '+' || peek() === '-') { const op = eat(); const b = term(); a = { v: op === '+' ? a.v + b.v : a.v - b.v, s: Math.max(a.s, b.s) } }
        return a
      }

      if (toks[0] === 'print') {
        p = 1
        for (;;) {
          const t = peek()
          if (t === undefined) break
          if (t.startsWith('"')) { p++; out += t.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t') } else out += fmt(expr())
          if (peek() === ',') { p++; continue }
          break
        }
        if (p < toks.length) throw new BcError()
        continue
      }
      if (/^[A-Za-z_]\w*$/.test(toks[0] ?? '') && toks[1] === '=') {
        p = 2
        const v = expr()
        if (p < toks.length) throw new BcError()
        if (toks[0] === 'scale') scale = Math.max(0, Math.trunc(v.v))
        else vars[toks[0]!] = v
        continue
      }
      if (toks[0]?.startsWith('"')) { out += toks[0].slice(1, -1).replace(/\\n/g, '\n'); continue }
      const v = expr()
      if (p < toks.length) throw new BcError()
      out += fmt(v) + '\n'
    } catch (e) {
      err += (e instanceof BcError && e.message ? e.message : '(standard_in) 1: syntax error') + '\n'
    }
  }
  return { out, err }
}

export const bc: CmdFn = async c => {
  const o = getopt(c.args, 'lq')
  const text = (await inputs(c, o.rest)).map(f => f.text).join('\n')
  const r = runBc(text, !!o.o.l)
  c.out.write(r.out)
  if (r.err) c.err.write(r.err)
  return 0
}
