import { Link } from 'react-router-dom'
import { parts, chapterTaskIds } from '../content'
import { useStats, useStore } from '../lib/store'
import { Icon, Ring } from '../ui/bits'
import { useT } from '../i18n'

export default function MapPage() {
  const t = useT()
  const { solved } = useStats()
  const { progress } = useStore()
  return (
    <div className="page narrow">
      <header className="page-h">
        <span className="kicker">{t('book.kicker')}</span>
        <h1>{t('course.title')}</h1>
        <p className="lead">{t('course.lead')}</p>
      </header>
      <Link to="/quests" className="chrow" style={{ marginBottom: 8 }}><span className="chn"><Icon name="flag" size={16} /></span><span className="chb"><b>{t('quest.title')}</b><span>{t('quest.home')}</span></span></Link>
      {parts().map(p => (
        <section key={p.id}>
          <div className="part-h"><h2>{p.title}</h2><span className="muted small">{p.subtitle}</span></div>
          {p.exam && <Link to={`/exam/${p.id}`} className="chrow" style={{ marginBottom: 8, borderColor: 'var(--acc)' }}><span className="chn"><Icon name="flag" size={16} /></span><span className="chb"><b>{p.exam.title}</b><span>{t('course.examNote')}</span></span>{p.exam.untranslated && <span className="pill">{t('course.untranslated')}</span>}{progress.exams.includes(p.exam.id) ? <span className="pill ok"><Icon name="check" size={12} />{t('course.passed')}</span> : <span className="pill">{t('course.notPassed')}</span>}</Link>}
          <ol className="chlist">
            {p.chapters.map(c => {
              if (c.soon) return <li key={c.id}><div className="chrow soon"><span className="chn">{String(c.id).padStart(2, '0')}</span><span className="chb"><b>{c.title}</b><span>{t('course.soonNote')}</span></span><span className="pill">{t('course.soon')}</span></div></li>
              const ids = chapterTaskIds(c)
              const done = ids.filter(i => solved.has(i)).length
              return (
                <li key={c.id}>
                  <Link to={`/chapter/${c.id}`} className="chrow">
                    <span className="chn">{String(c.id).padStart(2, '0')}</span>
                    <span className="chb"><b>{c.title}</b><span>{c.summary}</span></span>
                    {c.untranslated && <span className="pill">{t('course.untranslated')}</span>}
                    <Ring value={done} total={ids.length} size={40} label={t('course.chapterTasks', { a: done, b: ids.length })} />
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
