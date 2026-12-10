import { VFS, type FsSpec } from './vfs'
import { Shell, type TerminalIO } from './shell'
import { COMMANDS, REAL_BUILTINS } from './commands'

const BASHRC = `# ~/.bashrc: executed by bash(1) for non-login shells.
HISTSIZE=1000
alias ls='ls --color=auto'
alias grep='grep --color=auto'
alias ll='ls -alF'
alias la='ls -A'
alias l='ls -CF'
`

export const BASE: FsSpec = {
  '/etc/hostname': 'linux\n',
  '/etc/hosts': '127.0.0.1\tlocalhost\n127.0.1.1\tlinux\n::1\tlocalhost ip6-localhost ip6-loopback\n',
  '/etc/os-release': 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.1 LTS (Noble Numbat)"\nID=ubuntu\nID_LIKE=debian\n',
  '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nlearner:x:1000:1000:Learner,,,:/home/learner:/bin/bash\nalice:x:1001:1001:Alice:/home/alice:/bin/bash\nbob:x:1002:1002:Bob:/home/bob:/bin/bash\n',
  '/etc/group': 'root:x:0:\nsudo:x:27:learner\nusers:x:100:\nlearner:x:1000:\nalice:x:1001:\nbob:x:1002:\n',
  '/etc/shells': '/bin/sh\n/bin/bash\n/usr/bin/dash\n',
  '/etc/shadow': { c: 'root:!:20000:0:99999:7:::\n', m: 0o640, o: 'root', g: 'root' },
  '/etc/fstab': 'UUID=1a2b3c4d-0000-1111-2222-333344445555 / ext4 errors=remount-ro 0 1\nUUID=ABCD-1234 /boot/efi vfat umask=0077 0 1\n',
  '/etc/motd': 'Welcome to Ubuntu 24.04.1 LTS\n',
  '/etc/environment': 'PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\n',
  '/var/log/syslog': 'Nov 23 09:15:01 linux CRON[1201]: (root) CMD (command -v debian-sa1 > /dev/null)\nNov 23 09:17:01 linux CRON[1233]: (root) CMD (cd / && run-parts --report /etc/cron.hourly)\nNov 23 09:20:44 linux systemd[1]: Started Daily apt download activities.\nNov 23 09:31:12 linux kernel: [ 3601.2] eth0: link up\nNov 23 10:02:09 linux sshd[1204]: Accepted password for learner from 192.168.1.5 port 51432 ssh2\n',
  '/var/log/auth.log': 'Nov 23 09:10:01 linux sshd[1100]: Failed password for invalid user admin from 203.0.113.9 port 40022 ssh2\nNov 23 09:10:05 linux sshd[1100]: Failed password for invalid user admin from 203.0.113.9 port 40024 ssh2\nNov 23 10:02:09 linux sshd[1204]: Accepted password for learner from 192.168.1.5 port 51432 ssh2\n',
  '/var/log/dpkg.log': '2026-11-02 08:12:31 install nano:amd64 <none> 7.2-2build1\n2026-11-02 08:12:32 status installed nano:amd64 7.2-2build1\n',
  '/tmp/': { dir: true, m: 0o1777, o: 'root', g: 'root' },
  '/root/': { dir: true, m: 0o700, o: 'root', g: 'root' },
  '/boot/': { dir: true, o: 'root' },
  '/opt/': { dir: true, o: 'root' },
  '/srv/': { dir: true, o: 'root' },
  '/mnt/': { dir: true, o: 'root' },
  '/media/': { dir: true, o: 'root' },
  '/usr/local/bin/': { dir: true, o: 'root' },
  '/usr/share/doc/': { dir: true, o: 'root' },
  '/var/www/': { dir: true, o: 'root' },
  '/dev/null': { c: '', m: 0o666, o: 'root' },
  '/dev/zero': { c: '', m: 0o666, o: 'root' },
  '/dev/urandom': { c: '', m: 0o666, o: 'root' },
  '/dev/sda': { c: '', m: 0o660, o: 'root', g: 'disk' },
  '/dev/sda1': { c: '', m: 0o660, o: 'root', g: 'disk' },
  '/dev/sda2': { c: '', m: 0o660, o: 'root', g: 'disk' },
  '/dev/sdb': { c: '', m: 0o660, o: 'root', g: 'disk' },
  '/dev/sdb1': { c: '', m: 0o660, o: 'root', g: 'disk' },
  '/mnt/flash/': { dir: true, o: 'root' },
  '/proc/cpuinfo': 'processor\t: 0\nmodel name\t: Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz\ncpu MHz\t\t: 1800.000\n',
  '/proc/meminfo': 'MemTotal:        4015996 kB\nMemFree:         2007100 kB\nMemAvailable:    2640312 kB\n',
  '/home/learner/.bashrc': BASHRC,
  '/home/learner/.profile': '# ~/.profile: executed by the command interpreter for login shells.\nif [ -n "$BASH_VERSION" ]; then\n    if [ -f "$HOME/.bashrc" ]; then\n        . "$HOME/.bashrc"\n    fi\nfi\n',
  '/home/learner/.bash_logout': '# ~/.bash_logout\n',
  '/home/alice/': { dir: true, o: 'alice' },
  '/home/bob/': { dir: true, o: 'bob' },
}

/** Stubs in /usr/bin for external commands, so which/type/ls behave as on a real system. */
export function newFs(spec: FsSpec = {}): VFS {
  const fs = new VFS()
  const stubs: FsSpec = {}
  const external = ['echo', 'printf', 'pwd', 'kill', 'test', 'true', 'false']
  for (const name of Object.keys(COMMANDS)) if (!REAL_BUILTINS.has(name) || external.includes(name)) stubs['/usr/bin/' + name] = { c: 'ELF\n', m: 0o755, o: 'root' }
  fs.load({ '/home/learner/': { dir: true, o: 'learner' } })
  fs.load(BASE)
  fs.load(stubs)
  fs.symlink('/bin', 'usr/bin', 'root')
  fs.load(spec)
  return fs
}

export async function createShell(spec: FsSpec = {}, io?: TerminalIO): Promise<Shell> {
  const sh = new Shell(newFs(spec))
  if (io) sh.io = io
  await sh.run('source ~/.bashrc')
  sh.hist.length = 0
  sh.status = 0
  return sh
}
