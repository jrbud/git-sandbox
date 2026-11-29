import { mainLevel, variations, type ContentCatalog, type Level } from '../content/types'
import { taskSlug, type Route, type TaskSlug } from './route'

/** The level a /learn/<topic>/<task> URL points to, or undefined if there is none. */
export function levelForTask(
  catalog: ContentCatalog,
  topic: string,
  task: TaskSlug,
): Level | undefined {
  const concept = catalog.concepts.get(topic)
  if (!concept) return undefined
  if (task === 'lesson') return mainLevel(concept)
  const index = Number(task.slice('practice-'.length)) - 1
  return variations(concept)[index]
}

/** The URL route for a level: /learn/<topic>/lesson or /learn/<topic>/practice-<n>. */
export function routeForLevel(catalog: ContentCatalog, levelId: string): Route {
  const level = catalog.levels.get(levelId)
  if (!level) return { name: 'learn' }
  const concept = catalog.concepts.get(level.conceptId)!
  const index = variations(concept).findIndex((v) => v.id === level.id)
  return { name: 'task', topic: concept.id, task: taskSlug(index === -1 ? undefined : index) }
}
