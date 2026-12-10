import type { CmdFn, Ctx } from '../shell'
import { FsError, nowSec, tick, normalize, basename, dirname, type Node } from '../vfs'
import { getopt, usageErr, inputs, lines, pad } from './util'
import { GROUPS, USERS, fmtDate } from './files'
import { findInPath, typeOf } from './builtins'
import { MAN, manPage } from './man'
import { REMOTE_HOSTS, remote } from './net'
import { gcc } from './cc'
import { download } from './sources'
import { bc } from './bc'

const d2 = (n: number) => String(n).padStart(2, '0')
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MON_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const date: CmdFn = c => {
  const o = getopt(c.args, 'uR', 'd', { utc: 'u' })
  let ts = nowSec() * 1000
  if (o.o.d) { const p = Date.parse(String(o.o.d)); if (Number.isNaN(p)) { c.err.write(`date: invalid date '${o.o.d}'\n`); return 1 } ts = p }
  const d = new Date(ts)
  const fmtArg = o.rest.find(a => a.startsWith('+'))
  const f = fmtArg ? fmtArg.slice(1) : `%a %b %e %H:%M:%S UTC %Y`
  const yday = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000)
  c.out.write(f.replace(/%([a-zA-Z%])/g, (_, k: string) => ({
    Y: String(d.getUTCFullYear()), y: d2(d.getUTCFullYear() % 100), m: d2(d.getUTCMonth() + 1), d: d2(d.getUTCDate()), e: String(d.getUTCDate()).padStart(2), H: d2(d.getUTCHours()), M: d2(d.getUTCMinutes()), S: d2(d.getUTCSeconds()),
    A: DAYS_FULL[d.getUTCDay()], a: DAYS[d.getUTCDay()], B: MON_FULL[d.getUTCMonth()], b: MON[d.getUTCMonth()], j: String(yday).padStart(3, '0'), s: String(Math.floor(ts / 1000)), F: `${d.getUTCFullYear()}-${d2(d.getUTCMonth() + 1)}-${d2(d.getUTCDate())}`,
    T: `${d2(d.getUTCHours())}:${d2(d.getUTCMinutes())}:${d2(d.getUTCSeconds())}`, Z: 'UTC', z: '+0000', u: String(d.getUTCDay() || 7), w: String(d.getUTCDay()), p: d.getUTCHours() < 12 ? 'AM' : 'PM', I: d2(d.getUTCHours() % 12 || 12), '%': '%',
    x: `${d2(d.getUTCMonth() + 1)}/${d2(d.getUTCDate())}/${d.getUTCFullYear()}`, X: `${d2(d.getUTCHours())}:${d2(d.getUTCMinutes())}:${d2(d.getUTCSeconds())}`, D: `${d2(d.getUTCMonth() + 1)}/${d2(d.getUTCDate())}/${d2(d.getUTCFullYear() % 100)}`, R: `${d2(d.getUTCHours())}:${d2(d.getUTCMinutes())}`,
    r: `${d2(d.getUTCHours() % 12 || 12)}:${d2(d.getUTCMinutes())}:${d2(d.getUTCSeconds())} ${d.getUTCHours() < 12 ? 'AM' : 'PM'}`, c: `${DAYS[d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${d2(d.getUTCHours())}:${d2(d.getUTCMinutes())}:${d2(d.getUTCSeconds())} ${d.getUTCFullYear()}`, n: '\n', t: '\t',
  } as Record<string, string>)[k] ?? '%' + k) + '\n')
  return 0
}

export const cal: CmdFn = c => {
  const now = new Date(nowSec() * 1000)
  const nums = c.args.filter(a => /^\d+$/.test(a)).map(Number)
  const year = nums.length === 2 ? nums[1] : nums.length === 1 && nums[0] > 12 ? nums[0] : now.getUTCFullYear()
  const mon = nums.length === 2 ? nums[0] - 1 : nums.length === 1 && nums[0] <= 12 ? nums[0] - 1 : now.getUTCMonth()
  const title = `${MON_FULL[mon]} ${year}`
  c.out.write(' '.repeat(Math.floor((20 - title.length) / 2)) + title + '\nSu Mo Tu We Th Fr Sa\n')
  const first = new Date(Date.UTC(year, mon, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, mon + 1, 0)).getUTCDate()
  let line = '   '.repeat(first)
  for (let dn = 1; dn <= days; dn++) {
    line += String(dn).padStart(2) + ((first + dn) % 7 === 0 ? '' : ' ')
    if ((first + dn) % 7 === 0) { c.out.write(line.replace(/\s+$/, '') + '\n'); line = '' }
  }
  if (line) c.out.write(line.replace(/\s+$/, '') + '\n')
  return 0
}

const KNOWN_HOSTS: Record<string, string> = { localhost: '127.0.0.1', 'example.com': '93.184.216.34', 'google.com': '142.250.74.206', 'github.com': '140.82.121.3', 'ubuntu.com': '185.125.190.20', 'debian.org': '151.101.194.132', 'kernel.org': '139.178.84.217', 'linux.org': '104.21.54.57', 'wikipedia.org': '185.15.58.224', '8.8.8.8': '8.8.8.8', '1.1.1.1': '1.1.1.1', '127.0.0.1': '127.0.0.1', server: '192.168.1.50', 'server.lan': '192.168.1.50', 'ftp.example.org': '93.184.216.40' }

const SIMPLE: Record<string, CmdFn> = {
  whoami: c => { c.out.write(c.sh.user + '\n'); return 0 },
  hostname: c => { if (c.args.includes('-I') || c.args.includes('-i')) c.out.write('192.168.1.23 \n'); else c.out.write((c.sh.vars.HOSTNAME ?? 'linux') + '\n'); return 0 },
  id: c => {
    const u = c.args.find(a => !a.startsWith('-')) ?? c.sh.user
    const info = USERS[u]
    if (!info) { c.err.write(`id: ‘${u}’: no such user\n`); return 1 }
    const groups = u === 'learner' ? '1000(learner),27(sudo),100(users)' : u === 'root' ? '0(root)' : `${info.gid}(${u})`
    if (c.args.includes('-u')) c.out.write(info.uid + '\n')
    else if (c.args.includes('-g')) c.out.write(info.gid + '\n')
    else if (c.args.includes('-n') && c.args.includes('-u')) c.out.write(u + '\n')
    else if (c.args.includes('-G') || c.args.includes('-Gn')) c.out.write(u === 'learner' ? (c.args.includes('-Gn') ? 'learner sudo users\n' : '1000 27 100\n') : info.gid + '\n')
    else c.out.write(`uid=${info.uid}(${u}) gid=${info.gid}(${u}) groups=${groups}\n`)
    return 0
  },
  groups: c => { const u = c.args[0] ?? c.sh.user; c.out.write((u === 'learner' ? 'learner sudo users' : u) + '\n'); return 0 },
  uname: c => {
    const o = getopt(c.args, 'asnrvmpio')
    if (o.o.a) c.out.write('Linux linux 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC Fri Aug 30 12:02:04 UTC 2026 x86_64 x86_64 x86_64 GNU/Linux\n')
    else if (o.o.r) c.out.write('6.8.0-45-generic\n')
    else if (o.o.n) c.out.write('linux\n')
    else if (o.o.m) c.out.write('x86_64\n')
    else if (o.o.v) c.out.write('#45-Ubuntu SMP PREEMPT_DYNAMIC Fri Aug 30 12:02:04 UTC 2026\n')
    else if (o.o.o) c.out.write('GNU/Linux\n')
    else c.out.write('Linux\n')
    return 0
  },
  uptime: c => { c.out.write(` ${d2(new Date(nowSec() * 1000).getUTCHours())}:${d2(new Date(nowSec() * 1000).getUTCMinutes())}:00 up 3 days,  4:12,  1 user,  load average: 0.08, 0.03, 0.01\n`); return 0 },
  who: c => { c.out.write(`${c.sh.user}  pts/0        2026-11-23 09:15 (192.168.1.5)\n`); return 0 },
  w: c => { c.out.write(` 12:00:00 up 3 days,  4:12,  1 user,  load average: 0.08, 0.03, 0.01\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\n${c.sh.user.padEnd(8)} pts/0    192.168.1.5      09:15    0.00s  0.04s  0.00s w\n`); return 0 },
  printenv: c => {
    if (!c.args.length) { for (const k of Object.keys(c.sh.vars).filter(k => c.sh.exported.has(k)).sort()) c.out.write(`${k}=${c.sh.vars[k]}\n`); return 0 }
    let st = 0
    for (const a of c.args) { if (c.sh.exported.has(a) && a in c.sh.vars) c.out.write(c.sh.vars[a] + '\n'); else st = 1 }
    return st
  },
  env: async c => {
    const rest = [...c.args]
    const sh = c.sh.fork()
    while (rest[0] && /^[A-Za-z_]\w*=/.test(rest[0])) { const [k, ...v] = rest.shift()!.split('='); sh.vars[k] = v.join('='); sh.exported.add(k) }
    if (rest[0] === '-i') rest.shift()
    if (rest.length) return sh.invoke(rest, c.io)
    for (const k of Object.keys(sh.vars).filter(k => sh.exported.has(k)).sort()) c.out.write(`${k}=${sh.vars[k]}\n`)
    return 0
  },
  free: c => {
    const h = c.args.includes('-h')
    c.out.write(h
      ? '               total        used        free      shared  buff/cache   available\nMem:           3.8Gi       1.1Gi       1.9Gi        32Mi       850Mi       2.5Gi\nSwap:          2.0Gi          0B       2.0Gi\n'
      : '               total        used        free      shared  buff/cache   available\nMem:         4015996     1156020     2007100       33024      870876     2640312\nSwap:        2097148           0     2097148\n')
    return 0
  },
  ip: c => {
    const sub = c.args[0] ?? ''
    if (/^a(ddr(ess)?)?$/.test(sub)) c.out.write('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n       valid_lft forever preferred_lft forever\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n    link/ether 08:00:27:4e:66:a1 brd ff:ff:ff:ff:ff:ff\n    inet 192.168.1.23/24 brd 192.168.1.255 scope global dynamic eth0\n       valid_lft 86212sec preferred_lft 86212sec\n')
    else if (/^r(oute)?$/.test(sub)) c.out.write('default via 192.168.1.1 dev eth0 proto dhcp src 192.168.1.23 metric 100 \n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.23 metric 100 \n')
    else if (/^l(ink)?$/.test(sub)) c.out.write('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN mode DEFAULT group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP mode DEFAULT group default qlen 1000\n    link/ether 08:00:27:4e:66:a1 brd ff:ff:ff:ff:ff:ff\n')
    else { c.err.write('Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }\n'); return 1 }
    return 0
  },
  ss: c => { c.out.write('Netid State  Recv-Q Send-Q Local Address:Port Peer Address:PortProcess\ntcp   LISTEN 0      128          0.0.0.0:22         0.0.0.0:*\ntcp   LISTEN 0      4096   127.0.0.53%lo:53         0.0.0.0:*\ntcp   LISTEN 0      128             [::]:22            [::]:*\n'); return 0 },
  ping: async c => {
    const o = getopt(c.args, 'q', 'cWwi')
    const host = o.rest[0]
    if (!host) { c.err.write('ping: usage error: Destination address required\n'); return 2 }
    const ip = KNOWN_HOSTS[host] ?? (/^\d+\.\d+\.\d+\.\d+$/.test(host) ? host : '')
    if (!ip) { c.err.write(`ping: ${host}: Name or service not known\n`); return 2 }
    const shown = host === ip ? ip : `${host} (${ip})`
    c.out.write(`PING ${shown} 56(84) bytes of data.\n`)
    const cnt = o.o.c ? Number(o.o.c) : Infinity
    let sent = 0
    const times: number[] = []
    try {
      while (sent < cnt) {
        sent++
        const t = host === 'localhost' || ip === '127.0.0.1' ? 0.04 + Math.random() * 0.03 : 12 + Math.random() * 6
        times.push(t)
        c.out.write(`64 bytes from ${host === ip ? ip : `${host} (${ip})`}: icmp_seq=${sent} ttl=${ip.startsWith('127') ? 64 : 57} time=${t.toFixed(ip.startsWith('127') ? 3 : 1)} ms\n`)
        if (sent < cnt) await c.sh.sleep(o.o.c ? 40 : 1000)
      }
    } catch (e) { if (!(e instanceof Error) || e.message !== 'interrupt') throw e; c.sh.rt.abort = '' }
    const avg = times.reduce((a, b) => a + b, 0) / (times.length || 1)
    c.out.write(`\n--- ${host} ping statistics ---\n${sent} packets transmitted, ${sent} received, 0% packet loss, time ${(sent - 1) * 1001}ms\nrtt min/avg/max/mdev = ${Math.min(...times).toFixed(3)}/${avg.toFixed(3)}/${Math.max(...times).toFixed(3)}/0.412 ms\n`)
    return 0
  },
  traceroute: c => {
    const h = c.args.filter(a => !a.startsWith('-'))[0]
    if (!h) { c.err.write('Usage: traceroute host\n'); return 2 }
    const ip = KNOWN_HOSTS[h]
    if (!ip) { c.err.write(`${h}: Name or service not known\nCannot handle "host" cmdline arg \`${h}' on position 1 (argc 1)\n`); return 2 }
    const hops = ['_gateway (192.168.1.1)  0.512 ms  0.488 ms  0.471 ms', '10.10.0.1 (10.10.0.1)  3.104 ms  3.087 ms  3.051 ms', '* * *', `${h} (${ip})  15.902 ms  15.877 ms  15.840 ms`]
    c.out.write(`traceroute to ${h} (${ip}), 30 hops max, 60 byte packets\n` + hops.map((x, i) => ` ${i + 1}  ${x}\n`).join(''))
    return 0
  },
  host: c => { const h = c.args[0]; const ip = KNOWN_HOSTS[h]; if (!ip) { c.err.write(`Host ${h} not found: 3(NXDOMAIN)\n`); return 1 } c.out.write(`${h} has address ${ip}\n`); return 0 },
  nslookup: c => { const h = c.args[0]; const ip = KNOWN_HOSTS[h]; if (!ip) { c.out.write(`** server can't find ${h}: NXDOMAIN\n`); return 1 } c.out.write(`Server:\t\t127.0.0.53\nAddress:\t127.0.0.53#53\n\nNon-authoritative answer:\nName:\t${h}\nAddress: ${ip}\n`); return 0 },
  curl: async c => {
    const o = getopt(c.args, 'sSIiLOvfk', 'oXHdA', {})
    const url = o.rest[0]
    if (!url) { c.err.write("curl: try 'curl --help' for more information\n"); return 2 }
    const m = /^(?:[a-z]+:\/\/)?([^/:]+)(\/.*)?$/.exec(url)
    const host = m?.[1] ?? ''
    if (!KNOWN_HOSTS[host]) { c.err.write(`curl: (6) Could not resolve host: ${host}\n`); return 6 }
    const body = download(url) ?? `<!doctype html>\n<html>\n<head><title>${host}</title></head>\n<body><h1>${host}</h1><p>Practice page.</p></body>\n</html>\n`
    if (o.o.I || o.o.i) c.out.write(`HTTP/1.1 200 OK\nContent-Type: text/html; charset=UTF-8\nContent-Length: ${body.length}\nServer: ECS (dcb/7F83)\n\n`)
    if (o.o.I) return 0
    const fname = o.o.O ? basename(m?.[2] ?? '/') || 'index.html' : o.o.o ? String(o.o.o) : ''
    if (fname) { c.sh.fs.write(c.sh.abs(fname), body, c.sh.user); if (!o.o.s) c.err.write('  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n100   %d  100   %d    0     0   1024      0 --:--:-- --:--:-- --:--:--  1024\n'.replaceAll('%d', String(body.length))); return 0 }
    c.out.write(body)
    return 0
  },
  wget: c => {
    const o = getopt(c.args, 'qc', 'OP')
    const url = o.rest[0]
    if (!url) { c.err.write('wget: missing URL\nUsage: wget [OPTION]... [URL]...\n'); return 1 }
    const m = /^(?:[a-z]+:\/\/)?([^/:]+)(\/.*)?$/.exec(url)
    const host = m?.[1] ?? ''
    if (!KNOWN_HOSTS[host]) { c.err.write(`--2026-11-23 12:00:00--  ${url}\nResolving ${host} (${host})... failed: Name or service not known.\nwget: unable to resolve host address ‘${host}’\n`); return 4 }
    const name = o.o.O ? String(o.o.O) : basename(m?.[2] ?? '') || 'index.html'
    const file = download(url)
    if (file === undefined && /\.(gz|tgz|bz2|zip|sha256|txt)$/.test(m?.[2] ?? '')) { c.err.write(`--2026-11-23 12:00:00--  ${url}\nResolving ${host} (${host})... ${KNOWN_HOSTS[host]}\nConnecting to ${host} (${host})|${KNOWN_HOSTS[host]}|:80... connected.\nHTTP request sent, awaiting response... 404 Not Found\n2026-11-23 12:00:00 ERROR 404: Not Found.\n\n`); return 8 }
    const body = file ?? `<!doctype html>\n<html><body><h1>${host}</h1></body></html>\n`
    c.sh.fs.write(c.sh.abs(name), body, c.sh.user)
    if (!o.o.q) c.err.write(`--2026-11-23 12:00:00--  ${url}\nResolving ${host} (${host})... ${KNOWN_HOSTS[host]}\nConnecting to ${host} (${host})|${KNOWN_HOSTS[host]}|:80... connected.\nHTTP request sent, awaiting response... 200 OK\nLength: ${body.length} (${body.length}) [${file ? 'application/octet-stream' : 'text/html'}]\nSaving to: ‘${name}’\n\n${name}            100%[===================>]     ${body.length}  --.-KB/s    in 0s\n\n2026-11-23 12:00:00 (10.2 MB/s) - ‘${name}’ saved [${body.length}/${body.length}]\n\n`)
    return 0
  },
  'ssh-keygen': c => {
    const o = getopt(c.args, 'q', 'tfbCN')
    const type = String(o.o.t ?? 'ed25519')
    const f = c.sh.abs(String(o.o.f ?? `~/.ssh/id_${type}`))
    c.sh.fs.mkdirp(dirname(f), c.sh.user)
    c.sh.fs.write(f, `-----BEGIN OPENSSH PRIVATE KEY-----\n${'b3BlbnNzaC1rZXktdjEAAAAA'.repeat(3)}\n-----END OPENSSH PRIVATE KEY-----\n`, c.sh.user, false, 0o600)
    c.sh.fs.write(f + '.pub', `ssh-${type} AAAAC3NzaC1lZDI1NTE5AAAAI${'x'.repeat(30)} ${c.sh.user}@linux\n`, c.sh.user)
    c.out.write(`Generating public/private ${type} key pair.\nYour identification has been saved in ${o.o.f ?? f}\nYour public key has been saved in ${o.o.f ?? f}.pub\n`)
    return 0
  },
  which: c => {
    const o = getopt(c.args, 'a')
    let st = 0
    for (const n of o.rest) { const p = findInPath(c.sh, n); if (p) c.out.write(p + '\n'); else st = 1 }
    return st
  },
  whereis: c => {
    for (const n of c.args) { const p = findInPath(c.sh, n); c.out.write(`${n}:${p ? ' ' + p : ''}${MAN[n] ? ` /usr/share/man/man1/${n}.1.gz` : ''}\n`) }
    return 0
  },
  whatis: c => { for (const n of c.args) { const m = MAN[n]; c.out.write(m ? `${n.padEnd(15)}(1)  - ${m.short}\n` : `${n}: nothing appropriate.\n`) } return 0 },
  apropos: c => {
    let any = false
    for (const [n, m] of Object.entries(MAN)) if (c.args.some(a => n.includes(a) || m.short.toLowerCase().includes(a.toLowerCase()))) { c.out.write(`${n.padEnd(15)}(1)  - ${m.short}\n`); any = true }
    if (!any) c.out.write(`${c.args[0]}: nothing appropriate.\n`)
    return any ? 0 : 16
  },
  man: async c => {
    const o = getopt(c.args, 'kf')
    if (!o.rest.length) { c.err.write('What manual page do you want?\nFor example, try \'man man\'.\n'); return 1 }
    const name = o.rest[o.rest.length - 1]
    const page = manPage(name)
    if (!page) { c.err.write(`No manual entry for ${name}\n`); return 16 }
    c.out.write(page)
    return 0
  },
  info: c => { c.out.write(`info: use man ${c.args[0] ?? ''}\n`); return 0 },
  ps: c => {
    const o = getopt(c.args.map(a => (/^[aux]+$/.test(a) || a === 'aux' ? '-' + a : a)), 'aeuxfl')
    const jobs = c.sh.rt.jobs.filter(j => j.state !== 'Done')
    const mine = [{ pid: 4242, tty: 'pts/0', cmd: 'bash', stat: 'Ss' }, ...jobs.map(j => ({ pid: j.pid, tty: 'pts/0', cmd: j.text.replace(/ &$/, ''), stat: j.state === 'Stopped' ? 'T' : 'S' })), { pid: 4999, tty: 'pts/0', cmd: 'ps ' + c.args.join(' '), stat: 'R+' }]
    const sys = [
      ['root', 1, 'Ss', '/sbin/init splash', '?'], ['root', 2, 'S', '[kthreadd]', '?'], ['root', 612, 'Ss', '/usr/sbin/cron -f', '?'], ['root', 701, 'Ss', 'sshd: /usr/sbin/sshd -D', '?'], ['syslog', 655, 'Ssl', '/usr/sbin/rsyslogd -n', '?'], ['root', 1204, 'Ss', 'sshd: learner [priv]', '?'],
    ] as [string, number, string, string, string][]
    if (o.o.a || o.o.e || o.o.u || o.o.x || o.o.f) {
      if (o.o.f && !o.o.u) {
        c.out.write('UID          PID    PPID  C STIME TTY          TIME CMD\n')
        for (const [u, pid, , cmd] of sys) c.out.write(`${u.padEnd(8)} ${pad(pid, 7)} ${pad(pid === 1 || pid === 2 ? 0 : 1, 7)}  0 09:15 ?        00:00:00 ${cmd}\n`)
        for (const p of mine) c.out.write(`${c.sh.user.padEnd(8)} ${pad(p.pid, 7)} ${pad(p.cmd === 'bash' ? 1204 : 4242, 7)}  0 12:00 ${p.tty}    00:00:00 ${p.cmd}\n`)
        return 0
      }
      c.out.write('USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n')
      for (const [u, pid, st, cmd, tty] of sys) c.out.write(`${u.padEnd(8)} ${pad(pid, 7)}  0.0  0.1 168000 11800 ${tty.padEnd(8)} ${st.padEnd(4)} 09:15   0:01 ${cmd}\n`)
      for (const p of mine) c.out.write(`${c.sh.user.padEnd(8)} ${pad(p.pid, 7)}  0.0  0.1  10200  5100 ${p.tty.padEnd(8)} ${p.stat.padEnd(4)} 12:00   0:00 ${p.cmd}\n`)
      return 0
    }
    c.out.write('    PID TTY          TIME CMD\n')
    for (const p of mine) c.out.write(`${pad(p.pid, 7)} ${p.tty.padEnd(8)} 00:00:00 ${p.cmd.split(' ')[0]}\n`)
    return 0
  },
  top: c => {
    const jobs = c.sh.rt.jobs.filter(j => j.state === 'Running')
    c.out.write(`top - 12:00:00 up 3 days,  4:12,  1 user,  load average: 0.08, 0.03, 0.01\nTasks: ${120 + jobs.length} total,   1 running, ${119 + jobs.length} sleeping,   0 stopped,   0 zombie\n%Cpu(s):  1.3 us,  0.7 sy,  0.0 ni, 97.8 id,  0.2 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem :   3922.2 total,   1960.1 free,   1129.0 used,    850.4 buff/cache\nMiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   2578.9 avail Mem\n\n    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n      1 root      20   0  168000  11800   8200 S   0.0   0.3   0:01.52 systemd\n    655 syslog    20   0  222400   5200   4300 S   0.0   0.1   0:00.21 rsyslogd\n   4242 ${c.sh.user.padEnd(9)} 20   0   10200   5100   3300 S   0.0   0.1   0:00.05 bash\n${jobs.map(j => `${pad(j.pid, 7)} ${c.sh.user.padEnd(9)} 20   0    7400   1100   1000 S   0.0   0.0   0:00.00 ${j.text.split(' ')[0]}\n`).join('')}`)
    return 0
  },
  htop: c => SIMPLE.top(c),
  pgrep: c => {
    const o = getopt(c.args, 'lf')
    let any = false
    for (const j of c.sh.rt.jobs) if (j.state !== 'Done' && o.rest.some(p => j.text.includes(p))) { c.out.write(o.o.l ? `${j.pid} ${j.text.split(' ')[0]}\n` : j.pid + '\n'); any = true }
    if (o.rest.some(p => 'bash'.includes(p))) { c.out.write('4242\n'); any = true }
    return any ? 0 : 1
  },
  pkill: c => {
    let any = false
    for (const j of [...c.sh.rt.jobs]) if (j.state !== 'Done' && c.args.filter(a => !a.startsWith('-')).some(p => j.text.includes(p))) {
      c.sh.rt.jobs.splice(c.sh.rt.jobs.indexOf(j), 1); c.sh.rt.procs.delete(j.pid); c.sh.notices.push(`[${j.id}]+  Terminated              ${j.text}`); any = true
    }
    return any ? 0 : 1
  },
  killall: c => {
    let st = 1
    const names = c.args.filter(a => !a.startsWith('-'))
    for (const j of [...c.sh.rt.jobs]) if (j.state !== 'Done' && names.includes(j.text.split(' ')[0])) { c.sh.rt.jobs.splice(c.sh.rt.jobs.indexOf(j), 1); c.sh.notices.push(`[${j.id}]+  Terminated              ${j.text}`); st = 0 }
    if (st) c.err.write(`${names[0]}: no process found\n`)
    return st
  },
  nice: async c => { const rest = c.args.filter((a, i) => !(a === '-n' || (i > 0 && c.args[i - 1] === '-n') || /^-\d+$/.test(a))); return rest.length ? c.sh.invoke(rest, c.io) : (c.out.write('0\n'), 0) },
  renice: c => { c.out.write(`${c.args[c.args.length - 1]} (process ID) old priority 0, new priority ${c.args[1] ?? 10}\n`); return 0 },
  nohup: async c => { c.err.write('nohup: ignoring input and appending output to \'nohup.out\'\n'); return c.sh.invoke(c.args, c.io) },
  time: async c => {
    const t0 = Date.now()
    const code = c.args.length ? await c.sh.invoke(c.args, c.io) : 0
    const s = ((Date.now() - t0) / 1000).toFixed(3)
    c.err.write(`\nreal\t0m${s}s\nuser\t0m0.000s\nsys\t0m0.000s\n`)
    return code
  },
  watch: async c => { c.out.write(`Every 2.0s: ${c.args.join(' ')}\n\n`); await c.sh.invoke(c.args, c.io); await c.sh.sleep(3600_000); return 0 },
  expr: c => {
    const a = c.args
    if (a[0] === 'length') { c.out.write(String(a[1]?.length ?? 0) + '\n'); return 0 }
    if (a[0] === 'substr') { c.out.write(a[1].substr(Number(a[2]) - 1, Number(a[3])) + '\n'); return 0 }
    if (a.length === 3) {
      const x = Number(a[0]), y = Number(a[2])
      const r: Record<string, number | boolean> = { '+': x + y, '-': x - y, '*': x * y, '/': Math.trunc(x / y), '%': x % y, '<': x < y, '>': x > y, '=': a[0] === a[2], '!=': a[0] !== a[2], '<=': x <= y, '>=': x >= y }
      if (a[1] in r) { const v = r[a[1]]; c.out.write(String(typeof v === 'boolean' ? Number(v) : v) + '\n'); return v === 0 || v === false ? 1 : 0 }
    }
    if (a.length === 1) { c.out.write(a[0] + '\n'); return a[0] === '0' || a[0] === '' ? 1 : 0 }
    c.err.write('expr: syntax error\n'); return 2
  },
  bc,
  factor: c => { for (const a of c.args) { let n = Number(a); const f: number[] = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { f.push(p); n /= p } if (n > 1 || !f.length) f.push(n); c.out.write(`${a}: ${f.join(' ')}\n`) } return 0 },
  shuf: async c => { const o = getopt(c.args, 'e', 'n'); const ls = o.o.e ? o.rest : lines((await inputs(c, o.rest)).map(f => f.text).join('')); for (let i = ls.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ls[i], ls[j]] = [ls[j], ls[i]] } (o.o.n ? ls.slice(0, Number(o.o.n)) : ls).forEach(l => c.out.write(l + '\n')); return 0 },
  md5sum: async c => { for (const f of await inputs(c, c.args)) c.out.write(`${hash(f.text, 32)}  ${f.name}\n`); return 0 },
  sha1sum: async c => { for (const f of await inputs(c, c.args)) c.out.write(`${hash(f.text, 40)}  ${f.name}\n`); return 0 },
  sha256sum: async c => { for (const f of await inputs(c, c.args)) c.out.write(`${hash(f.text, 64)}  ${f.name}\n`); return 0 },
  cksum: async c => { for (const f of await inputs(c, c.args)) c.out.write(`${parseInt(hash(f.text, 8), 16)} ${f.text.length} ${f.name}\n`); return 0 },
  base64: async c => { const o = getopt(c.args, 'd'); const t = (await inputs(c, o.rest)).map(f => f.text).join(''); c.out.write(o.o.d ? decodeURIComponent(escape(atob(t.replace(/\s/g, '')))) : (btoa(unescape(encodeURIComponent(t))).replace(/(.{76})/g, '$1\n') + '\n')); return 0 },
  od: async c => { const o = getopt(c.args, 'cxAt', 'tN'); const t = (await inputs(c, o.rest)).map(f => f.text).join(''); for (let i = 0; i < t.length; i += 16) { const ch = [...t.slice(i, i + 16)]; c.out.write(`${i.toString(8).padStart(7, '0')} ${ch.map(x => (x === '\n' ? ' \\n' : x === '\t' ? ' \\t' : '  ' + x)).join(' ')}\n`) } c.out.write(`${t.length.toString(8).padStart(7, '0')}\n`); return 0 },
  xxd: async c => { const t = (await inputs(c, c.args)).map(f => f.text).join(''); for (let i = 0; i < t.length; i += 16) { const ch = t.slice(i, i + 16); c.out.write(`${i.toString(16).padStart(8, '0')}: ${[...ch].map(x => x.charCodeAt(0).toString(16).padStart(2, '0')).join(' ').padEnd(47)}  ${ch.replace(/[^\x20-\x7e]/g, '.')}\n`) } return 0 },
  strings: async c => { for (const f of await inputs(c, c.args)) for (const m of f.text.match(/[\x20-\x7e]{4,}/g) ?? []) c.out.write(m + '\n'); return 0 },
  lsb_release: c => { c.out.write(c.args.includes('-a') ? 'No LSB modules are available.\nDistributor ID:\tUbuntu\nDescription:\tUbuntu 24.04.1 LTS\nRelease:\t24.04\nCodename:\tnoble\n' : 'Ubuntu 24.04.1 LTS\n'); return 0 },
  neofetch: c => { c.out.write(`${c.sh.user}@linux\n------------\nOS: Ubuntu 24.04.1 LTS x86_64\nKernel: 6.8.0-45-generic\nShell: bash 5.2.21\n`); return 0 },
  cowsay: c => { const t = c.args.join(' ') || 'Moo'; c.out.write(` ${'_'.repeat(t.length + 2)}\n< ${t} >\n ${'-'.repeat(t.length + 2)}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n`); return 0 },
  figlet: c => { c.out.write(c.args.join(' ').toUpperCase().split('').join(' ') + '\n'); return 0 },
  less: async c => { const o = getopt(c.args, 'NSRiXFm'); const inp = await inputs(c, o.rest); await c.sh.io.edit(o.rest[0] ?? '', inp.map(f => f.text).join(''), 'less'); return 0 },
  more: async c => SIMPLE.less(c),
  nano: async c => edit(c, 'nano'),
  vi: async c => edit(c, 'vi'),
  vim: async c => edit(c, 'vi'),
  view: async c => edit(c, 'vi'),
  vimtutor: c => { c.out.write('The vim tutorial is started with vimtutor on a real system. Here, practice with the vi FILE command.\n'); return 0 },
  sudo: async c => {
    const sh = c.sh
    const o = getopt(c.args, 'isHEnkvVl', 'u', {}, '', true)
    if (o.o.l) { c.out.write(`Matching Defaults entries for ${sh.user} on linux:\n    env_reset, mail_badpass\n\nUser ${sh.user} may run the following commands on linux:\n    (ALL : ALL) ALL\n`); return 0 }
    if (sh.user === 'root') { if (o.rest.length) return sh.invoke(o.rest, c.io); return 0 }
    if (!sh.sudoUntil || Date.now() > sh.sudoUntil) {
      const pw = await sh.io.readLine(`[sudo] password for ${sh.user}: `, true)
      if (pw === null || pw === '') { c.err.write('sudo: a password is required\n'); return 1 }
      sh.sudoUntil = Date.now() + 15 * 60_000
    }
    const target = String(o.o.u ?? 'root')
    if (!(target in USERS)) { c.err.write(`sudo: unknown user ${target}\n`); return 1 }
    if (o.o.i || o.o.s) { sh.userStack.push({ user: sh.user, cwd: sh.cwd, home: sh.home }); sh.user = target; if (o.o.i) { sh.vars.HOME = target === 'root' ? '/root' : '/home/' + target; sh.cwd = sh.vars.HOME } sh.vars.USER = target; return 0 }
    if (!o.rest.length) { c.err.write('usage: sudo -h | -K | -k | -V\n'); return 1 }
    const old = sh.user, oldHome = sh.vars.HOME
    sh.user = target
    sh.vars.USER = target
    try { return await sh.invoke(o.rest, c.io) } finally { sh.user = old; sh.vars.USER = old; sh.vars.HOME = oldHome }
  },
  su: async c => {
    const sh = c.sh
    const o = getopt(c.args, 'l', 'c', { login: 'l' })
    const target = o.rest.find(a => a !== '-') ?? 'root'
    if (!(target in USERS)) { c.err.write(`su: user ${target} does not exist or the user entry does not contain all the required fields\n`); return 1 }
    if (sh.user !== 'root') {
      const pw = await sh.io.readLine('Password: ', true)
      if (pw === null || pw === '') { c.err.write('su: Authentication failure\n'); return 1 }
    }
    if (o.o.c) { const old = sh.user; sh.user = target; try { return await sh.evalText(String(o.o.c), c.io, 'su') } finally { sh.user = old } }
    sh.userStack.push({ user: sh.user, cwd: sh.cwd, home: sh.home })
    sh.user = target
    sh.vars.USER = target
    if (o.o.l || c.args.includes('-')) { sh.vars.HOME = target === 'root' ? '/root' : '/home/' + target; sh.cwd = sh.vars.HOME }
    return 0
  },
  passwd: async c => { const sh = c.sh; const cur = await sh.io.readLine(`Changing password for ${sh.user}.\nCurrent password: `, true); if (!cur) return 10; await sh.io.readLine('New password: ', true); await sh.io.readLine('Retype new password: ', true); c.out.write('passwd: password updated successfully\n'); return 0 },
  useradd: c => { if (c.sh.user !== 'root') { c.err.write('useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.\n'); return 1 } return 0 },
  login: c => { c.err.write('login: not available in the practice terminal\n'); return 1 },
  loadkeys: () => 0,
  tmux: c => { c.out.write(c.args[0] === 'ls' ? 'no server running on /tmp/tmux-1000/default\n' : '[tmux is not available in the practice terminal. Read the topic and take the check.]\n'); return 0 },
  screen: c => SIMPLE.tmux(c),
  script: c => { c.out.write('Script started, output log file is \'typescript\'.\n'); c.sh.fs.write(c.sh.abs('typescript'), '', c.sh.user); return 0 },
  test_exit: () => 0,
  getent: c => { const [db, key] = c.args; if (db === 'passwd' && key && key in USERS) { c.out.write(`${key}:x:${USERS[key].uid}:${USERS[key].gid}:${key}:/home/${key}:/bin/bash\n`); return 0 } return 2 },
  chsh: c => { c.out.write('Password: \n'); return 0 },
  timeout: async c => { const [t, ...rest] = c.args; void t; return rest.length ? c.sh.invoke(rest, c.io) : 125 },
  ldd: c => { c.out.write('\tlinux-vdso.so.1 (0x00007ffd1c3f9000)\n\tlibc.so.6 => /lib/x86_64-linux-gnu/libc.so.6 (0x00007f2b5a000000)\n\t/lib64/ld-linux-x86-64.so.2 (0x00007f2b5a3c3000)\n'); return 0 },
  dmesg: c => { if (c.sh.user !== 'root') { c.err.write('dmesg: read kernel buffer failed: Operation not permitted\n'); return 1 } c.out.write('[    0.000000] Linux version 6.8.0-45-generic\n'); return 0 },
  journalctl: c => { c.out.write('-- The journal is not available in the practice terminal --\n'); void c; return 0 },
  systemctl: c => { c.out.write('● ' + (c.args[1] ?? 'ssh') + '.service - OpenBSD Secure Shell server\n     Loaded: loaded\n     Active: active (running)\n'); return 0 },
  service: c => { c.out.write(` * ${c.args[0]} is running\n`); return 0 },
  last: c => { c.out.write(`${c.sh.user}  pts/0   192.168.1.5   Mon Nov 23 09:15   still logged in\n\nwtmp begins Mon Nov  2 08:00:01 2026\n`); return 0 },
  users: c => { c.out.write(c.sh.user + '\n'); return 0 },
  tty: c => { c.out.write('/dev/pts/0\n'); return 0 },
  stty: c => { c.out.write('speed 38400 baud; line = 0;\n'); return 0 },
  locale: c => { c.out.write('LANG=en_US.UTF-8\nLC_ALL=\n'); return 0 },
  type_: () => 0,
}
void [typeOf, FsError, tick, normalize]

function hash(s: string, len: number): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677) }
  let out = ''
  let seed = (h1 ^ h2) >>> 0
  while (out.length < len) { seed = (Math.imul(seed, 1103515245) + 12345 + h1) >>> 0; out += seed.toString(16).padStart(8, '0') }
  return out.slice(0, len)
}

async function edit(c: Ctx, mode: 'vi' | 'nano'): Promise<number> {
  const f = c.args.find(a => !a.startsWith('-') && !a.startsWith('+'))
  if (!f) { c.err.write('Specify a file: ' + c.name + ' FILENAME\n'); return 1 }
  const abs = c.sh.abs(f)
  const n = c.sh.fs.lookup(abs)
  if (n?.t === 'd') { c.err.write(`${c.name}: ${f} is a directory\n`); return 1 }
  let text = ''
  try { text = n ? c.sh.fs.read(abs, c.sh.user) : '' } catch { c.err.write(`${c.name}: ${f}: Permission denied\n`); return 1 }
  const res = await c.sh.io.edit(f, text, mode)
  if (res === null) return 0
  try { c.sh.fs.write(abs, res, c.sh.user, false, 0o666 & ~c.sh.umask) } catch (e) { if (e instanceof FsError) { c.err.write(`${c.name}: ${f}: ${e.msg}\n`); return 1 } throw e }
  return 0
}

// ───────── archives ─────────
interface TarEnt { p: string; t: 'f' | 'd' | 'l'; m: number; c?: string; to?: string }
const readArchive = (c: Ctx, f: string): TarEnt[] | string => {
  let t: string
  try { t = c.sh.fs.read(c.sh.abs(f), c.sh.user) } catch (e) { if (e instanceof FsError) return `${f}: Cannot open: ${e.msg}`; throw e }
  if (t.startsWith('GZ1\n') || t.startsWith('BZ1\n')) t = t.slice(4)
  if (!t.startsWith('TAR1\n')) return 'This does not look like a tar archive'
  return JSON.parse(t.slice(5)) as TarEnt[]
}
export const tar: CmdFn = c => {
  const args = c.args.length && !c.args[0].startsWith('-') && /^[a-zA-Z]+$/.test(c.args[0]) ? ['-' + c.args[0], ...c.args.slice(1)] : c.args
  const o = getopt(args, 'cxtzjJvpP', 'fC', { create: 'c', extract: 'x', list: 't', file: 'f', verbose: 'v', gzip: 'z', directory: 'C', 'strip-components': 'S' })
  if (o.bad) return usageErr(c, o.bad)
  const sh = c.sh
  const f = o.o.f ? String(o.o.f) : ''
  if (!f) { c.err.write('tar: Refusing to read archive contents from terminal (missing -f option)\ntar: Error is not recoverable: exiting now\n'); return 2 }
  const base = o.o.C ? sh.abs(String(o.o.C)) : sh.cwd
  if (o.o.c) {
    if (!o.rest.length) { c.err.write('tar: Cowardly refusing to create an empty archive\nTry \'tar --help\' or \'tar --usage\' for more information.\n'); return 2 }
    const ents: TarEnt[] = []
    let st = 0
    for (const r of o.rest) {
      const abs = normalize(r, base)
      if (!sh.fs.lookup(abs, false)) { c.err.write(`tar: ${r}: Cannot stat: No such file or directory\n`); st = 2; continue }
      const rel0 = r.replace(/^\/+/, '').replace(/\/+$/, '')
      sh.fs.walk(abs, (p, n) => {
        const rel = rel0 + p.slice(abs.length)
        ents.push({ p: rel + (n.t === 'd' ? '/' : ''), t: n.t, m: n.m, c: n.c, to: n.to })
        if (o.o.v) c.out.write(rel + (n.t === 'd' ? '/' : '') + '\n')
      })
    }
    if (st && !ents.length) { c.err.write('tar: Exiting with failure status due to previous errors\n'); return 2 }
    const target = sh.abs(f)
    let body = 'TAR1\n' + JSON.stringify(ents)
    if (o.o.z || /\.(tgz|tar\.gz)$/.test(f)) body = 'GZ1\n' + body
    else if (o.o.j || /\.(tbz2?|tar\.bz2)$/.test(f)) body = 'BZ1\n' + body
    try { sh.fs.write(target, body, sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`tar: ${f}: Cannot open: ${e.msg}\n`); return 2 } throw e }
    if (st) c.err.write('tar: Exiting with failure status due to previous errors\n')
    return st
  }
  const all = readArchive(c, f)
  if (typeof all === 'string') { c.err.write(`tar: ${all}\ntar: Error is not recoverable: exiting now\n`); return 2 }
  // tar xf a.tar path… extracts only the named members (and everything inside directories)
  const want = o.rest.map(r => r.replace(/\/+$/, ''))
  const ents = want.length ? all.filter(e => want.some(w => e.p.replace(/\/$/, '') === w || e.p.startsWith(w + '/'))) : all
  const missing = want.filter(w => !all.some(e => e.p.replace(/\/$/, '') === w || e.p.startsWith(w + '/')))
  for (const m of missing) c.err.write(`tar: ${m}: Not found in archive\n`)
  if (missing.length) c.err.write('tar: Exiting with failure status due to previous errors\n')
  if (o.o.t) {
    for (const e of ents) c.out.write(o.o.v ? `${e.t === 'd' ? 'drwxr-xr-x' : '-rw-r--r--'} ${sh.user}/users ${pad((e.c ?? '').length, 6)} 2026-11-23 12:00 ${e.p}\n` : e.p + '\n')
    return missing.length ? 2 : 0
  }
  if (o.o.x) {
    const strip = Number(o.o.S ?? 0)
    for (const e of ents) {
      const parts = e.p.replace(/\/$/, '').split('/').slice(strip)
      if (!parts.length || !parts[0]) continue
      const dest = normalize(parts.join('/'), base)
      try {
        if (e.t === 'd') { if (!sh.fs.lookup(dest)) sh.fs.mkdirp(dest, sh.user) }
        else {
          sh.fs.mkdirp(dirname(dest), sh.user)
          if (e.t === 'l') { if (sh.fs.lookup(dest, false)) sh.fs.remove(dest, sh.user); sh.fs.symlink(dest, e.to!, sh.user) }
          else { const n = sh.fs.write(dest, e.c ?? '', sh.user); n.m = e.m }
        }
        if (e.t === 'd') sh.fs.lookup(dest)!.m = e.m
        if (o.o.v) c.out.write(e.p + '\n')
      } catch (er) { if (er instanceof FsError) { c.err.write(`tar: ${e.p}: Cannot open: ${er.msg}\n`); return 2 } throw er }
    }
    return missing.length ? 2 : 0
  }
  c.err.write('tar: You must specify one of the \'-Acdtrux\', \'--delete\' or \'--test-label\' options\n')
  return 2
}

const gz = (kind: 'GZ1' | 'BZ1', ext: string): CmdFn => c => {
  const o = getopt(c.args, 'dkcfvl1239')
  if (o.o.l) {
    c.out.write('         compressed        uncompressed  ratio uncompressed_name\n')
    for (const f of o.rest) {
      const n = c.sh.fs.lookup(c.sh.abs(f))
      if (!n?.c?.startsWith(kind + '\n')) { c.err.write(`${c.name}: ${f}: not in gzip format\n`); continue }
      const raw = new TextEncoder().encode(n.c.slice(4)).length
      const comp = Math.max(20, Math.round(raw * 0.55) + 20)
      c.out.write(`${String(comp).padStart(19)} ${String(raw).padStart(19)} ${(raw ? ((1 - comp / raw) * 100).toFixed(1) : '0.0').padStart(5)}% ${f.slice(0, -ext.length)}\n`)
    }
    return 0
  }
  const decompress = !!o.o.d || /^(gunzip|bunzip2|zcat)$/.test(c.name)
  let st = 0
  for (const f of o.rest) {
    const abs = c.sh.abs(f)
    const n = c.sh.fs.lookup(abs)
    if (!n) { c.err.write(`${c.name}: ${f}: No such file or directory\n`); st = 1; continue }
    if (n.t === 'd') { c.err.write(`${c.name}: ${f} is a directory -- ignored\n`); st = 1; continue }
    if (decompress) {
      if (!f.endsWith(ext)) { c.err.write(`${c.name}: ${f}: unknown suffix -- ignored\n`); st = 1; continue }
      if (!n.c?.startsWith(kind + '\n')) { c.err.write(`${c.name}: ${f}: not in ${kind === 'GZ1' ? 'gzip' : 'bzip2'} format\n`); st = 1; continue }
      const text = n.c.slice(4)
      if (o.o.c || c.name === 'zcat') c.out.write(text)
      else { const out = abs.slice(0, -ext.length); c.sh.fs.write(out, text, c.sh.user); c.sh.fs.lookup(out)!.m = n.m; if (!o.o.k) c.sh.fs.remove(abs, c.sh.user) }
    } else {
      if (n.c?.startsWith(kind + '\n')) { c.err.write(`${c.name}: ${f} already has ${ext} suffix -- unchanged\n`); st = 2; continue }
      const body = kind + '\n' + (n.c ?? '')
      if (o.o.c) { c.out.write(body); continue }
      c.sh.fs.write(abs + ext, body, c.sh.user)
      c.sh.fs.lookup(abs + ext)!.m = n.m
      if (!o.o.k) c.sh.fs.remove(abs, c.sh.user)
    }
  }
  return st
}

export const zip: CmdFn = c => {
  const o = getopt(c.args, 'rqv')
  const [out0, ...srcs] = o.rest
  if (!out0 || !srcs.length) { c.err.write('zip error: Nothing to do!\n'); return 12 }
  const out = out0.endsWith('.zip') ? out0 : out0 + '.zip'
  const ents: TarEnt[] = []
  for (const s of srcs) {
    const abs = c.sh.abs(s)
    if (!c.sh.fs.lookup(abs, false)) { c.err.write(`\tzip warning: name not matched: ${s}\n`); continue }
    c.sh.fs.walk(abs, (p, n) => {
      if (n.t === 'd' && !o.o.r && p !== abs) return
      if (n.t === 'd' && p === abs && !o.o.r) { c.out.write(`  adding: ${s}/ (stored 0%)\n`) }
      const rel = s.replace(/\/$/, '') + p.slice(abs.length)
      ents.push({ p: rel + (n.t === 'd' ? '/' : ''), t: n.t, m: n.m, c: n.c })
      if (!o.o.q) c.out.write(`  adding: ${rel}${n.t === 'd' ? '/' : ''} (deflated 0%)\n`)
    })
  }
  if (!ents.length) { c.err.write('\nzip error: Nothing to do! (' + out + ')\n'); return 12 }
  c.sh.fs.write(c.sh.abs(out), 'ZIP1\n' + JSON.stringify(ents), c.sh.user)
  return 0
}
export const unzip: CmdFn = c => {
  const o = getopt(c.args, 'lqoj', 'd')
  const f = o.rest[0]
  if (!f) { c.err.write('UnZip 6.00 of 20 April 2009\nUsage: unzip [-Z] [-opts[modifiers]] file[.zip] [list] [-x xlist] [-d exdir]\n'); return 10 }
  let t: string
  try { t = c.sh.fs.read(c.sh.abs(f.endsWith('.zip') || c.sh.fs.lookup(c.sh.abs(f)) ? f : f + '.zip'), c.sh.user) } catch { c.err.write(`unzip:  cannot find or open ${f}, ${f}.zip or ${f}.ZIP.\n`); return 9 }
  if (!t.startsWith('ZIP1\n')) { c.err.write(`  End-of-central-directory signature not found.  Either this file is not\n  a zipfile, or it constitutes one disk of a multi-part archive.\n`); return 9 }
  const ents = JSON.parse(t.slice(5)) as TarEnt[]
  if (o.o.l) { c.out.write(`Archive:  ${f}\n  Length      Date    Time    Name\n---------  ---------- -----   ----\n${ents.map(e => `${pad((e.c ?? '').length, 9)}  2026-11-23 12:00   ${e.p}\n`).join('')}---------                     -------\n${pad(ents.reduce((a, e) => a + (e.c ?? '').length, 0), 9)}                     ${ents.length} files\n`); return 0 }
  const base = o.o.d ? c.sh.abs(String(o.o.d)) : c.sh.cwd
  if (!o.o.q) c.out.write(`Archive:  ${f}\n`)
  const shown = (p: string) => (o.o.d ? String(o.o.d).replace(/\/+$/, '') + '/' : '') + p
  for (const e of ents) {
    const dest = normalize(e.p, base)
    if (e.t === 'd') { c.sh.fs.mkdirp(dest, c.sh.user); if (!o.o.q) c.out.write(`   creating: ${shown(e.p)}\n`) }
    else { c.sh.fs.mkdirp(dirname(dest), c.sh.user); c.sh.fs.write(dest, e.c ?? '', c.sh.user); c.sh.fs.lookup(dest)!.m = e.m; if (!o.o.q) c.out.write(`  inflating: ${shown(e.p)}\n`) }
  }
  return 0
}
export const rsync: CmdFn = async c => {
  if (c.args.includes('--version')) { c.out.write('rsync  version 3.2.7  protocol version 31\n'); return 0 }
  const o = getopt(c.args, 'avrzhne', '', { archive: 'a', verbose: 'v', recursive: 'r', 'dry-run': 'n', delete: 'D' })
  const [src, dst] = o.rest
  if (!src || !dst) { c.err.write('Usage: rsync [OPTION]... SRC [SRC]... DEST\n'); return 1 }
  // server:path is on the training server (via ssh)
  const isRemote = (x: string) => /^[^/]*:/.test(x)
  const side = async (x: string) => {
    if (!isRemote(x)) return { fs: c.sh.fs, path: c.sh.abs(x.replace(/\/$/, '')), user: c.sh.user }
    const spec = x.slice(0, x.indexOf(':'))
    const host = spec.includes('@') ? spec.split('@')[1] : spec
    const user = spec.includes('@') ? spec.split('@')[0] : c.sh.user
    if (!(host in REMOTE_HOSTS)) { c.err.write(`ssh: Could not resolve hostname ${host}: Name or service not known\nrsync: connection unexpectedly closed (0 bytes received so far) [sender]\n`); return null }
    const r = await remote(c.sh)
    const p = x.slice(x.indexOf(':') + 1).replace(/\/$/, '')
    return { fs: r.fs, path: p.startsWith('/') ? p : (`/home/${user}/` + p).replace(/\/$/, ''), user }
  }
  const S = await side(src)
  const D = await side(dst)
  if (!S || !D) return 255
  const sn = S.fs.lookup(S.path)
  if (!sn) { c.err.write(`rsync: [sender] link_stat "${S.path}" failed: No such file or directory (2)\nrsync error: some files/attrs were not transferred (code 23)\n`); return 23 }
  if (sn.t === 'd' && !o.o.r && !o.o.a) { c.err.write(`skipping directory ${src}\n`); return 0 }
  const contentsOnly = src.endsWith('/')
  const base = sn.t === 'd' && !contentsOnly ? D.path + '/' + basename(S.path) : D.path
  if (o.o.v) c.out.write('sending incremental file list\n')
  let sent = 0
  let total = 0
  const label = (rel: string) => (sn.t === 'd' ? (contentsOnly ? '' : basename(S.path) + '/') + rel.slice(1) : basename(S.path))
  // --delete: remove from the destination what is missing in the source
  if (o.o.D && sn.t === 'd' && D.fs.lookup(base)?.t === 'd') {
    const gone: string[] = []
    D.fs.walk(base, p => { if (p !== base && !S.fs.lookup(S.path + p.slice(base.length), false)) gone.push(p) })
    for (const p of gone) {
      if (!D.fs.lookup(p, false)) continue
      if (o.o.v) c.out.write('deleting ' + label(p.slice(base.length)) + '\n')
      if (!o.o.n) { const { dir, name } = D.fs.parent(p); delete dir.k![name] }
    }
  }
  S.fs.walk(S.path, (p, n) => {
    const rel = p.slice(S.path.length)
    const target = sn.t === 'd' ? base + rel : (D.fs.lookup(D.path)?.t === 'd' ? D.path + '/' + basename(S.path) : D.path)
    const ex = D.fs.lookup(target)
    if (n.t === 'd') { if (!o.o.n && !ex) D.fs.mkdirp(target, D.user); return }
    const size = new TextEncoder().encode(n.c ?? '').length
    total += size
    if (ex?.t === 'f' && ex.c === n.c) return
    sent += size
    if (o.o.v) c.out.write(label(rel) + '\n')
    if (!o.o.n) { D.fs.mkdirp(dirname(target), D.user); const nn = D.fs.write(target, n.c ?? '', D.user); nn.m = n.m; if (o.o.a) nn.mt = n.mt }
  })
  if (o.o.v) c.out.write(`\nsent ${sent + 120} bytes  received ${35} bytes  ${((sent + 155) * 2).toFixed(2)} bytes/sec\ntotal size is ${total}  speedup is ${(total / (sent + 155)).toFixed(2)}${o.o.n ? ' (DRY RUN)' : ''}\n`)
  return 0
}

// ───────── packages ─────────
export const PACKAGES: Record<string, [string, string]> = {
  tree: ['2.1.1-2ubuntu3', 'displays directory tree, in color'], htop: ['3.3.0-4', 'interactive processes viewer'], cowsay: ['3.03+dfsg2-8', 'configurable talking cow'], figlet: ['2.2.5-3', 'Make large character ASCII banners out of ordinary text'],
  zip: ['3.0-13build1', 'Archiver for .zip files'], unzip: ['6.0-28ubuntu4', 'De-archiver for .zip files'], ncdu: ['1.19-0.1', 'ncurses disk usage viewer'], tmux: ['3.4-1ubuntu0.1', 'terminal multiplexer'], jq: ['1.7.1-3build1', 'lightweight and flexible command-line JSON processor'],
  'build-essential': ['12.10ubuntu1', 'Informational list of build-essential packages'], gcc: ['4:13.2.0-7ubuntu1', 'GNU C compiler'], make: ['4.3-4.1build2', 'utility for directing compilation'], neofetch: ['7.1.0-4', 'Shows Linux System Information with Distribution Logo'],
  git: ['1:2.43.0-1ubuntu7', 'fast, scalable, distributed revision control system'], curl: ['8.5.0-2ubuntu10', 'command line tool for transferring data with URL syntax'], wget: ['1.21.4-1ubuntu4', 'retrieves files from the web'], nano: ['7.2-2build1', 'small, friendly text editor'], vim: ['2:9.1.0016-1ubuntu7', 'Vi IMproved'],
  'net-tools': ['2.10-0.1ubuntu4', 'NET-3 networking toolkit'], traceroute: ['1:2.1.5-1', 'Traces the route taken by packets over an IPv4/IPv6 network'], rsync: ['3.2.7-1ubuntu1', 'fast, versatile, remote (and local) file-copying tool'], 'openssh-client': ['1:9.6p1-3ubuntu13', 'secure shell (SSH) client'], bc: ['1.07.1-3build1', 'GNU bc arbitrary precision calculator language'],
  coreutils: ['9.4-3ubuntu6', 'GNU core utilities'], bash: ['5.2.21-2ubuntu4', 'GNU Bourne Again SHell'], tar: ['1.35+dfsg-3', 'GNU version of the tar archiving utility'], gzip: ['1.12-1ubuntu3', 'GNU compression utilities'], python3: ['3.12.3-0ubuntu2', 'interactive high-level object-oriented language'], lynx: ['2.9.0dev.12-1', 'classic non-graphical (text-mode) web browser'],
}
export const OPTIONAL: Record<string, string> = { tree: 'tree', htop: 'htop', cowsay: 'cowsay', figlet: 'figlet', zip: 'zip', unzip: 'unzip', ncdu: 'ncdu', tmux: 'tmux', neofetch: 'neofetch', gcc: 'build-essential', make: 'build-essential', traceroute: 'traceroute', rsync: 'rsync', bc: 'bc', screen: 'tmux' }
const ALIASES_PKG: Record<string, string> = { gcc: 'build-essential', make: 'build-essential' }

export const apt: CmdFn = async c => {
  const sh = c.sh
  const o = getopt(c.args, 'yqs', '', { yes: 'y' })
  const [sub, ...pk] = o.rest
  const root = sh.user === 'root'
  const lockErr = () => { c.err.write('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?\n'); return 100 }
  if (!sub) { c.out.write('apt 2.7.14 (amd64)\nUsage: apt [options] command\n'); return 0 }
  if (c.name === 'apt' && /^(install|remove|purge|update|upgrade|autoremove|dist-upgrade)$/.test(sub) && !root) {
    if (sub === 'update') { c.err.write('Reading package lists... Done\nE: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nW: Problem unlinking the file /var/cache/apt/pkgcache.bin - RemoveCaches (13: Permission denied)\n'); return 100 }
    return lockErr()
  }
  if (!root && /^(install|remove|purge|update|upgrade)$/.test(sub)) return lockErr()
  switch (sub) {
    case 'update': c.out.write('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]\nGet:3 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nFetched 252 kB in 1s (310 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.\n'); return 0
    case 'upgrade': case 'dist-upgrade': c.out.write('Reading package lists... Done\nBuilding dependency tree... Done\nCalculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n'); return 0
    case 'autoremove': c.out.write('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n'); return 0
    case 'install': {
      if (!pk.length) { c.out.write('Reading package lists... Done\n'); return 0 }
      let st = 0
      for (let p of pk) {
        p = ALIASES_PKG[p] && !PACKAGES[p] ? ALIASES_PKG[p] : p
        if (!PACKAGES[p]) { c.err.write(`E: Unable to locate package ${p}\n`); st = 100; continue }
        if (sh.rt.pkgs.has(p)) { c.out.write(`${p} is already the newest version (${PACKAGES[p][0]}).\n`); continue }
        c.out.write(`Reading package lists... Done\nBuilding dependency tree... Done\nThe following NEW packages will be installed:\n  ${p}\n0 upgraded, 1 newly installed, 0 to remove and 0 not upgraded.\nGet:1 http://archive.ubuntu.com/ubuntu noble/main amd64 ${p} amd64 ${PACKAGES[p][0]} [48.3 kB]\nFetched 48.3 kB in 0s (1,210 kB/s)\nSelecting previously unselected package ${p}.\nUnpacking ${p} (${PACKAGES[p][0]}) ...\nSetting up ${p} (${PACKAGES[p][0]}) ...\n`)
        sh.rt.pkgs.add(p)
        if (p === 'build-essential') { sh.rt.pkgs.add('gcc'); sh.rt.pkgs.add('make') }
        for (const [cmd, pkg] of Object.entries(OPTIONAL)) if (pkg === p) { try { sh.fs.write('/usr/bin/' + cmd, 'ELF\n', 'root', false, 0o755) } catch { /* ignore */ } }
      }
      return st
    }
    case 'remove': case 'purge': {
      let st = 0
      for (const p of pk) {
        if (!sh.rt.pkgs.has(p)) { c.err.write(`Package '${p}' is not installed, so not removed\n`); continue }
        sh.rt.pkgs.delete(p)
        c.out.write(`Reading package lists... Done\nThe following packages will be REMOVED:\n  ${p}\n0 upgraded, 0 newly installed, 1 to remove and 0 not upgraded.\nRemoving ${p} (${PACKAGES[p]?.[0] ?? '1.0'}) ...\n`)
      }
      return st
    }
    case 'search': {
      const q = pk[0] ?? ''
      c.out.write('Sorting... Done\nFull Text Search... Done\n')
      for (const [n, [v, d]] of Object.entries(PACKAGES)) if (n.includes(q) || d.toLowerCase().includes(q.toLowerCase())) c.out.write(`${n}/noble ${v} amd64${sh.rt.pkgs.has(n) ? ' [installed]' : ''}\n  ${d}\n\n`)
      return 0
    }
    case 'show': case 'info': {
      const p = pk[0]
      if (!PACKAGES[p]) { c.err.write(`E: No packages found\n`); return 100 }
      c.out.write(`Package: ${p}\nVersion: ${PACKAGES[p][0]}\nPriority: optional\nSection: universe/utils\nMaintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>\nArchitecture: amd64\nDescription: ${PACKAGES[p][1]}\n`)
      return 0
    }
    case 'list': {
      c.out.write('Listing... Done\n')
      for (const [n, [v]] of Object.entries(PACKAGES)) { const inst = sh.rt.pkgs.has(n); if (!o.o.s && (c.args.includes('--installed') ? inst : true)) c.out.write(`${n}/noble ${v} amd64${inst ? ' [installed]' : ''}\n`) }
      return 0
    }
    default: c.err.write(`E: Invalid operation ${sub}\n`); return 100
  }
}
export const dpkg: CmdFn = c => {
  const sh = c.sh
  const o = getopt(c.args, 'lLsSi', '', {})
  if (o.o.l) {
    c.out.write('Desired=Unknown/Install/Remove/Purge/Hold\n| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend\n|/ Err?=(none)/Reinst-required (Status,Err: uppercase=bad)\n||/ Name           Version          Architecture Description\n+++-==============-================-============-=================================\n')
    for (const p of [...sh.rt.pkgs].sort()) if (!o.rest.length || o.rest.some(r => p.includes(r.replace(/\*/g, '')))) c.out.write(`ii  ${p.padEnd(14)} ${(PACKAGES[p]?.[0] ?? '1.0').padEnd(16)} amd64        ${PACKAGES[p]?.[1] ?? ''}\n`)
    return 0
  }
  if (o.o.s) {
    const p = o.rest[0]
    if (!sh.rt.pkgs.has(p)) { c.err.write(`dpkg-query: package '${p}' is not installed and no information is available\n`); return 1 }
    c.out.write(`Package: ${p}\nStatus: install ok installed\nVersion: ${PACKAGES[p]?.[0] ?? '1.0'}\nDescription: ${PACKAGES[p]?.[1] ?? ''}\n`)
    return 0
  }
  if (o.o.S) { const f = o.rest[0]; const n = f?.split('/').pop() ?? ''; const pkg = Object.entries(OPTIONAL).find(([cmd]) => cmd === n)?.[1] ?? (n === 'ls' || n === 'cp' ? 'coreutils' : n === 'bash' ? 'bash' : ''); if (!pkg) { c.err.write(`dpkg-query: no path found matching pattern ${f}\n`); return 1 } c.out.write(`${pkg}: ${f}\n`); return 0 }
  if (c.args.includes('-L')) { const p = c.args[c.args.length - 1]; c.out.write(`/.\n/usr\n/usr/bin\n/usr/bin/${p}\n`); return 0 }
  if (c.args.includes('-i') || c.args.includes('-r')) { if (sh.user !== 'root') { c.err.write('dpkg: error: requested operation requires superuser privilege\n'); return 2 } return 0 }
  c.err.write('Type dpkg --help for help about installing and deinstalling packages.\n')
  return 2
}

// ───────── building ─────────
export const make: CmdFn = async c => {
  const o = getopt(c.args, 'nsB', 'fC')
  const dir = o.o.C ? c.sh.abs(String(o.o.C)) : c.sh.cwd
  const mf = o.o.f ? c.sh.abs(String(o.o.f)) : ['Makefile', 'makefile', 'GNUmakefile'].map(n => dir + '/' + n).find(p => c.sh.fs.lookup(p))
  if (!mf) { c.err.write(`make: *** No ${o.rest.length ? 'rule to make target \'' + o.rest[0] + '\'' : 'targets specified and no makefile found'}.  Stop.\n`); return 2 }
  const text = c.sh.fs.read(mf, c.sh.user)
  const vars: Record<string, string> = {}
  const rules: Record<string, { deps: string[]; recipe: string[] }> = {}
  let cur: string | null = null
  let first = ''
  const mlines = text.split('\n')
  for (let ln = 0; ln < mlines.length; ln++) {
    const raw = mlines[ln]
    if (/^\s*#/.test(raw) || !raw.trim()) continue
    let m: RegExpExecArray | null
    if (raw.startsWith('\t')) { if (cur) rules[cur].recipe.push(raw.slice(1)); continue }
    if ((m = /^(\w+)\s*[:+]?=\s*(.*)$/.exec(raw))) { vars[m[1]] = m[2].replace(/\$\((\w+)\)/g, (_, k) => vars[k] ?? ''); continue }
    if ((m = /^([^:\s]+)\s*:\s*(.*)$/.exec(raw))) { const t = m[1]; rules[t] = { deps: m[2].replace(/\$\((\w+)\)/g, (_, k) => vars[k] ?? '').split(/\s+/).filter(Boolean), recipe: [] }; cur = t; if (!first && !t.startsWith('.')) first = t; continue }
    c.err.write(`${basename(mf)}:${ln + 1}: *** missing separator${/^ {8}/.test(raw) ? ' (did you mean TAB instead of 8 spaces?)' : ''}.  Stop.\n`)
    return 2
  }
  const built = new Set<string>()
  const build = async (t: string, top: boolean): Promise<number> => {
    const r = rules[t]
    const abs = normalize(t, dir)
    if (!r) { if (c.sh.fs.lookup(abs)) return 0; c.err.write(`make: *** No rule to make target '${t}'.  Stop.\n`); return 2 }
    if (built.has(t)) return 0
    built.add(t)
    for (const d of r.deps) { const code = await build(d, false); if (code) return code }
    const exists = c.sh.fs.lookup(abs)
    const phony = !c.sh.fs.lookup(abs) || ['all', 'clean', 'install', 'test'].includes(t)
    const stale = !exists || r.deps.some(d => (c.sh.fs.lookup(normalize(d, dir))?.mt ?? 0) > (exists?.mt ?? 0))
    if (!stale && !phony) { if (top) c.out.write(`make: '${t}' is up to date.\n`); return 0 }
    if (!r.recipe.length && top && exists) c.out.write(`make: Nothing to be done for '${t}'.\n`)
    const old = c.sh.cwd
    c.sh.cwd = dir
    try {
      for (let line of r.recipe) {
        line = line.replace(/\$\((\w+)\)/g, (_, k) => vars[k] ?? '').replace(/\$@/g, t).replace(/\$</g, r.deps[0] ?? '').replace(/\$\^/g, r.deps.join(' '))
        const silent = line.startsWith('@')
        if (silent) line = line.slice(1)
        if (!silent && !o.o.s) c.out.write(line + '\n')
        if (o.o.n) continue
        const code = await c.sh.evalText(line, c.io, 'make')
        if (code) { c.err.write(`make: *** [${basename(mf)}:1: ${t}] Error ${code}\n`); return 2 }
      }
    } finally { c.sh.cwd = old }
    return 0
  }
  const targets = o.rest.length ? o.rest : [first]
  for (const t of targets) { const code = await build(t, true); if (code) return code }
  return 0
}

export const sysCommands: Record<string, CmdFn> = {
  ...SIMPLE, date, cal, tar, gzip: gz('GZ1', '.gz'), gunzip: gz('GZ1', '.gz'), zcat: gz('GZ1', '.gz'), bzip2: gz('BZ1', '.bz2'), bunzip2: gz('BZ1', '.bz2'),
  zip, unzip, rsync, apt, 'apt-get': apt, 'apt-cache': apt, dpkg, gcc, cc: gcc, make,
}
void [lines, fmtDate, GROUPS, FsError]
export type { Node }
