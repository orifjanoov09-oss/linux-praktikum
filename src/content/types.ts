import type { FsSpec } from '../engine/vfs'

/** State check run after each command. All checks of a task must hold at the same time. */
export type Check =
  | { file: string; exists?: boolean; is?: 'dir' | 'file' | 'link'; eq?: string; has?: string; re?: string; mode?: string; link?: string; owner?: string; empty?: boolean; lines?: number }
  | { cwd: string }
  | { out: string }          // any command output matches the regular expression
  | { last: string }         // the last command output matches the regular expression
  | { cmd: string }          // some typed command matches (checks the technique, not the result)
  | { var: string; eq: string }
  | { alias: string; has?: string }
  | { user: string }
  | { pkg: string }
  | { jobs: number }
  | { hist: string }
  | { remote: string; exists?: boolean; has?: string } // file on the training server (ssh/scp)

/** Task level: from studying a ready solution to working independently. */
export type Stage = 'predict' | 'repeat' | 'fix' | 'choose' | 'do'

/** Terminal task: the final state is checked, not the command text. */
export interface TermTask {
  kind?: 'term'
  id: string
  stage: Exclude<Stage, 'predict' | 'choose'>
  goal: string
  /** For "find the error": the wrong command to be fixed. */
  broken?: string
  files?: FsSpec
  cwd?: string
  user?: 'learner' | 'root'
  checks: Check[]
  hints: string[]
  solution: string[]
  /** Answers to interactive prompts (read, sudo, -i) when auto-checking the solution. */
  answers?: string[]
  /** What the editor (vi/nano) returns when auto-checking the solution. */
  editResult?: string
  pkgs?: string[]
}

/** Multiple-choice question: "predict the output" or "choose the command". */
export interface ChoiceTask {
  kind: 'choice'
  id: string
  stage: 'predict' | 'choose'
  q: string
  /** The command or fragment the question is about. */
  code?: string
  options: string[]
  answer: number
  why: string
}

export type Task = TermTask | ChoiceTask
export const isChoice = (t: Task): t is ChoiceTask => t.kind === 'choice'

/** live: output depends on time or history and is not compared verbatim. */
export interface Example { title: string; cmd: string; out?: string; note: string; live?: boolean }
export interface Confuse { a: [string, string]; b: [string, string]; rule: string }
export interface ErrorNote { msg: string; why: string }
export interface Quiz { q: string; options: string[]; answer: number; why: string }

/** Lesson (topic): theory in steps and practice by level. */
export interface Topic {
  id: string
  title: string
  lead: string
  /** Mental model: paragraphs; `code` and **bold** are marked up. */
  model: string[]
  syntax?: { synopsis: string; options: [string, string, string][] }
  examples: Example[]
  confuse?: Confuse[]
  errors?: ErrorNote[]
  quiz?: Quiz[]
  tasks: Task[]
}

/** editResult is what the editor (vi/nano) returns when auto-checking the step. */
export interface ExamStep { goal: string; checks: Check[]; hint: string; solution: string[]; editResult?: string; /** Answers to read when auto-checking the step. */ answers?: string[] }
export interface ExamScene { title: string; intro?: string; files: FsSpec; steps: ExamStep[]; cwd?: string; pkgs?: string[] }

export interface Chapter {
  id: number
  title: string
  summary: string
  book: 'shotts' | 'barrett'
  topics: Topic[]
  /** An "on the job" scenario at the end of the chapter. */
  scenario?: ExamScene
  /** Chapter number in the book and a link to the English original. */
  ref?: { url: string }
  /** The chapter has not been rewritten to the new scheme yet. */
  soon?: boolean
  /** Own files and packages for the practice terminal in the theory (default: the shared sandbox). */
  polygon?: { files?: FsSpec; pkgs?: string[] }
  /** Shown in the original language until a translation exists. */
  untranslated?: boolean
}

export interface Exam { id: string; title: string; scenes: ExamScene[]; quiz: Quiz[]; untranslated?: boolean }

export interface Part {
  id: number
  title: string
  subtitle: string
  book: 'shotts' | 'barrett'
  chapters: Chapter[]
  exam?: Exam
}

/** A whole course in one language: loaded on demand, so a visitor downloads only the language they read. */
export interface Course {
  lang: 'uz' | 'ru'
  parts: Part[]
  /** Shared playground files: lesson examples are written to work in it verbatim. */
  sandbox: FsSpec
}
