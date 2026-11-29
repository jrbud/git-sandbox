import { describe, expect, it } from 'vitest'
import { createDemoCatalog, createDemoProgress } from '../../src/dev/demoSeed'
import { conceptMastery, nextTopic } from '../../src/state/progression'

describe('demo seed', () => {
  it('covers every mastery state', () => {
    const catalog = createDemoCatalog()
    const progress = createDemoProgress()
    const mastery = (id: string) => conceptMastery(catalog.concepts.get(id)!, progress)
    expect(mastery('demo-init')).toBe('mastered')
    expect(mastery('demo-add')).toBe('mastered-with-assistance')
    expect(mastery('demo-commit')).toBe('in-progress')
    expect(mastery('demo-diff')).toBe('not-started')
    expect(nextTopic(catalog, progress).id).toBe('demo-commit')
  })
})
