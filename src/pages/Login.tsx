import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthProblem, useStore } from '../lib/store'
import { authEnabled, githubEnabled } from '../lib/supabase'
import { addSend, loadPending, savePending, validFor, validUntil, waitBeforeResend, type CodeKind, type PendingCode } from '../lib/pendingCode'
import { finePointer, Icon, useToast } from '../ui/bits'
import { useT } from '../i18n'

type Mode = 'signIn' | 'signUp' | 'forgot' | 'code' | 'confirm'

const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

/**
 * Account page: sign in, sign up and reset the password. Both e-mails carry a code that works on any device
 * for 15 minutes; a code already sent is offered again instead of sending a new one (which would cancel it).
 */
export default function Login() {
  const t = useT()
  const nav = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const { user, recovery, signIn, signUp, confirmSignUp, resendSignUp, signInWithGithub, sendReset, verifyResetCode, updatePassword } = useStore()
  const [mode, setModeState] = useState<Mode>(params.get('mode') === 'signup' ? 'signUp' : 'signIn')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  /** Address the code was sent to: for a reset or for confirming a new account ('' = ask for it). */
  const [codeEmail, setCodeEmail] = useState('')
  const [pending, setPendingState] = useState<PendingCode | null>(() => loadPending())
  const [now, setNow] = useState(Date.now())
  /** New password and its repetition: saving is allowed only when both are equal. */
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const mismatch = pw2.length > 0 && pw2 !== pw

  const setMode = (m: Mode) => { setModeState(m); setErr(''); setInfo('') }
  const setPending = (p: PendingCode | null) => { setPendingState(p); savePending(p) }
  const remember = (email: string, kind: CodeKind) => setPending(addSend(pending, email, kind))
  /** The code step for this address: reuses a code that still works, otherwise sends one. */
  const toCode = (email: string, kind: CodeKind, sent: boolean) => {
    setCodeEmail(email); setModeState(kind === 'reset' ? 'code' : 'confirm')
    const p = validFor(pending, email, kind)
    setInfo(sent ? t(kind === 'reset' ? 'auth.resetSent' : 'auth.confirmSent') : p ? t('auth.codeStillValid', { time: clock(Math.max(...p.sent)) }) : '')
  }
  const kindOf = (m: Mode): CodeKind => (m === 'confirm' ? 'signup' : 'reset')

  // a ticking clock only while a resend countdown can be on screen
  const codeStep = (mode === 'code' || mode === 'confirm') && !recovery
  useEffect(() => {
    if (!codeStep) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [codeStep])

  /** Runs an auth call with busy state and a translated error message. */
  const attempt = async (fn: () => Promise<void>, email = '') => {
    setBusy(true); setErr(''); setInfo('')
    try { await fn() } catch (e) {
      const reason = e instanceof AuthProblem ? e.reason : 'unknown'
      // an account that was never confirmed: offer the code step right away
      if (reason === 'email_not_confirmed' && email) { setCodeEmail(email); setModeState('confirm') }
      // the server refuses a new e-mail this soon: the last code still works, so ask for it
      if (reason === 'resend_wait' && email) { setCodeEmail(email); setModeState(mode === 'signUp' || mode === 'confirm' ? 'confirm' : 'code') }
      const wait = e instanceof AuthProblem && e.wait ? mmss(e.wait * 1000) : ''
      setErr(t(`auth.err.${reason}`, { time: wait || '7:31' }))
    } finally { setBusy(false) }
  }
  const digits = (f: FormData) => String(f.get('code') ?? '').replace(/\D/g, '')

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') ?? '').trim()
    const password = String(f.get('password') ?? '')
    if (recovery) return attempt(async () => {
      if (pw !== pw2) return
      await updatePassword(pw)
      toast(t('auth.passwordSaved'))
      nav('/')
    })
    if (mode === 'forgot') return attempt(async () => {
      // a code sent less than 15 minutes ago still works: ask for it instead of cancelling it with a new one
      if (validFor(pending, email, 'reset')) return toCode(email, 'reset', false)
      await sendReset(email)
      remember(email, 'reset')
      toCode(email, 'reset', true)
    }, email)
    const target = codeEmail || email
    if (mode === 'code') return attempt(async () => {
      await verifyResetCode(target, digits(f))
      setPending(null); setPw(''); setPw2('')
    })
    if (mode === 'confirm') return attempt(async () => {
      await confirmSignUp(target, digits(f))
      setPending(null)
      toast(t('auth.created'))
      nav('/')
    })
    if (mode === 'signUp') return attempt(async () => {
      if (await signUp(email, password)) { remember(email, 'signup'); toCode(email, 'signup', true); return }
      toast(t('auth.created'))
      nav('/')
    }, email)
    return attempt(async () => { await signIn(email, password); toast(t('auth.welcome')); nav('/') }, email)
  }

  // a signed-in visitor has nothing to do here, unless they are setting a new password
  if (user && !recovery && !busy) return <Navigate to="/profile" replace />

  const code = codeStep
  const confirm = mode === 'confirm' && !recovery
  const live = code && codeEmail ? validFor(pending, codeEmail, kindOf(mode), now) : null
  const resendIn = live ? waitBeforeResend(live, now) : 0
  const title = recovery ? t('auth.newPasswordTitle') : confirm ? t('auth.confirmTitle') : code ? t('auth.codeTitle') : mode === 'signUp' ? t('auth.signUp') : mode === 'forgot' ? t('auth.resetTitle') : t('auth.title')
  const lead = recovery ? '' : code ? (live ? t('auth.codeLeadUntil', { email: codeEmail, time: clock(validUntil(live)) }) : codeEmail ? t('auth.codeLead', { email: codeEmail }) : t('auth.codeLeadAsk')) : mode === 'forgot' ? t('auth.resetLead') : t('auth.lead')
  const submitLabel = confirm || code ? t('auth.confirm') : recovery ? t('auth.savePassword') : mode === 'signUp' ? t('auth.signUp') : mode === 'forgot' ? t('auth.sendReset') : t('auth.signIn')
  const newPassword = recovery || mode === 'signUp'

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
                {!recovery && (!code || !codeEmail) && (
                  <label>{t('auth.email')}
                    <input name="email" type="email" autoComplete="email" required autoFocus={finePointer()} autoCapitalize="off" spellCheck={false} />
                  </label>
                )}
                {code && (
                  <label>{t('auth.code')}
                    <input name="code" className="otp" required inputMode="numeric" autoComplete="one-time-code"
                      pattern="[0-9]{6,10}" maxLength={10} autoFocus={finePointer() && Boolean(codeEmail)} spellCheck={false} />
                  </label>
                )}
                {recovery && (
                  <>
                    <label>{t('auth.newPassword')}
                      <input name="password" type="password" required autoComplete="new-password" minLength={8}
                        value={pw} onChange={e => setPw(e.target.value)} autoFocus={finePointer()} aria-describedby="pw-rule" />
                      <span id="pw-rule" className="muted small">{t('auth.passwordRule')}</span>
                    </label>
                    <label>{t('auth.repeatPassword')}
                      <input name="password2" type="password" required autoComplete="new-password" minLength={8}
                        className={mismatch ? 'invalid' : undefined} aria-invalid={mismatch}
                        aria-describedby={mismatch ? 'pw-mismatch' : undefined}
                        value={pw2} onChange={e => setPw2(e.target.value)} />
                      {mismatch && <span id="pw-mismatch" className="form-err small">{t('auth.passwordMismatch')}</span>}
                    </label>
                  </>
                )}
                {!recovery && !code && mode !== 'forgot'
                  ? (
                    <label>{t('auth.password')}
                      <input name="password" type="password" required
                        autoComplete={newPassword ? 'new-password' : 'current-password'}
                        minLength={newPassword ? 8 : undefined}
                        aria-describedby={newPassword ? 'pw-rule' : undefined} />
                      {newPassword && <span id="pw-rule" className="muted small">{t('auth.passwordRule')}</span>}
                    </label>
                  )
                  : null}
                <button className="btn primary" disabled={busy || (recovery && (pw.length < 8 || pw !== pw2))}>{busy ? t('auth.busy') : submitLabel}</button>
                {err && <p className="form-err" role="alert">{err}</p>}
                {info && <p className="form-info" role="status">{info}</p>}
              </form>

              {!recovery && (
                <div className="auth-links">
                  {mode === 'signIn' && <button type="button" className="linkbtn" onClick={() => {
                    setMode('forgot')
                    const p = pending?.kind === 'reset' ? validFor(pending, pending.email, 'reset') : null
                    if (p) toCode(p.email, 'reset', false)
                  }}>{t('auth.forgot')}</button>}
                  {mode === 'signIn' && <button type="button" className="linkbtn" onClick={() => setMode('signUp')}>{t('auth.toSignUp')}</button>}
                  {mode === 'signUp' && <button type="button" className="linkbtn" onClick={() => setMode('signIn')}>{t('auth.toSignIn')}</button>}
                  {mode === 'forgot' && <button type="button" className="linkbtn" onClick={() => setMode('signIn')}>{t('auth.back')}</button>}
                  {mode === 'forgot' && <button type="button" className="linkbtn"
                    onClick={() => { setMode('code'); setCodeEmail(pending?.kind === 'reset' ? pending.email : '') }}>{t('auth.haveCode')}</button>}
                  {code && codeEmail && (resendIn > 0
                    ? <span className="muted small" role="timer">{t('auth.resendIn', { time: mmss(resendIn) })}</span>
                    : <button type="button" className="linkbtn" disabled={busy}
                      onClick={() => void attempt(async () => {
                        if (confirm) await resendSignUp(codeEmail); else await sendReset(codeEmail)
                        remember(codeEmail, kindOf(mode))
                        setInfo(t('auth.codeResent'))
                      }, codeEmail)}>{t('auth.resend')}</button>)}
                  {code && <button type="button" className="linkbtn" onClick={() => { setMode(confirm ? 'signUp' : 'forgot'); setCodeEmail('') }}>{codeEmail ? t('auth.otherEmail') : t('auth.back')}</button>}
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
