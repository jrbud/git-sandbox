import { describe, expect, it } from 'vitest'
import { parseRoute, routeHref, type Route } from '../../src/routing/route'

describe('routes', () => {
  it.each<[string, Route]>([
    ['', { name: 'levels' }],
    ['#/', { name: 'levels' }],
    ['#/level/core.init.main', { name: 'level', levelId: 'core.init.main' }],
    ['#/free-play', { name: 'free-play' }],
    ['#/free-play/', { name: 'free-play' }],
    ['#/nonsense', { name: 'levels' }],
  ])('parses %j', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route)
  })

  it('round-trips every route through its link', () => {
    for (const route of [
      { name: 'levels' },
      { name: 'level', levelId: 'core.branch.var2' },
      { name: 'free-play' },
    ] as Route[]) {
      expect(parseRoute(routeHref(route))).toEqual(route)
    }
  })
})
