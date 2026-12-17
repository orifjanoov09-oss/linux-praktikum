import { forwardRef } from 'react'
import { Terminal, type TerminalHandle } from './Terminal'
import type { SessionHandle } from '../lib/useSession'
import type { RunResult } from '../engine/shell'
import { useT } from '../i18n'
import { Icon } from './bits'

interface Props {
  handle: SessionHandle
  tag: string
  note: string
  onRun?: (cmd: string, r: RunResult) => string | void
  onEmptyEnter?: () => void
  onReset?: () => void
  /** shows "next" inside the terminal once the task is solved */
  onNext?: () => void
  resetLabel?: string
  banner?: string
}

/** Framed terminal: a tag (playground / task), a note and a reset button. */
export const TermFrame = forwardRef<TerminalHandle, Props>(function TermFrame({ handle, tag, note, onRun, onEmptyEnter, onReset, onNext, resetLabel, banner }, ref) {
  const t = useT()
  return (
    <div className="tframe">
      <div className="tframe-h">
        <span className="tag">{tag}</span>
        <span className="note">{note}</span>
        <span className="sp" />
        {onReset && <button type="button" onClick={onReset} title={t('term.resetTitle')}>{resetLabel ?? t('term.reset')}</button>}
      </div>
      <Terminal ref={ref} handle={handle} onRun={onRun} onEmptyEnter={onEmptyEnter} autoFocus banner={banner} placeholder={t('term.placeholder')} />
      {onNext && <button type="button" className="btn primary sm term-next" onClick={onNext}>{t('topic.next')}<Icon name="arrow" size={15} /></button>}
    </div>
  )
})
