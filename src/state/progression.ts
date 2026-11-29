import {
  mainLevel,
  variations,
  type Concept,
  type ContentCatalog,
  type Level,
  type Section,
} from '../content/types'
import { isLevelComplete, type Progress } from './progress'

/**
 * Nothing is ever locked: players can open any topic, lesson or practice task at any time.
 * Progress only drives mastery labels, percentages and where "Next level" goes.
 */

export type Mastery = 'not-started' | 'in-progress' | 'mastered' | 'mastered-with-assistance'

export const MASTERY_LABELS: Record<Mastery, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  mastered: 'Mastered',
  'mastered-with-assistance': 'Mastered (with assistance)',
}

/**
 * Spec Section 6: a concept is mastered once every variation is complete; "Mastered" if no
 * hints were used on any of them, otherwise "Mastered (with assistance)". The main level
 * alone never grants mastery.
 */
export function conceptMastery(concept: Concept, progress: Progress): Mastery {
  const practice = variations(concept)
  const done = (level: Level) => isLevelComplete(progress, level.id)
  if (practice.length > 0 && practice.every(done)) {
    return practice.some((level) => progress.levels[level.id].hintUsed)
      ? 'mastered-with-assistance'
      : 'mastered'
  }
  return concept.levels.some(done) ? 'in-progress' : 'not-started'
}

/** How many of a concept's tasks (lesson and practice) are complete, out of how many. */
export function conceptProgress(concept: Concept, progress: Progress) {
  const completed = concept.levels.filter((level) => isLevelComplete(progress, level.id)).length
  return { completed, total: concept.levels.length }
}

/** Share of a concept's tasks (lesson and practice) that are complete, from 0 to 100. */
export function conceptPercent(concept: Concept, progress: Progress): number {
  const done = concept.levels.filter((level) => isLevelComplete(progress, level.id)).length
  return Math.round((done / concept.levels.length) * 100)
}

/** Section progress counts lessons (main levels) only (spec Section 7). */
export function sectionProgress(section: Section, catalog: ContentCatalog, progress: Progress) {
  const mains = section.conceptIds.map((id) => mainLevel(catalog.concepts.get(id)!))
  return {
    completed: mains.filter((level) => isLevelComplete(progress, level.id)).length,
    total: mains.length,
  }
}

/** Every concept in play order, across all sections. */
export function conceptsInOrder(catalog: ContentCatalog): Concept[] {
  return catalog.sections.flatMap((s) => s.conceptIds.map((id) => catalog.concepts.get(id)!))
}

/** The topic to show first on the Learn page: the first one not yet 100% complete. */
export function nextTopic(catalog: ContentCatalog, progress: Progress): Concept {
  const ordered = conceptsInOrder(catalog)
  return ordered.find((concept) => conceptPercent(concept, progress) < 100) ?? ordered[0]
}

/**
 * Where "Next level" goes after finishing a level: the next unfinished task in the same topic
 * (lesson, then practice in order), otherwise the next topic's lesson, otherwise nothing.
 */
export function nextLevel(
  level: Level,
  catalog: ContentCatalog,
  progress: Progress,
): Level | undefined {
  const concept = catalog.concepts.get(level.conceptId)!
  const remaining = concept.levels.find(
    (l) => l.id !== level.id && !isLevelComplete(progress, l.id),
  )
  if (remaining) return remaining
  const ordered = conceptsInOrder(catalog)
  const after = ordered.slice(ordered.indexOf(concept) + 1)
  return after.length > 0 ? mainLevel(after[0]) : undefined
}
