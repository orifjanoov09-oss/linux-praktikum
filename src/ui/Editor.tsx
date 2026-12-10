import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useT } from '../i18n'
import { useFocusTrap } from './bits'

interface State { path: string; content: string; mode: 'vi' | 'nano' | 'less'; resolve(v: string | null): void }
interface Props { state: State; onClose(v: string | null): void }

// Program text stays English like the real tools; only helper hints and labels are translated.
export function Editor({ state, onClose }: Props) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  // the terminal puts focus back itself when the editor closes
  useFocusTrap(box, { restore: false })
  return (
    <div ref={box} className="editor-wrap" role="dialog" aria-modal="true" aria-label={t('editor.label', { path: state.path })}>
      {state.mode === 'nano' && <Nano {...state} onClose={onClose} />}
      {state.mode === 'less' && <Less {...state} onClose={onClose} />}
      {state.mode === 'vi' && <Vi {...state} onClose={onClose} />}
    </div>
  )
}

function Nano({ path, content, onClose }: State & { onClose(v: string | null): void }) {
  const [text, setText] = useState(content)
  const [committed, setCommitted] = useState<string | null>(null)
  const [ask, setAsk] = useState(false)
  const [msg, setMsg] = useState('')
  const t = useT()
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  const save = () => {
    const n = text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
    setCommitted(text); setMsg(`[ Wrote ${n} line${n === 1 ? '' : 's'} ]`); return text
  }
  const exit = () => { if (text !== (committed ?? content)) setAsk(true); else onClose(committed) }
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.key === 'o') { e.preventDefault(); save() }
    else if (e.ctrlKey && e.key === 'x') { e.preventDefault(); exit() }
  }
  return (
    <div className="ed nano">
      <div className="ed-head"><span>GNU nano 7.2</span><span>{path}{text !== (committed ?? content) ? ' *' : ''}</span></div>
      <textarea ref={ref} value={text} onChange={e => { setText(e.target.value); setMsg('') }} onKeyDown={onKey} spellCheck={false} aria-label={t('editor.text')} />
      <div className="ed-msg">{ask ? 'Save modified buffer?' : msg}</div>
      {ask ? (
        <div className="ed-foot">
          <button onClick={() => onClose(text)}>Y Yes</button>
          <button onClick={() => onClose(committed)}>N No</button>
          <button onClick={() => setAsk(false)}>^C Cancel</button>
        </div>
      ) : (
        <div className="ed-foot">
          <button onClick={save}>^O Write Out</button>
          <button onClick={exit}>^X Exit</button>
        </div>
      )}
    </div>
  )
}

function Less({ path, content, onClose }: State & { onClose(v: string | null): void }) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus() }, [])
  const key = (e: KeyboardEvent) => {
    const el = box.current!
    if (e.key === 'q' || e.key === 'Escape') { e.preventDefault(); onClose(null) }
    else if (e.key === ' ' || e.key === 'PageDown' || e.key === 'f') { e.preventDefault(); el.scrollBy({ top: el.clientHeight - 30 }) }
    else if (e.key === 'b' || e.key === 'PageUp') { e.preventDefault(); el.scrollBy({ top: -(el.clientHeight - 30) }) }
    else if (e.key === 'g') el.scrollTo({ top: 0 })
    else if (e.key === 'G') el.scrollTo({ top: el.scrollHeight })
    else if (e.key === 'j' || e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); el.scrollBy({ top: 22 }) }
    else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); el.scrollBy({ top: -22 }) }
  }
  return (
    <div className="ed less">
      <div className="ed-body" ref={box} tabIndex={0} onKeyDown={key}><pre>{content}</pre></div>
      <div className="ed-foot">
        <span className="ed-status">{path || '(standard input)'} — {t('editor.lessHelp')}</span>
        <button onClick={() => box.current?.scrollBy({ top: -200 })} aria-label={t('editor.up')}>↑</button>
        <button onClick={() => box.current?.scrollBy({ top: 200 })} aria-label={t('editor.down')}>↓</button>
        <button onClick={() => onClose(null)} aria-label={t('editor.quit')}>q</button>
      </div>
    </div>
  )
}

// ───────── vi ─────────
interface ViState { lines: string[]; row: number; col: number; mode: 'normal' | 'insert' | 'cmd'; cmd: string; msg: string; reg: { lines: boolean; text: string[] }; undo: { lines: string[]; row: number; col: number }[]; pend: string; count: string; search: string; dirty: boolean }

function Vi({ path, content, onClose }: State & { onClose(v: string | null): void }) {
  const init = (): ViState => ({ lines: content === '' ? [''] : content.replace(/\n$/, '').split('\n'), row: 0, col: 0, mode: 'normal', cmd: '', msg: `"${path}" ${content.split('\n').length - (content.endsWith('\n') ? 1 : 0)}L, ${content.length}B`, reg: { lines: true, text: [] }, undo: [], pend: '', count: '', search: '', dirty: false })
  const st = useRef<ViState>(init())
  const saved = useRef<string | null>(null)
  const [, force] = useState(0)
  const t = useT()
  const cap = useRef<HTMLInputElement>(null)
  const rerender = () => force(n => n + 1)
  useEffect(() => { cap.current?.focus() }, [])
  const asText = (s: ViState) => s.lines.join('\n') + '\n'

  const snap = (s: ViState) => { s.undo.push({ lines: [...s.lines], row: s.row, col: s.col }); if (s.undo.length > 100) s.undo.shift() }
  const clamp = (s: ViState, ins = false) => {
    s.row = Math.max(0, Math.min(s.row, s.lines.length - 1))
    const max = Math.max(0, s.lines[s.row].length - (ins ? 0 : 1))
    s.col = Math.max(0, Math.min(s.col, max))
  }
  const write = (s: ViState) => { saved.current = asText(s); s.dirty = false; s.msg = `"${path}" ${s.lines.length}L, ${asText(s).length}B written` }
  const quit = (s: ViState, force_: boolean, save: boolean) => {
    if (save) write(s)
    if (!force_ && s.dirty && !save) { s.msg = 'E37: No write since last change (add ! to override)'; return }
    onClose(saved.current)
  }
  const exCommand = (s: ViState, raw: string) => {
    const c = raw.trim()
    let m: RegExpExecArray | null
    if (c === 'w') write(s)
    else if (c === 'q') quit(s, false, false)
    else if (c === 'q!') quit(s, true, false)
    else if (c === 'wq' || c === 'x') quit(s, false, true)
    else if (/^\d+$/.test(c)) { s.row = Number(c) - 1; clamp(s) }
    else if (c === '$') { s.row = s.lines.length - 1; clamp(s) }
    else if ((m = /^(%|\d+(?:,\d+)?)?s(.)(.*?)\2(.*?)(?:\2([gi]*))?$/.exec(c))) {
      snap(s)
      let re: RegExp
      try { re = new RegExp(m[3], (m[5]?.includes('g') ? 'g' : '') + (m[5]?.includes('i') ? 'i' : '')) } catch { s.msg = 'E486: Pattern not found'; return }
      const [a, b] = m[1] === '%' ? [0, s.lines.length - 1] : m[1] ? m[1].split(',').map(n => Number(n) - 1) : [s.row, s.row]
      let n = 0
      for (let i = a; i <= (b ?? a) && i < s.lines.length; i++) { const nl = s.lines[i].replace(re, () => { n++; return m![4] }); s.lines[i] = nl }
      if (n) s.dirty = true; else s.msg = `E486: Pattern not found: ${m[3]}`
      if (n) s.msg = `${n} substitution${n === 1 ? '' : 's'}`
    } else if (c.startsWith('set')) s.msg = ''
    else if (c) s.msg = `E492: Not an editor command: ${c}`
  }
  const findNext = (s: ViState) => {
    if (!s.search) return
    for (let k = 0; k < s.lines.length * 2; k++) {
      const r = (s.row + (k === 0 ? 0 : k)) % s.lines.length
      const from = k === 0 ? s.col + 1 : 0
      const i = s.lines[r].indexOf(s.search, from)
      if (i >= 0) { s.row = r; s.col = i; return }
    }
    s.msg = `E486: Pattern not found: ${s.search}`
  }
  const wordFwd = (s: ViState) => { const l = s.lines[s.row]; const m = /^\S*\s*/.exec(l.slice(s.col)); const n = s.col + (m?.[0].length ?? 1); if (n >= l.length && s.row < s.lines.length - 1) { s.row++; s.col = 0 } else s.col = Math.min(n, Math.max(0, l.length - 1)) }
  const wordBack = (s: ViState) => { if (s.col === 0 && s.row > 0) { s.row--; s.col = s.lines[s.row].length; } const l = s.lines[s.row].slice(0, s.col).replace(/\s+$/, ''); s.col = Math.max(0, l.search(/\S*$/)) }

  const press = (key: string) => {
    const s = st.current
    if (s.mode === 'insert') {
      if (key === 'Escape') { s.mode = 'normal'; s.col = Math.max(0, s.col - 1); s.msg = ''; clamp(s) }
      else if (key === 'Enter') { const l = s.lines[s.row]; s.lines[s.row] = l.slice(0, s.col); s.lines.splice(s.row + 1, 0, l.slice(s.col)); s.row++; s.col = 0; s.dirty = true }
      else if (key === 'Backspace') {
        if (s.col > 0) { const l = s.lines[s.row]; s.lines[s.row] = l.slice(0, s.col - 1) + l.slice(s.col); s.col-- }
        else if (s.row > 0) { const p = s.lines[s.row - 1]; s.lines[s.row - 1] = p + s.lines[s.row]; s.lines.splice(s.row, 1); s.row--; s.col = p.length }
        s.dirty = true
      } else if (key === 'ArrowLeft') s.col = Math.max(0, s.col - 1)
      else if (key === 'ArrowRight') s.col = Math.min(s.lines[s.row].length, s.col + 1)
      else if (key === 'ArrowUp') { s.row = Math.max(0, s.row - 1); clamp(s, true) }
      else if (key === 'ArrowDown') { s.row = Math.min(s.lines.length - 1, s.row + 1); clamp(s, true) }
      else if (key === 'Tab') { const l = s.lines[s.row]; s.lines[s.row] = l.slice(0, s.col) + '\t' + l.slice(s.col); s.col++; s.dirty = true }
      else if (key.length === 1) { const l = s.lines[s.row]; s.lines[s.row] = l.slice(0, s.col) + key + l.slice(s.col); s.col++; s.dirty = true }
      return
    }
    if (s.mode === 'cmd') {
      if (key === 'Escape') { s.mode = 'normal'; s.cmd = '' }
      else if (key === 'Enter') {
        const c = s.cmd
        s.mode = 'normal'; s.cmd = ''
        if (c.startsWith('/')) { s.search = c.slice(1); findNext(s) } else exCommand(s, c.slice(1))
      } else if (key === 'Backspace') { s.cmd = s.cmd.slice(0, -1); if (!s.cmd) s.mode = 'normal' }
      else if (key.length === 1) s.cmd += key
      return
    }
    // normal
    s.msg = ''
    if (key === 'Escape') { s.pend = ''; s.count = ''; return }
    if (s.pend === 'r') { if (key.length === 1) { snap(s); const l = s.lines[s.row]; s.lines[s.row] = l.slice(0, s.col) + key + l.slice(s.col + 1); s.dirty = true } s.pend = ''; return }
    if (/^[1-9]$/.test(key) || (key === '0' && s.count)) { s.count += key; return }
    const n = Math.max(1, Number(s.count || 1))
    s.count = ''
    const pend = s.pend
    s.pend = ''
    switch (key) {
      case 'h': case 'ArrowLeft': s.col -= n; break
      case 'l': case 'ArrowRight': s.col += n; break
      case 'j': case 'ArrowDown': s.row += n; break
      case 'k': case 'ArrowUp': s.row -= n; break
      case '0': s.col = 0; break
      case '^': s.col = Math.max(0, s.lines[s.row].search(/\S|$/)); break
      case '$': s.col = s.lines[s.row].length; break
      case 'w': for (let i = 0; i < n; i++) wordFwd(s); break
      case 'b': for (let i = 0; i < n; i++) wordBack(s); break
      case 'G': s.row = s.count ? n - 1 : s.lines.length - 1; if (n > 1) s.row = n - 1; break
      case 'g': if (pend === 'g') { s.row = 0; s.col = 0 } else s.pend = 'g'; return clampAndRender(s)
      case 'x': { snap(s); const l = s.lines[s.row]; s.reg = { lines: false, text: [l.slice(s.col, s.col + n)] }; s.lines[s.row] = l.slice(0, s.col) + l.slice(s.col + n); s.dirty = true; break }
      case 'd': {
        if (pend === 'd') { snap(s); const removed = s.lines.splice(s.row, n); s.reg = { lines: true, text: removed }; if (!s.lines.length) s.lines = ['']; s.row = Math.min(s.row, s.lines.length - 1); s.dirty = true } else { s.pend = 'd'; s.count = n > 1 ? String(n) : '' }
        break
      }
      case 'D': { snap(s); const l = s.lines[s.row]; s.reg = { lines: false, text: [l.slice(s.col)] }; s.lines[s.row] = l.slice(0, s.col); s.dirty = true; break }
      case 'y': if (pend === 'y') { s.reg = { lines: true, text: s.lines.slice(s.row, s.row + n) }; s.msg = `${Math.min(n, s.lines.length - s.row)} lines yanked` } else s.pend = 'y'; break
      case 'p': case 'P': {
        if (!s.reg.text.length) break
        snap(s)
        if (s.reg.lines) { const at = key === 'p' ? s.row + 1 : s.row; s.lines.splice(at, 0, ...s.reg.text); s.row = at; s.col = 0 }
        else { const l = s.lines[s.row]; const at = key === 'p' ? s.col + 1 : s.col; s.lines[s.row] = l.slice(0, at) + s.reg.text[0] + l.slice(at); s.col = at + s.reg.text[0].length - 1 }
        s.dirty = true; break
      }
      case 'u': { const u = s.undo.pop(); if (u) { const d = s.lines.length - u.lines.length; s.lines = u.lines; s.row = u.row; s.col = u.col; s.msg = d > 0 ? `${d} fewer line${d === 1 ? '' : 's'}` : d < 0 ? `${-d} more line${d === -1 ? '' : 's'}` : `1 change; before #${s.undo.length + 1}` } else s.msg = 'Already at oldest change'; break }
      case 'J': if (s.row < s.lines.length - 1) { snap(s); s.lines[s.row] = s.lines[s.row] + ' ' + s.lines[s.row + 1].trimStart(); s.lines.splice(s.row + 1, 1); s.dirty = true } break
      case 'r': s.pend = 'r'; return
      case 'i': s.mode = 'insert'; snap(s); s.msg = '-- INSERT --'; break
      case 'a': s.mode = 'insert'; snap(s); s.col = Math.min(s.lines[s.row].length, s.col + 1); s.msg = '-- INSERT --'; break
      case 'A': s.mode = 'insert'; snap(s); s.col = s.lines[s.row].length; s.msg = '-- INSERT --'; break
      case 'I': s.mode = 'insert'; snap(s); s.col = Math.max(0, s.lines[s.row].search(/\S|$/)); s.msg = '-- INSERT --'; break
      case 'o': snap(s); s.lines.splice(s.row + 1, 0, ''); s.row++; s.col = 0; s.mode = 'insert'; s.msg = '-- INSERT --'; s.dirty = true; break
      case 'O': snap(s); s.lines.splice(s.row, 0, ''); s.col = 0; s.mode = 'insert'; s.msg = '-- INSERT --'; s.dirty = true; break
      case 'n': findNext(s); break
      case ':': s.mode = 'cmd'; s.cmd = ':'; return
      case '/': s.mode = 'cmd'; s.cmd = '/'; return
      case 'Z': if (pend === 'Z') { quit(s, false, true); return } s.pend = 'Z'; return
      case 'Q': if (pend === 'Z') { quit(s, true, false); return } break
    }
    clampAndRender(s)
  }
  const clampAndRender = (s: ViState) => { clamp(s, s.mode === 'insert'); rerender() }

  const handle = (key: string) => { press(key); clamp(st.current, st.current.mode === 'insert'); rerender() }
  const lastUnidentified = useRef(false)
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Unidentified' || e.key === 'Process') { lastUnidentified.current = true; return }
    lastUnidentified.current = false
    if (e.ctrlKey || e.metaKey) { if (e.key === 'r') { e.preventDefault(); } return }
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return
    e.preventDefault()
    handle(e.key)
  }
  const onInput = (e: React.FormEvent<HTMLInputElement>) => {
    const d = (e.nativeEvent as InputEvent).data
    // only input not caught in keydown lands here (on-screen keyboard, IME, paste)
    if (d) for (const ch of d) handle(ch)
    e.currentTarget.value = ''
  }

  const s = st.current
  const view = useMemo(() => s.lines, [s.lines, s.row, s.col, s.mode])
  const status = s.mode === 'cmd' ? s.cmd : s.msg || (s.mode === 'insert' ? '-- INSERT --' : '')
  return (
    <div className="ed vi" onClick={() => cap.current?.focus()}>
      <input ref={cap} className="vi-cap" onKeyDown={onKeyDown} onInput={onInput} aria-label={t('editor.viInput')} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
      <div className="ed-body vi-body">
        {view.map((l, i) => (
          <div key={i} className="vi-line">
            <span className="vi-ln">{i + 1}</span>
            {i === s.row ? <span>{l.slice(0, s.col)}<span className={'vi-cur ' + s.mode}>{l[s.col] ?? ' '}</span>{l.slice(s.col + 1)}</span> : <span>{l || ' '}</span>}
          </div>
        ))}
        <div className="vi-tilde">~<br />~</div>
      </div>
      <div className="ed-foot vi-status">
        <span className="vi-msg">{status}</span>
        <span>{s.row + 1},{s.col + 1}</span>
        <button onClick={() => handle('Escape')}>Esc</button>
      </div>
    </div>
  )
}
