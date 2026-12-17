import { useState } from 'react'
import { Link } from 'react-router-dom'
import { auth, authEnabled, reportTask } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useI18n } from '../i18n'
import { Icon } from './bits'

/** "Mistake in this task": the report goes to the project owner together with the last commands. */
export function Report({ taskId, commands }: { taskId: string; commands?(): string }) {
  const { t, lang } = useI18n()
  const { user } = useStore()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  if (!authEnabled) return null
  const send = async () => {
    setState('sending')
    try {
      const session = (await auth!.getSession()).data.session
      if (!session) throw new Error('signed out')
      await reportTask(session, taskId, lang, commands?.() ?? '', text)
      setState('sent')
    } catch { setState('failed') }
  }
  if (state === 'sent') return <p className="muted small report-wide" role="status">{t('report.thanks')}</p>
  if (!open) return <button className="iconbtn" onClick={() => setOpen(true)} title={t('report.open')} aria-label={t('report.open')}><Icon name="flag" size={15} /></button>
  if (!user) return <p className="muted small report-wide">{t('report.signIn')} <Link to="/login" style={{ color: 'var(--acc)' }}>{t('nav.signIn')}</Link></p>
  return (
    <div className="report report-wide">
      <textarea value={text} onChange={e => setText(e.target.value)} maxLength={1000} rows={3} placeholder={t('report.placeholder')} aria-label={t('report.placeholder')} />
      <p className="muted small">{t('report.note')}</p>
      <div className="actions">
        <button className="btn sm" onClick={() => void send()} disabled={state === 'sending'}>{t('report.send')}</button>
        <button className="btn ghost sm" onClick={() => setOpen(false)}>{t('profile.cancel')}</button>
      </div>
      {state === 'failed' && <p className="small" role="alert">{t('report.failed')}</p>}
    </div>
  )
}
