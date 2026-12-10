// Training disk model: system disk sda and an attached flash drive sdb (partition sdb1).
// The flash drive can be mounted, unmounted, formatted, checked and imaged.
import type { CmdFn, Ctx, Shell } from '../shell'
import { FsError, tick, normalize, type Node } from '../vfs'
import { getopt } from './util'

export interface DiskState { fs: 'vfat' | 'ext4'; label: string; uuid: string; mount: string | null; store: Record<string, Node>; saved: Record<string, Node> | null }

const f = (c: string): Node => ({ t: 'f', m: 0o644, o: 'learner', g: 'users', mt: tick(), c })
const d = (k: Record<string, Node>): Node => ({ t: 'd', m: 0o755, o: 'learner', g: 'users', mt: tick(), k })

export function disk(sh: Shell): DiskState {
  const rt = sh.rt as typeof sh.rt & { disk?: DiskState }
  rt.disk ??= {
    fs: 'vfat', label: 'FLASH', uuid: '5E1F-0A2B', mount: null, saved: null,
    store: {
      'readme.txt': f('Department flash drive. Do not keep the only copy of anything here!\n'),
      'photos': d({ 'sea.jpg': f('JPEG sea\n'), 'mountains.jpg': f('JPEG mountains\n') }),
      'documents': d({ 'contract.txt': f('Contract No. 17\n'), 'budget.csv': f('item,amount\nrent,500\n') }),
    },
  }
  return rt.disk
}

const isRoot = (c: Ctx) => c.sh.user === 'root'
const DEV = '/dev/sdb1'
const SIZE = '7.5G'

const BASE_MOUNTS = 'sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime)\nproc on /proc type proc (rw,nosuid,nodev,noexec,relatime)\n/dev/sda2 on / type ext4 (rw,relatime,errors=remount-ro)\ntmpfs on /dev/shm type tmpfs (rw,nosuid,nodev)\n/dev/sda1 on /boot/efi type vfat (rw,relatime,fmask=0077,dmask=0077)\ntmpfs on /run/user/1000 type tmpfs (rw,nosuid,nodev,relatime,size=400408k,mode=700,uid=1000,gid=1000)\n'

const mount: CmdFn = c => {
  const st = disk(c.sh)
  const o = getopt(c.args, 'rvw', 'to', {})
  if (!o.rest.length) {
    c.out.write(BASE_MOUNTS + (st.mount ? `${DEV} on ${st.mount} type ${st.fs} (rw,relatime${st.fs === 'vfat' ? ',fmask=0022,dmask=0022' : ''})\n` : ''))
    return 0
  }
  if (!isRoot(c)) { c.err.write('mount: only root can do that\n'); return 32 }
  const [dev, dirArg] = o.rest
  if (!dirArg) { c.err.write(`mount: ${dev}: can't find in /etc/fstab.\n`); return 1 }
  const dir = c.sh.abs(dirArg)
  const node = c.sh.fs.lookup(dir)
  if (!node || node.t !== 'd') { c.err.write(`mount: ${dir}: mount point does not exist.\n`); return 32 }
  if (dev === '/dev/sdb') { c.err.write(`mount: ${dir}: wrong fs type, bad option, bad superblock on /dev/sdb, missing codepage or helper program, or other error.\n`); return 32 }
  if (dev !== DEV) { c.err.write(`mount: ${dir}: special device ${dev} does not exist.\n`); return 32 }
  if (st.mount) { c.err.write(`mount: ${st.mount}: ${DEV} already mounted on ${st.mount}.\n`); return 32 }
  st.saved = node.k!
  node.k = st.store
  st.store = {}
  st.mount = dir
  node.mt = tick()
  return 0
}

const umount: CmdFn = c => {
  const st = disk(c.sh)
  const arg = c.args.find(a => !a.startsWith('-'))
  if (!arg) { c.err.write('Usage: umount <directory|device>\n'); return 1 }
  const target = arg === DEV ? st.mount ?? DEV : c.sh.abs(arg)
  if (!st.mount || target !== st.mount) { c.err.write(`umount: ${target}: not mounted.\n`); return 32 }
  if (!isRoot(c)) { c.err.write(`umount: ${target}: must be superuser to unmount.\n`); return 32 }
  const busy = (p: string) => p === st.mount || p.startsWith(st.mount + '/')
  if (busy(c.sh.cwd) || c.sh.userStack.some(u => busy(u.cwd))) { c.err.write(`umount: ${target}: target is busy.\n`); return 32 }
  const node = c.sh.fs.lookup(st.mount)!
  st.store = node.k!
  node.k = st.saved ?? {}
  st.saved = null
  st.mount = null
  return 0
}

const lsblk: CmdFn = c => {
  const st = disk(c.sh)
  const o = getopt(c.args, 'fa', '', {})
  if (o.o.f) {
    c.out.write('NAME   FSTYPE LABEL UUID                                 MOUNTPOINTS\nsda                                                       \n' +
      '├─sda1 vfat         ABCD-1234                            /boot/efi\n└─sda2 ext4         1a2b3c4d-0000-1111-2222-333344445555 /\n' +
      `sdb                                                       \n└─sdb1 ${st.fs.padEnd(6)} ${st.label.padEnd(5)} ${st.uuid.padEnd(36)} ${st.mount ?? ''}\nsr0                                                       \n`)
    return 0
  }
  c.out.write('NAME   MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS\nsda      8:0    0    50G  0 disk \n├─sda1   8:1    0   512M  0 part /boot/efi\n└─sda2   8:2    0  49.5G  0 part /\n' +
    `sdb      8:16   1   ${SIZE}  0 disk \n└─sdb1   8:17   1   ${SIZE}  0 part ${st.mount ?? ''}\nsr0     11:0    1  1024M  0 rom  \n`)
  return 0
}

const df: CmdFn = c => {
  const st = disk(c.sh)
  const o = getopt(c.args, 'hTi', '', { 'human-readable': 'h' })
  const h = !!o.o.h
  type Row = [string, string, string, string, string, string, string]
  const rows: Row[] = [
    ['tmpfs', 'tmpfs', h ? '391M' : '400408', h ? '1.2M' : '1216', h ? '390M' : '399192', '1%', '/run'],
    ['/dev/sda2', 'ext4', h ? '49G' : '50620216', h ? '12G' : '12419640', h ? '35G' : '35564508', '26%', '/'],
    ['tmpfs', 'tmpfs', h ? '2.0G' : '2002000', '0', h ? '2.0G' : '2002000', '0%', '/dev/shm'],
    ['/dev/sda1', 'vfat', h ? '511M' : '523248', h ? '6.1M' : '6220', h ? '505M' : '517028', '2%', '/boot/efi'],
    ['tmpfs', 'tmpfs', h ? '391M' : '400404', h ? '12K' : '12', h ? '391M' : '400392', '1%', '/run/user/1000'],
  ]
  if (st.mount) rows.push([DEV, st.fs, h ? SIZE : '7831552', h ? '1.0M' : '1024', h ? SIZE : '7830528', '1%', st.mount])
  let show = rows
  if (o.rest.length) {
    show = []
    for (const a of o.rest) {
      const p = a.startsWith('/dev/') ? a : c.sh.abs(a)
      if (!a.startsWith('/dev/') && !c.sh.fs.lookup(p)) { c.err.write(`df: ${a}: No such file or directory\n`); return 1 }
      const hit = a.startsWith('/dev/') ? rows.find(r => r[0] === a) : rows.filter(r => p === r[6] || p.startsWith(r[6] === '/' ? '/' : r[6] + '/')).sort((x, y) => y[6].length - x[6].length)[0]
      if (hit) show.push(hit)
    }
  }
  const head: Row = ['Filesystem', 'Type', h ? 'Size' : '1K-blocks', 'Used', h ? 'Avail' : 'Available', 'Use%', 'Mounted on']
  const all = [head, ...show].map(r => (o.o.T ? r : [r[0], ...r.slice(2)]))
  const n = all[0].length
  const w = Array.from({ length: n - 1 }, (_, i) => Math.max(...all.map(r => r[i].length)))
  for (const r of all) c.out.write(r.slice(0, n - 1).map((x, i) => (i < (o.o.T ? 2 : 1) ? x.padEnd(w[i]) : x.padStart(w[i]))).join(' ') + ' ' + r[n - 1] + '\n')
  return 0
}

const fdisk: CmdFn = c => {
  if (!isRoot(c)) { c.err.write('fdisk: cannot open /dev/sda: Permission denied\n'); return 1 }
  const st = disk(c.sh)
  c.out.write('Disk /dev/sda: 50 GiB, 53687091200 bytes, 104857600 sectors\nDisk model: VBOX HARDDISK\nUnits: sectors of 1 * 512 = 512 bytes\nDevice       Start       End   Sectors  Size Type\n/dev/sda1     2048   1050623   1048576  512M EFI System\n/dev/sda2  1050624 104855551 103804928 49.5G Linux filesystem\n\n' +
    `Disk /dev/sdb: 7.47 GiB, 8019509248 bytes, 15663104 sectors\nDisk model: USB Flash Disk\nUnits: sectors of 1 * 512 = 512 bytes\nDevice     Boot Start      End  Sectors  Size Id Type\n/dev/sdb1        2048 15663103 15661056  7.5G ${st.fs === 'vfat' ? ' c W95 FAT32 (LBA)' : '83 Linux'}\n`)
  return 0
}

const blkid: CmdFn = c => {
  const st = disk(c.sh)
  const all = [
    `/dev/sda1: UUID="ABCD-1234" TYPE="vfat" PARTUUID="0e8f1a2b-01"`,
    `/dev/sda2: UUID="1a2b3c4d-0000-1111-2222-333344445555" TYPE="ext4" PARTUUID="0e8f1a2b-02"`,
    `${DEV}: LABEL="${st.label}" UUID="${st.uuid}" TYPE="${st.fs}" PARTUUID="7c3d9e10-01"`,
  ]
  const want = c.args.filter(a => a.startsWith('/dev/'))
  const rows = want.length ? all.filter(r => want.some(w => r.startsWith(w + ':'))) : all
  if (!rows.length) return 2
  c.out.write(rows.join('\n') + '\n')
  return 0
}

const mkfs = (fixed?: 'ext4' | 'vfat'): CmdFn => c => {
  const o = getopt(c.args, 'qF', 'tLnc', {})
  const type = fixed ?? (o.o.t === 'ext4' ? 'ext4' : o.o.t === 'vfat' || o.o.t === 'fat' ? 'vfat' : undefined)
  const dev = o.rest[0]
  if (!type) { c.err.write(`mkfs: failed to execute mkfs.${o.o.t ?? ''}: No such file or directory\n`); return 1 }
  if (!dev) { c.err.write('Usage: mkfs.' + type + ' [options] device\n'); return 1 }
  if (dev === '/dev/sda' || dev.startsWith('/dev/sda')) { c.err.write(`${dev} contains a mounted filesystem — refused (the practice terminal protects the system disk).\n`); return 1 }
  if (dev !== DEV) { c.err.write(`The file ${dev} does not exist and no size was specified.\n`); return 1 }
  if (!isRoot(c)) { c.err.write(`mkfs.${type}: Permission denied while trying to determine filesystem size\n`); return 1 }
  const st = disk(c.sh)
  if (st.mount) { c.err.write(`${type === 'ext4' ? 'mke2fs 1.47.0 (5-Feb-2023)\n' : ''}${DEV} contains a mounted filesystem with type '${st.fs}'. Unmount it first.\n`); return 1 }
  const label = String(type === 'ext4' ? o.o.L ?? '' : o.o.n ?? '')
  st.fs = type
  st.label = label.toUpperCase() === label || type === 'ext4' ? label : label.toUpperCase()
  st.uuid = type === 'ext4' ? '9b2f6c1e-3d4a-4e5f-8a9b-0c1d2e3f4a5b' : '7A1C-33E0'
  st.store = type === 'ext4' ? { 'lost+found': { t: 'd', m: 0o700, o: 'root', g: 'root', mt: tick(), k: {} } } : {}
  c.out.write(type === 'ext4'
    ? 'mke2fs 1.47.0 (5-Feb-2023)\nCreating filesystem with 1957632 4k blocks and 489600 inodes\nAllocating group tables: done\nWriting inode tables: done\nCreating journal (16384 blocks): done\nWriting superblocks and filesystem accounting information: done\n'
    : 'mkfs.fat 4.2 (2021-01-31)\n')
  return 0
}

const fsck: CmdFn = c => {
  const dev = c.args.find(a => !a.startsWith('-'))
  c.out.write('fsck from util-linux 2.39.3\n')
  if (!dev) return 0
  if (dev !== DEV) { c.err.write(`fsck.ext4: No such file or directory while trying to open ${dev}\n`); return 8 }
  if (!isRoot(c)) { c.err.write(`fsck.${disk(c.sh).fs}: Permission denied while trying to open ${dev}\n`); return 8 }
  const st = disk(c.sh)
  if (st.mount) { c.err.write(`${DEV} is mounted.\ne2fsck: Cannot continue, aborting.\n`); return 8 }
  let files = 0
  const count = (k: Record<string, Node>) => { for (const n of Object.values(k)) { files++; if (n.k) count(n.k) } }
  count(st.store)
  c.out.write(st.fs === 'ext4' ? `${DEV}: clean, ${files + 10}/489600 files, 52590/1957632 blocks\n` : `fsck.fat 4.2 (2021-01-31)\n${DEV}: ${files} files, ${files + 4}/1956352 clusters\n`)
  return 0
}

const dd: CmdFn = c => {
  const kv: Record<string, string> = {}
  for (const a of c.args) { const m = /^(\w+)=(.*)$/.exec(a); if (!m) { c.err.write(`dd: unrecognized operand '${a}'\n`); return 1 } kv[m[1]] = m[2] }
  const unit = (s: string) => { const m = /^(\d+)([KMG]?)$/.exec(s ?? '512'); if (!m) return NaN; return Number(m[1]) * ({ '': 1, K: 1024, M: 1048576, G: 1073741824 } as Record<string, number>)[m[2]] }
  const bs = unit(kv.bs ?? '512')
  const count = kv.count === undefined ? undefined : Number(kv.count)
  if (!kv.of) { c.err.write('dd: the practice terminal requires of=FILE\n'); return 1 }
  const src = kv.if
  let data: string
  let bytes: number
  if (!src || src === '/dev/zero' || src === '/dev/urandom') {
    if (count === undefined) { c.err.write('dd: without count= copying from ' + (src ?? 'stdin') + ' would never finish\n'); return 1 }
    bytes = bs * count
    data = src === '/dev/urandom' ? '[random data]\n' : '\0'.repeat(Math.min(bytes, 4096))
  } else if (src === '/dev/sdb' || src === DEV) {
    if (!isRoot(c)) { c.err.write(`dd: failed to open '${src}': Permission denied\n`); return 1 }
    bytes = count === undefined ? (src === '/dev/sdb' ? 8019509248 : 8018460672) : bs * count
    data = `[image ${src}: ${disk(c.sh).fs}, label ${disk(c.sh).label}]\n`
  } else {
    try { data = c.sh.fs.read(c.sh.abs(src), c.sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`dd: failed to open '${src}': ${e.msg}\n`); return 1 } throw e }
    bytes = new TextEncoder().encode(data).length
  }
  if (kv.of.startsWith('/dev/sd')) { c.err.write(`dd: the practice terminal does not allow writing to ${kv.of} — it is too easy to wipe the disk. Write the image to a file.\n`); return 1 }
  try { c.sh.fs.write(c.sh.abs(kv.of), data, c.sh.user) } catch (e) { if (e instanceof FsError) { c.err.write(`dd: failed to open '${kv.of}': ${e.msg}\n`); return 1 } throw e }
  const recs = Math.ceil(bytes / bs)
  const secs = bytes < 1e6 ? 0.0002 : bytes / 40e6 // the flash drive reads/writes about 40 MB/s
  const human = bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB, ${(bytes / 1073741824).toFixed(1)} GiB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB, ${(bytes / 1048576).toFixed(1)} MiB` : `${(bytes / 1e3).toFixed(1)} kB, ${(bytes / 1024).toFixed(1)} KiB`
  c.err.write(`${recs}+0 records in\n${recs}+0 records out\n${bytes} bytes (${human}) copied, ${secs.toFixed(secs < 1 ? 4 : 1)} s, ${Math.round(bytes / secs / 1e6)} MB/s\n`)
  return 0
}

export const diskCommands: Record<string, CmdFn> = {
  mount, umount, lsblk, df, fdisk, blkid, dd, fsck,
  mkfs: mkfs(), 'mkfs.ext4': mkfs('ext4'), 'mkfs.vfat': mkfs('vfat'), 'mkfs.fat': mkfs('vfat'),
}
void normalize
