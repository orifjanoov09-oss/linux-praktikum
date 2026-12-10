import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { loadCourse, setCourse } from './content'
import { translate, useI18n } from './i18n'

/**
 * Renders the app once the course in the chosen language is loaded.
 * On a language switch the old screen stays until the new course arrives, then the tree remounts.
 */
export function CourseGate({ children }: { children: ReactNode }) {
  const { lang } = useI18n()
  const [ready, setReady] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    setFailed(false)
    loadCourse(lang)
      .then(c => { if (alive) { setCourse(c); setReady(lang) } })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [lang])
  if (failed && !ready) return (
    <div className="boot" role="alert">
      <span className="logo" aria-hidden="true">&gt;_</span>
      <p>{translate(lang, 'boot.error')}</p>
      <button className="btn" onClick={() => location.reload()}>{translate(lang, 'boot.retry')}</button>
    </div>
  )
  if (!ready) return (
    <div className="boot" role="status" aria-busy="true">
      <span className="logo" aria-hidden="true">&gt;_</span>
      <span className="sr-only">{translate(lang, 'app.loading')}</span>
    </div>
  )
  return <Fragment key={ready}>{children}</Fragment>
}
