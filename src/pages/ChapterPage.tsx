import { useEffect } from 'react'
import { Link, useParams, Navigate, useLocation } from 'react-router-dom'
import { findChapter, scenarioId } from '../content'
import { useStats, useStore, SCENARIO_XP } from '../lib/store'
import { nextLabel } from '../lib/review'
import { Icon, Ring, useToast } from '../ui/bits'
import { Scene } from '../ui/Scene'
import { useT } from '../i18n'

export default function ChapterPage() {
  const t = useT()
  const id = Number(useParams().id)
  const c = findChapter(id)
  const { solved } = useStats()
  const { markSolved, progress } = useStore()
  const toast = useToast()
  const loc = useLocation()
  useEffect(() => { if (loc.hash === '#scenario') document.getElementById('scenario')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [loc.hash])
  if (!c || c.soon) return <Navigate to="/course" replace />
  return (
    <div className="page narrow">
      <Link className="back" to="/course">{t('chapter.back')}</Link>
      <header className="page-h">
        <span className="kicker">{t('chapter.kicker', { n: c.id })}{c.untranslated && <> <span className="pill">{t('course.untranslated')}</span></>}</span>
        <h1>{c.title}</h1>
        <p className="lead">{c.summary}</p>
      </header>
      <section>
        <h2 className="h-sec">{t('chapter.topics')}</h2>
        <div className="topics">
          {c.topics.map((tp, i) => {
            const done = tp.tasks.filter(k => solved.has(k.id)).length
            return (
              <Link key={tp.id} to={`/topic/${tp.id}`} className="trow card">
                <div style={{ minWidth: 0 }}><h3>{i + 1}. {tp.title}</h3><p>{tp.lead}</p>{progress.rev[tp.id] && <span className="pill rv-pill"><Icon name="repeat" size={12} />{t('chapter.reviewPill', { when: nextLabel(progress.rev[tp.id], undefined, t) })}</span>}</div>
                <Ring value={done} total={tp.tasks.length} size={42} label={t('chapter.topicTasks', { a: done, b: tp.tasks.length })} />
              </Link>
            )
          })}
        </div>
      </section>
      {c.scenario && (
        <section id="scenario">
          <h2 className="h-sec">{t('chapter.scenario', { title: c.scenario.title })} {solved.has(scenarioId(c)) && <span className="pill ok"><Icon name="check" size={12} />{t('chapter.scenarioDone')}</span>}</h2>
          <Scene id={`scenario:${c.id}`} scene={c.scenario} onDone={() => { if (markSolved(scenarioId(c))) toast(t('chapter.scenarioToast', { xp: SCENARIO_XP }), 'xp') }} />
        </section>
      )}
    </div>
  )
}
