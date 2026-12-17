import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExamScene } from '../content/types'
import { sandbox } from '../content'
import { useSession } from '../lib/useSession'
import type { CheckResult } from '../lib/session'
import type { TerminalHandle } from './Terminal'
import { TermFrame } from './TermFrame'
import { Icon } from './bits'
import { Report } from './Report'
import { checkText, shown } from '../lib/session'
import { useT } from '../i18n'

/** A multi-step scenario in one terminal: steps unlock in order. */
export function Scene({ id, scene, onDone, report }: { id: string; scene: ExamScene; onDone(): void; report?: string }) {
  const t = useT()
  const handle = useSession(id, Object.keys(scene.files).length ? scene.files : sandbox(), { cwd: scene.cwd, pkgs: scene.pkgs })
  const term = useRef<TerminalHandle>(null)
  const [done, setDone] = useState(0)
  const [results, setResults] = useState<CheckResult[]>([])
  const [hint, setHint] = useState(false)
  const doneRef = useRef(0)
  doneRef.current = done
  const finished = done >= scene.steps.length

  useEffect(() => { setDone(0); setHint(false) }, [handle.version])
  const atStart = useRef<boolean[]>([])
  useEffect(() => {
    if (!handle.session || finished) return
    const res = handle.session.evaluate(scene.steps[done].checks)
    atStart.current = res.map(r => r.ok)
    setResults(shown(res, atStart.current))
  }, [handle.session, done, finished, scene])

  const onRun = useCallback((cmd: string) => {
    const s = handle.session
    if (!s || !cmd.trim()) return
    let n = doneRef.current
    while (n < scene.steps.length && s.passed(scene.steps[n].checks)) n++
    if (n > doneRef.current) { setDone(n); setHint(false); if (n >= scene.steps.length) onDone() }
    if (n < scene.steps.length) {
      const res = s.evaluate(scene.steps[n].checks)
      // on a step change the effect above takes a new starting point
      if (n === doneRef.current) setResults(shown(res, atStart.current))
    }
  }, [handle.session, scene, onDone])

  return (
    <div className="scen card">
      {scene.intro && <p className="muted">{scene.intro}</p>}
      <ol className="scen-steps">
        {scene.steps.map((st, i) => (
          <li key={i} className={i < done ? 'ok' : i === done ? 'now' : 'wait'}>
            <span className={'num' + (i < done ? ' ok' : '')}>{i < done ? <Icon name="check" size={13} /> : i + 1}</span>
            <div>
              <p>{st.goal}</p>
              {i === done && (
                <>
                  <ul className="checks" style={{ marginTop: 8 }}>{results.map((r, k) => <li key={k} className={r.ok ? 'ok' : ''}><span className="dot">{r.ok && <Icon name="check" size={11} />}</span>{checkText(t, r.label)}</li>)}</ul>
                  <button className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => { setHint(h => !h); term.current?.focus() }}><Icon name="bulb" size={15} />{t('scene.hint')}</button>
                  {hint && <p className="muted small">{st.hint}</p>}
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
      {finished && <p className="banner"><Icon name="check" size={18} />{t('scene.done')}</p>}
      {report && <Report key={done} taskId={`${report}#${Math.min(done + 1, scene.steps.length)}`} commands={() => handle.session?.cmds.slice(-10).join('\n') ?? ''} />}
      <div className="scen-term">
        <TermFrame ref={term} handle={handle} tag={t('scene.tag')} note={t('scene.note')} onRun={onRun} onReset={() => { handle.reset(); term.current?.focus() }} resetLabel={t('topic.restart')} />
      </div>
    </div>
  )
}
