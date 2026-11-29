import type { Predicate } from '../engine/predicates'
import type { World } from '../engine/types'

export interface CheatsheetEntry {
  command: string
  description: string
  example: string
}

/**
 * One playable level (spec Section 6), as used at runtime. In the JSON files the starting
 * state is a RepoSnapshot recipe (see snapshot.ts); the loader builds it into a World.
 */
export interface Level {
  id: string
  sectionId: string
  conceptId: string
  kind: 'main' | 'variation'
  title: string
  /** Plain-language explanation of the concept (main levels). */
  briefing: string
  /** Player-facing goal text. */
  objective: string
  /** Only main levels have a cheatsheet. */
  cheatsheet: CheatsheetEntry[]
  /**
   * Git commands this level is about. Only a hint for Tab completion: every command works on
   * every level, and the success predicate alone decides when the level is done.
   */
  suggestedCommands: string[]
  startingState: World
  successPredicate: Predicate
  /** Ordered from vague to exact. */
  hints: string[]
  /** Shown on success: why what the player did worked. */
  successMessage?: string
  /** A known command sequence that solves the level. Used by tests; never shown to players. */
  solution: string[]
}

/** A concept groups its main level (first) with its variation levels. */
export interface Concept {
  id: string
  sectionId: string
  title: string
  /** One or two sentences on what this git feature does, shown on the level-select screen. */
  summary: string
  /** The main level followed by the variations, in play order. */
  levels: Level[]
}

export interface Section {
  id: string
  title: string
  description: string
  /** Concepts (topics) in the order they are listed and suggested. */
  conceptIds: string[]
  /**
   * Titles of topics planned for a section that has no levels yet. Shown on the Learn page as
   * "Coming soon" stand-ins. A section has either concepts or comingSoon topics, not both.
   */
  comingSoon?: string[]
}

/** Everything loaded from the content files. */
export interface ContentCatalog {
  sections: Section[]
  concepts: Map<string, Concept>
  levels: Map<string, Level>
}

export function mainLevel(concept: Concept): Level {
  return concept.levels[0]
}

export function variations(concept: Concept): Level[] {
  return concept.levels.slice(1)
}
