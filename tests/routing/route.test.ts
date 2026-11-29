import { describe, expect, it } from 'vitest'
import { levelForTask, routeForLevel } from '../../src/routing/levelRoutes'
import { parseRoute, routeHref, type Route } from '../../src/routing/route'
import { makeCatalog } from '../fixtures/catalog'

describe('routes', () => {
  const cases: Array<[string, Route]> = [
    ['', { name: 'learn' }],
    ['#/', { name: 'learn' }],
    ['#/learn', { name: 'learn' }],
    ['#/learn/init/lesson', { name: 'task', topic: 'init', task: 'lesson' }],
    ['#/learn/init/practice-1', { name: 'task', topic: 'init', task: 'practice-1' }],
    ['#/learn/merge/practice-3/', { name: 'task', topic: 'merge', task: 'practice-3' }],
    ['#/free-play', { name: 'free-play' }],
    ['#/learn/init/practice-0', { name: 'learn' }],
    ['#/learn/init/quiz', { name: 'learn' }],
    ['#/nonsense', { name: 'learn' }],
  ]

  it.each(cases)('parses %j', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route)
  })

  it('round-trips every route through its link', () => {
    const routes: Route[] = [
      { name: 'learn' },
      { name: 'task', topic: 'branch', task: 'lesson' },
      { name: 'task', topic: 'branch', task: 'practice-2' },
      { name: 'free-play' },
    ]
    for (const route of routes) expect(parseRoute(routeHref(route))).toEqual(route)
  })
})

describe('level routes', () => {
  const catalog = makeCatalog()

  it('maps lesson and practice-N to the right levels', () => {
    expect(levelForTask(catalog, 'alpha', 'lesson')?.id).toBe('alpha.main')
    expect(levelForTask(catalog, 'alpha', 'practice-1')?.id).toBe('alpha.var1')
    expect(levelForTask(catalog, 'alpha', 'practice-2')?.id).toBe('alpha.var2')
    expect(levelForTask(catalog, 'alpha', 'practice-3')).toBeUndefined()
    expect(levelForTask(catalog, 'nope', 'lesson')).toBeUndefined()
  })

  it('builds the URL for a level', () => {
    expect(routeHref(routeForLevel(catalog, 'alpha.main'))).toBe('#/learn/alpha/lesson')
    expect(routeHref(routeForLevel(catalog, 'beta.var2'))).toBe('#/learn/beta/practice-2')
  })

  it('gives every real level a URL that leads back to it', async () => {
    const { getCatalog } = await import('../../src/content/catalog')
    const real = getCatalog()
    for (const level of real.levels.values()) {
      const route = routeForLevel(real, level.id)
      if (route.name !== 'task') throw new Error(`${level.id} has no task route`)
      expect(levelForTask(real, route.topic, route.task)?.id).toBe(level.id)
    }
    expect(routeHref(routeForLevel(real, 'core.init.var1'))).toBe('#/learn/init/practice-1')
  })
})
