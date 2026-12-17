import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { allTasks, allTopics, readyChapters, scenarioId } from '../content'
import { questIds } from '../content/quests'
import { enroll, grade, mergeRev, today } from './review'
import type { Session } from '@supabase/auth-js'
import { auth, clearProgress, HttpError, mergeProgress, redirectUrl } from './supabase'
import { bumpWeak, emptyProgress, mergeDays, mergeProgressData, save, switchOwner, type Box, type Progress, type Store } from './progressBox'

const THEME_KEY = 'lp.theme'

const safe = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } },
}

export type { Progress }
/** With storage blocked even reading the `localStorage` global throws, so it is only touched inside calls. */
const storage: Store = {
  getItem: k => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
  removeItem: k => localStorage.removeItem(k),
}
/** Supabase refuses a "new" password equal to the current one; for the user the goal is reached anyway. */
const samePassword = (e: unknown) => (e as { code?: string })?.code === 'same_password'

export type SyncState = 'local' | 'syncing' | 'ok' | 'offline'
export type Theme = 'dark' | 'light'
export interface Account { id: string; email: string }

/** Supabase error codes the UI explains; everything else is reported as a generic failure. */
export type AuthFailure = 'invalid_credentials' | 'email_not_confirmed' | 'user_already_exists' | 'weak_password' | 'bad_code' | 'resend_wait' | 'rate_limit' | 'network' | 'unknown'
export class AuthProblem extends Error {
  /** For resend_wait: seconds until the server sends another e-mail to this address. */
  constructor(public reason: AuthFailure, public wait = 0) { super(reason) }
}
function toProblem(e: unknown): AuthProblem {
  const code = (e as { code?: string })?.code ?? ''
  const status = (e as { status?: number })?.status
  if (code === 'invalid_credentials') return new AuthProblem('invalid_credentials')
  if (code === 'email_not_confirmed') return new AuthProblem('email_not_confirmed')
  if (code === 'user_already_exists' || code === 'email_exists') return new AuthProblem('user_already_exists')
  if (code === 'weak_password') return new AuthProblem('weak_password')
  if (code === 'otp_expired' || code === 'otp_disabled') return new AuthProblem('bad_code')
  if (code === 'over_email_send_rate_limit') {
    const secs = Number(/(\d+)\s*second/.exec((e as { message?: string })?.message ?? '')?.[1] ?? 0)
    return new AuthProblem('resend_wait', secs)
  }
  if (code.startsWith('over_') || status === 429) return new AuthProblem('rate_limit')
  if (e instanceof TypeError || status === 0) return new AuthProblem('network')
  return new AuthProblem('unknown')
}

interface Ctx {
  /** Signed-in account, or null for a guest whose progress lives only in this browser. */
  user: Account | null
  /** False until the stored session has been read: avoids flashing the guest state on load. */
  authReady: boolean
  /** The user came back from a password-reset e-mail and must choose a new password. */
  recovery: boolean
  signIn(email: string, password: string): Promise<void>
  /** Resolves to true when the account still has to be confirmed by e-mail. */
  signUp(email: string, password: string): Promise<boolean>
  /** Finishes sign-up with the code from the confirmation e-mail. */
  confirmSignUp(email: string, code: string): Promise<void>
  resendSignUp(email: string): Promise<void>
  signInWithGithub(): Promise<void>
  /** E-mails a one-time code for a password reset. */
  sendReset(email: string): Promise<void>
  /** Checks the code from the e-mail (any device, no link to open); then the page asks for the new password. */
  verifyResetCode(email: string, code: string): Promise<void>
  updatePassword(password: string): Promise<void>
  signOut(): Promise<void>
  progress: Progress
  markSolved(id: string): boolean
  markExam(id: string): void
  /** Outcome of a review: remembered or not. */
  gradeReview(topicId: string, ok: boolean): void
  /** Erases the progress here and, for an account, on the server. */
  resetProgress(): Promise<void>
  /** A command failed in a task, or the task that used it was solved. */
  noteCommand(cmd: string, taskId: string, ok: boolean): void
  /** Today's daily task is done: the day counts towards the streak. */
  markDay(): void
  sync: SyncState
  theme: Theme
  setTheme(t: Theme): void
}
const StoreCtx = createContext<Ctx>(null as never)
export const useStore = () => useContext(StoreCtx)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!auth)
  const [recovery, setRecovery] = useState(false)
  // owner and progress change together, so one account's data can never be saved under another's key
  const [box, setBox] = useState<Box>(() => switchOwner(storage, null))
  const progress = box.progress
  const setProgress = useCallback((fn: (p: Progress) => Progress) => setBox(b => ({ ...b, progress: fn(b.progress) })), [])
  const [sync, setSync] = useState<SyncState>('local')
  const [theme, setThemeState] = useState<Theme>(() => (safe.get(THEME_KEY) as Theme) || (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))
  const timer = useRef<number>(0)
  const latest = useRef(progress)
  latest.current = progress
  const owner = useRef(box.owner)
  owner.current = box.owner

  useEffect(() => { document.documentElement.dataset.theme = theme; safe.set(THEME_KEY, theme) }, [theme])
  useEffect(() => { save(storage, box) }, [box])

  useEffect(() => {
    if (!auth) return
    const { data } = auth.onAuthStateChange((event, s) => {
      const id = s?.user.id ?? null
      if (id !== owner.current) {
        window.clearTimeout(timer.current)
        const next = switchOwner(storage, id)
        owner.current = id
        latest.current = next.progress
        setBox(next)
      }
      setSession(s)
      setAuthReady(true)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (!s) setSync('local')
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const push = useCallback(async () => {
    if (!auth) return
    const { data } = await auth.getSession()
    const id = data.session?.user.id
    if (!data.session || id !== owner.current) return
    setSync('syncing')
    try {
      const server = await mergeProgress(data.session, latest.current)
      if (id !== owner.current) return // the account changed while we waited
      setProgress(p => mergeProgressData(p, server))
      setSync('ok')
    } catch (e) {
      setSync('offline')
      if (e instanceof HttpError && e.status === 401) await auth.signOut()
    }
  }, [])

  // on sign-in and on start: merge the account's progress with this browser's
  const userId = session?.user.id
  useEffect(() => { if (userId) void push() }, [userId, push])

  const schedule = useCallback(() => {
    if (!userId) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void push(), 600)
  }, [userId, push])

  useEffect(() => {
    const rev = enroll(progress.rev, allTopics(), new Set(progress.solved))
    if (rev === progress.rev) return
    setProgress(p => ({ ...p, rev: mergeRev(p.rev, rev) }))
    latest.current = { ...latest.current, rev: mergeRev(latest.current.rev, rev) }
    schedule()
  }, [progress.solved, progress.rev]) // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<Ctx>(() => ({
    user: session ? { id: session.user.id, email: session.user.email ?? '' } : null,
    authReady,
    recovery,
    async signIn(email, password) {
      const { error } = await auth!.signInWithPassword({ email, password }).catch((e: unknown) => ({ error: e }))
      if (error) throw toProblem(error)
    },
    async signUp(email, password) {
      const { data, error } = await auth!.signUp({ email, password, options: { emailRedirectTo: redirectUrl() } }).catch((e: unknown) => ({ data: null, error: e }))
      if (error) throw toProblem(error)
      return !data?.session
    },
    async confirmSignUp(email, code) {
      const { error } = await auth!.verifyOtp({ email, token: code, type: 'signup' }).catch((e: unknown) => ({ error: e }))
      if (error) throw toProblem(error)
    },
    async resendSignUp(email) {
      const { error } = await auth!.resend({ type: 'signup', email }).catch((e: unknown) => ({ error: e }))
      if (error) throw toProblem(error)
    },
    async signInWithGithub() {
      const { error } = await auth!.signInWithOAuth({ provider: 'github', options: { redirectTo: redirectUrl() } }).catch((e: unknown) => ({ error: e }))
      if (error) throw toProblem(error)
    },
    async sendReset(email) {
      const { error } = await auth!.resetPasswordForEmail(email, { redirectTo: redirectUrl() }).catch((e: unknown) => ({ error: e }))
      if (error) throw toProblem(error)
    },
    async verifyResetCode(email, code) {
      const { error } = await auth!.verifyOtp({ email, token: code, type: 'recovery' }).catch((e: unknown) => ({ error: e }))
      if (error) throw toProblem(error)
      // the code signed the user in for this one purpose: the page now shows the new-password form
      setRecovery(true)
    },
    async updatePassword(password) {
      const { error } = await auth!.updateUser({ password }).catch((e: unknown) => ({ error: e }))
      if (error && !samePassword(error)) throw toProblem(error)
      setRecovery(false)
    },
    async signOut() { await auth?.signOut() },
    progress,
    markSolved(id) {
      if (latest.current.solved.includes(id)) return false
      setProgress(p => ({ ...p, solved: [...p.solved, id] }))
      latest.current = { ...latest.current, solved: [...latest.current.solved, id] }
      schedule()
      return true
    },
    markExam(id) {
      if (latest.current.exams.includes(id)) return
      setProgress(p => ({ ...p, exams: [...p.exams, id] }))
      latest.current = { ...latest.current, exams: [...latest.current.exams, id] }
      schedule()
    },
    gradeReview(topicId, ok) {
      const rev = grade(latest.current.rev, topicId, ok)
      setProgress(p => ({ ...p, rev }))
      latest.current = { ...latest.current, rev }
      schedule()
    },
    async resetProgress() {
      window.clearTimeout(timer.current)
      // the server merges, never removes, so the row has to be emptied explicitly
      const current = (await auth?.getSession())?.data.session
      if (current) {
        try { await clearProgress(current) } catch { setSync('offline'); return }
      }
      latest.current = emptyProgress()
      setProgress(emptyProgress)
    },
    noteCommand(cmd, taskId, ok) {
      const weak = bumpWeak(latest.current.weak, cmd, taskId, ok)
      if (weak === latest.current.weak) return
      latest.current = { ...latest.current, weak }
      setProgress(p => ({ ...p, weak }))
      schedule()
    },
    markDay() {
      const day = today()
      if (latest.current.days.includes(day)) return
      const days = mergeDays(latest.current.days, [day])
      latest.current = { ...latest.current, days }
      setProgress(p => ({ ...p, days: mergeDays(p.days, [day]) }))
      schedule()
    },
    sync,
    theme,
    setTheme: setThemeState,
  }), [session, authReady, recovery, progress, sync, theme, schedule])

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

/** XP per stage: reading a ready answer is worth less than doing it yourself. */
export const XP: Record<string, number> = { predict: 5, choose: 5, repeat: 10, fix: 15, do: 20 }
export const SCENARIO_XP = 50
export function useStats() {
  const { progress } = useStore()
  return useMemo(() => {
    const known = allTasks()
    const scen = [...readyChapters().filter(c => c.scenario).map(scenarioId), ...questIds]
    // progress may hold ids of tasks no longer in the course: skip them
    const ids = new Set([...known.map(t => t.id), ...scen])
    const solved = new Set(progress.solved.filter(id => ids.has(id)))
    let xp = 0
    for (const t of known) if (solved.has(t.id)) xp += XP[t.stage]
    for (const id of scen) if (solved.has(id)) xp += SCENARIO_XP
    return { xp, level: Math.floor(xp / 120) + 1, intoLevel: xp % 120, solved }
  }, [progress])
}
