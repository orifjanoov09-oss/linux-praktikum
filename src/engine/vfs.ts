// Virtual filesystem: a tree of plain objects, easy to clone and serialize.
export type Kind = 'f' | 'd' | 'l'
export interface Node {
  t: Kind
  m: number // permissions, e.g. 0o644
  o: string // owner
  g: string // group
  mt: number // modification time (virtual seconds)
  c?: string // file content
  k?: Record<string, Node> // directory children
  to?: string // symlink target
  fifo?: boolean // named pipe (mkfifo): reading consumes the data
}

export class FsError extends Error {
  constructor(public msg: string, public path = '') {
    super(msg)
  }
}

export const E = {
  noent: 'No such file or directory',
  exist: 'File exists',
  notdir: 'Not a directory',
  isdir: 'Is a directory',
  perm: 'Permission denied',
  notempty: 'Directory not empty',
}

// "now" is real time: date shows the actual date, new files get the current time
let clockTick = Math.floor(Date.now() / 1000)
export const tick = () => (clockTick += 1) // one second per write, so the base system (~250 files) does not drift into the future
export const nowSec = () => clockTick

export const newFile = (c = '', m = 0o644, o = 'learner', g = o): Node => ({ t: 'f', m, o, g, mt: tick(), c })
export const newDir = (m = 0o755, o = 'learner', g = o): Node => ({ t: 'd', m, o, g, mt: tick(), k: {} })

export function normalize(path: string, cwd: string, home = '/home/learner'): string {
  if (path === '~' || path.startsWith('~/')) path = home + path.slice(1)
  const full = path.startsWith('/') ? path : cwd + '/' + path
  const out: string[] = []
  for (const p of full.split('/')) {
    if (!p || p === '.') continue
    if (p === '..') out.pop()
    else out.push(p)
  }
  return '/' + out.join('/')
}
export const dirname = (p: string) => (p.lastIndexOf('/') <= 0 ? '/' : p.slice(0, p.lastIndexOf('/')))
export const basename = (p: string) => (p === '/' ? '/' : p.slice(p.lastIndexOf('/') + 1))

export type Access = 'r' | 'w' | 'x'

export class VFS {
  root: Node = newDir(0o755, 'root', 'root')

  clone(): VFS {
    const v = new VFS()
    v.root = structuredClone(this.root)
    return v
  }

  /** Look up a node; follow resolves a trailing symlink. */
  lookup(abs: string, follow = true, depth = 0): Node | null {
    if (depth > 20) return null
    let cur = this.root
    const parts = abs.split('/').filter(Boolean)
    for (let i = 0; i < parts.length; i++) {
      if (cur.t !== 'd') return null
      const next: Node | undefined = cur.k![parts[i]]
      if (!next) return null
      cur = next
      if (cur.t === 'l' && (follow || i < parts.length - 1)) {
        const rest = parts.slice(i + 1).join('/')
        const base = '/' + parts.slice(0, i).join('/')
        const target = normalize(cur.to!, base)
        return this.lookup(rest ? target + '/' + rest : target, follow, depth + 1)
      }
    }
    return cur
  }

  /** Parent plus name, for create/remove. */
  parent(abs: string): { dir: Node; name: string } {
    const d = this.lookup(dirname(abs))
    if (!d) throw new FsError(E.noent, abs)
    if (d.t !== 'd') throw new FsError(E.notdir, abs)
    return { dir: d, name: basename(abs) }
  }

  can(n: Node, user: string, a: Access): boolean {
    if (user === 'root') return a !== 'x' || n.t === 'd' || (n.m & 0o111) !== 0
    const bit = a === 'r' ? 4 : a === 'w' ? 2 : 1
    const shift = n.o === user ? 6 : n.g === user || (user === 'learner' && n.g === 'users') ? 3 : 0
    return (n.m >> shift) & bit ? true : false
  }

  /** Check search (x) permission on every directory of the path. */
  canTraverse(abs: string, user: string): boolean {
    let cur = this.root
    for (const p of abs.split('/').filter(Boolean).slice(0, -1)) {
      if (!this.can(cur, user, 'x')) return false
      const next = cur.k?.[p]
      if (!next) return true
      cur = next.t === 'l' ? this.lookup(normalize(next.to!, '/')) ?? next : next
      if (cur.t !== 'd') return true
    }
    return this.can(cur, user, 'x')
  }

  read(abs: string, user = 'root'): string {
    const n = this.lookup(abs)
    if (!n) throw new FsError(E.noent, abs)
    if (n.t === 'd') throw new FsError(E.isdir, abs)
    if (!this.can(n, user, 'r') || !this.canTraverse(abs, user)) throw new FsError(E.perm, abs)
    if (n.fifo) { const s = n.c ?? ''; n.c = ''; return s }
    return n.c ?? ''
  }

  write(abs: string, data: string, user = 'root', append = false, mode = 0o644): Node {
    let n = this.lookup(abs)
    if (n?.t === 'd') throw new FsError(E.isdir, abs)
    if (!n) {
      const { dir, name } = this.parent(abs)
      if (!this.can(dir, user, 'w') || !this.canTraverse(abs, user)) throw new FsError(E.perm, abs)
      n = dir.k![name] = newFile('', mode, user, user === 'root' ? 'root' : 'users')
      dir.mt = tick()
    } else if (!this.can(n, user, 'w') || !this.canTraverse(abs, user)) throw new FsError(E.perm, abs)
    n.c = append || n.fifo ? (n.c ?? '') + data : data
    n.mt = tick()
    return n
  }

  mkdir(abs: string, user = 'root', mode = 0o755): void {
    if (this.lookup(abs, false)) throw new FsError(E.exist, abs)
    const { dir, name } = this.parent(abs)
    if (!this.can(dir, user, 'w') || !this.canTraverse(abs, user)) throw new FsError(E.perm, abs)
    dir.k![name] = newDir(mode, user, user === 'root' ? 'root' : 'users')
    dir.mt = tick()
  }

  mkdirp(abs: string, user = 'root'): void {
    let cur = ''
    for (const p of abs.split('/').filter(Boolean)) {
      cur += '/' + p
      const n = this.lookup(cur)
      if (!n) this.mkdir(cur, user)
      else if (n.t !== 'd') throw new FsError(E.notdir, cur)
    }
  }

  symlink(abs: string, target: string, user = 'root'): void {
    if (this.lookup(abs, false)) throw new FsError(E.exist, abs)
    const { dir, name } = this.parent(abs)
    if (!this.can(dir, user, 'w')) throw new FsError(E.perm, abs)
    dir.k![name] = { t: 'l', m: 0o777, o: user, g: user, mt: tick(), to: target }
    dir.mt = tick()
  }

  remove(abs: string, user = 'root'): void {
    const n = this.lookup(abs, false)
    if (!n) throw new FsError(E.noent, abs)
    const { dir, name } = this.parent(abs)
    if (!this.can(dir, user, 'w') || !this.canTraverse(abs, user)) throw new FsError(E.perm, abs)
    delete dir.k![name]
    dir.mt = tick()
  }

  /** Insert a ready node (copy/move). */
  put(abs: string, node: Node, user = 'root'): void {
    const { dir, name } = this.parent(abs)
    if (!this.can(dir, user, 'w') || !this.canTraverse(abs, user)) throw new FsError(E.perm, abs)
    dir.k![name] = node
    dir.mt = tick()
  }

  list(abs: string): string[] {
    const n = this.lookup(abs)
    return n?.t === 'd' ? Object.keys(n.k!).sort() : []
  }

  /** Tree walk: [path, node]. Symlinks to directories are not followed. */
  walk(abs: string, fn: (p: string, n: Node) => void): void {
    const n = this.lookup(abs, false)
    if (!n) return
    fn(abs, n)
    if (n.t === 'd') for (const k of Object.keys(n.k!).sort()) this.walk((abs === '/' ? '' : abs) + '/' + k, fn)
  }

  size(n: Node): number {
    if (n.fifo) return 0
    if (n.t === 'f') return n.c?.length ?? 0
    if (n.t === 'l') return n.to!.length
    return 4096
  }

  /** Files as { '/path': 'content' | {…} }, for tasks and tests. */
  load(spec: FsSpec, base = ''): void {
    for (const [path, v] of Object.entries(spec)) {
      const abs = normalize(path, base || '/')
      const isDir = path.endsWith('/') || (typeof v === 'object' && v.dir)
      const opt = typeof v === 'string' ? {} : v
      const user = opt.o ?? (abs.startsWith('/home/learner') || abs.startsWith('/tmp') ? 'learner' : 'root')
      const group = opt.g ?? (user === 'learner' ? 'users' : user)
      const parents = (p: string) => {
        this.mkdirp(p)
        // directories inside the home folder belong to the user, not root
        let cur = ''
        for (const part of p.split('/').filter(Boolean)) {
          cur += '/' + part
          if (cur.startsWith('/home/learner') || cur.startsWith('/tmp/')) { const n = this.lookup(cur)!; if (n.o === 'root' && n.m === 0o755) { n.o = 'learner'; n.g = 'users' } }
        }
      }
      if (opt.link) {
        parents(dirname(abs))
        this.symlink(abs, opt.link, user)
        continue
      }
      if (isDir) {
        parents(abs)
        const d = this.lookup(abs)!
        d.o = user
        d.g = group
        if (opt.m !== undefined) d.m = opt.m
      } else {
        parents(dirname(abs))
        const n = this.write(abs, typeof v === 'string' ? v : v.c ?? '', 'root')
        n.o = user
        n.g = group
        n.m = opt.m ?? (typeof v === 'object' && v.x ? 0o755 : 0o644)
        if (opt.mt !== undefined) n.mt = opt.mt
        if (opt.age !== undefined) n.mt = clockTick - opt.age * 86400
      }
    }
  }
}

export type FsEntry = string | { c?: string; m?: number; o?: string; g?: string; mt?: number; age?: number; dir?: boolean; link?: string; x?: boolean }
export type FsSpec = Record<string, FsEntry>

export const modeString = (n: Node): string => {
  const ch = n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : n.fifo ? 'p' : '-'
  const a = ['', '', '', '', '', '', '', '', '']
  for (let i = 8; i >= 0; i--) a[8 - i] = n.m & (1 << i) ? 'rwxrwxrwx'[8 - i] : '-'
  if (n.m & 0o4000) a[2] = a[2] === 'x' ? 's' : 'S'
  if (n.m & 0o2000) a[5] = a[5] === 'x' ? 's' : 'S'
  if (n.m & 0o1000) a[8] = a[8] === 'x' ? 't' : 'T'
  return ch + a.join('')
}
