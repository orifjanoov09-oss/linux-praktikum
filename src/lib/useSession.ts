import { useEffect, useRef, useState } from 'react'
import { Session } from './session'
import type { TerminalIO } from '../engine/shell'
import type { FsSpec } from '../engine/vfs'

/** Bridge between the shell and the terminal component: the terminal plugs in its implementation when it mounts. */
export class IoBridge implements TerminalIO {
  impl: TerminalIO | null = null
  readLine(p: string, silent?: boolean, t?: number) { return this.impl ? this.impl.readLine(p, silent, t) : Promise.resolve(null) }
  clear() { this.impl?.clear() }
  edit(path: string, content: string, mode: 'vi' | 'nano' | 'less') { return this.impl ? this.impl.edit(path, content, mode) : Promise.resolve(null) }
}

export interface SessionHandle { session: Session | null; bridge: IoBridge; version: number; reset(): void }

/** A session that is recreated when key changes (e.g. when another task is chosen). */
export function useSession(key: string, spec: FsSpec | undefined, opts: { cwd?: string; user?: 'learner' | 'root'; pkgs?: string[] } = {}): SessionHandle {
  const bridge = useRef(new IoBridge()).current
  const [session, setSession] = useState<Session | null>(null)
  const [version, setVersion] = useState(0)
  const specRef = useRef({ spec, opts })
  specRef.current = { spec, opts }

  useEffect(() => {
    let alive = true
    setSession(null)
    new Session(specRef.current.spec, specRef.current.opts, bridge).start().then(s => { if (alive) setSession(s) })
    return () => { alive = false }
  }, [key, version, bridge])

  return { session, bridge, version, reset: () => setVersion(v => v + 1) }
}
