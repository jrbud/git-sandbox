import { useId } from 'react'
import type { CheatsheetEntry } from '../content/types'

/**
 * A two-column table of commands ("Command", "What it does"). Shared by the Learn page's topic
 * details and the lesson page, so both always look the same.
 */
export function CommandTable({
  entries,
  labelledBy,
}: {
  entries: CheatsheetEntry[]
  /** Id of the heading that names this table. */
  labelledBy: string
}) {
  return (
    <table className="command-table" aria-labelledby={labelledBy}>
      <thead>
        <tr>
          <th scope="col">Command</th>
          <th scope="col">What it does</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={entry.command}>
            <td>
              <code>{entry.command}</code>
            </td>
            <td>{entry.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * The lesson's always-visible "Commands" list, shown right under the lesson description with no
 * box of its own. Renders nothing for levels without commands (practice levels).
 */
export function CommandsPanel({ entries }: { entries?: CheatsheetEntry[] }) {
  const headingId = useId()
  if (!entries || entries.length === 0) return null
  return (
    <section className="level-commands" aria-labelledby={headingId}>
      <h2 id={headingId} className="concept-info-title">
        Commands
      </h2>
      <CommandTable entries={entries} labelledBy={headingId} />
    </section>
  )
}
