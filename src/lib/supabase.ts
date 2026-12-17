import { AuthClient, type Session } from '@supabase/auth-js'
import type { Rev } from './review'
import type { Progress, WeakMap } from './progressBox'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Without these variables the app runs in guest mode: progress stays in the browser. */
export const authEnabled = Boolean(URL && KEY)
export const githubEnabled = authEnabled && import.meta.env.VITE_AUTH_GITHUB === '1'

export const auth: InstanceType<typeof AuthClient> | null = authEnabled
  ? new AuthClient({
      url: `${URL}/auth/v1`,
      // apikey only: auth-js adds its own "Authorization: Bearer <user token>" to account calls such as
      // a password change, and a second lower-case authorization header would be merged into it (401)
      headers: { apikey: KEY! },
      storageKey: 'lp.auth',
      flowType: 'pkce',
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    })
  : null

export type RemoteProgress = Progress

export class HttpError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

/** Merges local progress into the account on the server and returns the combined result. */
export async function mergeProgress(session: Session, p: RemoteProgress): Promise<RemoteProgress> {
  const res = await fetch(`${URL}/rest/v1/rpc/merge_progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: KEY!, authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ p_solved: p.solved, p_exams: p.exams, p_rev: p.rev, p_weak: p.weak, p_days: p.days }),
  })
  if (!res.ok) throw new HttpError(await res.text().catch(() => res.statusText), res.status)
  const row = (await res.json()) as Partial<RemoteProgress>
  return { solved: row.solved ?? [], exams: row.exams ?? [], rev: (row.rev ?? {}) as Rev, weak: (row.weak ?? {}) as WeakMap, days: row.days ?? [] }
}

/** Empties the account's row (row level security limits the update to the signed-in user). */
export async function clearProgress(session: Session) {
  const res = await fetch(`${URL}/rest/v1/progress?user_id=eq.${session.user.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', apikey: KEY!, authorization: `Bearer ${session.access_token}`, prefer: 'return=representation' },
    body: JSON.stringify({ solved: [], exams: [], rev: {}, weak: {}, days: [] }),
  })
  // a PATCH that matches no row still answers 2xx: only the returned row proves the reset happened
  if (!res.ok || !((await res.json()) as unknown[]).length) throw new HttpError(res.statusText, res.status)
}

/** Sends a "mistake in this task" report; only signed-in users can, at most 20 a day. */
export async function reportTask(session: Session, task: string, lang: string, commands: string, comment: string) {
  const res = await fetch(`${URL}/rest/v1/rpc/report_task`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: KEY!, authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ p_task: task, p_lang: lang, p_commands: commands.slice(-1000), p_comment: comment.slice(0, 1000) }),
  })
  if (!res.ok) throw new HttpError(res.statusText, res.status)
}

/** Where auth e-mails and OAuth send the user back: the app root, honouring the Pages sub-path. */
export const redirectUrl = () => new window.URL(import.meta.env.BASE_URL, window.location.origin).href
