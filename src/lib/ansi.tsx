import type { ReactNode } from 'react'

const FG = ['#6b6893', '#ff6b8b', '#4dffb0', '#ffd166', '#6ea8ff', '#d08cff', '#22e1ff', '#e9e6ff']
const FG_BRIGHT = ['#9893c9', '#ff8fa8', '#7dffc9', '#ffe08a', '#93bdff', '#e0abff', '#6bf0ff', '#ffffff']

/** ANSI SGR to React spans (colors, bold). */
export function ansi(text: string, key = 0): ReactNode[] {
  const out: ReactNode[] = []
  let fg = '', bold = false, i = 0
  const re = /\x1b\[([0-9;]*)([mK])/g
  let last = 0
  let m: RegExpExecArray | null
  const push = (s: string) => {
    if (!s) return
    out.push(fg || bold ? <span key={`${key}-${i++}`} style={{ color: fg || undefined, fontWeight: bold ? 700 : undefined }}>{s}</span> : s)
  }
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index))
    last = m.index + m[0].length
    if (m[2] !== 'm') continue
    const codes = (m[1] || '0').split(';').map(Number)
    for (let k = 0; k < codes.length; k++) {
      const c = codes[k]
      if (c === 0) { fg = ''; bold = false }
      else if (c === 1) bold = true
      else if (c === 22) bold = false
      else if (c >= 30 && c <= 37) fg = (bold ? FG_BRIGHT : FG)[c - 30]
      else if (c >= 90 && c <= 97) fg = FG_BRIGHT[c - 90]
      else if (c === 39) fg = ''
      else if (c === 38 && codes[k + 1] === 5) { k += 2; fg = '' }
    }
  }
  push(text.slice(last))
  return out
}
