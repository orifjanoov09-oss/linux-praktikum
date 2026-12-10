import type { CmdFn } from '../shell'
import { Exit } from '../shell'
import { parse } from '../syntax'
import { builtins } from './builtins'
import { filesCommands } from './files'
import { textCommands } from './text'
import { sysCommands, OPTIONAL, PACKAGES } from './sys'
import { helpText } from './man'
import { diskCommands } from './disk'
import { netCommands } from './net'
import { patch } from './patch'
import { printCommands } from './print'
import { getopt } from './util'

/** Commands whose --help is not replaced by the man table text. */
const NO_HELP = new Set(['echo', 'printf', 'test', '[', 'true', 'false', 'kill', 'cd', 'read', 'let', 'sleep', 'tee'])

const bash: CmdFn = async c => {
  const o = getopt(c.args, 'nxevlisu', 'c', { version: 'V' })
  if (c.args.includes('--version')) { c.out.write('GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)\n'); return 0 }
  const sh = c.sh.fork()
  if (o.o.x) sh.opts.x = true
  if (o.o.e) sh.opts.e = true
  if (o.o.u) sh.opts.u = true
  if (o.o.c !== undefined) {
    const [name, ...args] = o.rest
    if (name) sh.scriptName = name
    sh.params = args
    try { return await sh.evalText(String(o.o.c), c.io, 'bash') } catch (e) { if (e instanceof Exit) return e.code; throw e } finally { await sh.runExitTrap(c.io) }
  }
  if (!o.rest.length) {
    if (c.stdin) return sh.evalText(c.stdin.rest(), c.io, 'bash')
    c.err.write('bash: nested shell is not available in the practice terminal\n')
    return 1
  }
  const f = o.rest[0]
  const p = sh.abs(f)
  if (!sh.fs.lookup(p)) { c.err.write(`${c.name}: ${f}: No such file or directory\n`); return 127 }
  if (o.o.n) {
    const text = sh.fs.read(p, sh.user)
    try { parse(text, {}) } catch { return sh.evalText(text, c.io, f) } // on an error evalText just prints it
    return 0
  }
  sh.scriptName = f
  sh.params = o.rest.slice(1)
  try { return await sh.runScriptFile(p, o.rest.slice(1), c.io, true, f) } finally { await sh.runExitTrap(c.io) }
}

const raw: Record<string, CmdFn> = { ...builtins, ...filesCommands, ...textCommands, ...sysCommands, ...diskCommands, ...netCommands, ...printCommands, patch, bash, sh: bash, dash: bash }

function wrap(name: string, fn: CmdFn): CmdFn {
  return async c => {
    if (!NO_HELP.has(name) && c.args.includes('--help')) { // including ls from the alias: ls --color=auto --help
      const h = helpText(name)
      if (h) { c.out.write(h); return 0 }
    }
    const pkg = OPTIONAL[name]
    if (pkg && !c.sh.rt.pkgs.has(pkg)) {
      c.err.write(`Command '${name}' not found, but can be installed with:\nsudo apt install ${PACKAGES[pkg] ? pkg : name}\n`)
      return 127
    }
    return fn(c)
  }
}

export const COMMANDS: Record<string, CmdFn> = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, wrap(k, v)]))
export const REAL_BUILTINS = new Set(['cd', 'pwd', 'echo', 'printf', 'export', 'unset', 'set', 'shopt', 'alias', 'unalias', 'read', 'mapfile', 'readarray', 'source', 'exit', 'logout', 'return', 'break', 'continue', 'shift', 'local', 'declare', 'eval', 'exec', 'history', 'pushd', 'popd', 'dirs', 'type', 'command', 'builtin', 'true', 'false', 'test', '[', 'let', 'umask', 'trap', 'hash', 'wait', 'enable', 'disown', 'jobs', 'fg', 'bg', 'kill', 'help', ':'])
