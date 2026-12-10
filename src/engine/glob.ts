import type { VFS } from './vfs'
import { normalize } from './vfs'

/** POSIX classes for [...], including Cyrillic letters. */
export const POSIX_CLASS: Record<string, string> = {
  alpha: 'a-zA-Z\u0430-\u044f\u0410-\u042f\u0451\u0401', digit: '0-9', alnum: 'a-zA-Z0-9\u0430-\u044f\u0410-\u042f\u0451\u0401', upper: 'A-Z\u0410-\u042f\u0401', lower: 'a-z\u0430-\u044f\u0451',
  space: '\\s', blank: ' \\t', xdigit: '0-9A-Fa-f', punct: '!-\\/:-@\\[-`{-~',
}

const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

/** Shell pattern (* ? [..] \x) to RegExp. */
export function globToRegex(pat: string, anchored = true): RegExp {
  let r = ''
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i]
    if (c === '\\' && i + 1 < pat.length) r += esc(pat[++i])
    else if (c === '*') r += '[\\s\\S]*'
    else if (c === '?') r += '[\\s\\S]'
    else if (c === '[') {
      // closing ]: account for [:alpha:] classes and a ] right after [ or [!
      let e = i + 1
      if (pat[e] === '!' || pat[e] === '^') e++
      if (pat[e] === ']') e++
      while (e < pat.length && pat[e] !== ']') {
        if (pat.startsWith('[:', e)) { const k = pat.indexOf(':]', e + 2); e = k < 0 ? e + 1 : k + 2 } else e++
      }
      if (e >= pat.length) { r += '\\['; continue }
      let body = pat.slice(i + 1, e)
      if (body[0] === '!' || body[0] === '^') body = '^' + body.slice(1)
      body = body.replace(/\\/g, '\\\\').replace(/^(\^?)\]/, '$1\\]')
      body = body.replace(/\[:(alpha|digit|alnum|upper|lower|space|punct|xdigit|blank):\]/g, (_, k) => POSIX_CLASS[k])
      r += '[' + body + ']'
      i = e
    } else r += esc(c)
  }
  return new RegExp(anchored ? '^' + r + '$' : r, 's')
}

export const hasGlob = (p: string) => /(^|[^\\])[*?[]/.test(p)
export const unescapeGlob = (p: string) => p.replace(/\\(.)/g, '$1')

/** Expand a pattern against the filesystem. Empty result means no match. */
export function expandGlob(fs: VFS, pat: string, cwd: string): string[] {
  const abs = pat.startsWith('/')
  const dirOnly = pat.endsWith('/') && pat.length > 1
  const segs = pat.split('/').filter((s, i) => s !== '' || i === 0 && false)
  let cur: string[] = [abs ? '/' : '']
  for (let si = 0; si < segs.length; si++) {
    const seg = segs[si]
    const last = si === segs.length - 1
    const next: string[] = []
    for (const base of cur) {
      const dir = normalize(base || '.', cwd)
      const join = (name: string) => (base === '' ? name : base === '/' ? '/' + name : base + '/' + name)
      if (!hasGlob(seg)) {
        const name = unescapeGlob(seg)
        const p = join(name)
        if (fs.lookup(normalize(p, cwd), false)) next.push(p)
        continue
      }
      const re = globToRegex(seg)
      const dot = seg.startsWith('.')
      const d = fs.lookup(dir)
      if (!d || d.t !== 'd') continue
      for (const name of Object.keys(d.k!).sort(collate)) {
        if (name.startsWith('.') && !dot) continue
        if (!re.test(name)) continue
        const p = join(name)
        if (!last) { const n = fs.lookup(normalize(p, cwd)); if (!n || n.t !== 'd') continue }
        next.push(p)
      }
    }
    cur = next
  }
  if (dirOnly) return cur.filter(p => fs.lookup(normalize(p, cwd))?.t === 'd').map(p => p + '/')
  return cur
}

/** Order of bash in a UTF-8 locale: case-insensitive, lowercase first on ties. */
export const collate = (a: string, b: string): number => {
  const x = a.toLowerCase(), y = b.toLowerCase()
  return x < y ? -1 : x > y ? 1 : a < b ? 1 : a > b ? -1 : 0
}

/** Brace expansion: a{b,c}d, {1..5}, {a..e}. */
export function braceExpand(w: string): string[] {
  let depth = 0
  let start = -1
  for (let i = 0; i < w.length; i++) {
    const c = w[i]
    if (c === '\\') { i++; continue }
    if (c === "'" ) { const e = w.indexOf("'", i + 1); if (e < 0) break; i = e; continue }
    if (c === '"') { let j = i + 1; for (; j < w.length && w[j] !== '"'; j++) if (w[j] === '\\') j++; i = j; continue }
    if (c === '$' && w[i + 1] === '{') { let d = 0; for (; i < w.length; i++) { if (w[i] === '{') d++; else if (w[i] === '}' && --d === 0) break } continue }
    if (c === '{') { if (depth++ === 0) start = i }
    else if (c === '}' && depth > 0 && --depth === 0) {
      const inner = w.slice(start + 1, i)
      const parts = splitTop(inner)
      const pre = w.slice(0, start)
      const post = w.slice(i + 1)
      let items: string[] | null = null
      if (parts.length > 1) items = parts
      else {
        const m = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(inner)
        const a = /^([a-zA-Z])\.\.([a-zA-Z])$/.exec(inner)
        if (m) {
          const s = Number(m[1]), e = Number(m[2]), st = Math.abs(Number(m[3] ?? 1)) || 1
          const width = /^-?0\d/.test(m[1]) || /^-?0\d/.test(m[2]) ? Math.max(m[1].length, m[2].length) : 0
          items = []
          for (let v = s; s <= e ? v <= e : v >= e; v += s <= e ? st : -st) items.push(width ? String(v).padStart(width, '0') : String(v))
        } else if (a) {
          const s = a[1].charCodeAt(0), e = a[2].charCodeAt(0)
          items = []
          for (let v = s; s <= e ? v <= e : v >= e; v += s <= e ? 1 : -1) items.push(String.fromCharCode(v))
        }
      }
      if (!items) { depth = 0; continue }
      return items.flatMap(it => braceExpand(pre + it + post))
    }
  }
  return [w]
}

function splitTop(s: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\') { cur += c + (s[++i] ?? ''); continue }
    if (c === '{') depth++
    if (c === '}') depth--
    if (c === ',' && depth === 0) { out.push(cur); cur = ''; continue }
    cur += c
  }
  out.push(cur)
  return out
}
