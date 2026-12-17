import { useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { allTopics, findTopic, sandbox, taskIndex } from '../content'
import { isChoice, type Chapter, type Topic } from '../content/types'
import { useStore } from '../lib/store'
import { useSession } from '../lib/useSession'
import { mainCommand } from '../lib/daily'
import { dueTopics, INTERVALS, isDone, nextLabel, reviewTasks, today } from '../lib/review'
import type { CheckResult } from '../lib/session'
import type { TerminalHandle } from '../ui/Terminal'
import { TermFrame } from '../ui/TermFrame'
import { Icon, useMedia } from '../ui/bits'
import { Report } from '../ui/Report'
import { useT } from '../i18n'
import { ChoiceCard, NARROW, STAGE, TaskTerm, TermCard, TheoryDrawer, useSplit } from './TopicPage'

export default function ReviewPage() {
  const { progress, gradeReview } = useStore()
  const day = today()
  // the queue is frozen for the session so grading a topic does not reshuffle it
  const [queue] = useState(() => dueTopics(progress.rev, allTopics(), day).map(t => t.id))
  const [pos, setPos] = useState(0)
  const [log, setLog] = useState<{ id: string; ok: boolean }[]>([])

  if (!queue.length || pos >= queue.length) return <ReviewHome log={log} />
  const found = findTopic(queue[pos])!
  const onGrade = (ok: boolean) => {
    gradeReview(found.topic.id, ok)
    setLog(l => [...l, { id: found.topic.id, ok }])
    setPos(p => p + 1)
  }
  return <ReviewTopic key={found.topic.id} topic={found.topic} chapter={found.chapter} n={pos + 1} total={queue.length} step={progress.rev[found.topic.id]?.s ?? 0} onGrade={onGrade} />
}

/** The schedule: what was reviewed today and what comes next. */
function ReviewHome({ log }: { log: { id: string; ok: boolean }[] }) {
  const t = useT()
  const { progress } = useStore()
  const day = today()
  const rows = useMemo(() => allTopics().filter(x => progress.rev[x.id]).map(x => ({ topic: x, e: progress.rev[x.id], ch: findTopic(x.id)!.chapter })).sort((a, b) => Number(isDone(a.e)) - Number(isDone(b.e)) || a.e.d - b.e.d), [progress.rev])
  const due = rows.filter(r => !isDone(r.e) && r.e.d <= day).length
  // the chip must lead to a task whose solving lowers this very counter
  const practises = (id: string, cmd: string) => { const at = taskIndex().get(id); const task = at?.topic.tasks[at.index]; return !!task && !isChoice(task) && mainCommand(task.solution[0]) === cmd }
  const weak = Object.entries(progress.weak).filter(([, w]) => w.n > 0).sort((a, b) => b[1].n - a[1].n).flatMap(([cmd, w]) => {
    const id = practises(w.t, cmd) ? w.t : [...taskIndex().keys()].find(k => practises(k, cmd))
    return id ? [{ cmd, n: w.n, id }] : []
  }).slice(0, 6)
  return (
    <div className="page narrow">
      <header className="page-h">
        <span className="kicker">{t('review.kicker')}</span>
        <h1>{log.length ? t('review.finished') : due ? t('review.dueN', { n: due }) : t('review.nothing')}</h1>
        <p className="lead">{t('review.lead', { days: INTERVALS.join(', ') })}</p>
      </header>
      {log.length > 0 && (
        <section className="card rv-sum">
          <b>{t('review.summary', { a: log.filter(l => l.ok).length, b: log.length })}</b>
          <ul>{log.map(l => <li key={l.id} className={l.ok ? 'ok' : ''}><Icon name={l.ok ? 'check' : 'repeat'} size={14} />{findTopic(l.id)?.topic.title} — {l.ok ? t('review.nextTime', { when: nextLabel(progress.rev[l.id], day, t) }) : t('review.tomorrowAgain')}</li>)}</ul>
        </section>
      )}
      {due > 0 && log.length > 0 && <div><button className="btn primary" onClick={() => window.location.reload()}>{t('review.remaining', { n: due })}<Icon name="arrow" size={16} /></button></div>}
      {weak.length > 0 && (
        <section>
          <h2 className="h-sec">{t('weak.title')}</h2>
          <p className="muted small">{t('weak.lead')}</p>
          <div className="weak">{weak.map(w => <Link key={w.cmd} className="btn sm" to={`/topic/${taskIndex().get(w.id)!.topic.id}?mode=practice&task=${w.id}`}><code>{w.cmd}</code> × {w.n}</Link>)}</div>
        </section>
      )}
      <section>
        <h2 className="h-sec">{t('review.schedule')}</h2>
        {rows.length === 0
          ? <p className="muted">{t('review.empty')} <Link to="/course" style={{ color: 'var(--acc)' }}>{t('review.openCourse')}</Link></p>
          : (
            <div className="rv-wrap"><table className="tbl rv-tbl">
              <thead><tr><th>{t('review.colTopic')}</th><th>{t('review.colChapter')}</th><th>{t('review.colCount')}</th><th>{t('review.colWhen')}</th></tr></thead>
              <tbody>{rows.map(({ topic, e, ch }) => (
                <tr key={topic.id}>
                  <td><Link to={`/topic/${topic.id}`}>{topic.title}</Link></td>
                  <td className="muted">{ch.id}</td>
                  <td><span className="rv-dots" role="img" aria-label={t('count.of', { a: Math.min(e.s, INTERVALS.length), b: INTERVALS.length })}>{INTERVALS.map((_, i) => <i key={i} className={i < e.s ? 'on' : ''} />)}</span></td>
                  <td className={isDone(e) ? 'ok' : e.d <= day ? 'acc' : 'muted'}>{nextLabel(e, day, t)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
      </section>
    </div>
  )
}

function ReviewTopic({ topic, chapter, n, total, step, onGrade }: { topic: Topic; chapter: Chapter; n: number; total: number; step: number; onGrade(ok: boolean): void }) {
  const t = useT()
  const day = today()
  const { progress } = useStore()
  // frozen for the session: a mistake made now must not swap the tasks on screen
  const [tasks] = useState(() => reviewTasks(topic, day, progress.weak))
  const [idx, setIdx] = useState(0)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [view, setView] = useState<'text' | 'term'>('text')
  const split = useSplit()
  const narrow = useMedia(NARROW)
  const [drawer, setDrawer] = useState(false)
  const closeDrawer = useCallback(() => setDrawer(false), [])
  const allDone = tasks.every(t => done.has(t.id))
  const task = tasks[Math.min(idx, tasks.length - 1)]
  const markDone = useCallback((id: string) => setDone(d => (d.has(id) ? d : new Set(d).add(id))), [])
  // "Next" goes to the next unsolved task, or to the summary once all are solved
  const next = () => setIdx(i => { const order = [...tasks.keys()].map(k => (i + 1 + k) % tasks.length); const k = order.find(j => !done.has(tasks[j].id) && j !== i); return k === undefined ? tasks.length : k })
  const finished = allDone && idx >= tasks.length
  // a fresh terminal session per task and per day
  const term = isChoice(task) ? undefined : task
  const handle = useSession(term ? `review:${task.id}:${day}` : `review-choice:${chapter.id}`, term ? term.files : chapter.polygon?.files ?? sandbox(), term ? { cwd: term.cwd, user: term.user, pkgs: term.pkgs } : { pkgs: chapter.polygon?.pkgs })
  const tref = useRef<TerminalHandle>(null)
  // results are tied to the task so ticks from the previous one never flash
  const [res, setResAll] = useState<{ id: string; r: CheckResult[] }>({ id: '', r: [] })
  const setRes = useCallback((r: CheckResult[]) => setResAll({ id: task.id, r }), [task.id])
  const reset = () => { handle.reset(); tref.current?.focus() }
  const onTermDone = useCallback(() => markDone(task.id), [markDone, task.id])

  return (
    <>
      <header className="topbar">
        <span className="crumb"><Link to="/review">{t('nav.review')}</Link> / <b>{topic.title}</b></span>
        <span className="tprog"><span className="bar"><i style={{ width: `${((n - 1) / total) * 100}%` }} /></span>{t('review.topicOf', { a: n, b: total })}</span>
        {narrow && (
          <div className="modes" role="group" aria-label={t('topic.show')}>
            <button aria-pressed={view === 'text'} onClick={() => setView('text')}>{t('topic.task')}</button>
            <button aria-pressed={view === 'term'} onClick={() => setView('term')}>{t('topic.terminal')}</button>
          </div>
        )}
      </header>
      <div className="topic-body">
        <div className="split" ref={split.box} style={split.style} data-view={view}>
          <div className="pane practice">
            <div className="rv-head">
              <span className="kicker">{t('review.kickerTopic', { ch: chapter.id, a: Math.min(step + 1, INTERVALS.length), b: INTERVALS.length })}</span>
              <h1>{topic.title}</h1>
            </div>
            <div className="actions">
              <nav className="steps-nav" aria-label={t('review.tasksNav')}>
                {tasks.map((x, k) => (
                  <button key={x.id} className={'sn' + (k === idx ? ' on' : '') + (done.has(x.id) ? ' ok' : '')} onClick={() => setIdx(k)} aria-label={`${k + 1}. ${t(STAGE[x.stage])}`} aria-current={k === idx ? 'step' : undefined}>
                    {done.has(x.id) ? <Icon name="check" size={14} /> : k + 1}
                  </button>
                ))}
                {allDone && <button className={'sn' + (finished ? ' on' : '')} onClick={() => setIdx(tasks.length)} title={t('review.result')} aria-label={t('review.result')}><Icon name="flag" size={14} /></button>}
              </nav>
              <span className="sp" />
              <button className="btn sm" onClick={() => setDrawer(true)}><Icon name="doc" size={15} />{t('review.reread')}</button>
              {!finished && <Report key={task.id} taskId={task.id} commands={() => handle.session?.cmds.slice(-10).join('\n') ?? ''} />}
            </div>
            {finished
              ? (
                <section className="task card solved rv-grade">
                  <p className="goal"><b>{t('review.allDone')}</b> {t('review.how')}</p>
                  <div className="actions">
                    <button className="btn primary" onClick={() => onGrade(true)}><Icon name="check" size={16} />{step + 1 >= INTERVALS.length ? t('review.gotItDone') : t('review.gotItNext', { n: INTERVALS[step + 1] })}</button>
                    <button className="btn" onClick={() => onGrade(false)}><Icon name="repeat" size={16} />{t('review.peeked')}</button>
                  </div>
                </section>
              )
              : isChoice(task)
                ? <ChoiceCard key={task.id} task={task} solved={done.has(task.id)} onDone={() => markDone(task.id)} onNext={next} xp={false} />
                : <TermCard key={task.id} task={task} solved={done.has(task.id)} results={res.id === task.id ? res.r : []} xp={false} onReset={reset} onNext={next} focus={() => tref.current?.focus()} />}
            {!finished && <p className="muted small rv-skip">{t('review.forgot')} <button className="linkbtn" onClick={() => onGrade(false)}>{t('review.postpone')}</button> {t('review.andReread')}</p>}
          </div>
          {split.gutter}
          <div className="pane termpane">
            {finished && <div className="rv-empty muted"><Icon name="repeat" size={28} /><p>{t('review.rate')}</p></div>}
            {!finished && (term
              ? <TaskTerm key={task.id} task={term} handle={handle} tref={tref} onResults={setRes} onDone={onTermDone} onEnter={done.has(task.id) ? next : undefined} onNext={done.has(task.id) ? next : undefined} />
              : <TermFrame key={task.id} ref={tref} handle={handle} tag={t('topic.polygonTag')} note={t('topic.choiceNote')} onReset={reset} onNext={done.has(task.id) ? next : undefined} />)}
          </div>
        </div>
      </div>
      {drawer && <TheoryDrawer topic={topic} chapter={chapter} index={chapter.topics.findIndex(x => x.id === topic.id)} onClose={closeDrawer} />}
    </>
  )
}

