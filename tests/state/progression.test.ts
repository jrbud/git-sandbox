import { describe, expect, it } from 'vitest'
import { emptyProgress, recordCompletion, type Progress } from '../../src/state/progress'
import {
  conceptMastery,
  conceptPercent,
  conceptsInOrder,
  nextLevel,
  nextTopic,
  sectionProgress,
} from '../../src/state/progression'
import { makeCatalog } from '../fixtures/catalog'

const catalog = makeCatalog()
const concept = (id: string) => catalog.concepts.get(id)!
const level = (id: string) => catalog.levels.get(id)!
const section = (id: string) => catalog.sections.find((s) => s.id === id)!

function complete(progress: Progress, ids: string[], hintUsed = false): Progress {
  return ids.reduce((p, id) => recordCompletion(p, id, { hintUsed }), progress)
}

// Phase 3 step 2: mastery tracking per concept.
describe('conceptMastery', () => {
  it('is "not started" with nothing done and "in progress" after any task', () => {
    expect(conceptMastery(concept('alpha'), emptyProgress())).toBe('not-started')
    expect(conceptMastery(concept('alpha'), complete(emptyProgress(), ['alpha.main']))).toBe(
      'in-progress',
    )
    expect(conceptMastery(concept('alpha'), complete(emptyProgress(), ['alpha.var1']))).toBe(
      'in-progress',
    )
  })

  it('stays "in progress" until every variation is complete', () => {
    const p = complete(emptyProgress(), ['alpha.main', 'alpha.var1'])
    expect(conceptMastery(concept('alpha'), p)).toBe('in-progress')
  })

  it('is "Mastered" when all variations are done with no hints', () => {
    const p = complete(emptyProgress(), ['alpha.main', 'alpha.var1', 'alpha.var2'])
    expect(conceptMastery(concept('alpha'), p)).toBe('mastered')
  })

  it('is "Mastered (with assistance)" when any variation used a hint', () => {
    let p = complete(emptyProgress(), ['alpha.main', 'alpha.var1'])
    p = complete(p, ['alpha.var2'], true)
    expect(conceptMastery(concept('alpha'), p)).toBe('mastered-with-assistance')
  })

  it('ignores hints used on the main level', () => {
    let p = complete(emptyProgress(), ['alpha.main'], true)
    p = complete(p, ['alpha.var1', 'alpha.var2'])
    expect(conceptMastery(concept('alpha'), p)).toBe('mastered')
  })
})

describe('progress without locks', () => {
  it('counts a topic as a percentage of all its tasks', () => {
    expect(conceptPercent(concept('alpha'), emptyProgress())).toBe(0)
    expect(conceptPercent(concept('alpha'), complete(emptyProgress(), ['alpha.var2']))).toBe(33)
    expect(
      conceptPercent(
        concept('alpha'),
        complete(emptyProgress(), ['alpha.main', 'alpha.var1', 'alpha.var2']),
      ),
    ).toBe(100)
  })

  it('counts only lessons toward section progress', () => {
    const p = complete(emptyProgress(), ['alpha.main', 'alpha.var1', 'alpha.var2', 'beta.main'])
    expect(sectionProgress(section('basics'), catalog, p)).toEqual({ completed: 2, total: 3 })
  })

  it('lists every topic in order across sections', () => {
    expect(conceptsInOrder(catalog).map((c) => c.id)).toEqual(['alpha', 'beta', 'gamma', 'delta'])
  })

  it('suggests the first topic that is not finished', () => {
    expect(nextTopic(catalog, emptyProgress()).id).toBe('alpha')
    const alphaDone = complete(emptyProgress(), ['alpha.main', 'alpha.var1', 'alpha.var2'])
    expect(nextTopic(catalog, alphaDone).id).toBe('beta')
    // Partly-done later topics do not change the order.
    expect(nextTopic(catalog, complete(emptyProgress(), ['gamma.main'])).id).toBe('alpha')
  })

  it('picks the next level: unfinished tasks in the same topic, then the next topic', () => {
    const p = complete(emptyProgress(), ['alpha.main', 'alpha.var1'])
    expect(nextLevel(level('alpha.var1'), catalog, p)?.id).toBe('alpha.var2')
    expect(nextLevel(level('alpha.main'), catalog, p)?.id).toBe('alpha.var2')
    const alphaDone = complete(p, ['alpha.var2'])
    expect(nextLevel(level('alpha.var2'), catalog, alphaDone)?.id).toBe('beta.main')
    expect(nextLevel(level('delta.var1'), catalog, complete(emptyProgress(), ['delta.main']))).toBe(
      undefined,
    )
  })
})
