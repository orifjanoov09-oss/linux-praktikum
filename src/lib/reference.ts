// Reference: the "syntax" rows of all course topics and a command index showing where each is taught.
import { readyChapters } from '../content'
import type { Chapter, Topic } from '../content/types'
import { COMMANDS } from '../engine/commands'

export interface RefRow { key: string; what: string; when: string; topic: Topic; chapter: Chapter }
export interface RefCmd { name: string; places: { topic: Topic; chapter: Chapter }[] }

export const refRows = (): RefRow[] =>
  readyChapters().flatMap(chapter => chapter.topics.flatMap(topic => (topic.syntax?.options ?? []).map(([key, what, when]) => ({ key, what, when, topic, chapter }))))

const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', 'function', 'select', 'time'])
/** Words that are followed by another command in the same part of the line. */
const LEAD = new Set(['do', 'then', 'else', 'elif', 'if', 'while', 'until', '!', 'time'])

/** Command names in a line: the first word of each pipeline or list part. */
export function commandsIn(line: string): string[] {
  const out: string[] = []
  for (const part of line.split(/\|\||&&|[|;&]|\$\(|\(|\)|`/)) {
    const words = part.trim().replace(/^(sudo|time|nohup|exec|command|builtin)\s+/, '').split(/\s+/)
    let i = 0
    // skip assignments before a command (LANG=C sort); another command follows do/then/else
    for (;;) {
      let w = words[i] ?? ''
      while (/^[A-Za-z_]\w*=/.test(w) && i < words.length - 1) w = words[++i]
      if (w && (w in COMMANDS || KEYWORDS.has(w)) && !out.includes(w)) out.push(w)
      if (!LEAD.has(w) || i >= words.length - 1) break
      i++
    }
  }
  return out
}

/** Index: command to the topics where it appears in syntax, examples or solutions (in course order). */
export function refCommands(): RefCmd[] {
  const m = new Map<string, RefCmd>()
  for (const chapter of readyChapters()) for (const topic of chapter.topics) {
    const lines = [topic.syntax?.synopsis ?? '', ...topic.examples.map(e => e.cmd), ...topic.tasks.flatMap(t => ('solution' in t ? t.solution : []))]
    const names = new Set(lines.flatMap(l => l.split('\n').flatMap(commandsIn)))
    for (const name of names) {
      const e = m.get(name) ?? { name, places: [] }
      e.places.push({ topic, chapter })
      m.set(name, e)
    }
  }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name))
}

const norm = (s: string) => s.toLowerCase().replace(/\u0451/g, '\u0435')

/** Search the reference rows: every query word must appear in the key, description or topic title. */
export function searchRows(rows: RefRow[], q: string): RefRow[] {
  const words = norm(q).split(/\s+/).filter(Boolean)
  if (!words.length) return rows
  return rows.filter(r => { const hay = norm(`${r.key} ${r.what} ${r.when} ${r.topic.title}`); return words.every(w => hay.includes(w)) })
}

export function searchCommands(cmds: RefCmd[], q: string): RefCmd[] {
  const w = norm(q.trim().split(/\s+/)[0] ?? '')
  if (!w) return []
  const exact = cmds.filter(c => c.name === w)
  return [...exact, ...cmds.filter(c => c.name !== w && c.name.startsWith(w))].slice(0, 12)
}
