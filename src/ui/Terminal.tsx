import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef, type KeyboardEvent } from 'react'
import { ansi } from '../lib/ansi'
import { COMMANDS } from '../engine/commands'
import { normalize, dirname } from '../engine/vfs'
import type { Shell, Chunk, RunResult } from '../engine/shell'
import type { SessionHandle } from '../lib/useSession'
import { Editor } from './Editor'
import { useT } from '../i18n'
import { explain } from '../lib/smart'
import { finePointer } from './bits'

interface Block { id: number; head: { prompt: string; text: string }[]; out: Chunk[] }
interface Reading { prompt: string; silent: boolean; resolve(v: string | null): void }
interface EditorState { path: string; content: string; mode: 'vi' | 'nano' | 'less'; resolve(v: string | null): void }

export interface TerminalHandle { run(cmd: string): Promise<void>; focus(): void; insert(text: string): void; put(text: string): void }

// Typing without a click: keys pressed outside inputs go to the last active terminal
interface Target { focus(): void; insert(t: string): void; visible(): boolean }
let current: Target | null = null
let installed = false
function installGlobalTyping() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('keydown', e => {
    if (!current || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target as HTMLElement | null
    if (t?.closest?.('input, textarea, select, [contenteditable="true"]') || document.querySelector('.editor-wrap, .drawer')) return
    if (!current.visible()) return
    const interactive = t?.closest?.('button, a, summary, label, [role="tab"]')
    if (e.key.length === 1) {
      if (interactive && e.key === ' ') return
      e.preventDefault()
      current.focus()
      current.insert(e.key)
    } else if (['Enter', 'Backspace', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      if (interactive && e.key === 'Enter') return
      e.preventDefault()
      current.focus()
    }
  })
  // paste (Ctrl+V) outside inputs goes to the terminal too
  window.addEventListener('paste', e => {
    const t = e.target as HTMLElement | null
    if (!current || !current.visible() || t?.closest?.('input, textarea, [contenteditable="true"]') || document.querySelector('.editor-wrap, .drawer')) return
    const text = e.clipboardData?.getData('text') ?? ''
    if (!text) return
    e.preventDefault()
    current.focus()
    current.insert(text)
  })
}

const plain = (s: string) => s.replace(/\x1b\[[0-9;]*[mK]/g, '')

function completions(sh: Shell, before: string): { start: number; options: string[]; word: string } {
  const m = /(?:^|[\s|;&(])([^\s|;&()]*)$/.exec(before)
  const word = m ? m[1] : ''
  const start = before.length - word.length
  const head = before.slice(0, start)
  const cmdPos = /^\s*$/.test(head) || /[|;&(]\s*$/.test(head)
  const names = new Set<string>()
  if (cmdPos && !word.includes('/')) {
    for (const k of Object.keys(COMMANDS)) names.add(k)
    for (const k of Object.keys(sh.aliases)) names.add(k)
    for (const k of Object.keys(sh.funcs)) names.add(k)
    for (const d of (sh.vars.PATH ?? '').split(':')) for (const n of sh.fs.list(d)) if (sh.fs.lookup(normalize(n, d))?.t === 'f') names.add(n)
    return { start, word, options: [...names].filter(n => n.startsWith(word)).sort() }
  }
  const slash = word.lastIndexOf('/')
  const dirPart = slash >= 0 ? word.slice(0, slash + 1) : ''
  const base = slash >= 0 ? word.slice(slash + 1) : word
  const dirAbs = sh.abs(dirPart || '.')
  const opts: string[] = []
  for (const n of sh.fs.list(dirAbs)) {
    if (!n.startsWith(base) || (n.startsWith('.') && !base.startsWith('.'))) continue
    const node = sh.fs.lookup(normalize(n, dirAbs))
    if (cmdPos && node?.t === 'f' && !(node.m & 0o111)) continue
    opts.push(dirPart + n + (node?.t === 'd' ? '/' : ''))
  }
  return { start, word, options: opts.sort() }
}
const commonPrefix = (a: string[]) => a.reduce((p, s) => { let i = 0; while (i < p.length && p[i] === s[i]) i++; return p.slice(0, i) }, a[0] ?? '')

interface Props {
  handle: SessionHandle
  /** a returned string is printed under the command's output */
  onRun?: (cmd: string, res: RunResult) => string | void
  /** Enter on an empty line, when set */
  onEmptyEnter?: () => void
  autoFocus?: boolean
  placeholder?: string
  className?: string
  banner?: string
}

export const Terminal = forwardRef<TerminalHandle, Props>(function Terminal({ handle, onRun, onEmptyEnter, autoFocus, placeholder, className, banner }, ref) {
  const t = useT()
  const { session, bridge } = handle
  const [blocks, setBlocks] = useState<Block[]>([])
  const [value, setValue] = useState('')
  const [draft, setDraft] = useState<{ prompt: string; text: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState<Reading | null>(null)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [search, setSearch] = useState<{ q: string; skip: number } | null>(null)
  const [prompt, setPrompt] = useState('$ ')
  const [active, setActive] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const histPos = useRef(-1)
  const saved = useRef('')
  const tabs = useRef(0)
  const seq = useRef(0)
  const readingRef = useRef<Reading | null>(null)
  readingRef.current = reading
  const busyRef = useRef(false)

  const refreshPrompt = useCallback(() => { if (session) setPrompt(session.sh.prompt()) }, [session])

  useEffect(() => {
    setBlocks([]); setDraft([]); setValue(''); setBusy(false); setReading(null)
    busyRef.current = false
    if (session) setPrompt(session.sh.prompt())
  }, [session])

  useEffect(() => {
    bridge.impl = {
      readLine: (p, silent = false, timeoutMs?: number) => new Promise<string | null>(resolve => {
        let done = false
        const finish = (v: string | null) => { if (!done) { done = true; resolve(v) } }
        setReading({ prompt: p, silent, resolve: finish })
        setTimeout(() => inputRef.current?.focus(), 0)
        if (timeoutMs !== undefined) setTimeout(() => {
          if (done) return
          setBlocks(bs => bs.map((b, i) => (i === bs.length - 1 ? { ...b, out: [...b.out, { s: p + '\n', e: false }] } : b)))
          setReading(null); setValue(''); finish(null)
        }, timeoutMs)
      }),
      clear: () => { /* the screen is cleared after the command finishes */ },
      edit: (path, content, mode) => new Promise<string | null>(resolve => setEditor({ path, content, mode, resolve })),
    }
    return () => { if (bridge.impl) bridge.impl = null }
  }, [bridge])

  useEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight }, [blocks, draft, reading, value])

  const append = useCallback((id: number, s: string, e: boolean) => {
    setBlocks(bs => bs.map(b => (b.id === id ? { ...b, out: [...b.out, { s, e }] } : b)))
  }, [])

  const exec = useCallback(async (full: string, head: { prompt: string; text: string }[]) => {
    if (!session) return
    const id = ++seq.current
    setBlocks(bs => [...bs, { id, head, out: [] }])
    busyRef.current = true
    setBusy(true)
    try {
      const r = await session.run(full, { write: (s, e) => append(id, s, e) })
      if (r.cleared) setBlocks([])
      // a beginner's mistake gets a line of explanation under the error
      const why = explain(r.chunks.filter(c => c.e).map(c => c.s).join(''), session.sh)
      if (why) append(id, '↳ ' + t(why.key, why.vars).replace(/`/g, '') + '\n', false)
      const note = onRun?.(full, r)
      if (note) append(id, note + '\n', false)
    } finally {
      busyRef.current = false
      setBusy(false)
      refreshPrompt()
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [session, append, onRun, refreshPrompt, t])

  const submit = useCallback(async (raw: string) => {
    if (!session) return
    const rd = readingRef.current
    if (rd) {
      const shown = rd.silent ? '' : raw
      setBlocks(bs => bs.map((b, i) => (i === bs.length - 1 ? { ...b, out: [...b.out, { s: rd.prompt + shown + '\n', e: false }] } : b)))
      setReading(null); setValue('')
      rd.resolve(raw)
      return
    }
    if (busyRef.current) return
    const full = draft.length ? draft.map(d => d.text).join('\n') + '\n' + raw : raw
    if (full.trim() === '' && !draft.length) { if (onEmptyEnter) return onEmptyEnter(); setBlocks(bs => [...bs, { id: ++seq.current, head: [{ prompt: session.sh.prompt(), text: '' }], out: [] }]); setValue(''); return }
    const line = { prompt: draft.length ? session.sh.prompt('PS2') : session.sh.prompt(), text: raw }
    if (session.sh.isIncomplete(full)) { setDraft(d => [...d, line]); setValue(''); return }
    const head = [...draft, line]
    setDraft([]); setValue(''); histPos.current = -1; tabs.current = 0
    await exec(full, head)
  }, [session, draft, exec, onEmptyEnter])

  // an <input> drops line breaks, so pasted commands would be glued together: run them line by line
  const pasteLines = useCallback((text: string) => {
    const el = inputRef.current
    if (!el || !session || busyRef.current || readingRef.current || !/[\r\n]/.test(text)) return false
    const s = el.selectionStart ?? el.value.length, e2 = el.selectionEnd ?? s
    const lines = (el.value.slice(0, s) + text.replace(/\r\n?/g, '\n') + el.value.slice(e2)).split('\n')
    const rest = lines.pop()!
    setValue(rest); histPos.current = -1
    void (async () => {
      // one command after another, each with its own output, as a real terminal does
      let head = [...draft]
      for (const line of lines) {
        head.push({ prompt: session.sh.prompt(head.length ? 'PS2' : undefined), text: line })
        const full = head.map(h => h.text).join('\n')
        if (session.sh.isIncomplete(full)) continue
        setDraft([])
        if (full.trim()) await exec(full, head)
        head = []
      }
      setDraft(head)
    })()
    return true
  }, [session, draft, exec])

  const insertText = useCallback((t: string) => {
    const el = inputRef.current
    if (!el || pasteLines(t)) return
    const s = el.selectionStart ?? el.value.length, e2 = el.selectionEnd ?? s
    setValue(v => v.slice(0, s) + t + v.slice(e2))
    setTimeout(() => { el.focus(); el.setSelectionRange(s + t.length, s + t.length) })
  }, [pasteLines])
  const meRef = useRef<Target>({ focus: () => inputRef.current?.focus(), insert: t => insertText(t), visible: () => !!rootRef.current?.offsetParent })
  meRef.current.insert = insertText
  useEffect(() => {
    installGlobalTyping()
    const me = meRef.current
    current = me
    return () => { if (current === me) current = null }
  }, [])
  const onFocusIn = () => { setActive(true); current = meRef.current }
  const onFocusOut = () => setActive(false)
  // the window regained focus: check whether the caret is in this terminal
  useEffect(() => {
    const sync = () => setActive(!!rootRef.current?.contains(document.activeElement) && document.hasFocus())
    window.addEventListener('focus', sync)
    sync()
    return () => window.removeEventListener('focus', sync)
  }, [])

  useImperativeHandle(ref, () => ({
    put: (t: string) => { setValue(t); histPos.current = -1; setTimeout(() => { const el = inputRef.current; if (el) { el.focus(); el.setSelectionRange(t.length, t.length) } }) },
    focus: () => inputRef.current?.focus(),
    insert: (t: string) => { const el = inputRef.current; if (!el) return; const s = el.selectionStart ?? value.length; setValue(v => v.slice(0, s) + t + v.slice(s)); el.focus() },
    run: async (cmd: string) => { await submit(cmd) },
  }), [submit, value])

  // touch devices: no autofocus, it would pop up the on-screen keyboard
  useEffect(() => { if (autoFocus && session && finePointer()) inputRef.current?.focus() }, [autoFocus, session])

  const hist = () => session?.sh.hist ?? []

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const sh = session?.sh
    if (!sh) return
    const el = e.currentTarget
    const ctrl = e.ctrlKey && !e.altKey && !e.metaKey
    if (search) {
      if (e.key === 'Escape' || (ctrl && e.key === 'g')) { e.preventDefault(); setSearch(null); setValue(''); return }
      if (ctrl && e.key === 'r') { e.preventDefault(); setSearch({ q: search.q, skip: search.skip + 1 }); return }
      if (e.key === 'Enter') {
        e.preventDefault()
        const h = [...hist()].reverse().filter(x => x.includes(search.q))
        const hit = h[search.skip] ?? h[0]
        setSearch(null)
        setValue('')
        if (hit) void submit(hit)
        return
      }
      if (e.key === 'Backspace') { e.preventDefault(); setSearch({ q: search.q.slice(0, -1), skip: 0 }); return }
      if (e.key.length === 1 && !ctrl) { e.preventDefault(); setSearch({ q: search.q + e.key, skip: 0 }); return }
      return
    }
    if (e.ctrlKey && e.shiftKey && (e.key === 'C' || e.key === 'c' || e.code === 'KeyC')) {
      // Ctrl+Shift+C copies the selection (Ctrl+C interrupts the command, as in a real terminal)
      e.preventDefault()
      const sel = window.getSelection()?.toString() || el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0)
      if (sel) void navigator.clipboard?.writeText(sel)
      return
    }
    if (ctrl && e.key === 'c') {
      e.preventDefault()
      if (busyRef.current || readingRef.current) {
        sh.interrupt('int')
        const rd = readingRef.current
        if (rd) { setBlocks(bs => bs.map((b, i) => (i === bs.length - 1 ? { ...b, out: [...b.out, { s: rd.prompt + value + '^C\n', e: false }] } : b))); setReading(null); setValue(''); rd.resolve(null) }
      } else {
        setBlocks(bs => [...bs, { id: ++seq.current, head: [...draft, { prompt: draft.length ? sh.prompt('PS2') : prompt, text: value + '^C' }], out: [] }])
        setDraft([]); setValue('')
      }
      return
    }
    if (ctrl && e.key === 'z') { e.preventDefault(); if (busyRef.current) sh.interrupt('stop'); return }
    if (ctrl && e.key === 'l') { e.preventDefault(); setBlocks([]); return }
    if (ctrl && e.key === 'd') {
      e.preventDefault()
      const rd = readingRef.current
      if (rd) { setReading(null); setValue(''); rd.resolve(null) }
      return
    }
    if (ctrl && e.key === 'r' && !readingRef.current) { e.preventDefault(); setSearch({ q: '', skip: 0 }); return }
    if (ctrl && e.key === 'a') { e.preventDefault(); el.setSelectionRange(0, 0); return }
    if (ctrl && e.key === 'e') { e.preventDefault(); el.setSelectionRange(value.length, value.length); return }
    if (ctrl && e.key === 'u') { e.preventDefault(); const s = el.selectionStart ?? 0; setValue(value.slice(s)); setTimeout(() => el.setSelectionRange(0, 0)); return }
    if (ctrl && e.key === 'k') { e.preventDefault(); setValue(value.slice(0, el.selectionStart ?? value.length)); return }
    if (ctrl && e.key === 'w') {
      e.preventDefault()
      const s = el.selectionStart ?? value.length
      const left = value.slice(0, s).replace(/\s*\S*$/, '')
      setValue(left + value.slice(s)); setTimeout(() => el.setSelectionRange(left.length, left.length))
      return
    }
    if (e.key === 'ArrowUp' && !readingRef.current) {
      e.preventDefault()
      const h = hist()
      if (!h.length) return
      if (histPos.current === -1) { saved.current = value; histPos.current = h.length }
      histPos.current = Math.max(0, histPos.current - 1)
      setValue(h[histPos.current])
      return
    }
    if (e.key === 'ArrowDown' && !readingRef.current) {
      e.preventDefault()
      const h = hist()
      if (histPos.current === -1) return
      histPos.current++
      if (histPos.current >= h.length) { histPos.current = -1; setValue(saved.current) } else setValue(h[histPos.current])
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      if (readingRef.current || busyRef.current) return
      const pos = el.selectionStart ?? value.length
      const c = completions(sh, value.slice(0, pos))
      if (!c.options.length) return
      const common = commonPrefix(c.options)
      const after = value.slice(pos)
      if (c.options.length === 1) {
        const add = c.options[0] + (c.options[0].endsWith('/') ? '' : ' ')
        const nv = value.slice(0, c.start) + add + after
        setValue(nv)
        setTimeout(() => el.setSelectionRange(c.start + add.length, c.start + add.length))
        tabs.current = 0
      } else if (common.length > c.word.length) {
        setValue(value.slice(0, c.start) + common + after)
        setTimeout(() => el.setSelectionRange(c.start + common.length, c.start + common.length))
        tabs.current = 0
      } else if (++tabs.current >= 2) {
        const p = prompt
        setBlocks(bs => [...bs, { id: ++seq.current, head: [{ prompt: p, text: value }], out: [{ s: c.options.join('  ') + '\n', e: false }] }])
        tabs.current = 0
      }
      return
    }
    tabs.current = 0
    if (e.key === 'Enter') { e.preventDefault(); if (!(e.repeat && !value)) void submit(value) }
  }

  const accessory = (k: string) => {
    const el = inputRef.current
    if (!el) return
    if (k === 'Tab') return onKey({ key: 'Tab', preventDefault() {}, currentTarget: el, ctrlKey: false, altKey: false, metaKey: false } as never)
    if (k === 'Ctrl-C') return onKey({ key: 'c', ctrlKey: true, altKey: false, metaKey: false, preventDefault() {}, currentTarget: el } as never)
    if (k === 'Ctrl-Z') return onKey({ key: 'z', ctrlKey: true, altKey: false, metaKey: false, preventDefault() {}, currentTarget: el } as never)
    if (k === 'Ctrl-D') return onKey({ key: 'd', ctrlKey: true, altKey: false, metaKey: false, preventDefault() {}, currentTarget: el } as never)
    if (k === '↑') return onKey({ key: 'ArrowUp', ctrlKey: false, altKey: false, metaKey: false, preventDefault() {}, currentTarget: el } as never)
    if (k === '↓') return onKey({ key: 'ArrowDown', ctrlKey: false, altKey: false, metaKey: false, preventDefault() {}, currentTarget: el } as never)
    const s = el.selectionStart ?? value.length
    setValue(v => v.slice(0, s) + k + v.slice(s)); el.focus()
  }

  const closeEditor = (v: string | null) => { editor?.resolve(v); setEditor(null); setTimeout(() => inputRef.current?.focus(), 0) }

  const searchMatch = search ? ([...hist()].reverse().filter(x => x.includes(search.q))[search.skip] ?? '') : ''
  const livePrompt = search ? `(reverse-i-search)\`${search.q}': ${searchMatch}` : reading ? reading.prompt : draft.length ? session?.sh.prompt('PS2') ?? '> ' : prompt

  return (
    <div ref={rootRef} className={'term ' + (active ? 'active ' : '') + (className ?? '')} onFocus={onFocusIn} onBlur={onFocusOut} onMouseUp={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus() }}>
      <div className="term-scroll" ref={scroller} role="log" aria-label={t('term.output')}>
        {banner && !blocks.length && <pre className="term-banner">{banner}</pre>}
        {blocks.map(b => (
          <div className="blk" key={b.id}>
            {b.head.map((h, i) => <div className="cmdline" key={i}><span className="ps">{ansi(h.prompt, i)}</span><span className="typed">{h.text}</span></div>)}
            {b.out.length > 0 && <pre className="out">{b.out.map((c, i) => <span key={i} className={c.e ? 'err' : undefined}>{ansi(c.s, i)}</span>)}</pre>}
          </div>
        ))}
        {draft.map((d, i) => <div className="cmdline" key={'d' + i}><span className="ps">{ansi(d.prompt)}</span><span className="typed">{d.text}</span></div>)}
        {session && !busy && (
          <label className="cmdline live">
            <span className="ps">{ansi(livePrompt)}</span>
            <input
              ref={inputRef} className="tin" value={search ? search.q : value} onChange={e => { if (!search) { setValue(e.target.value) } }}
              onKeyDown={onKey} onPaste={e => { if (pasteLines(e.clipboardData.getData('text'))) e.preventDefault() }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" enterKeyHint="send"
              type={reading?.silent ? 'password' : 'text'} aria-label={t('term.cmdline')} placeholder={!blocks.length && !value ? placeholder : undefined}
            />
          </label>
        )}
        {session && busy && (
          <label className="cmdline live">
            <span className="ps">{reading ? ansi(reading.prompt) : ''}</span>
            <input ref={inputRef} className="tin" value={value} onChange={e => setValue(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" type={reading?.silent ? 'password' : 'text'} aria-label={reading ? t('term.answer') : t('term.running')} />
          </label>
        )}
        {!session && <div className="muted">{t('term.booting')}</div>}
      </div>
      <div className="keys" role="toolbar" aria-label={t('term.extraKeys')}>
        {['Tab', '↑', '↓', 'Ctrl-C', 'Ctrl-Z', 'Ctrl-D', '|', '~', '/', '-', '>', '$', '*'].map(k => (
          <button key={k} type="button" onMouseDown={e => e.preventDefault()} onClick={() => accessory(k)}>{k}</button>
        ))}
      </div>
      {!active && !editor && <div className="term-hint">{t('term.tapToType')}</div>}
      {editor && <Editor state={editor} onClose={closeEditor} />}
    </div>
  )
})

export { plain, dirname }
