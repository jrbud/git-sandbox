/**
 * Every page has its own URL so links can be shared and the browser's Back and Forward
 * buttons work. URLs use the hash ("#/level/core.init.main"), which works on any static host
 * (GitHub Pages, Vercel) without server-side rewrite rules.
 *
 *   #/                       level list
 *   #/level/<levelId>        a level
 *   #/free-play              Free Play
 */
export type Route = { name: 'levels' } | { name: 'level'; levelId: string } | { name: 'free-play' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '')
  const level = /^\/level\/(.+)$/.exec(path)
  if (level) return { name: 'level', levelId: decodeURIComponent(level[1]) }
  if (path === '/free-play') return { name: 'free-play' }
  return { name: 'levels' }
}

export function routeHref(route: Route): string {
  switch (route.name) {
    case 'level':
      return `#/level/${encodeURIComponent(route.levelId)}`
    case 'free-play':
      return '#/free-play'
    case 'levels':
      return '#/'
  }
}
