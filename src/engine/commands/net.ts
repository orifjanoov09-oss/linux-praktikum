// Training remote server for ssh/scp: a separate filesystem, login by password or key.
import type { CmdFn, Ctx, Shell } from '../shell'
import { FsError, dirname, basename, type VFS, type Node } from '../vfs'
import { getopt } from './util'

export const REMOTE_HOSTS: Record<string, string> = { server: '192.168.1.50', 'server.lan': '192.168.1.50', '192.168.1.50': '192.168.1.50' }
const REMOTE_USERS = new Set(['learner', 'admin'])

export interface RemoteState { fs: VFS }

/** The server filesystem is created on first use. */
export async function remote(sh: Shell): Promise<RemoteState> {
  const rt = sh.rt as typeof sh.rt & { remote?: RemoteState }
  if (!rt.remote) {
    const { newFs } = await import('../base') // dynamic import: base imports the commands
    rt.remote = {
      fs: newFs({
        '/home/learner/notes.txt': 'notes on the server\n',
        '/home/learner/backup/': { dir: true },
        '/home/admin/': { dir: true, o: 'admin' },
        '/var/log/syslog': 'Dec  9 10:00:01 server CRON[812]: (root) CMD (backup.sh)\nDec  9 10:05:12 server sshd[901]: Accepted password for learner\nDec  9 10:07:44 server kernel: eth0: link up\n',
        '/etc/hostname': 'server\n',
      }),
    }
  }
  return rt.remote
}

/** The local filesystem, even when the shell is currently "on the server". */
export const localFs = (sh: Shell): VFS => sh.userStack.find(u => u.fs)?.fs ?? sh.fs
const onServer = (sh: Shell) => sh.userStack.some(u => u.fs)

function parseTarget(t: string, def: string): { user: string; host: string } {
  const at = t.lastIndexOf('@')
  return at < 0 ? { user: def, host: t } : { user: t.slice(0, at), host: t.slice(at + 1) }
}

/** Check the host, known_hosts and authentication. Returns false if login failed. */
async function connect(c: Ctx, user: string, host: string, port: number): Promise<boolean> {
  const sh = c.sh
  if (onServer(sh)) { c.err.write('ssh: practice terminal: you are already on the server — run exit first\n'); return false }
  const KNOWN = ['example.com', 'google.com', 'github.com', 'ubuntu.com', 'debian.org', 'kernel.org', 'linux.org', 'wikipedia.org', 'localhost', '127.0.0.1', '8.8.8.8', '1.1.1.1']
  if (!(host in REMOTE_HOSTS)) {
    if (KNOWN.includes(host)) c.err.write(`ssh: connect to host ${host} port ${port}: Connection refused\n`)
    else c.err.write(`ssh: Could not resolve hostname ${host}: Name or service not known\n`)
    return false
  }
  if (port !== 22) { c.err.write(`ssh: connect to host ${host} port ${port}: Connection refused\n`); return false }
  const fs = sh.fs
  const home = sh.home
  const kh = home + '/.ssh/known_hosts'
  const known = fs.lookup(kh)?.c ?? ''
  if (!known.split('\n').some(l => l.startsWith(host + ' '))) {
    try {
      fs.mkdirp(home + '/.ssh', sh.user)
      fs.write(kh, `${host} ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHk3c2VydmVyLWtleQ\n`, sh.user, true)
    } catch { /* no permission: just do not remember it */ }
    c.err.write(`Warning: Permanently added '${host}' (ED25519) to the list of known hosts.\n`)
  }
  const r = await remote(sh)
  const ak = r.fs.lookup(`/home/${user}/.ssh/authorized_keys`)?.c ?? ''
  const mine = ['id_ed25519.pub', 'id_rsa.pub'].map(f => fs.lookup(`${home}/.ssh/${f}`)?.c?.trim()).filter(Boolean) as string[]
  if (REMOTE_USERS.has(user) && mine.some(k => ak.includes(k))) return true
  for (let i = 0; i < 3; i++) {
    const pw = await sh.io.readLine(`${user}@${host}'s password: `, true)
    if (pw === null) { c.err.write(`${user}@${host}: Permission denied (publickey,password).\n`); return false }
    if (pw && REMOTE_USERS.has(user)) return true
    c.err.write('Permission denied, please try again.\n')
  }
  c.err.write(`${user}@${host}: Permission denied (publickey,password).\n`)
  return false
}

export const ssh: CmdFn = async c => {
  if (c.args.includes('-V')) { c.err.write('OpenSSH_9.6p1 Ubuntu-3ubuntu13, OpenSSL 3.0.13 30 Jan 2024\n'); return 0 }
  const o = getopt(c.args, '46AaCfGgKkMNnqsTtVvXxYy', 'pliF', {}, '', true)
  const [target, ...cmd] = o.rest
  if (!target) { c.err.write('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-p port] [-l login] destination [command]\n'); return 255 }
  const t = parseTarget(target, String(o.o.l ?? c.sh.user))
  if (!(await connect(c, t.user, t.host, Number(o.o.p ?? 22)))) return 255
  const r = await remote(c.sh)
  if (cmd.length) {
    // the command runs on the server, its output comes back to us
    const rs = c.sh.fork()
    rs.fs = r.fs; rs.user = t.user; rs.vars.USER = t.user; rs.vars.HOME = `/home/${t.user}`; rs.vars.HOSTNAME = 'server'; rs.cwd = `/home/${t.user}`
    rs.userStack = []
    return rs.evalText(cmd.join(' '), c.io, 'bash')
  }
  const sh = c.sh
  sh.userStack.push({ user: sh.user, cwd: sh.cwd, home: sh.home, fs: sh.fs, host: sh.vars.HOSTNAME ?? 'linux' })
  sh.fs = r.fs; sh.user = t.user; sh.vars.USER = t.user; sh.vars.HOME = `/home/${t.user}`; sh.vars.HOSTNAME = 'server'; sh.cwd = `/home/${t.user}`
  c.out.write('Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-45-generic x86_64)\n\nLast login: Mon Dec  8 18:20:11 2026 from 192.168.1.23\n')
  return 0
}

/** Copy a node (recursively) between filesystems. */
function clone(n: Node, user: string): Node {
  const g = user === 'learner' ? 'users' : user
  return n.t === 'd' ? { ...n, o: user, g, k: Object.fromEntries(Object.entries(n.k!).map(([k, v]) => [k, clone(v, user)])) } : { ...n, o: user, g }
}

export const scp: CmdFn = async c => {
  const o = getopt(c.args, 'rpqC', 'P', {})
  if (o.rest.length < 2) { c.err.write('usage: scp [-rpq] [-P port] source ... target\n'); return 1 }
  const sh = c.sh
  const dst = o.rest[o.rest.length - 1]
  const srcs = o.rest.slice(0, -1)
  const isRemote = (s: string) => /^[^/]*:/.test(s)
  const remotes = [dst, ...srcs].filter(isRemote)
  if (!remotes.length) { c.err.write('scp: practice terminal: use cp for local copying\n'); return 1 }
  const spec = remotes[0].slice(0, remotes[0].indexOf(':'))
  const t = parseTarget(spec, sh.user)
  if (!(await connect(c, t.user, t.host, Number(o.o.P ?? 22)))) { c.err.write('scp: Connection closed\n'); return 255 }
  const r = await remote(sh)
  const rhome = `/home/${t.user}`
  const side = (s: string) => {
    if (!isRemote(s)) return { fs: sh.fs, path: sh.abs(s), user: sh.user, label: s }
    const p = s.slice(s.indexOf(':') + 1) || '.'
    const abs = p.startsWith('/') ? p : (rhome + '/' + p).replace(/\/\.?$/, '')
    return { fs: r.fs, path: abs.replace(/\/+$/, '') || '/', user: t.user, label: p }
  }
  const D = side(dst)
  let st = 0
  for (const s of srcs) {
    const S = side(s)
    const n = S.fs.lookup(S.path)
    if (!n) { c.err.write(`scp: ${S.label}: No such file or directory\n`); st = 1; continue }
    if (n.t === 'd' && !o.o.r) { c.err.write(`scp: ${S.label}: not a regular file\n`); st = 1; continue }
    const dn = D.fs.lookup(D.path)
    const to = dn?.t === 'd' ? (D.path === '/' ? '' : D.path) + '/' + basename(S.path) : D.path
    try {
      const parent = D.fs.lookup(dirname(to))
      if (!parent || parent.t !== 'd') throw new FsError('No such file or directory', to)
      D.fs.put(to, clone(n, D.user), D.user)
    } catch (e) { if (e instanceof FsError) { c.err.write(`scp: ${D.label}: ${e.msg}\n`); st = 1; continue } throw e }
    const size = n.t === 'f' ? new TextEncoder().encode(n.c ?? '').length : 4096
    c.out.write(`${basename(S.path).padEnd(40)} 100% ${String(size).padStart(5)}     1.2KB/s   00:00\n`)
  }
  return st
}

/** Put the public key on the server so later logins need no password. */
export const sshCopyId: CmdFn = async c => {
  const o = getopt(c.args, 'fn', 'ip', {})
  const target = o.rest[0]
  if (!target) { c.err.write('Usage: /usr/bin/ssh-copy-id [-f] [-n] [-i [identity_file]] [-p port] [user@]hostname\n'); return 1 }
  const sh = c.sh
  const keyPath = sh.abs(String(o.o.i ?? (sh.fs.lookup(sh.home + '/.ssh/id_ed25519.pub') ? '~/.ssh/id_ed25519.pub' : '~/.ssh/id_rsa.pub')))
  const key = sh.fs.lookup(keyPath.endsWith('.pub') ? keyPath : keyPath + '.pub')?.c
  if (!key) { c.err.write('/usr/bin/ssh-copy-id: ERROR: No identities found\n'); return 1 }
  c.err.write(`/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "${keyPath.replace(sh.home, '~')}"\n`)
  const t = parseTarget(target, sh.user)
  if (!(await connect(c, t.user, t.host, Number(o.o.p ?? 22)))) return 1
  const r = await remote(sh)
  const dir = `/home/${t.user}/.ssh`
  r.fs.mkdirp(dir, t.user)
  r.fs.write(dir + '/authorized_keys', key.endsWith('\n') ? key : key + '\n', t.user, true, 0o600)
  c.out.write(`\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${target}'"\nand check to make sure that only the key(s) you wanted were added.\n\n`)
  return 0
}

export const netCommands: Record<string, CmdFn> = { ssh, scp, 'ssh-copy-id': sshCopyId }
