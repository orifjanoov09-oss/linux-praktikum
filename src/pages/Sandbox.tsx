import { useRef } from 'react'
import { useSession } from '../lib/useSession'
import type { TerminalHandle } from '../ui/Terminal'
import { TermFrame } from '../ui/TermFrame'
import { sandbox } from '../content'
import { useT } from '../i18n'

export default function Sandbox() {
  const t = useT()
  const handle = useSession('sandbox', sandbox())
  const term = useRef<TerminalHandle>(null)
  return (
    <div className="page">
      <header className="page-h">
        <h1>{t('sandbox.title')}</h1>
        <p className="lead">{t('sandbox.lead')}</p>
      </header>
      <div className="sandbox-term">
        <TermFrame ref={term} handle={handle} tag={t('sandbox.tag')} note={t('sandbox.note')} onReset={() => { handle.reset(); term.current?.focus() }}
          banner={t('sandbox.banner')} />
      </div>
    </div>
  )
}
