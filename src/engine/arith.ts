// Bash arithmetic: $(( )), (( )), let. Integers, variables, assignments, ++/--.
export interface ArithEnv {
  get(name: string): string
  set(name: string, v: number): void
}

const PREC: Record<string, number> = {
  '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '<=': 7, '>': 7, '>=': 7,
  '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '**': 11,
}
const ASSIGN_OPS = ['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '|=', '^=']

export function evalArith(src: string, env: ArithEnv): number {
  const toks = src.match(/\d+#[0-9a-zA-Z]+|0[xX][0-9a-fA-F]+|\d+|[A-Za-z_][A-Za-z0-9_]*(?:\[[^\]]*\])?|<<=|>>=|\*\*|\+\+|--|[<>=!+\-*/%&|^]=|&&|\|\||<<|>>|[-+*/%&|^~!<>=?:(),]/g) ?? []
  const rest = src.replace(/\s+/g, '').length
  if (rest !== toks.join('').length) {
    // like bash: the first unparsed character and the rest of the expression
    const m = /\d+(\.\d*)/.exec(src)
    if (m) throw new Error(`syntax error: invalid arithmetic operator (error token is "${src.slice(m.index + m[0].length - m[1].length)}")`)
    throw new Error(`syntax error in expression (error token is "${src.trim()}")`)
  }
  let p = 0
  const peek = () => toks[p]
  const next = () => toks[p++]
  const val = (name: string): number => {
    const s = env.get(name)
    if (s === '' || s === undefined) return 0
    const n = Number(s)
    return Number.isNaN(n) ? (/^[A-Za-z_]/.test(s) ? val(s) : 0) : n
  }
  const num = (t: string): number => {
    if (t.includes('#')) { const [b, d] = t.split('#'); return parseInt(d, Number(b)) }
    return /^0[0-7]+$/.test(t) ? parseInt(t, 8) : Number(t)
  }

  function primary(): number {
    const t = next()
    if (t === undefined) throw new Error('syntax error: operand expected')
    if (t === '(') { const v = comma(); if (next() !== ')') throw new Error('missing )'); return v }
    if (t === '-') return -unary()
    if (t === '+') return unary()
    if (t === '!') return unary() ? 0 : 1
    if (t === '~') return ~unary()
    if (t === '++' || t === '--') {
      const name = next()
      const v = val(name) + (t === '++' ? 1 : -1)
      env.set(name, v)
      return v
    }
    if (/^[A-Za-z_]/.test(t)) {
      const op = peek()
      if (op === '++' || op === '--') { next(); const old = val(t); env.set(t, old + (op === '++' ? 1 : -1)); return old }
      if (op && ASSIGN_OPS.includes(op)) {
        next()
        const r = assign()
        const o = val(t)
        const v = op === '=' ? r : bin(op.slice(0, -1), o, r)
        env.set(t, v)
        return v
      }
      return val(t)
    }
    return num(t)
  }
  function unary(): number { return primary() }
  function bin(op: string, a: number, b: number): number {
    switch (op) {
      case '+': return a + b
      case '-': return a - b
      case '*': return a * b
      case '/': if (b === 0) throw new Error('division by 0 (error token is "0")'); return Math.trunc(a / b)
      case '%': if (b === 0) throw new Error('division by 0 (error token is "0")'); return a % b
      case '**': return a ** b
      case '<<': return a << b
      case '>>': return a >> b
      case '<': return a < b ? 1 : 0
      case '<=': return a <= b ? 1 : 0
      case '>': return a > b ? 1 : 0
      case '>=': return a >= b ? 1 : 0
      case '==': return a === b ? 1 : 0
      case '!=': return a !== b ? 1 : 0
      case '&': return a & b
      case '|': return a | b
      case '^': return a ^ b
      case '&&': return a && b ? 1 : 0
      case '||': return a || b ? 1 : 0
    }
    return 0
  }
  function binary(minPrec: number): number {
    let left = unary()
    for (;;) {
      const op = peek()
      const pr = op ? PREC[op] : undefined
      if (!pr || pr < minPrec) return left
      next()
      const right = binary(op === '**' ? pr : pr + 1)
      left = bin(op, left, right)
    }
  }
  function ternary(): number {
    const c = binary(1)
    if (peek() === '?') {
      next()
      const a = assign()
      if (next() !== ':') throw new Error('expected :')
      const b = assign()
      return c ? a : b
    }
    return c
  }
  function assign(): number { return ternary() }
  function comma(): number {
    let v = assign()
    while (peek() === ',') { next(); v = assign() }
    return v
  }
  if (!toks.length) return 0
  const v = comma()
  if (p < toks.length) throw new Error(`syntax error in expression (error token is "${toks.slice(p).join(' ')}")`)
  return v
}
