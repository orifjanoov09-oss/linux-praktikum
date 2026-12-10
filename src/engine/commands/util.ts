import type { Ctx } from '../shell'
import { FsError } from '../vfs'

export interface Opts { o: Record<string, string | true>; m: Record<string, string[]>; rest: string[]; bad?: string }

/** Parse short and long options. withArg lists the option letters that take a value. */
export function getopt(args: string[], short: string, withArg = '', long: Record<string, string> = {}, numeric = '', stop = false): Opts {
  const r: Opts = { o: {}, m: {}, rest: [] }
  const put = (k: string, v: string | true) => {
    r.o[k] = v
    if (v !== true) (r.m[k] ??= []).push(v)
  }
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--') { r.rest.push(...args.slice(i + 1)); break }
    if (a.startsWith('--') && a.length > 2) {
      const [k, v] = a.slice(2).split(/=(.*)/s)
      const key = long[k] ?? Object.keys(long).filter(x => x.startsWith(k)).map(x => long[x])[0]
      if (!key) { r.bad = '--' + k; continue }
      if (withArg.includes(key)) put(key, v ?? args[++i] ?? '')
      else put(key, v ?? true)
      continue
    }
    if (/^-\d+$/.test(a) && numeric) { put(numeric, a.slice(1)); continue }
    if (a.length > 1 && a[0] === '-') {
      for (let j = 1; j < a.length; j++) {
        const ch = a[j]
        if (withArg.includes(ch)) { put(ch, a.slice(j + 1) || args[++i] || ''); break }
        if (short.includes(ch)) put(ch, true)
        else r.bad = '-' + ch
      }
      continue
    }
    r.rest.push(a)
    if (stop) { r.rest.push(...args.slice(i + 1)); break }
  }
  return r
}

export function usageErr(c: Ctx, bad: string): number {
  c.err.write(`${c.name}: invalid option -- '${bad.replace(/^-+/, '')}'\nTry '${c.name} --help' for more information.\n`)
  return 2
}

/** All input: files or stdin (in the terminal, lines up to Ctrl-D). File errors go to stderr. */
export async function inputs(c: Ctx, files: string[]): Promise<{ name: string; text: string }[]> {
  if (!files.length || (files.length === 1 && files[0] === '-')) {
    if (c.stdin) return [{ name: '-', text: c.stdin.rest() }]
    let t = ''
    for (;;) { const l = await c.sh.io.readLine(''); if (l === null) break; t += l + '\n' }
    return [{ name: '-', text: t }]
  }
  const out: { name: string; text: string }[] = []
  for (const f of files) {
    try { out.push({ name: f, text: c.sh.fs.read(c.sh.abs(f), c.sh.user) }) } catch (e) {
      if (e instanceof FsError) { c.err.write(`${c.name}: ${f}: ${e.msg}\n`); c.sh.status = 1; failed.add(c) } else throw e
    }
  }
  return out
}
const failed = new WeakSet<Ctx>()
export const failedInput = (c: Ctx) => failed.has(c)

export const lines = (t: string): string[] => { const l = t.split('\n'); if (l[l.length - 1] === '') l.pop(); return l }
export const pad = (s: string | number, n: number, right = false) => (right ? String(s).padEnd(n) : String(s).padStart(n))

export function fsErr(c: Ctx, e: unknown, what = ''): number {
  if (e instanceof FsError) { c.err.write(`${c.name}: ${what || e.path}: ${e.msg}\n`); return 1 }
  throw e
}
