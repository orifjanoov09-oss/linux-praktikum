import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { allTasks, allTopics, readyChapters, taskIndex, chapterTaskIds } from '../content'
import { isChoice } from '../content/types'
import { useStats, useStore } from '../lib/store'
import { dueTopics, INTERVALS, isDone, today } from '../lib/review'
import { dailyTask, streak } from '../lib/daily'
import { Icon, Ring } from '../ui/bits'
import { md } from '../ui/Md'
import { useT } from '../i18n'
import { authEnabled } from '../lib/supabase'

export default function Home() {
  const t = useT()
  const { solved, level, xp, intoLevel } = useStats()
  const all = allTasks()
  const next = useMemo(() => all.find(x => !solved.has(x.id)), [all, solved])
  const where = next ? taskIndex().get(next.id) : null
  const started = solved.size > 0
  const { progress, user, authReady } = useStore()
  const due = useMemo(() => dueTopics(progress.rev, allTopics()), [progress.rev])
  const upcoming = useMemo(() => {
    const ds = Object.values(progress.rev).filter(e => !isDone(e) && e.d > today()).map(e => e.d)
    return ds.length ? { n: ds.filter(d => d === Math.min(...ds)).length, in: Math.min(...ds) - today() } : null
  }, [progress.rev])
  const day = today()
  const daily = useMemo(() => dailyTask(readyChapters(), solved, day), [solved, day])
  return (
    <div className="page narrow">
      <header className="hero">
        <span className="kicker">{t('book.kicker')}</span>
        <h1>{t('home.title')}</h1>
        <p className="lead">{t('home.lead')}</p>
      </header>

      {where && next && (
        <section className="next card">
          <div style={{ minWidth: 0 }}>
            <p className="muted small">{t('home.where', { action: started ? t('home.continue') : t('home.start'), ch: where.chapter.id, topic: where.topic.title })}</p>
            <h2>{md(isChoice(next) ? next.q : next.goal)}</h2>
          </div>
          <Link className="btn primary" to={started ? `/topic/${where.topic.id}?mode=practice&task=${next.id}` : `/topic/${where.topic.id}`}>{started ? t('home.continue') : t('home.openFirst')}<Icon name="arrow" size={16} /></Link>
        </section>
      )}

      {daily && (
        <section className="next card">
          <div style={{ minWidth: 0 }}>
            <p className="muted small">{t('daily.title')} · {t('daily.streak', { n: streak(progress.days, day) })}</p>
            <h2>{progress.days.includes(day) ? t('daily.done') : md(daily.task.goal)}</h2>
          </div>
          {!progress.days.includes(day) && <Link className="btn primary" to={`/topic/${daily.topic.id}?mode=practice&task=${daily.task.id}&daily=${day}`}>{t('daily.go')}<Icon name="arrow" size={16} /></Link>}
        </section>
      )}

      <Link to="/quests" className="card next">
        <b><Icon name="flag" size={16} /> {t('quest.home')}</b>
        <Icon name="arrow" size={16} />
      </Link>

      {due.length > 0
        ? (
          <section className="next card rv-card">
            <div style={{ minWidth: 0 }}>
              <p className="muted small"><Icon name="repeat" size={14} /> {t('home.reviewToday', { count: t('count.topics', { n: due.length }) })}</p>
              <h2>{due.slice(0, 3).map(x => x.title).join(' · ')}{due.length > 3 ? ' …' : ''}</h2>
              <p className="muted small">{t('home.reviewWhy', { days: INTERVALS.join(', ') })}</p>
            </div>
            <Link className="btn primary" to="/review">{t('home.reviewBtn')}<Icon name="arrow" size={16} /></Link>
          </section>
        )
        : upcoming && <p className="muted small rv-next"><Icon name="repeat" size={14} /> {t('home.nextReview', { when: upcoming.in === 1 ? t('review.when.tomorrow') : t('review.when.inDays', { n: upcoming.in }), count: t('count.topics', { n: upcoming.n }) })} <Link to="/review">{t('home.schedule')}</Link></p>}

      {authEnabled && authReady && !user && (
        <section className="card guest-card">
          <div style={{ minWidth: 0 }}>
            <b>{t('home.guestTitle')}</b>
            <p className="muted small">{t('home.guestText')}</p>
          </div>
          <Link className="btn" to="/login?mode=signup"><Icon name="in" size={16} />{t('auth.signUp')}</Link>
        </section>
      )}

      <section className="stats">
        <div className="stat card"><Ring value={intoLevel} total={120} size={48} label={t('level.toNext', { n: 120 - intoLevel })} /><div><b>{t('level', { n: level })}</b><span>{xp} XP</span></div></div>
        <div className="stat card"><Ring value={solved.size} total={all.length} size={48} /><div><b>{t('count.of', { a: solved.size, b: all.length })}</b><span>{t('home.tasksDone')}</span></div></div>
      </section>

      <section>
        <h2 className="h-sec">{t('home.chapters')}</h2>
        <ol className="chlist">
          {readyChapters().map(c => {
            const ids = chapterTaskIds(c)
            const done = ids.filter(i => solved.has(i)).length
            return (
              <li key={c.id}>
                <Link to={`/chapter/${c.id}`} className="chrow">
                  <span className="chn">{String(c.id).padStart(2, '0')}</span>
                  <span className="chb"><b>{c.title}</b><span>{t('count.topics', { n: c.topics.length })} · {t('count.tasks', { n: ids.length })}</span></span>
                  {c.untranslated && <span className="pill">{t('course.untranslated')}</span>}
                  <Ring value={done} total={ids.length} size={40} />
                </Link>
              </li>
            )
          })}
        </ol>
        <p className="muted small" style={{ marginTop: 10 }}>{t('home.allCourse')} <Link to="/course" style={{ color: 'var(--acc)' }}>{t('home.courseLink')}</Link>.</p>
      </section>
    </div>
  )
}
