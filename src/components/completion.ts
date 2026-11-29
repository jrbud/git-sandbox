import { commandRegistry } from '../engine/registry'
import { SHELL_COMMANDS } from '../engine/shell'
import type { World } from '../engine/types'

export interface CompletionResult {
  /** The input with the last word completed (or extended to the longest shared prefix). */
  value: string
  /** All candidates when more than one matches, the level's suggested commands first. */
  suggestions: string[]
}

export interface CompletionContext {
  world: World
  /** The level's suggested commands, listed first. Every command can still be completed. */
  suggestedCommands?: readonly string[]
}

const BRANCH_VERBS = new Set(['checkout', 'switch', 'branch', 'merge', 'log', 'push', 'pull'])
const FILE_VERBS = new Set(['add', 'diff'])
const REMOTE_VERBS = new Set(['push', 'pull', 'fetch', 'remote'])
const SHELL_FILE_COMMANDS = new Set(['cat', 'rm', 'ls', 'touch'])

function commonPrefix(words: string[]): string {
  let prefix = words[0] ?? ''
  for (const word of words) {
    while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1)
  }
  return prefix
}

/** The git verbs named in a level's suggested commands, e.g. "git commit -m" -> "commit". */
function suggestedVerbs(suggested: readonly string[] | undefined): Set<string> {
  return new Set(
    (suggested ?? [])
      .map((entry) => entry.trim().split(/\s+/))
      .filter(([program, verb]) => program === 'git' && verb)
      .map(([, verb]) => verb),
  )
}

function gitArgumentCandidates(verb: string, position: number, world: World): string[] {
  const definition = commandRegistry.get(verb)
  if (!definition) return []
  const repo = world.repo
  const candidates = [...Object.keys(definition.flags)]
  if (position === 2) candidates.push(...(definition.subcommands ?? []))
  if (BRANCH_VERBS.has(verb))
    candidates.push(...repo.branches.keys(), ...repo.remoteBranches.keys())
  if (REMOTE_VERBS.has(verb) && verb !== 'remote') candidates.push(...repo.remotes.keys())
  if (FILE_VERBS.has(verb))
    candidates.push(...repo.workingDirectory.keys(), ...repo.stagingArea.keys())
  return candidates
}

/**
 * Tab completion for the terminal: git commands and their flags, the file commands, and the
 * names of files, branches and remotes. Nothing is restricted; the level's suggested commands
 * are just listed first.
 */
export function completeCommand(input: string, context: CompletionContext): CompletionResult {
  const leading = input.match(/^\s*/)![0]
  const body = input.slice(leading.length)
  const words = body.split(/\s+/)
  const partial = words.at(-1) ?? ''
  const position = words.length - 1
  const before = input.slice(0, input.length - partial.length)
  const preferred =
    position === 1 && words[0] === 'git'
      ? suggestedVerbs(context.suggestedCommands)
      : new Set<string>()

  let candidates: string[]
  if (position === 0) {
    candidates = ['git', ...SHELL_COMMANDS.map((c) => c.name)]
  } else if (words[0] === 'git') {
    candidates =
      position === 1
        ? [...commandRegistry.keys()]
        : gitArgumentCandidates(words[1], position, context.world)
  } else if (
    SHELL_FILE_COMMANDS.has(words[0]) ||
    words.slice(0, -1).some((w) => w.startsWith('>'))
  ) {
    candidates = [...context.world.repo.workingDirectory.keys()]
  } else {
    candidates = []
  }

  const matches = [...new Set(candidates)]
    .filter((c) => c.startsWith(partial))
    .sort((a, b) => Number(preferred.has(b)) - Number(preferred.has(a)) || a.localeCompare(b))
  if (matches.length === 0) return { value: input, suggestions: [] }
  if (matches.length === 1) return { value: `${before}${matches[0]} `, suggestions: [] }
  return { value: `${before}${commonPrefix(matches)}`, suggestions: matches }
}
