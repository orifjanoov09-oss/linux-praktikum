import type { Chapter, Course, Part, Task, Topic } from './types'
import type { Lang } from '../i18n'

const loaders = import.meta.glob<{ course: Course }>('./*/index.ts')

/** Loads a course; a language that has no course yet falls back to Russian. */
export async function loadCourse(lang: Lang): Promise<Course> {
  const load = loaders[`./${lang}/index.ts`] ?? loaders['./ru/index.ts']
  return (await load()).course
}

let current: Course | null = null
let index: Map<string, { topic: Topic; chapter: Chapter; index: number }> | null = null

export function setCourse(c: Course) { current = c; index = null }
const course = (): Course => {
  if (!current) throw new Error('Course is not loaded yet')
  return current
}

export const parts = (): Part[] => course().parts
export const sandbox = () => course().sandbox
export const allChapters = (): Chapter[] => parts().flatMap(p => p.chapters)
export const readyChapters = (): Chapter[] => allChapters().filter(c => !c.soon)
export const allTopics = (): Topic[] => readyChapters().flatMap(c => c.topics)
export const allTasks = (): Task[] => allTopics().flatMap(t => t.tasks)

export const findChapter = (id: number) => allChapters().find(c => c.id === id)
export const findTopic = (id: string) => { for (const c of readyChapters()) { const t = c.topics.find(x => x.id === id); if (t) return { chapter: c, topic: t } } }
export const partOfChapter = (id: number) => parts().find(p => p.chapters.some(c => c.id === id))

export function taskIndex() {
  if (!index) {
    index = new Map()
    for (const c of readyChapters()) for (const t of c.topics) t.tasks.forEach((k, i) => index!.set(k.id, { topic: t, chapter: c, index: i }))
  }
  return index
}

/** A chapter scenario counts as a separate "task" with this id. */
export const scenarioId = (c: Chapter) => `scenario-${c.id}`
export const chapterTaskIds = (c: Chapter) => [...c.topics.flatMap(t => t.tasks.map(k => k.id)), ...(c.scenario ? [scenarioId(c)] : [])]
