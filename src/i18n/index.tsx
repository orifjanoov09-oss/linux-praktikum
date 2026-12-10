import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ru, type Key } from './ru'
import { uz } from './uz'

export type Lang = 'uz' | 'ru'
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'uz', label: 'Oʻzbekcha' },
  { id: 'ru', label: 'Русский' },
]
const DICTS: Record<Lang, Record<Key, string>> = { uz, ru }
const LANG_KEY = 'lp.lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'uz' || saved === 'ru') return saved
  } catch { /* storage may be blocked */ }
  return navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'uz'
}

export type Vars = Record<string, string | number>

/** Russian needs three plural forms, Uzbek one; forms are separated by "|" in the dictionary. */
function plural(lang: Lang, n: number, forms: string[]): string {
  if (forms.length === 1 || lang === 'uz') return forms[0]
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1] ?? forms[0]
  return forms[2] ?? forms[1] ?? forms[0]
}

export function translate(lang: Lang, key: Key, vars?: Vars): string {
  let s = DICTS[lang][key] ?? ru[key] ?? key
  if (s.includes('|') && vars && typeof vars.n === 'number') s = plural(lang, vars.n, s.split('|'))
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s
}

interface Ctx { lang: Lang; setLang(l: Lang): void; t(key: Key, vars?: Vars): string }
const I18nCtx = createContext<Ctx>(null as never)
export const useI18n = () => useContext(I18nCtx)
export const useT = () => useContext(I18nCtx).t

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem(LANG_KEY, lang) } catch { /* ignore */ }
  }, [lang])
  const t = useCallback((key: Key, vars?: Vars) => translate(lang, key, vars), [lang])
  const value = useMemo(() => ({ lang, setLang: setLangState, t }), [lang, t])
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export type { Key }
