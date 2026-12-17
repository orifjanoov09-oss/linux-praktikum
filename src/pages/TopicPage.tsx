import { Report } from '../ui/Report'
import { mainCommand } from '../lib/daily'
import { today } from '../lib/review'
import type { RunResult } from '../engine/shell'
import { hintsFor } from '../lib/smart'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { findTopic, sandbox } from '../content'
import { isChoice, type ChoiceTask, type Chapter, type TermTask, type Topic, type Quiz } from '../content/types'
import { useStats, useStore, XP } from '../lib/store'
import { useSession } from '../lib/useSession'
import { checkText, type CheckResult, shown } from '../lib/session'
import type { TerminalHandle } from '../ui/Terminal'
import { TermFrame } from '../ui/TermFrame'
import { Icon, useFocusTrap, useMedia } from '../ui/bits'
import { md } from '../ui/Md'
import { useI18n, useT, type Key } from '../i18n'

export const STAGE: Record<string, Key> = { predict: 'topic.stage.predict', choose: 'topic.stage.choose', repeat: 'topic.stage.repeat', fix: 'topic.stage.fix', do: 'topic.stage.do' }
const SPLIT_KEY = 'lp.split'
const MIN_RIGHT = 28
const MAX_RIGHT = 68
/** Below this width the text and the terminal share one pane and the top bar switches between them. */
export const NARROW = '(max-width: 900px)'

export default function TopicPage() {
  const id = useParams().id ?? ''
  const found = findTopic(id)
  if (!found) return <Navigate to="/course" replace />
  return <TopicView key={found.topic.id} topic={found.topic} chapter={found.chapter} />
}

/** Width of the right (terminal) pane in percent; draggable and remembered. */
export function useSplit() {
  const t = useT()
  const [right, setRight] = useState(() => { try { return Number(localStorage.getItem(SPLIT_KEY)) || 44 } catch { return 44 } })
  const box = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState(false)
  const onDown = (e: RPointerEvent) => {
    e.preventDefault()
    setDrag(true)
    const move = (ev: PointerEvent) => {
      const r = box.current?.getBoundingClientRect()
      if (!r) return
      setRight(Math.min(MAX_RIGHT, Math.max(MIN_RIGHT, ((r.right - ev.clientX) / r.width) * 100)))
    }
    const up = () => { setDrag(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  // keyboard: arrows move the divider in 2% steps, Home/End jump to the limits
  const onKey = (e: RKeyboardEvent) => {
    const step = { ArrowLeft: 2, ArrowRight: -2, Home: MAX_RIGHT, End: -MAX_RIGHT }[e.key]
    if (step === undefined) return
    e.preventDefault()
    setRight(r => Math.min(MAX_RIGHT, Math.max(MIN_RIGHT, r + step)))
  }
  useEffect(() => { if (!drag) try { localStorage.setItem(SPLIT_KEY, String(Math.round(right))) } catch { /* ignore */ } }, [drag, right])
  // the value is the share of the text (left) pane, in percent
  const gutter = (
    <div className={'gutter' + (drag ? ' drag' : '')} onPointerDown={onDown} onKeyDown={onKey} tabIndex={0} role="separator" aria-orientation="vertical"
      aria-valuenow={Math.round(100 - right)} aria-valuemin={100 - MAX_RIGHT} aria-valuemax={100 - MIN_RIGHT} aria-label={t('topic.resize')} title={t('topic.resizeTitle')} />
  )
  return { box, style: { gridTemplateColumns: `minmax(0, ${100 - right}fr) 8px minmax(320px, ${right}fr)` }, gutter }
}

function TopicView({ topic, chapter }: { topic: Topic; chapter: Chapter }) {
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'practice' ? 'practice' : 'theory'
  const taskId = topic.tasks.some(t => t.id === params.get('task')) ? params.get('task')! : topic.tasks[0].id
  const go = (m: 'theory' | 'practice', task = taskId) => setParams(m === 'theory' ? { task } : { mode: m, task }, { replace: false })
  const t = useT()
  const { solved } = useStats()
  const [view, setView] = useState<'text' | 'term'>('text')
  const [drawer, setDrawer] = useState(false)
  const split = useSplit()
  const narrow = useMedia(NARROW)
  const idx = chapter.topics.findIndex(t => t.id === topic.id)
  const done = topic.tasks.filter(t => solved.has(t.id)).length
  // on a narrow screen the top bar also picks the pane: text of the current mode, or the terminal
  const pick = (m: 'theory' | 'practice') => { setView('text'); if (m !== mode) go(m) }
  const textOn = !narrow || view === 'text'

  return (
    <>
      <header className="topbar">
        <span className="crumb"><Link to="/course">{t('nav.course')}</Link> / <Link to={`/chapter/${chapter.id}`}>{t('topic.crumbChapter', { n: chapter.id })}</Link> / <b>{topic.title}</b></span>
        <span className="tprog"><span className="bar"><i style={{ width: `${(done / topic.tasks.length) * 100}%` }} /></span>{t('count.of', { a: done, b: topic.tasks.length })}</span>
        <div className="modes" role="group" aria-label={t('topic.mode')}>
          <button aria-pressed={textOn && mode === 'theory'} onClick={() => pick('theory')}>{t('topic.theory')}</button>
          <button aria-pressed={textOn && mode === 'practice'} onClick={() => pick('practice')}>{t('topic.practice')}</button>
          <button className="m-term" aria-pressed={narrow && view === 'term'} onClick={() => setView('term')}>{t('topic.terminal')}</button>
        </div>
      </header>

      <div className="topic-body">
        {mode === 'theory'
          ? <Theory topic={topic} chapter={chapter} index={idx} split={split} view={view} onShowTerm={() => setView('term')} onPractice={() => go('practice')} />
          : <Practice key={taskId} topic={topic} chapter={chapter} taskId={taskId} split={split} view={view} onPick={t => go('practice', t)} onTheory={() => setDrawer(true)} />}
      </div>

      {drawer && <TheoryDrawer topic={topic} chapter={chapter} index={idx} onClose={() => setDrawer(false)} />}
    </>
  )
}

/** Theory over the practice screen: a modal dialog that keeps focus inside and closes on Escape. */
export function TheoryDrawer({ topic, chapter, index, onClose }: { topic: Topic; chapter: Chapter; index: number; onClose(): void }) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  useFocusTrap(box)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <>
      <div className="drawer-back" onClick={onClose} />
      <div ref={box} className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-h"><b id="drawer-title">{t('topic.theoryOf', { title: topic.title })}</b><span style={{ flex: 1 }} /><button className="iconbtn" onClick={onClose} aria-label={t('topic.close')}><Icon name="x" /></button></div>
        <Lesson topic={topic} chapter={chapter} index={index} />
      </div>
    </>
  )
}

export type Split = ReturnType<typeof useSplit>

// ───────── theory ─────────
function Theory({ topic, chapter, index, split, view, onShowTerm, onPractice }: { topic: Topic; chapter: Chapter; index: number; split: Split; view: string; onShowTerm(): void; onPractice(): void }) {
  // one playground per chapter: moving between its topics keeps the state
  const t = useT()
  const handle = useSession(`polygon:${chapter.id}`, chapter.polygon?.files ?? sandbox(), { pkgs: chapter.polygon?.pkgs })
  const term = useRef<TerminalHandle>(null)
  return (
    <div className="split" ref={split.box} style={split.style} data-view={view}>
      <div className="pane">
        <Lesson topic={topic} chapter={chapter} index={index} onTry={cmd => { onShowTerm(); term.current?.put(cmd) }} onPractice={onPractice} />
      </div>
      {split.gutter}
      <div className="pane termpane">
        <TermFrame ref={term} handle={handle} tag={t('topic.polygonTag')} note={t('topic.polygonNote')} onReset={() => { handle.reset(); term.current?.focus() }}
          banner={t('topic.polygonBanner')} />
      </div>
    </div>
  )
}

function Lesson({ topic, chapter, index, onTry, onPractice }: { topic: Topic; chapter: Chapter; index: number; onTry?(cmd: string): void; onPractice?(): void }) {
  const { t, lang } = useI18n()
  // untranslated chapters show Russian lesson text: mark it for assistive tech, keep UI parts in the UI language
  const ui = chapter.untranslated ? lang : undefined
  let n = 0
  const sec = (title: string) => <h2 lang={ui}><span className="n">{++n}</span>{title}</h2>
  return (
    <article className="doc" lang={chapter.untranslated ? 'ru' : undefined}>
      <div className="kicker" lang={ui}>{t('topic.kicker', { ch: chapter.id, n: index + 1, total: chapter.topics.length })}{chapter.untranslated && <> <span className="pill">{t('course.untranslated')}</span></>}</div>
      <h1>{topic.title}</h1>
      <p className="lead">{md(topic.lead)}</p>

      <section className="sec prose">{sec(t('topic.model'))}{topic.model.map((p, i) => <p key={i}>{md(p)}</p>)}</section>

      {topic.syntax && (
        <section className="sec">
          {sec(t('topic.syntax'))}
          <pre className="syn">{topic.syntax.synopsis}</pre>
          <table className="tbl">
            <thead lang={ui}><tr><th>{t('topic.colWhat')}</th><th>{t('topic.colDoes')}</th><th>{t('topic.colWhen')}</th></tr></thead>
            <tbody>{topic.syntax.options.map(([k, a, b]) => <tr key={k}><td><code>{k}</code></td><td>{a}</td><td className="muted">{b}</td></tr>)}</tbody>
          </table>
        </section>
      )}

      <section className="sec">
        {sec(t('topic.examples'))}
        {topic.examples.map(ex => (
          <div className="ex" key={ex.title}>
            <div className="ex-h">{ex.title}{onTry && <button className="try" onClick={() => onTry(ex.cmd)} title={t('topic.tryTitle')} lang={ui}><Icon name="play" size={12} />{t('topic.try')}</button>}</div>
            <pre><span className="p">$ </span>{ex.cmd}{ex.out !== undefined && <>{'\n'}<span className="o">{ex.out}</span></>}</pre>
            <div className="ex-n">{md(ex.note)}</div>
          </div>
        ))}
      </section>

      {!!topic.confuse?.length && (
        <section className="sec">
          {sec(t('topic.confuse'))}
          {topic.confuse.map((c, i) => (
            <div key={i}>
              <div className="vs"><div><b>{c.a[0]}</b>{md(c.a[1])}</div><div><b>{c.b[0]}</b>{md(c.b[1])}</div></div>
              <p className="vs-rule">→ {md(c.rule)}</p>
            </div>
          ))}
        </section>
      )}

      {!!topic.errors?.length && (
        <section className="sec">
          {sec(t('topic.errors'))}
          {topic.errors.map((e, i) => <div className="errn" key={i}><span className="m">{e.msg}</span>{md(e.why)}</div>)}
        </section>
      )}

      {!!topic.quiz?.length && <section className="sec">{sec(t('topic.quiz'))}<p className="muted small" style={{ marginBottom: 12 }} lang={ui}>{t('topic.quizNote')}</p>{topic.quiz.map((q, i) => <QuizQ key={i} q={q} />)}</section>}

      {onPractice && (
        <div className="cta" lang={ui}>
          <div><b>{t('topic.ready')}</b><br /><span className="muted small">{t('topic.readyNote', { count: t('count.tasks', { n: topic.tasks.length }) })}</span></div>
          <button className="btn primary" onClick={onPractice}>{t('topic.toPractice')}<Icon name="arrow" size={16} /></button>
        </div>
      )}
      {chapter.ref && <p className="bookref" lang={ui}>{t('topic.source')} <a href={chapter.ref.url} target="_blank" rel="noreferrer">{t('topic.sourceLink', { n: chapter.id })}</a> {t('topic.sourceNote', { n: chapter.id })}</p>}
    </article>
  )
}

function QuizQ({ q }: { q: Quiz }) {
  const t = useT()
  const [sel, setSel] = useState<number | null>(null)
  return (
    <fieldset className="quiz-q" style={{ border: 0, padding: 0, margin: '0 0 14px' }}>
      <legend>{md(q.q)}</legend>
      {q.options.map((o, j) => (
        <button key={j} type="button" className={'opt' + (sel === null ? '' : j === q.answer ? ' right' : sel === j ? ' wrong' : '')} onClick={() => setSel(j)} aria-pressed={sel === j}>
          <span className="mk" />{md(o)}
        </button>
      ))}
      {sel !== null && <p className="why">{sel === q.answer ? t('topic.right') : t('topic.notQuite')}{md(q.why)}</p>}
    </fieldset>
  )
}

// ───────── practice ─────────
function Practice({ topic, chapter, taskId, split, view, onPick, onTheory }: { topic: Topic; chapter: Chapter; taskId: string; split: Split; view: string; onPick(id: string): void; onTheory(): void }) {
  const t = useT()
  const task = topic.tasks.find(x => x.id === taskId)!
  const { solved } = useStats()
  const nav = useNavigate()
  const i = topic.tasks.findIndex(t => t.id === task.id)
  const term = task.kind === 'choice' ? undefined : task
  const handle = useSession(isChoice(task) ? `choice:${chapter.id}` : `task:${task.id}`, isChoice(task) ? sandbox() : task.files, term ? { cwd: term.cwd, user: term.user, pkgs: term.pkgs } : {})
  const tref = useRef<TerminalHandle>(null)
  const [results, setResults] = useState<CheckResult[]>([])
  const ready = solved.has(task.id) || (results.length > 0 && results.every(r => r.ok))

  const next = () => {
    if (i < topic.tasks.length - 1) return onPick(topic.tasks[i + 1].id)
    const ti = chapter.topics.findIndex(t => t.id === topic.id)
    const nt = chapter.topics[ti + 1]
    nav(nt ? `/topic/${nt.id}` : `/chapter/${chapter.id}#scenario`)
  }

  return (
    <div className="split" ref={split.box} style={split.style} data-view={view}>
      <div className="pane practice">
        <div className="actions">
          <nav className="steps-nav" aria-label={t('topic.tasksNav')}>
            {topic.tasks.map((x, k) => (
              <button key={x.id} className={'sn' + (x.id === task.id ? ' on' : '') + (solved.has(x.id) ? ' ok' : '')} onClick={() => onPick(x.id)} title={t(STAGE[x.stage])} aria-label={`${k + 1}. ${t(STAGE[x.stage])}`} aria-current={x.id === task.id ? 'step' : undefined}>
                {solved.has(x.id) ? <Icon name="check" size={14} /> : k + 1}
              </button>
            ))}
          </nav>
          <span className="sp" />
          <button className="btn sm" onClick={onTheory}><Icon name="doc" size={15} />{t('topic.peek')}</button>
          <Report taskId={task.id} commands={() => handle.session?.cmds.slice(-10).join('\n') ?? ''} />
        </div>
        {isChoice(task)
          ? <ChoiceCard task={task} solved={solved.has(task.id)} onNext={next} />
          : <TermCard task={task} solved={solved.has(task.id)} results={results} onReset={() => { handle.reset(); tref.current?.focus() }} onNext={next} focus={() => tref.current?.focus()} />}
      </div>
      {split.gutter}
      <div className="pane termpane">
        {term
          ? <TaskTerm key={task.id} task={term} handle={handle} tref={tref} onResults={setResults} onEnter={results.length > 0 && results.every(r => r.ok) ? next : undefined} onNext={ready ? next : undefined} />
          : <TermFrame ref={tref} handle={handle} tag={t('topic.polygonTag')} note={t('topic.choiceNote')} onReset={() => { handle.reset(); tref.current?.focus() }} onNext={ready ? next : undefined} />}
      </div>
    </div>
  )
}

export function TaskTerm({ task, handle, tref, onResults, onDone, onEnter, onNext }: { task: TermTask; handle: ReturnType<typeof useSession>; tref: React.RefObject<TerminalHandle | null>; onResults(r: CheckResult[]): void; onDone?(): void; onEnter?(): void; onNext?(): void }) {
  const t = useT()
  const { markSolved, noteCommand, markDay } = useStore()
  const [params] = useSearchParams()
  const isDaily = params.get('daily') === String(today())
  const atStart = useRef<boolean[]>([])
  // "done" is written into the terminal once per session, where the learner is looking
  const told = useRef(false)
  useEffect(() => {
    if (!handle.session) return
    const res = handle.session.evaluate(task.checks)
    atStart.current = res.map(r => r.ok)
    told.current = false
    onResults(shown(res, atStart.current))
  }, [handle.session, task, onResults])
  const onRun = useCallback((cmd: string, run: RunResult) => {
    const s = handle.session
    if (!s || !cmd.trim()) return
    const res = s.evaluate(task.checks)
    onResults(shown(res, atStart.current))
    if (res.every(r => r.ok)) {
      onDone?.()
      if (isDaily) markDay()
      noteCommand(mainCommand(task.solution[0]), task.id, true)
      const fresh = markSolved(task.id)
      if (told.current) return
      told.current = true
      return `\x1b[32m✓ ${[t('topic.done'), ...(fresh ? [`+${XP[task.stage]} XP`] : []), t('topic.enterNext')].join(' · ')}\x1b[0m`
    } else if (cmd.trim() !== task.broken?.trim() && run.chunks.some(c => c.e)) noteCommand(mainCommand(cmd), task.id, false)
  }, [handle.session, task, onResults, markSolved, noteCommand, markDay, isDaily, onDone, t])
  return <TermFrame ref={tref} handle={handle} tag={t('topic.taskTag')} note={t('topic.taskNote')} onRun={onRun} onEmptyEnter={onEnter} onNext={onNext} onReset={() => { handle.reset(); tref.current?.focus() }} resetLabel={t('topic.restart')} />
}

/** "Skip", which turns into "next" once the task is solved; always the right end of the card's button row. */
function CardNext({ onNext, done }: { onNext(): void; done: boolean }) {
  const t = useT()
  return <button className={'btn sm card-next ' + (done ? 'primary' : 'ghost')} onClick={onNext}>{t(done ? 'topic.next' : 'topic.skip')}<Icon name="arrow" size={15} /></button>
}

export function TermCard({ task, solved, results, onReset, onNext, focus, xp = true }: { task: TermTask; solved: boolean; results: CheckResult[]; onReset(): void; onNext(): void; focus(): void; xp?: boolean }) {
  const t = useT()
  const [hint, setHint] = useState(0)
  const [sol, setSol] = useState(false)
  const hints = hintsFor(task, t)
  const ok = solved || (results.length > 0 && results.every(r => r.ok))
  return (
    <section className={'task card' + (ok ? ' solved' : '')}>
      <div className="task-h"><span className={'stage ' + task.stage}>{t(STAGE[task.stage])}</span>{xp && <span className="muted small">+{XP[task.stage]} XP{solved ? t('topic.solvedAlready') : ''}</span>}</div>
      <p className="goal">{md(task.goal)}</p>
      {task.broken && <><p className="muted small">{t('topic.broken')}</p><pre className="broken">$ {task.broken}</pre></>}
      <ul className="checks" aria-label={t('topic.mustHappen')}>
        {results.map((r, k) => <li key={k} className={r.ok ? 'ok' : ''}><span className="dot">{r.ok && <Icon name="check" size={11} />}</span>{checkText(t, r.label)}</li>)}
      </ul>
      <div className="actions">
        <button className="btn sm" disabled={hint >= hints.length} onClick={() => { setHint(h => h + 1); focus() }}><Icon name="bulb" size={15} />{t('topic.hint', { a: Math.min(hint + 1, hints.length), b: hints.length })}</button>
        <button className="btn sm" aria-pressed={sol} onClick={() => { setSol(s => !s); focus() }}>{t('topic.solution')}</button>
        <button className="btn ghost sm" onClick={onReset}><Icon name="reset" size={15} />{t('topic.restart')}</button>
        <CardNext onNext={onNext} done={ok} />
      </div>
      <div className="help" aria-live="polite">
        {hint > 0 && <ol className="hints">{hints.slice(0, hint).map((h, k) => <li key={k}>{md(h)}</li>)}</ol>}
        {sol && <pre className="codeq">{task.solution.map(s => `$ ${s}`).join('\n')}</pre>}
      </div>
    </section>
  )
}

export function ChoiceCard({ task, solved, onNext, onDone, xp = true }: { task: ChoiceTask; solved: boolean; onNext(): void; onDone?(): void; xp?: boolean }) {
  const t = useT()
  const { markSolved } = useStore()
  const [sel, setSel] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [wrong, setWrong] = useState(0)
  const right = checked && sel === task.answer
  const check = () => {
    setChecked(true)
    if (sel !== task.answer) setWrong(w => w + 1)
    if (sel === task.answer) { onDone?.(); markSolved(task.id) }
  }
  const opts = useMemo(() => task.options.map((o, j) => ({ o, j })), [task])
  return (
    <section className={'task card' + (right || solved ? ' solved' : '')}>
      <div className="task-h"><span className={'stage ' + task.stage}>{t(STAGE[task.stage])}</span>{xp && <span className="muted small">+{XP[task.stage]} XP{solved ? t('topic.solvedAlready') : ''}</span>}</div>
      <p className="goal">{md(task.q)}</p>
      {task.code && <pre className="codeq">$ {task.code}</pre>}
      <div>
        {opts.map(({ o, j }) => (
          <button key={j} type="button" className={'opt' + (!checked ? (sel === j ? ' sel' : '') : j === task.answer && sel === j ? ' right' : sel === j ? ' wrong' : '')} onClick={() => { setSel(j); setChecked(false) }} aria-pressed={sel === j}>
            <span className="mk" /><span style={{ whiteSpace: 'pre-wrap' }}>{md(o)}</span>
          </button>
        ))}
      </div>
      <div className="actions">
        {!right && <><button className="btn primary sm" disabled={sel === null} onClick={check}>{t('topic.check')}</button>{checked && <span className="muted small">{t('topic.wrong')}</span>}</>}
        <CardNext onNext={onNext} done={right || solved} />
      </div>
      {checked && !right && wrong >= 2 && <p className="why">{t('topic.explain')}{md(task.why)}</p>}
      {right && <><p className="done-line" role="status"><Icon name="check" size={16} />{t('topic.correct')}</p><p className="why">{md(task.why)}</p></>}
    </section>
  )
}
