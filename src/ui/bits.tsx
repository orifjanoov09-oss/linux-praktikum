import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useT } from '../i18n'

export const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const p: Record<string, ReactNode> = {
    home: <path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />,
    route: <><circle cx="6" cy="5" r="2.2" /><circle cx="18" cy="19" r="2.2" /><path d="M6 7.2v3.3a3 3 0 003 3h6a3 3 0 013 3v.3" /></>,
    term: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M7 10l3 2.5L7 15M12.5 15H17" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 20c1.2-3.5 4-5 8-5s6.8 1.5 8 5" /></>,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
    bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></>,
    moon: <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />,
    out: <path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M15 8l4 4-4 4M19 12H9" />,
    in: <path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 8l4 4-4 4M14 12H4" />,
    github: <path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 00-1.3-3.2 4.2 4.2 0 00-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 00-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 00-.1 3.2A4.6 4.6 0 004 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    book: <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13" />,
    reset: <path d="M4 12a8 8 0 108-8H8M8 1L4 4l4 3" />,
    bulb: <><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" /></>,
    star: <path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.3 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z" />,
    flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    x: <path d="M6 6l12 12M18 6L6 18" />,
    play: <path d="M7 5l12 7-12 7z" />,
    doc: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>,
    repeat: <path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4" />,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  }
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p[name]}</svg>
}

export function Ring({ value, total, size = 44, label }: { value: number; total: number; size?: number; label?: string }) {
  const t = useT()
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const f = total ? Math.min(1, value / total) : 0
  return (
    <span className={'ring' + (f >= 1 ? ' done' : '')} style={{ width: size, height: size }} role="img" aria-label={label ?? t('count.of', { a: value, b: total })}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - f)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="ring-txt">{f >= 1 ? <Icon name="check" size={size * 0.42} /> : total ? Math.round(f * 100) : '–'}</span>
    </span>
  )
}

interface Toast { id: number; text: string; kind: 'xp' | 'info' | 'bad' }
const ToastCtx = createContext<(text: string, kind?: Toast['kind']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([])
  const n = useRef(0)
  const push = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = ++n.current
    setList(l => [...l.slice(-2), { id, text, kind }])
    window.setTimeout(() => setList(l => l.filter(t => t.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map(t => <div key={t.id} className={'toast ' + t.kind}>{t.kind === 'xp' && <Icon name="bolt" size={16} />}{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}

/** True on devices with a precise pointer (mouse, trackpad): autofocus there does not pop up an on-screen keyboard. */
export const finePointer = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches

/** Tracks a CSS media query. */
export function useMedia(query: string) {
  const get = () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
  const [on, setOn] = useState(get)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m) return
    const sync = () => setOn(m.matches)
    sync()
    m.addEventListener('change', sync)
    return () => m.removeEventListener('change', sync)
  }, [query])
  return on
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Modal focus handling: keeps Tab inside the box, optionally moves focus in on open
 * and gives it back to the element that had it when the box closes.
 */
export function useFocusTrap(box: RefObject<HTMLElement | null>, { initial = true, restore = true }: { initial?: boolean; restore?: boolean } = {}) {
  useEffect(() => {
    const el = box.current
    if (!el) return
    const before = document.activeElement as HTMLElement | null
    const items = () => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(x => x.offsetParent !== null || x === document.activeElement)
    if (initial && !el.contains(document.activeElement)) (items()[0] ?? el).focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.defaultPrevented) return
      const list = items()
      if (!list.length) { e.preventDefault(); return }
      const first = list[0], last = list[list.length - 1]
      const cur = document.activeElement
      if (!el.contains(cur)) { e.preventDefault(); first.focus() }
      else if (e.shiftKey && cur === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (restore && before && document.contains(before)) before.focus()
    }
  }, [box, initial, restore])
}
