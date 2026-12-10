import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthProblem, useStore } from '../lib/store'
import { authEnabled, githubEnabled } from '../lib/supabase'
import { finePointer, Icon, useToast } from '../ui/bits'
import { useT } from '../i18n'

type Mode = 'signIn' | 'signUp' | 'forgot' | 'code' | 'confirm'

/** Account page: sign in, sign up and reset the password; both e-mails carry a code that works on any device. */
export default function Login() {
  const t = useT()
  const nav = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const { user, recovery, signIn, signUp, confirmSignUp, resendSignUp, signInWithGithub, sendReset, resetWithCode, updatePassword } = useStore()
  const [mode, setModeState] = useState<Mode>(params.get('mode') === 'signup' ? 'signUp' : 'signIn')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  /** Address the last code was sent to: for a reset or for confirming a new account. */
  const [codeEmail, setCodeEmail] = useState('')

  const setMode = (m: Mode) => { setModeState(m); setErr(''); setInfo('') }

  /** Runs an auth call with busy state and a translated error message. */
  const attempt = async (fn: () => Promise<void>, email = '') => {
    setBusy(true); setErr(''); setInfo('')
    try { await fn() } catch (e) {
      const reason = e instanceof AuthProblem ? e.reason : 'unknown'
      // an account that was never confirmed: offer the code step right away
      if (reason === 'email_not_confirmed' && email) { setCodeEmail(email); setModeState('confirm') }
      setErr(t(`auth.err.${reason}`))
    } finally { setBusy(false) }
  }
  const digits = (f: FormData) => String(f.get('code') ?? '').replace(/\D/g, '')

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
    if (mode === 'forgot') return attempt(async () => {
      await sendReset(email)
      setCodeEmail(email); setModeState('code'); setInfo(t('auth.resetSent'))
    })
    if (mode === 'code') return attempt(async () => {
      await resetWithCode(codeEmail, digits(f), password)
      toast(t('auth.passwordSaved'))
      nav('/')
    })
    if (mode === 'confirm') return attempt(async () => {
      await confirmSignUp(codeEmail, digits(f))
      toast(t('auth.created'))
      nav('/')
    })
    if (mode === 'signUp') return attempt(async () => {
      if (await signUp(email, password)) { setCodeEmail(email); setModeState('confirm'); setInfo(t('auth.confirmSent')); return }
      toast(t('auth.created'))
      nav('/')
    })
    return attempt(async () => { await signIn(email, password); toast(t('auth.welcome')); nav('/') }, email)
  }

  // a signed-in visitor has nothing to do here, unless they are setting a new password
  if (user && !recovery && !busy) return <Navigate to="/profile" replace />

  const code = (mode === 'code' || mode === 'confirm') && !recovery
  const confirm = mode === 'confirm' && !recovery
  const title = recovery ? t('auth.newPasswordTitle') : confirm ? t('auth.confirmTitle') : code ? t('auth.codeTitle') : mode === 'signUp' ? t('auth.signUp') : mode === 'forgot' ? t('auth.resetTitle') : t('auth.title')
  const lead = recovery ? '' : code ? t('auth.codeLead', { email: codeEmail }) : mode === 'forgot' ? t('auth.resetLead') : t('auth.lead')
  const submitLabel = confirm ? t('auth.confirm') : recovery || code ? t('auth.savePassword') : mode === 'signUp' ? t('auth.signUp') : mode === 'forgot' ? t('auth.sendReset') : t('auth.signIn')
  const newPassword = recovery || mode === 'code' || mode === 'signUp'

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
                {code && (
                  <label>{t('auth.code')}
                    <input name="code" className="otp" required inputMode="numeric" autoComplete="one-time-code"
                      pattern="[0-9]{6,10}" maxLength={10} autoFocus={finePointer()} spellCheck={false} />
                  </label>
                )}
                {!recovery && !code && (
                  <label>{t('auth.email')}
                    <input name="email" type="email" autoComplete="email" required autoFocus={finePointer()} autoCapitalize="off" spellCheck={false} />
                  </label>
                )}
                {(mode !== 'forgot' && !confirm) || recovery
                  ? (
                    <label>{recovery || code ? t('auth.newPassword') : t('auth.password')}
                      <input name="password" type="password" required
                        autoComplete={newPassword ? 'new-password' : 'current-password'}
                        minLength={newPassword ? 8 : undefined}
                        autoFocus={recovery && finePointer()}
                        aria-describedby={newPassword ? 'pw-rule' : undefined} />
                      {newPassword && <span id="pw-rule" className="muted small">{t('auth.passwordRule')}</span>}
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
                  {code && <button type="button" className="linkbtn" disabled={busy}
                    onClick={() => void attempt(async () => {
                      if (confirm) await resendSignUp(codeEmail); else await sendReset(codeEmail)
                      setInfo(t('auth.codeResent'))
                    })}>{t('auth.resend')}</button>}
                  {code && <button type="button" className="linkbtn" onClick={() => setMode(confirm ? 'signUp' : 'forgot')}>{t('auth.otherEmail')}</button>}
                </div>
              )}

              {githubEnabled && !recovery && (mode === 'signIn' || mode === 'signUp') && (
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
