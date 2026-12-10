import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthProblem, useStore } from '../lib/store'
import { authEnabled, githubEnabled } from '../lib/supabase'
import { finePointer, Icon, useToast } from '../ui/bits'
import { useT } from '../i18n'

type Mode = 'signIn' | 'signUp' | 'forgot'

/** Account page: sign in, sign up, request a reset link, or set a new password after following one. */
export default function Login() {
  const t = useT()
  const nav = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const { user, recovery, signIn, signUp, signInWithGithub, sendReset, updatePassword } = useStore()
  const [mode, setModeState] = useState<Mode>(params.get('mode') === 'signup' ? 'signUp' : 'signIn')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const setMode = (m: Mode) => { setModeState(m); setErr(''); setInfo('') }

  /** Runs an auth call with busy state and a translated error message. */
  const attempt = async (fn: () => Promise<void>) => {
    setBusy(true); setErr(''); setInfo('')
    try { await fn() } catch (e) {
      setErr(t(`auth.err.${e instanceof AuthProblem ? e.reason : 'unknown'}`))
    } finally { setBusy(false) }
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') ?? '').trim()
    const password = String(f.get('password') ?? '')
    if (recovery) return attempt(async () => {
      await updatePassword(password)
      toast(t('auth.passwordSaved'))
      nav('/')
    })
    if (mode === 'forgot') return attempt(async () => { await sendReset(email); setInfo(t('auth.resetSent')) })
    if (mode === 'signUp') return attempt(async () => {
      if (await signUp(email, password)) { setModeState('signIn'); setInfo(t('auth.confirmSent')); return }
      toast(t('auth.created'))
      nav('/')
    })
    return attempt(async () => { await signIn(email, password); toast(t('auth.welcome')); nav('/') })
  }

  // a signed-in visitor has nothing to do here, unless they are setting a new password
  if (user && !recovery && !busy) return <Navigate to="/profile" replace />

  const title = recovery ? t('auth.newPasswordTitle') : mode === 'signUp' ? t('auth.signUp') : mode === 'forgot' ? t('auth.resetTitle') : t('auth.title')
  const lead = recovery ? '' : mode === 'forgot' ? t('auth.resetLead') : t('auth.lead')
  const submitLabel = recovery ? t('auth.savePassword') : mode === 'signUp' ? t('auth.signUp') : mode === 'forgot' ? t('auth.sendReset') : t('auth.signIn')

  return (
    <div className="login">
      <section className="login-card card" aria-labelledby="auth-title">
        <div className="logo" aria-hidden="true">&gt;_</div>
        <h1 id="auth-title">{title}</h1>
        {!authEnabled
          ? <p className="muted">{t('auth.disabled')}</p>
          : (
            <>
              {lead && <p className="muted">{lead}</p>}
              <form onSubmit={submit} aria-busy={busy}>
                {!recovery && (
                  <label>{t('auth.email')}
                    <input name="email" type="email" autoComplete="email" required autoFocus={finePointer()} autoCapitalize="off" spellCheck={false} />
                  </label>
                )}
                {mode !== 'forgot' || recovery
                  ? (
                    <label>{recovery ? t('auth.newPassword') : t('auth.password')}
                      <input name="password" type="password" required
                        autoComplete={recovery || mode === 'signUp' ? 'new-password' : 'current-password'}
                        minLength={recovery || mode === 'signUp' ? 8 : undefined}
                        autoFocus={recovery && finePointer()}
                        aria-describedby={recovery || mode === 'signUp' ? 'pw-rule' : undefined} />
                      {(recovery || mode === 'signUp') && <span id="pw-rule" className="muted small">{t('auth.passwordRule')}</span>}
                    </label>
                  )
                  : null}
                <button className="btn primary" disabled={busy}>{busy ? t('auth.busy') : submitLabel}</button>
                {err && <p className="form-err" role="alert">{err}</p>}
                {info && <p className="form-info" role="status">{info}</p>}
              </form>

              {!recovery && (
                <div className="auth-links">
                  {mode === 'signIn' && <button type="button" className="linkbtn" onClick={() => setMode('forgot')}>{t('auth.forgot')}</button>}
                  {mode === 'signIn' && <button type="button" className="linkbtn" onClick={() => setMode('signUp')}>{t('auth.toSignUp')}</button>}
                  {mode === 'signUp' && <button type="button" className="linkbtn" onClick={() => setMode('signIn')}>{t('auth.toSignIn')}</button>}
                  {mode === 'forgot' && <button type="button" className="linkbtn" onClick={() => setMode('signIn')}>{t('auth.back')}</button>}
                </div>
              )}

              {githubEnabled && !recovery && mode !== 'forgot' && (
                <>
                  <div className="auth-or" aria-hidden="true"><span>{t('auth.or')}</span></div>
                  <button type="button" className="btn" disabled={busy} onClick={() => void attempt(signInWithGithub)}>
                    <Icon name="github" size={16} />{t('auth.github')}
                  </button>
                </>
              )}
            </>
          )}
        {!recovery && <Link className="back auth-guest" to="/">{t('auth.guest')}</Link>}
      </section>
    </div>
  )
}
