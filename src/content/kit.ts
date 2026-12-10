import type { Check, ChoiceTask, TermTask } from './types'
import type { FsSpec } from '../engine/vfs'

type TermOpts = { files?: FsSpec; cwd?: string; checks: Check[]; hints: string[]; solution: string[]; broken?: string; answers?: string[]; editResult?: string; pkgs?: string[]; user?: 'learner' | 'root' }

/** Task builders bound to a language's sandbox: a task without its own files runs in the same sandbox as the playground. */
export function makeKit(sandbox: FsSpec) {
  const term = (id: string, stage: TermTask['stage'], goal: string, o: TermOpts): TermTask => ({ kind: 'term', id, stage, goal, ...o, files: o.files ?? sandbox })
  /** predict: "what will it print", choose: "which command fits". */
  const pick = (id: string, stage: ChoiceTask['stage'], q: string, options: string[], answer: number, why: string, code?: string): ChoiceTask =>
    ({ kind: 'choice', id, stage, q, options, answer, why, code })
  return { term, pick }
}

/** The free online edition of the book the course follows. */
export const BOOK = 'https://linuxcommand.org/tlcl.php'
