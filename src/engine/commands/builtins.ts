import { Exit, Ret, Brk, Cont, Interrupt, type CmdFn, type Ctx, type Shell , type Job } from '../shell'
import { normalize } from '../vfs'
import { evalTest } from '../testcmd'
import { getopt } from './util'
import { MAN } from './man'

const SIGS = ['HUP', 'INT', 'QUIT', 'ILL', 'TRAP', 'ABRT', 'BUS', 'FPE', 'KILL', 'USR1', 'SEGV', 'USR2', 'PIPE', 'ALRM', 'TERM']

export function escapes(s: string, stop = false): { s: string; stop: boolean } {
  let out = ''
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '\\' || i + 1 >= s.length) { out += s[i]; continue }
    const c = s[++i]
    if (c === 'n') out += '\n'
    else if (c === 't') out += '\t'
    else if (c === 'r') out += '\r'
    else if (c === 'a') out += '\x07'
    else if (c === 'b') out += '\b'
    else if (c === 'e' || c === 'E') out += '\x1b'
    else if (c === 'f') out += '\f'
    else if (c === 'v') out += '\v'
    else if (c === '\\') out += '\\'
    else if (c === 'c') return { s: out, stop: true }
    else if (c === '0' || /[1-7]/.test(c)) {
      const m = /^[0-7]{1,3}/.exec(s.slice(c === '0' ? i + 1 : i))
      if (c === '0') { out += String.fromCharCode(m ? parseInt(m[0], 8) : 0); i += m ? m[0].length : 0 }
      else { out += String.fromCharCode(parseInt(m![0], 8)); i += m![0].length - 1 }
    } else if (c === 'x') {
      const m = /^[0-9a-fA-F]{1,2}/.exec(s.slice(i + 1))
      if (m) { out += String.fromCharCode(parseInt(m[0], 16)); i += m[0].length } else out += '\\x'
    } else if (c === 'u') {
      const m = /^[0-9a-fA-F]{1,4}/.exec(s.slice(i + 1))
      if (m) { out += String.fromCodePoint(parseInt(m[0], 16)); i += m[0].length } else out += '\\u'
    } else out += '\\' + c
  }
  return { s: out, stop }
}

export function formatPrintf(fmt: string, args: string[]): string {
  let out = ''
  let ai = 0
  const once = (): boolean => {
    let used = false
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i]
      if (c === '\\') {
        const m = /^\\(?:[0-7]{1,3}|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|.)/.exec(fmt.slice(i))!
        out += escapes(m[0]).s
        i += m[0].length - 1
        continue
      }
      if (c !== '%') { out += c; continue }
      const m = /^%([-+ 0#]*)(\*|\d+)?(?:\.(\d+))?([sdiuoxXfeEgGcbq%])/.exec(fmt.slice(i))
      if (!m) { out += c; continue }
      i += m[0].length - 1
      const [, flags, wRaw, prec, conv] = m
      if (conv === '%') { out += '%'; continue }
      let width = wRaw === '*' ? Number(args[ai++] ?? 0) : Number(wRaw ?? 0)
      let left = flags.includes('-')
      if (width < 0) { left = true; width = -width }
      const arg = args[ai++]
      used = true
      let s = ''
      switch (conv) {
        case 's': s = arg ?? ''; if (prec !== undefined) s = s.slice(0, Number(prec)); break
        case 'b': s = escapes(arg ?? '').s; break
        case 'q': s = `'${arg ?? ''}'`; break
        case 'c': s = (arg ?? '').charAt(0); break
        case 'd': case 'i': case 'u': {
          const n = Math.trunc(Number(arg ?? 0)) || 0
          s = String(Math.abs(n)); if (prec !== undefined) s = s.padStart(Number(prec), '0')
          s = (n < 0 ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '') + s
          break
        }
        case 'o': s = (Math.trunc(Number(arg ?? 0)) || 0).toString(8); break
        case 'x': s = (Math.trunc(Number(arg ?? 0)) || 0).toString(16); if (flags.includes('#')) s = '0x' + s; break
        case 'X': s = (Math.trunc(Number(arg ?? 0)) || 0).toString(16).toUpperCase(); break
        case 'f': { const n = Number(arg ?? 0) || 0; s = n.toFixed(prec === undefined ? 6 : Number(prec)); if (flags.includes('+') && n >= 0) s = '+' + s; break }
        case 'e': case 'E': { const n = Number(arg ?? 0) || 0; s = n.toExponential(prec === undefined ? 6 : Number(prec)).replace(/e([+-])(\d)$/, 'e$10$2'); if (conv === 'E') s = s.toUpperCase(); break }
        case 'g': case 'G': s = String(Number(arg ?? 0) || 0); break
      }
      if (s.length < width) {
        if (left) s = s.padEnd(width)
        else if (flags.includes('0') && 'diuoxXfeE'.includes(conv)) { const neg = /^[-+]/.test(s) ? s[0] : ''; s = neg + s.slice(neg.length).padStart(width - neg.length, '0') }
        else s = s.padStart(width)
      }
      out += s
    }
    return used
  }
  // a format without conversions is not repeated, otherwise it would loop forever
  while (once() && ai < args.length) { /* reuse the format for the remaining arguments */ }
  return out
}

const sortedVars = (sh: Shell) => Object.keys(sh.vars).sort()
const quoteVal = (v: string) => (/^[\w@%+=:,./-]*$/.test(v) ? v : `'${v.replace(/'/g, "'\\''")}'`)

export function jobLine(j: { id: number; state: string; text: string }, cur: number, prev: number, full = false) {
  const mark = j.id === cur ? '+' : j.id === prev ? '-' : ' '
  return `[${j.id}]${mark}  ${full ? '' : ''}${j.state.padEnd(24)}${j.text}`
}

function findJob(c: Ctx, spec: string | undefined) {
  const jobs = c.sh.rt.jobs.filter(j => j.state !== 'Done')
  if (!spec || spec === '%%' || spec === '%+') return jobs[jobs.length - 1]
  if (spec === '%-') return jobs[jobs.length - 2]
  const m = /^%?(\d+)$/.exec(spec)
  if (m) return jobs.find(j => j.id === Number(m[1]))
  return jobs.find(j => j.text.includes(spec.replace(/^%\??/, '')))
}

export const builtins: Record<string, CmdFn> = {
  ':': () => 0,
  true: () => 0,
  false: () => 1,
  echo: c => {
    let nl = true, esc = false
    const a = [...c.args]
    while (a.length && /^-[neE]+$/.test(a[0])) {
      const f = a.shift()!
      if (f.includes('n')) nl = false
      if (f.includes('e')) esc = true
      if (f.includes('E')) esc = false
    }
    let s = a.join(' ')
    let stop = false
    if (esc) { const r = escapes(s); s = r.s; stop = r.stop }
    c.out.write(s + (nl && !stop ? '\n' : ''))
    return 0
  },
  printf: c => {
    const o = getopt(c.args, '', 'v')
    if (!o.rest.length) { c.err.write('printf: usage: printf [-v var] format [arguments]\n'); return 2 }
    const out = formatPrintf(o.rest[0], o.rest.slice(1))
    if (o.o.v) c.sh.setVar(String(o.o.v), out); else c.out.write(out)
    return 0
  },
  pwd: c => { c.out.write(c.sh.cwd + '\n'); return 0 },
  cd: c => {
    const sh = c.sh
    let target = c.args.filter(a => a !== '-L' && a !== '-P')[0]
    let show = false
    if (target === undefined || target === '') target = sh.home
    else if (target === '-') { target = sh.vars.OLDPWD; if (!target) { c.err.write('bash: cd: OLDPWD not set\n'); return 1 } show = true }
    let abs = sh.abs(target)
    const cdpath = sh.vars.CDPATH
    if (cdpath && !/^(\/|\.\.?(\/|$))/.test(target) && !sh.fs.lookup(abs)) {
      for (const d of cdpath.split(':')) {
        const p = normalize(target, d || '.', sh.home)
        if (sh.fs.lookup(sh.abs(p))?.t === 'd') { abs = sh.abs(p); show = true; break }
      }
    }
    const n = sh.fs.lookup(abs)
    if (!n) { c.err.write(`bash: cd: ${target}: No such file or directory\n`); return 1 }
    if (n.t !== 'd') { c.err.write(`bash: cd: ${target}: Not a directory\n`); return 1 }
    if (!sh.fs.can(n, sh.user, 'x') || !sh.fs.canTraverse(abs, sh.user)) { c.err.write(`bash: cd: ${target}: Permission denied\n`); return 1 }
    sh.vars.OLDPWD = sh.cwd
    sh.cwd = abs
    sh.vars.PWD = abs
    if (show) c.out.write(abs + '\n')
    return 0
  },
  pushd: c => {
    const sh = c.sh
    const t = c.args[0]
    if (!t) {
      if (!sh.dirStack.length) { c.err.write('bash: pushd: no other directory\n'); return 1 }
      const top = sh.dirStack.shift()!
      sh.dirStack.unshift(sh.cwd)
      sh.cwd = top
    } else {
      const abs = sh.abs(t)
      if (sh.fs.lookup(abs)?.t !== 'd') { c.err.write(`bash: pushd: ${t}: No such file or directory\n`); return 1 }
      sh.dirStack.unshift(sh.cwd)
      sh.cwd = abs
    }
    sh.vars.PWD = sh.cwd
    return builtins.dirs(c)
  },
  popd: c => {
    const sh = c.sh
    if (!sh.dirStack.length) { c.err.write('bash: popd: directory stack empty\n'); return 1 }
    sh.cwd = sh.dirStack.shift()!
    sh.vars.PWD = sh.cwd
    return builtins.dirs(c)
  },
  dirs: c => {
    const sh = c.sh
    const short = (p: string) => (p === sh.home ? '~' : p.startsWith(sh.home + '/') ? '~' + p.slice(sh.home.length) : p)
    const all = [sh.cwd, ...sh.dirStack].map(short)
    if (c.args.includes('-v')) all.forEach((d, i) => c.out.write(` ${i}  ${d}\n`))
    else c.out.write(all.join(' ') + '\n')
    return 0
  },
  export: c => {
    const sh = c.sh
    const o = getopt(c.args, 'pnf')
    if (!o.rest.length) {
      for (const k of sortedVars(sh).filter(k => sh.exported.has(k))) c.out.write(`declare -x ${k}="${sh.vars[k]}"\n`)
      return 0
    }
    for (const a of o.rest) {
      const m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(a)
      if (!m) { c.err.write(`bash: export: \`${a}': not a valid identifier\n`); return 1 }
      if (o.o.n) { sh.exported.delete(m[1]); continue }
      if (m[2] !== undefined) sh.setVar(m[1], m[2])
      else if (!(m[1] in sh.vars)) sh.vars[m[1]] = ''
      sh.exported.add(m[1])
    }
    return 0
  },
  unset: c => {
    const sh = c.sh
    for (const a of c.args.filter(a => !a.startsWith('-'))) {
      const m = /^([A-Za-z_]\w*)\[(.+)\]$/.exec(a)
      if (m) {
        if (sh.assoc[m[1]]) delete sh.assoc[m[1]][m[2]]
        else if (sh.arrays[m[1]]) delete sh.arrays[m[1]][Number(m[2])]
        continue
      }
      if (c.args.includes('-f')) delete sh.funcs[a]
      else if (sh.readonly.has(a)) { c.err.write(`bash: unset: ${a}: cannot unset: readonly variable\n`); return 1 }
      else { delete sh.vars[a]; delete sh.arrays[a]; delete sh.assoc[a]; sh.exported.delete(a) }
    }
    return 0
  },
  set: c => {
    const sh = c.sh
    if (!c.args.length) {
      for (const k of sortedVars(sh)) c.out.write(`${k}=${quoteVal(sh.vars[k])}\n`)
      for (const [k, a] of Object.entries(sh.arrays)) c.out.write(`${k}=(${a.map((v, i) => `[${i}]="${v}"`).join(' ')})\n`)
      return 0
    }
    for (let i = 0; i < c.args.length; i++) {
      const a = c.args[i]
      if (a === '--') { sh.params = c.args.slice(i + 1); return 0 }
      if (a === '-o' || a === '+o') { i++; continue }
      const m = /^([-+])([a-zA-Z]+)$/.exec(a)
      if (!m) { sh.params = c.args.slice(i); return 0 }
      const on = m[1] === '-'
      for (const ch of m[2]) if (ch === 'e' || ch === 'u' || ch === 'x') sh.opts[ch] = on
    }
    return 0
  },
  shopt: () => 0,
  alias: c => {
    const sh = c.sh
    if (!c.args.length || (c.args.length === 1 && c.args[0] === '-p')) {
      for (const k of Object.keys(sh.aliases).sort()) c.out.write(`alias ${k}=${quoteAlias(sh.aliases[k])}\n`)
      return 0
    }
    let st = 0
    for (const a of c.args) {
      const i = a.indexOf('=')
      if (i < 0) { if (a in sh.aliases) c.out.write(`alias ${a}=${quoteAlias(sh.aliases[a])}\n`); else { c.err.write(`bash: alias: ${a}: not found\n`); st = 1 } }
      else sh.aliases[a.slice(0, i)] = a.slice(i + 1)
    }
    return st
  },
  unalias: c => {
    if (c.args.includes('-a')) { c.sh.aliases = {}; return 0 }
    let st = 0
    for (const a of c.args) { if (a in c.sh.aliases) delete c.sh.aliases[a]; else { c.err.write(`bash: unalias: ${a}: not found\n`); st = 1 } }
    return st
  },
  mapfile: async c => {
    const o = getopt(c.args, 't', 'dnsu')
    const name = o.rest[0] ?? 'MAPFILE'
    const text = c.stdin ? c.stdin.rest() : ''
    const parts = text === '' ? [] : text.replace(/\n$/, '').split('\n').map(l => (o.o.t ? l : l + '\n'))
    c.sh.arrays[name] = parts
    return 0
  },
  readarray: async c => builtins.mapfile(c),
  read: async c => {
    const sh = c.sh
    const o = getopt(c.args, 'rsa', 'pnNdtu')
    const names = o.rest.length ? o.rest : ['REPLY']
    const prompt = o.o.p ? String(o.o.p) : ''
    let line: string | null
    if (c.stdin) {
      if (o.o.d) { const t = c.stdin.text, i = t.indexOf(String(o.o.d), c.stdin.pos); if (i < 0) { line = c.stdin.rest() || null } else { line = t.slice(c.stdin.pos, i); c.stdin.pos = i + 1 } }
      else if (o.o.n) { const n = Number(o.o.n); line = c.stdin.text.slice(c.stdin.pos, c.stdin.pos + n); c.stdin.pos += n; if (!line) line = null }
      else line = c.stdin.line()
    } else {
      line = await sh.io.readLine(prompt, !!o.o.s, o.o.t !== undefined ? Number(o.o.t) * 1000 : undefined)
      if (line === null && o.o.t !== undefined) return 142
      if (o.o.n && line) line = line.slice(0, Number(o.o.n))
    }
    if (line === null) return 1
    if (!o.o.r) line = line.replace(/\\(.)/g, '$1')
    const ifs = sh.vars.IFS ?? ' \t\n'
    if (o.o.a) {
      sh.arrays[names[0]] = line.split(new RegExp(`[${ifs.replace(/[\]\\^-]/g, '\\$&')}]+`)).filter(Boolean)
      return 0
    }
    if (names.length === 1 && names[0] !== 'REPLY') { sh.setVar(names[0], line.replace(/^\s+|\s+$/g, '')); return 0 }
    if (names[0] === 'REPLY') { sh.setVar('REPLY', line); return 0 }
    const re = new RegExp(`[${ifs.replace(/[\]\\^-]/g, '\\$&')}]+`)
    let rest = line.replace(/^\s+/, '')
    names.forEach((n, i) => {
      if (i === names.length - 1) { sh.setVar(n, rest.replace(/\s+$/, '')); return }
      const m = re.exec(rest)
      if (!m) { sh.setVar(n, rest); rest = ''; return }
      sh.setVar(n, rest.slice(0, m.index)); rest = rest.slice(m.index + m[0].length)
    })
    return 0
  },
  source: async c => {
    if (!c.args[0]) { c.err.write('bash: source: filename argument required\n'); return 2 }
    const p = c.sh.abs(c.args[0].includes('/') ? c.args[0] : findInPath(c.sh, c.args[0]) ?? c.args[0])
    if (!c.sh.fs.lookup(p)) { c.err.write(`bash: ${c.args[0]}: No such file or directory\n`); return 1 }
    return c.sh.runScriptFile(p, c.args.slice(1), c.io, true, c.args[0])
  },
  exit: c => {
    const sh = c.sh
    const prev = sh.userStack.pop()
    if (prev) {
      sh.user = prev.user; sh.cwd = prev.cwd; sh.vars.HOME = prev.home; sh.vars.USER = prev.user
      if (prev.fs) { sh.fs = prev.fs; sh.vars.HOSTNAME = prev.host ?? 'linux'; c.out.write('logout\nConnection to server closed.\n'); return 0 }
      c.out.write('exit\n'); return 0
    }
    throw new Exit(c.args[0] !== undefined ? Number(c.args[0]) & 255 : sh.status)
  },
  logout: c => (c.sh.userStack.length ? builtins.exit(c) : (() => { throw new Exit(c.sh.status) })()),
  return: c => { throw new Ret(c.args[0] !== undefined ? Number(c.args[0]) & 255 : c.sh.status) },
  break: c => { throw new Brk(Number(c.args[0] ?? 1)) },
  continue: c => { throw new Cont(Number(c.args[0] ?? 1)) },
  shift: c => {
    const n = Number(c.args[0] ?? 1)
    if (n > c.sh.params.length) return 1
    c.sh.params = c.sh.params.slice(n)
    return 0
  },
  local: async c => {
    const sh = c.sh
    const frame = sh.frames[sh.frames.length - 1]
    if (!frame) { c.err.write('bash: local: can only be used in a function\n'); return 1 }
    for (const a of c.args.filter(a => !a.startsWith('-'))) {
      const m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(a)
      if (!m) continue
      if (sh.readonly.has(m[1])) { c.err.write(`bash: local: ${m[1]}: readonly variable\n`); return 1 }
      if (!frame.locals.has(m[1])) frame.locals.set(m[1], sh.vars[m[1]])
      if (m[2] !== undefined) sh.vars[m[1]] = m[2]; else delete sh.vars[m[1]]
    }
    return 0
  },
  declare: async c => {
    const sh = c.sh
    const o = getopt(c.args, 'aAirxpfgF')
    if (o.o.F || (o.o.f && !o.rest.length)) {
      for (const n of Object.keys(sh.funcs).sort()) c.out.write(o.o.F ? `declare -f ${n}\n` : funcDef(sh, n))
      return 0
    }
    if (o.o.f) {
      let st = 0
      for (const n of o.rest) { if (sh.funcs[n]) c.out.write(o.o.F ? n + '\n' : funcDef(sh, n)); else st = 1 }
      return st
    }
    if (o.o.p || (!o.rest.length && !o.o.a && !o.o.A)) {
      const names = o.rest.length ? o.rest : sortedVars(sh)
      for (const n of names) {
        if (sh.arrays[n]) c.out.write(`declare -a ${n}=(${Object.entries(sh.arrays[n]).map(([i, v]) => `[${i}]="${v}"`).join(' ')})\n`)
        else if (sh.assoc[n]) c.out.write(`declare -A ${n}=(${Object.entries(sh.assoc[n]).map(([k, v]) => `[${k}]="${v}"`).join(' ')} )\n`)
        else if (n in sh.vars) c.out.write(`declare ${sh.exported.has(n) ? '-x ' : '-- '}${n}="${sh.vars[n]}"\n`)
        else if (o.rest.length) { c.err.write(`bash: declare: ${n}: not found\n`); return 1 }
      }
      return 0
    }
    for (const a of o.rest) {
      const m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(a)
      if (!m) continue
      if (o.o.A) { sh.assoc[m[1]] ??= {}; continue }
      if (o.o.a) { sh.arrays[m[1]] ??= []; continue }
      if (sh.readonly.has(m[1]) && m[2] !== undefined) { c.err.write(`bash: ${m[1]}: readonly variable\n`); return 1 }
      if (o.o.i) sh.integer.add(m[1])
      if (o.o.x) sh.exported.add(m[1])
      if (m[2] !== undefined) {
        if (o.o.i) { try { sh.setVar(m[1], String(sh.arith(m[2]))) } catch { sh.setVar(m[1], '0') } } else sh.setVar(m[1], m[2])
      } else if (!(m[1] in sh.vars)) sh.vars[m[1]] = ''
      if (o.o.r) sh.readonly.add(m[1])
    }
    return 0
  },
  eval: async c => c.sh.evalText(c.args.join(' '), c.io, 'eval'),
  exec: async c => (c.args.length ? c.sh.invoke(c.args, c.io) : 0),
  history: c => {
    const sh = c.sh
    if (c.args[0] === '-c') { sh.hist.length = 0; return 0 }
    if (c.args[0] === '-d') { sh.hist.splice(Number(c.args[1]) - 1, 1); return 0 }
    const n = c.args[0] && /^\d+$/.test(c.args[0]) ? Number(c.args[0]) : sh.hist.length
    const start = Math.max(0, sh.hist.length - n)
    sh.hist.slice(start).forEach((l, i) => c.out.write(`${String(start + i + 1).padStart(5)}  ${l}\n`))
    return 0
  },
  type: c => {
    const sh = c.sh
    const o = getopt(c.args, 'tapP')
    let st = 0
    for (const n of o.rest) {
      const kind = typeOf(sh, n)
      if (o.o.t) { if (kind.kind) c.out.write(kind.kind + '\n'); else st = 1; continue }
      if (!kind.kind) { c.err.write(`bash: type: ${n}: not found\n`); st = 1; continue }
      if (kind.kind === 'alias') c.out.write(`${n} is aliased to \`${sh.aliases[n]}'\n`)
      else if (kind.kind === 'function') c.out.write(`${n} is a function\n` + funcDef(sh, n))
      else if (kind.kind === 'builtin') c.out.write(`${n} is a shell builtin\n`)
      else if (kind.kind === 'keyword') c.out.write(`${n} is a shell keyword\n`)
      else c.out.write(`${n} is ${kind.path}\n`)
    }
    return st
  },
  command: async c => {
    const o = getopt(c.args, 'vVp')
    if (o.o.v || o.o.V) {
      let st = 0
      for (const n of o.rest) {
        const k = typeOf(c.sh, n)
        if (!k.kind) st = 1
        else c.out.write(k.kind === 'file' ? k.path + '\n' : k.kind === 'alias' ? `alias ${n}='${c.sh.aliases[n]}'\n` : n + '\n')
      }
      return st
    }
    if (!o.rest.length) return 0
    const sh = c.sh
    const f = sh.funcs[o.rest[0]]
    delete sh.funcs[o.rest[0]]
    try { return await sh.invoke(o.rest, c.io) } finally { if (f) sh.funcs[o.rest[0]] = f }
  },
  builtin: async c => c.sh.invoke(c.args, c.io),
  test: c => evalTest(c.sh, c.args, false),
  '[': c => evalTest(c.sh, c.args, true),
  let: c => {
    let v = 0
    try { for (const a of c.args) v = c.sh.arith(a) } catch (e) { c.err.write(`bash: let: ${(e as Error).message}\n`); return 1 }
    return v !== 0 ? 0 : 1
  },
  umask: c => {
    const sh = c.sh
    if (!c.args.length || c.args[0] === '-S') {
      if (c.args[0] === '-S') {
        const p = (b: number) => ['r', 'w', 'x'].filter((_, i) => !(b & (4 >> i))).join('')
        c.out.write(`u=${p((~sh.umask >> 6) & 7 ^ 7)},g=${p((~sh.umask >> 3) & 7 ^ 7)},o=${p(~sh.umask & 7 ^ 7)}\n`)
      } else c.out.write(sh.umask.toString(8).padStart(4, '0') + '\n')
      return 0
    }
    if (!/^[0-7]{1,4}$/.test(c.args[0])) { c.err.write(`bash: umask: ${c.args[0]}: octal number out of range\n`); return 1 }
    sh.umask = parseInt(c.args[0], 8)
    return 0
  },
  trap: c => {
    const sh = c.sh
    const NUM: Record<string, string> = { 0: 'EXIT', 1: 'HUP', 2: 'INT', 3: 'QUIT', 9: 'KILL', 15: 'TERM', 10: 'USR1', 12: 'USR2' }
    const KNOWN = ['EXIT', 'HUP', 'INT', 'QUIT', 'KILL', 'TERM', 'USR1', 'USR2', 'ERR', 'DEBUG', 'RETURN']
    const norm = (s: string) => { const u = s.toUpperCase().replace(/^SIG/, ''); return NUM[u] ?? u }
    const a = c.args
    if (!a.length || a[0] === '-p') {
      for (const [k, v] of Object.entries(sh.traps)) c.out.write(`trap -- '${v.replace(/'/g, "'\\''")}' ${['EXIT', 'ERR', 'DEBUG', 'RETURN'].includes(k) ? k : 'SIG' + k}\n`)
      return 0
    }
    if (a[0] === '-l') { c.out.write(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t10) SIGUSR1\n12) SIGUSR2\t15) SIGTERM\n'); return 0 }
    const [action, ...sigs] = a[0] === '--' ? a.slice(1) : a
    for (const s of sigs) {
      const n = norm(s)
      if (!KNOWN.includes(n)) { c.err.write(`bash: trap: ${s}: invalid signal specification\n`); return 1 }
      if (action === '-') delete sh.traps[n]; else sh.traps[n] = action
    }
    return 0
  },
  readonly: c => {
    const sh = c.sh
    const args = c.args.filter(a => a !== '-p')
    if (!args.length) { for (const n of [...sh.readonly].sort()) c.out.write(`declare -r ${n}="${sh.vars[n] ?? ''}"\n`); return 0 }
    for (const a of args) {
      const m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(a)
      if (!m) { c.err.write(`bash: readonly: \`${a}': not a valid identifier\n`); return 1 }
      if (m[2] !== undefined) {
        if (sh.readonly.has(m[1])) { c.err.write(`bash: ${m[1]}: readonly variable\n`); return 1 }
        sh.vars[m[1]] = m[2]
      }
      sh.readonly.add(m[1])
    }
    return 0
  },
  getopts: c => {
    const sh = c.sh
    const [specRaw, name, ...rest] = c.args
    if (!specRaw || !name) { c.err.write('getopts: usage: getopts optstring name [arg ...]\n'); return 2 }
    const args = rest.length ? rest : sh.params
    const silent = specRaw.startsWith(':')
    const spec = silent ? specRaw.slice(1) : specRaw
    let ind = Number(sh.vars.OPTIND ?? 1) || 1
    if (ind !== sh.optLastInd) sh.optpos = 1
    let pos = sh.optpos
    const save = () => { sh.vars.OPTIND = String(ind); sh.optpos = pos; sh.optLastInd = ind }
    const a = args[ind - 1]
    if (a === undefined || !a.startsWith('-') || a === '-') { sh.vars[name] = '?'; save(); return 1 }
    if (a === '--') { ind++; pos = 1; sh.vars[name] = '?'; save(); return 1 }
    const ch = a[pos]
    const step = () => { pos++; if (pos >= a.length) { ind++; pos = 1 } }
    const i = spec.indexOf(ch)
    if (i < 0 || ch === ':') {
      if (silent) { sh.vars[name] = '?'; sh.vars.OPTARG = ch } else { c.err.write(`${sh.scriptName}: illegal option -- ${ch}\n`); sh.vars[name] = '?'; delete sh.vars.OPTARG }
      step(); save(); return 0
    }
    if (spec[i + 1] === ':') {
      if (pos + 1 < a.length) { sh.vars.OPTARG = a.slice(pos + 1); ind++; pos = 1 }
      else if (args[ind] !== undefined) { sh.vars.OPTARG = args[ind]; ind += 2; pos = 1 }
      else {
        ind++; pos = 1
        if (silent) { sh.vars[name] = ':'; sh.vars.OPTARG = ch } else { c.err.write(`${sh.scriptName}: option requires an argument -- ${ch}\n`); sh.vars[name] = '?'; delete sh.vars.OPTARG }
        save(); return 0
      }
    } else { delete sh.vars.OPTARG; step() }
    sh.vars[name] = ch
    save()
    return 0
  },
  hash: () => 0,
  wait: async c => {
    const sh = c.sh
    // wait for the job: sleep takes its remaining time; other short ones are already done
    const finish = async (j: Job): Promise<number> => {
      if (j.state === 'Running' && j.until !== undefined) {
        const left = j.until - Date.now()
        if (left > 0) await sh.sleep(left)
        j.code = 0
      }
      if (j.state === 'Running' && j.until === undefined) return 0
      sh.rt.jobs.splice(sh.rt.jobs.indexOf(j), 1)
      sh.rt.procs.delete(j.pid)
      return j.code ?? 0
    }
    if (!c.args.length) { for (const j of [...sh.rt.jobs]) await finish(j); return 0 }
    let code = 0
    for (const a of c.args) {
      const j = a.startsWith('%') ? findJob(c, a) : sh.rt.jobs.find(x => String(x.pid) === a)
      if (!j) {
        if (a.startsWith('%')) { c.err.write(`bash: wait: ${a}: no such job\n`); code = 127 }
        else if (/^\d+$/.test(a)) { c.err.write(`bash: wait: pid ${a} is not a child of this shell\n`); code = 127 }
        else { c.err.write(`bash: wait: \`${a}': not a pid or valid job spec\n`); code = 2 }
        continue
      }
      code = await finish(j)
    }
    return code
  },
  enable: () => 0,
  disown: c => { const j = findJob(c, c.args[0]); if (j) c.sh.rt.jobs.splice(c.sh.rt.jobs.indexOf(j), 1); return 0 },
  clear: c => { c.sh.io.clear(); return 0 },
  reset: c => { c.sh.io.clear(); return 0 },
  sleep: async c => {
    const t = c.args[0]
    if (!t) { c.err.write("sleep: missing operand\nTry 'sleep --help' for more information.\n"); return 1 }
    const m = /^(\d+(?:\.\d+)?)([smhd]?)$/.exec(t)
    if (!m) { c.err.write(`sleep: invalid time interval '${t}'\nTry 'sleep --help' for more information.\n`); return 1 }
    const mult = { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2] as '' | 's' | 'm' | 'h' | 'd']
    await c.sh.sleep(Number(m[1]) * mult * 1000)
    return 0
  },
  jobs: c => {
    const sh = c.sh
    const live = sh.rt.jobs.filter(j => j.state !== 'Done' || true)
    const act = sh.rt.jobs.filter(j => j.state === 'Running' || j.state === 'Stopped')
    const cur = act[act.length - 1]?.id ?? 0
    const prev = act[act.length - 2]?.id ?? 0
    for (const j of live) {
      if (c.args.includes('-l')) c.out.write(`[${j.id}]${j.id === cur ? '+' : j.id === prev ? '-' : ' '}  ${j.pid} ${j.state.padEnd(24)}${j.text}\n`)
      else if (c.args.includes('-p')) c.out.write(j.pid + '\n')
      else c.out.write(jobLine(j, cur, prev) + '\n')
    }
    sh.rt.jobs = sh.rt.jobs.filter(j => j.state === 'Running' || j.state === 'Stopped')
    return 0
  },
  fg: async c => {
    const j = findJob(c, c.args[0])
    if (!j) { c.err.write('bash: fg: current: no such job\n'); return 1 }
    c.out.write(j.text.replace(/ &$/, '') + '\n')
    j.state = 'Running'
    try {
      const m = /^sleep\s+(\d+(?:\.\d+)?)/.exec(j.text)
      if (m) await c.sh.sleep(Math.max(0, Number(m[1]) * 1000 - (Date.now() - j.start)))
      else await c.sh.sleep(3600_000)
      c.sh.rt.jobs.splice(c.sh.rt.jobs.indexOf(j), 1)
      c.sh.rt.procs.delete(j.pid)
    } catch (e) {
      if (e instanceof Interrupt) {
        if (e.kind === 'stop') { j.state = 'Stopped'; c.out.write(`\n[${j.id}]+  Stopped                 ${j.text.replace(/ &$/, '')}\n`) }
        else { c.sh.rt.jobs.splice(c.sh.rt.jobs.indexOf(j), 1); c.sh.rt.procs.delete(j.pid) }
        c.sh.rt.abort = ''
        return e.kind === 'stop' ? 148 : 130
      }
      throw e
    }
    return 0
  },
  bg: c => {
    const j = findJob(c, c.args[0])
    if (!j) { c.err.write('bash: bg: current: no such job\n'); return 1 }
    j.state = 'Running'
    if (!j.text.endsWith('&')) j.text += ' &'
    c.out.write(`[${j.id}]+ ${j.text}\n`)
    return 0
  },
  kill: async c => {
    const sh = c.sh
    const o = [...c.args]
    if (o[0] === '-l' || o[0] === '-L') {
      // kill -l 15 → TERM, kill -l TERM → 15
      if (o[1] !== undefined) {
        const s = o[1].replace(/^SIG/, '')
        const n = Number(s)
        if (n > 0 && SIGS[n - 1]) { c.out.write(SIGS[n - 1] + '\n'); return 0 }
        const k = SIGS.indexOf(s)
        if (k >= 0) { c.out.write(k + 1 + '\n'); return 0 }
        c.err.write(`bash: kill: ${o[1]}: invalid signal specification\n`); return 1
      }
      c.out.write(SIGS.map((s, i) => `${i + 1}) SIG${s}`).join('\t') + '\n'); return 0
    }
    let sig = 'TERM'
    if (o[0] === '-s' || o[0] === '-n') { sig = o[1]; o.splice(0, 2) } else if (/^-[A-Za-z0-9]+$/.test(o[0] ?? '')) { sig = o[0].slice(1); o.shift() }
    sig = sig.replace(/^SIG/, '')
    if (/^\d+$/.test(sig)) sig = ({ 1: 'HUP', 2: 'INT', 3: 'QUIT', 9: 'KILL', 15: 'TERM', 18: 'CONT', 19: 'STOP', 20: 'TSTP' } as Record<number, string>)[Number(sig)] ?? sig
    if (!o.length) { c.err.write('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n'); return 2 }
    if (o.length === 1 && o[0] === '4242') {
      const t = sh.traps[sig]
      if (t !== undefined && sig !== 'KILL') { if (t) await sh.evalText(t, c.io, 'trap'); return 0 }
      if (sh.scriptName !== 'bash' && ['TERM', 'INT', 'HUP', 'KILL', 'QUIT'].includes(sig)) throw new Exit(128 + ({ HUP: 1, INT: 2, QUIT: 3, KILL: 9, TERM: 15 } as Record<string, number>)[sig])
      return 0
    }
    let st = 0
    for (const t of o) {
      let j = t.startsWith('%') ? findJob(c, t) : sh.rt.jobs.find(x => String(x.pid) === t && x.state !== 'Done')
      if (!j) {
        if (/^\d+$/.test(t) && sh.rt.procs.has(Number(t))) { sh.rt.procs.delete(Number(t)); continue }
        if (t === '4242' || t === '1') { c.err.write(`bash: kill: (${t}) - Operation not permitted\n`); st = 1; continue }
        c.err.write(t.startsWith('%') ? `bash: kill: ${t}: no such job\n` : `bash: kill: (${t}) - No such process\n`); st = 1; continue
      }
      if (sig === 'STOP' || sig === 'TSTP') { j.state = 'Stopped'; c.out.write(`\n[${j.id}]+  Stopped                 ${j.text}\n`) }
      else if (sig === 'CONT') j.state = 'Running'
      else {
        sh.rt.jobs.splice(sh.rt.jobs.indexOf(j), 1)
        sh.rt.procs.delete(j.pid)
        sh.notices.push(`[${j.id}]+  ${sig === 'KILL' ? 'Killed' : 'Terminated'}              ${j.text}`)
      }
      j = undefined
    }
    return st
  },
  help: c => {
    if (c.args[0]) {
      const m = MAN[c.args[0]]
      if (!m && !(c.args[0] in builtins)) { c.err.write(`bash: help: no help topics match \`${c.args[0]}'.\n`); return 1 }
      c.out.write(m ? `${c.args[0]}: ${m.syn}\n    ${m.desc}\n` : `${c.args[0]}: shell builtin command.\n`)
      return 0
    }
    c.out.write('Bash builtin commands:\n' + Object.keys(builtins).filter(k => k !== '[').sort().join('  ') + '\n')
    return 0
  },
}

function quoteAlias(v: string) { return `'${v.replace(/'/g, "'\\''")}'` }

export function findInPath(sh: Shell, name: string): string | undefined {
  for (const d of (sh.vars.PATH ?? '').split(':')) {
    const p = normalize(name, d || '.')
    if (sh.fs.lookup(p)?.t === 'f') return p
  }
}

/** Function definition as printed by declare -f and type. */
export function funcDef(sh: Shell, n: string): string {
  const src = sh.funcText[n] ?? ''
  const open = src.indexOf('{')
  const close = src.lastIndexOf('}')
  let lines: string[]
  if (open < 0 || close < open) lines = ['...']
  else {
    const inner = src.slice(open + 1, close)
    if (inner.includes('\n')) {
      const ls = inner.split('\n').map(l => l.replace(/\s+$/, '')).filter((l, i, a) => l.trim() || (i > 0 && i < a.length - 1))
      const ind = Math.min(...ls.filter(l => l.trim()).map(l => /^\s*/.exec(l)![0].length))
      lines = ls.map(l => l.slice(Number.isFinite(ind) ? ind : 0).replace(/;\s*$/, ''))
    } else {
      lines = []
      let cur = '', q = ''
      for (const ch of inner) {
        if (q) { if (ch === q) q = ''; cur += ch; continue }
        if (ch === '"' || ch === "'") { q = ch; cur += ch; continue }
        if (ch === ';') { if (cur.trim()) lines.push(cur.trim()); cur = ''; continue }
        cur += ch
      }
      if (cur.trim()) lines.push(cur.trim())
    }
  }
  return `${n} () \n{ \n${lines.map(l => '    ' + l).join('\n')}\n}\n`
}

const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'case', 'esac', 'for', 'select', 'while', 'until', 'do', 'done', 'in', 'function', 'time', '{', '}', '!', '[[', ']]', 'coproc'])

export function typeOf(sh: Shell, n: string): { kind: '' | 'alias' | 'keyword' | 'function' | 'builtin' | 'file'; path?: string } {
  if (KEYWORDS.has(n)) return { kind: 'keyword' }
  if (n in sh.aliases) return { kind: 'alias' }
  if (n in sh.funcs) return { kind: 'function' }
  if (n in builtins && !['sleep', 'clear', 'reset', 'kill', 'true', 'false', 'test', 'echo', 'printf', 'pwd'].includes(n)) return { kind: 'builtin' }
  if (['echo', 'printf', 'pwd', 'kill', 'true', 'false', 'test'].includes(n)) return { kind: 'builtin' }
  const p = findInPath(sh, n)
  if (p) return { kind: 'file', path: p }
  return { kind: '' }
}
