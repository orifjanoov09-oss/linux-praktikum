import { createShell } from '../engine/base'
import type { Shell, TerminalIO } from '../engine/shell'
import type { RunResult } from '../engine/shell'
import type { FsSpec } from '../engine/vfs'
import type { Check } from '../content/types'
import { localFs, type RemoteState } from '../engine/commands/net'
import type { Key, Vars } from '../i18n'

export interface CheckLabel { key: Key; vars?: Vars; parts?: CheckLabel[] }
export interface CheckResult { ok: boolean; label: CheckLabel }

const strip = (s: string) => s.replace(/\x1b\[[0-9;]*[mK]/g, '')

/** `/etc//hostname` is the same path as `/etc/hostname`, and tools print it back as typed. */
const printed = (re: string, out: string) => { const r = new RegExp(re, 'm'); return r.test(out) || r.test(out.replace(/\/{2,}/g, '/')) }

/** Terminal session: a shell plus the log of commands and their output used to check tasks. */
export class Session {
  sh!: Shell
  cmds: string[] = []
  outs: string[] = []
  /** The same commands with file arguments written from home, for `cmd` checks. */
  private paths: string[] = []
  constructor(public spec: FsSpec = {}, public opts: { cwd?: string; user?: 'learner' | 'root'; pkgs?: string[] } = {}, public io?: TerminalIO) {}

  async start(): Promise<this> {
    this.sh = await createShell(this.spec, this.io)
    if (this.opts.user === 'root') { this.sh.user = 'root'; this.sh.vars.USER = 'root'; this.sh.vars.HOME = '/root' }
    for (const p of this.opts.pkgs ?? []) this.sh.rt.pkgs.add(p)
    if (this.opts.cwd) this.sh.cwd = this.sh.abs(this.opts.cwd)
    this.sh.vars.PWD = this.sh.cwd
    this.sh.vars.OLDPWD = ''
    this.cmds = []
    this.outs = []
    this.paths = []
    return this
  }

  async run(line: string, live?: { write(s: string, e: boolean): void }): Promise<RunResult> {
    const from = this.sh.cwd
    const r = await this.sh.run(line, live)
    this.paths.push(...line.split('\n').flatMap(l => this.fromHome(l, from)))
    this.cmds.push(...line.split('\n'))
    this.outs.push(strip(r.chunks.map(c => c.s).join('')))
    return r
  }

  /**
   * After `cd Pictures`, `file dog.png` and `file *` must count like `file Pictures/dog.png`.
   * Only the from-home spelling is added, and only away from home: tasks that teach a full path stay strict.
   */
  private fromHome(line: string, from: string): string[] {
    const sh = this.sh
    const home = sh.home + '/'
    if (!from.startsWith(home)) return []
    return [line.replace(/[^\s;|&<>()'"$=]+/g, (word, at: number) => {
      // the command name, options and full paths stay as typed
      if (/^[-/~]/.test(word) || /(^|[;|&(])\s*$/.test(line.slice(0, at))) return word
      if (/[*?[]/.test(word)) return from.slice(home.length) + '/' + word
      const abs = sh.abs(from + '/' + word)
      return abs.startsWith(home) && sh.fs.lookup(abs, false) ? abs.slice(home.length) : word
    })]
  }

  evaluate(checks: Check[]): CheckResult[] {
    return checks.map(c => ({ ok: this.one(c), label: describe(c) }))
  }
  passed(checks: Check[]): boolean { return checks.every(c => this.one(c)) }

  private one(c: Check): boolean {
    const sh = this.sh
    if ('remote' in c) {
      const r = (sh.rt as { remote?: RemoteState }).remote
      const n = r?.fs.lookup(c.remote)
      if (c.exists === false) return !n
      return !!n && (c.has === undefined || (n.c ?? '').includes(c.has))
    }
    if ('file' in c) {
      const fs = localFs(sh)
      // on a remote host, relative paths in checks are resolved against the local home directory
      const abs = fs === sh.fs ? sh.abs(c.file) : c.file.startsWith('/') ? c.file : '/home/learner/' + c.file.replace(/^~\//, '')
      const n = fs.lookup(abs, c.is === 'link' ? false : true)
      if (c.exists === false) return !fs.lookup(abs, false)
      if (!n) return false
      if (c.is && ({ dir: 'd', file: 'f', link: 'l' }[c.is] !== n.t)) return false
      if (c.link !== undefined && !(n.t === 'l' && n.to === c.link)) return false
      if (c.owner !== undefined && n.o !== c.owner) return false
      if (c.mode !== undefined && (n.m & 0o7777) !== parseInt(c.mode, 8)) return false
      if (c.empty !== undefined && ((n.c ?? '') === '') !== c.empty) return false
      const text = n.c ?? ''
      if (c.eq !== undefined && text !== c.eq) return false
      if (c.has !== undefined && !text.includes(c.has)) return false
      if (c.re !== undefined && !new RegExp(c.re, 'm').test(text)) return false
      if (c.lines !== undefined && text.split('\n').filter((l, i, a) => l !== '' || i < a.length - 1).length !== c.lines) return false
      return true
    }
    if ('cwd' in c) return sh.cwd === sh.abs(c.cwd)
    if ('out' in c) return this.outs.some(o => printed(c.out, o))
    if ('last' in c) return printed(c.last, this.outs[this.outs.length - 1] ?? '')
    if ('cmd' in c) return [...this.cmds, ...this.paths].some(x => new RegExp(c.cmd).test(x))
    if ('hist' in c) return sh.hist.some(x => new RegExp(c.hist).test(x))
    if ('var' in c) return (sh.getVar(c.var) ?? '') === c.eq
    if ('alias' in c) return c.alias in sh.aliases && (c.has === undefined || sh.aliases[c.alias].includes(c.has))
    if ('user' in c) return sh.user === c.user
    if ('pkg' in c) return sh.rt.pkgs.has(c.pkg)
    if ('jobs' in c) return sh.rt.jobs.filter(j => j.state !== 'Done').length === c.jobs
    return false
  }
}

/**
 * What to tick off: a condition that already held at the start ("you are still at home") is shown
 * as done only once the learner has achieved something, so no task looks started by itself.
 */
export const shown = (res: CheckResult[], atStart: boolean[]): CheckResult[] =>
  res.some((r, i) => r.ok && !atStart[i]) ? res : res.map(r => ({ ...r, ok: false }))

/** A check's description as a dictionary key; file checks combine several parts into one line. */
export function describe(c: Check): CheckLabel {
  if ('file' in c) {
    if (c.exists === false) return { key: 'check.removed', vars: { file: c.file } }
    const parts: CheckLabel[] = []
    if (c.is) parts.push({ key: c.is === 'dir' ? 'check.dir' : c.is === 'link' ? 'check.link' : 'check.file' })
    if (c.link !== undefined) parts.push({ key: 'check.pointsTo', vars: { to: c.link } })
    if (c.mode !== undefined) parts.push({ key: 'check.mode', vars: { mode: c.mode } })
    if (c.owner !== undefined) parts.push({ key: 'check.owner', vars: { owner: c.owner } })
    if (c.eq !== undefined || c.has !== undefined || c.re !== undefined) parts.push({ key: 'check.content' })
    if (c.empty) parts.push({ key: 'check.empty' })
    if (c.lines !== undefined) parts.push({ key: 'check.lines', vars: { n: c.lines } })
    return { key: 'check.fileIs', vars: { file: c.file }, parts: parts.length ? parts : [{ key: 'check.exists' }] }
  }
  if ('cwd' in c) return { key: 'check.cwd', vars: { cwd: c.cwd } }
  if ('out' in c) return { key: 'check.out' }
  if ('last' in c) return { key: 'check.last' }
  if ('cmd' in c || 'hist' in c) return { key: 'check.cmd' }
  if ('var' in c) return { key: 'check.var', vars: { name: c.var, value: c.eq } }
  if ('alias' in c) return { key: 'check.alias', vars: { name: c.alias } }
  if ('user' in c) return { key: 'check.user', vars: { user: c.user } }
  if ('pkg' in c) return { key: 'check.pkg', vars: { pkg: c.pkg } }
  if ('jobs' in c) return { key: 'check.jobs', vars: { n: c.jobs } }
  if ('remote' in c) return { key: c.exists === false ? 'check.remoteGone' : c.has ? 'check.remoteHas' : 'check.remote', vars: { path: c.remote } }
  return { key: 'check.exists' }
}

/** Renders a check label with the current translator. */
export function checkText(t: (key: Key, vars?: Vars) => string, l: CheckLabel): string {
  return l.parts ? t(l.key, { ...l.vars, what: l.parts.map(p => checkText(t, p)).join(', ') }) : t(l.key, l.vars)
}
