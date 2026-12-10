import { AuthClient, type Session } from '@supabase/auth-js'
import type { Rev } from './review'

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

export interface RemoteProgress { solved: string[]; exams: string[]; rev: Rev }

export class HttpError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

/** Merges local progress into the account on the server and returns the combined result. */
export async function mergeProgress(session: Session, p: RemoteProgress): Promise<RemoteProgress> {
  const res = await fetch(`${URL}/rest/v1/rpc/merge_progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: KEY!, authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ p_solved: p.solved, p_exams: p.exams, p_rev: p.rev }),
  })
  if (!res.ok) throw new HttpError(await res.text().catch(() => res.statusText), res.status)
  const row = (await res.json()) as Partial<RemoteProgress>
  return { solved: row.solved ?? [], exams: row.exams ?? [], rev: (row.rev ?? {}) as Rev }
}

/** Where auth e-mails and OAuth send the user back: the app root, honouring the Pages sub-path. */
export const redirectUrl = () => new window.URL(import.meta.env.BASE_URL, window.location.origin).href
