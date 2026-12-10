import { useMemo, useRef, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { refCommands, refRows, searchCommands, searchRows, type RefRow } from '../lib/reference'
import { finePointer, Icon } from '../ui/bits'
import { useT } from '../i18n'

export default function ReferencePage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const setQ = (v: string) => setParams(v ? { q: v } : {}, { replace: true })
  const rows = useMemo(refRows, [])
  const cmds = useMemo(refCommands, [])
  const found = useMemo(() => searchRows(rows, q), [rows, q])
  const hits = useMemo(() => searchCommands(cmds, q), [cmds, q])
  const input = useRef<HTMLInputElement>(null)

  // "/" focuses search, as on many documentation sites
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === '/' && !/INPUT|TEXTAREA/.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); input.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const groups = useMemo(() => {
    const m = new Map<number, RefRow[]>()
    for (const r of found) m.set(r.chapter.id, [...(m.get(r.chapter.id) ?? []), r])
    return [...m.entries()]
  }, [found])

  return (
    <div className="page">
      <header className="page-h">
        <span className="kicker">{t('ref.kicker')}</span>
        <h1>{t('ref.title')}</h1>
        <p className="lead">{t('ref.lead')}</p>
      </header>

      <div className="ref-search">
        <Icon name="search" size={18} />
        <input ref={input} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('ref.placeholder')} aria-label={t('ref.searchLabel')} autoFocus={finePointer()} />
        <kbd title={t('ref.slash')}>/</kbd>
      </div>

      {q
        ? (
          <>
            {hits.length > 0 && (
              <section className="ref-cmds">
                {hits.map(c => (
                  <div className="card ref-cmd" key={c.name}>
                    <code>{c.name}</code>
                    <span className="muted small">{t('ref.studiedIn')}</span>
                    <span className="ref-places">{c.places.slice(0, 6).map(p => <Link key={p.topic.id} to={`/topic/${p.topic.id}`}>{t('ref.place', { ch: p.chapter.id, topic: p.topic.title })}</Link>)}{c.places.length > 6 && <span className="muted small">{t('ref.more', { n: c.places.length - 6 })}</span>}</span>
                  </div>
                ))}
              </section>
            )}
            <p className="muted small">{found.length ? t('ref.found', { n: found.length }) : t('ref.none')}</p>
          </>
        )
        : (
          <section>
            <h2 className="h-sec">{t('ref.index')}</h2>
            <div className="ref-index">{cmds.map(c => <button key={c.name} className="ref-chip" onClick={() => setQ(c.name)} title={t('ref.topicsN', { n: c.places.length })}><code>{c.name}</code><span>{c.places.length}</span></button>)}</div>
          </section>
        )}

      {groups.map(([id, rs]) => (
        <section key={id} className="ref-group">
          <h2 className="h-sec">{t('ref.chapter', { n: id, title: rs[0].chapter.title })}</h2>
          <table className="tbl ref-tbl">
            <thead><tr><th>{t('topic.colWhat')}</th><th>{t('topic.colDoes')}</th><th>{t('topic.colWhen')}</th><th>{t('ref.colLesson')}</th></tr></thead>
            <tbody>{rs.map((r, i) => (
              <tr key={i}>
                <td><code>{r.key}</code></td>
                <td>{r.what}</td>
                <td className="muted">{r.when}</td>
                <td><Link to={`/topic/${r.topic.id}`}>{r.topic.title}</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      ))}
    </div>
  )
}
