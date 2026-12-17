import { COMMANDS } from '../engine/commands'
import type { Shell } from '../engine/shell'
import type { Node } from '../engine/vfs'
import { normalize } from '../engine/vfs'
import type { TermTask } from '../content/types'
import type { Key, Vars } from '../i18n'

export interface Message { key: Key; vars?: Vars }

// ───────── why did it fail ─────────
const RU = 'йцукенгшщзхъфывапролджэячсмитьбю'
const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,."
/** The same keys typed with the layout left on the other language. */
const fromRussianLayout = (s: string) => [...s].map(c => { const i = RU.indexOf(c.toLowerCase()); return i < 0 ? c : EN[i] }).join('')

/** One typo: a letter changed, added, missing, or two neighbours swapped. */
function oneTypo(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  const [long, short] = a.length > b.length ? [a, b] : [b, a]
  return long.slice(i + 1) === short.slice(i)
}

const known = (sh: Shell, name: string) => name in COMMANDS || name in sh.aliases || name in sh.funcs

function findByName(node: Node, path: string, name: string, depth = 0): string | null {
  for (const [k, child] of Object.entries(node.k ?? {})) {
    if (k === name) return path + '/' + k
    if (child.t === 'd' && depth < 4) { const hit = findByName(child, path + '/' + k, name, depth + 1); if (hit) return hit }
  }
  return null
}

/** A short explanation of a beginner's mistake in the error text of the last command, or null. */
export function explain(errors: string, sh: Shell): Message | null {
  const missing = /(?:^|\n)(?:bash: )?(?:line \d+: )?([^\s:]+): (?:command not found|not found)|Command '([^']+)' not found/.exec(errors)
  const name = missing?.[1] ?? missing?.[2]
  if (name) {
    if (/[а-яё]/i.test(name)) {
      const fixed = fromRussianLayout(name)
      return known(sh, fixed) ? { key: 'explain.layout', vars: { typed: name, cmd: fixed } } : null
    }
    if (name !== name.toLowerCase() && known(sh, name.toLowerCase())) return { key: 'explain.case', vars: { typed: name, cmd: name.toLowerCase() } }
    const glued = /^([a-z]+?)(\.\.|-[A-Za-z]+|[/~].*)$/.exec(name)
    if (glued && known(sh, glued[1])) return { key: 'explain.space', vars: { typed: name, fixed: `${glued[1]} ${glued[2]}` } }
    const close = Object.keys(COMMANDS).find(c => c.length > 1 && oneTypo(c, name))
    return close ? { key: 'explain.typo', vars: { typed: name, cmd: close } } : null
  }
  const lost = /'([^']+)': No such file or directory|: ([^:'\n]+): No such file or directory/.exec(errors)
  const path = lost?.[1] ?? lost?.[2]
  if (path) {
    const abs = sh.abs(path.replace(/\/+$/, ''))
    const slash = abs.lastIndexOf('/')
    const dir = abs.slice(0, slash) || '/', base = abs.slice(slash + 1)
    const twin = sh.fs.list(dir).find(n => n !== base && n.toLowerCase() === base.toLowerCase())
    if (twin) return { key: 'explain.fileCase', vars: { typed: base, name: twin } }
    const home = sh.fs.lookup(sh.home)
    const hit = home && findByName(home, sh.home, base)
    if (hit && normalize(hit, '/') !== abs) return { key: 'explain.elsewhere', vars: { name: base, path: hit, cwd: sh.cwd } }
    return { key: 'explain.noFile', vars: { cwd: sh.cwd } }
  }
  if (/Permission denied|Operation not permitted/.test(errors)) return { key: 'explain.permission' }
  return null
}

// ───────── hints in steps ─────────
/** The command with its options, arguments left out: `grep -i … …`. */
export function skeleton(line: string): string {
  return line.split(/(\s*(?:\|\||&&|[|;])\s*)/).map((part, i) => {
    if (i % 2) return part
    const words = part.trim().split(/\s+/)
    let cmd = 1
    if (words[0] === 'sudo') cmd = 2
    return words.map((w, k) => (k < cmd || /^-/.test(w) ? w : '…')).join(' ').replace(/…( …)+/g, '… …')
  }).join('')
}

/** Where the wrong command of a "find the error" task first departs from a right one. */
function fixHint(broken: string, right: string): Message {
  const a = broken.trim().split(/\s+/), b = right.trim().split(/\s+/)
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return i < a.length ? { key: 'hint.wrongPart', vars: { part: a[i] } } : { key: 'hint.missingPart' }
}

/** Nudge first, then the command; the full answer stays behind "show solution". */
export function hintsFor(task: TermTask, t: (key: Key, vars?: Vars) => string): string[] {
  const answers = new Set(task.solution.map(s => s.trim()))
  const out = task.hints.filter(h => !answers.has(h.trim().replace(/^`|`$/g, '')))
  if (task.broken && task.solution.length === 1) { const m = fixHint(task.broken, task.solution[0]); out.push(t(m.key, m.vars)) }
  const shape = task.solution.map(skeleton)
  const gives = shape.join('\n') === task.solution.join('\n')
  const first = task.solution[0].trim().split(/\s+/)[0]
  out.push(gives
    ? t('hint.starts', { letter: first[0], n: first.length })
    : t('hint.shape', { shape: shape.map(s => `\`${s}\``).join(', ') }))
  return out
}
