/**
 * Every page has its own URL so links can be shared and the browser's Back and Forward
 * buttons work. URLs live after the hash ("/#/learn/init/lesson"), which works on any static
 * host (GitHub Pages, Vercel) without server-side rewrite rules.
 *
 *   #/learn                          the Learn tab: every topic and its tasks
 *   #/learn/<topic>/lesson           a topic's lesson, e.g. #/learn/init/lesson
 *   #/learn/<topic>/practice-<n>     a practice task, e.g. #/learn/init/practice-1
 *   #/free-play                      Free Play
 *
 * Anything else (including no hash at all) is treated as #/learn.
 */
export type TaskSlug = 'lesson' | `practice-${number}`

export type Route =
  { name: 'learn' } | { name: 'task'; topic: string; task: TaskSlug } | { name: 'free-play' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '')
  const task = /^\/learn\/([^/]+)\/(lesson|practice-[1-9]\d*)$/.exec(path)
  if (task) {
    return { name: 'task', topic: decodeURIComponent(task[1]), task: task[2] as TaskSlug }
  }
  if (path === '/free-play') return { name: 'free-play' }
  return { name: 'learn' }
}

export function routeHref(route: Route): string {
  switch (route.name) {
    case 'task':
      return `#/learn/${encodeURIComponent(route.topic)}/${route.task}`
    case 'free-play':
      return '#/free-play'
    case 'learn':
      return '#/learn'
  }
}

/** "lesson" for the main level, "practice-1" for the first variation, and so on. */
export function taskSlug(variationIndex: number | undefined): TaskSlug {
  return variationIndex === undefined ? 'lesson' : `practice-${variationIndex + 1}`
}
