import { useEffect, useRef } from 'react'
import {
  mainLevel,
  variations,
  type Concept,
  type ContentCatalog,
  type Level,
} from '../content/types'
import { PageLayout } from '../layouts/PageLayout'
import { routeHref } from '../routing/route'
import { isLevelComplete, type Progress } from '../state/progress'
import {
  conceptMastery,
  conceptPercent,
  conceptsInOrder,
  MASTERY_LABELS,
  sectionProgress,
} from '../state/progression'
import { progressColor } from '../theme/progressColor'

export interface LevelSelectProps {
  catalog: ContentCatalog
  progress: Progress
  /** The topic (concept id) shown in the right column. */
  selectedTopic: string
  onSelectTopic(conceptId: string): void
  onSelectLevel(levelId: string): void
  onFreePlay(): void
}

/** Below this width the two columns stack, so selecting a topic scrolls to its details. */
const STACKED = '(max-width: 800px)'

function TopicLink({
  concept,
  index,
  progress,
  selected,
  onSelect,
}: {
  concept: Concept
  index: number
  progress: Progress
  selected: boolean
  onSelect(id: string): void
}) {
  const mastery = MASTERY_LABELS[conceptMastery(concept, progress)]
  const percent = conceptPercent(concept, progress)
  return (
    <a
      href={routeHref({ name: 'learn', topic: concept.id })}
      className={`topic-link${selected ? ' is-selected' : ''}`}
      aria-current={selected ? 'true' : undefined}
      aria-label={`${index + 1}. ${concept.title}, ${mastery}, ${percent}% complete`}
      data-testid={`topic-${concept.id}`}
      onClick={(event) => {
        event.preventDefault()
        onSelect(concept.id)
      }}
    >
      <span className="topic-name">
        {index + 1}. {concept.title}
      </span>
      <span className="topic-mastery" data-testid="mastery">
        {mastery}
      </span>
      <span
        className="topic-percent"
        data-testid="percent"
        style={{ color: progressColor(percent) }}
      >
        {percent}%
      </span>
    </a>
  )
}

function TaskRow({
  level,
  label,
  progress,
  onSelect,
}: {
  level: Level
  label: string
  progress: Progress
  onSelect(id: string): void
}) {
  const done = isLevelComplete(progress, level.id)
  const name = `${label}: ${level.title}`
  return (
    <tr className={`task-row${done ? ' is-completed' : ''}`} data-testid={`level-${level.id}`}>
      <td className="task-name">{name}</td>
      <td className="task-status" data-testid="status">
        {done ? 'Completed' : 'Not started'}
      </td>
      <td className="task-action">
        <button type="button" onClick={() => onSelect(level.id)} aria-label={`Start ${name}`}>
          Start
        </button>
      </td>
    </tr>
  )
}

/** The right column: what the selected topic is about, then its lesson and practice tasks. */
function TopicDetails({
  concept,
  progress,
  onSelectLevel,
}: {
  concept: Concept
  progress: Progress
  onSelectLevel(id: string): void
}) {
  const commands = mainLevel(concept).cheatsheet
  const percent = conceptPercent(concept, progress)
  return (
    <>
      <header className="topic-details-header">
        <h2 id="topic-details-title">{concept.title}</h2>
        <span className="topic-details-status">
          {MASTERY_LABELS[conceptMastery(concept, progress)]}
          {' · '}
          <span style={{ color: progressColor(percent) }}>{percent}%</span>
        </span>
      </header>
      <p className="concept-summary">{concept.summary}</p>
      {commands.length > 0 && (
        <>
          <h3 id="topic-commands-title" className="concept-info-title">
            Commands
          </h3>
          <table className="command-table" aria-labelledby="topic-commands-title">
            <thead>
              <tr>
                <th scope="col">Command</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {commands.map((entry) => (
                <tr key={entry.command}>
                  <td>
                    <code>{entry.command}</code>
                  </td>
                  <td>{entry.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <h3 id="topic-tasks-title" className="concept-info-title">
        Tasks
      </h3>
      <table className="task-table" aria-labelledby="topic-tasks-title">
        <thead className="sr-only">
          <tr>
            <th scope="col">Task</th>
            <th scope="col">Status</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          <TaskRow
            level={mainLevel(concept)}
            label="Lesson"
            progress={progress}
            onSelect={onSelectLevel}
          />
          {variations(concept).map((level, i) => (
            <TaskRow
              key={level.id}
              level={level}
              label={`Practice ${i + 1}`}
              progress={progress}
              onSelect={onSelectLevel}
            />
          ))}
        </tbody>
      </table>
    </>
  )
}

/**
 * The Learn page. Left column: every section's progress and its topics. Right column: the
 * selected topic's summary, commands and tasks. Nothing is locked.
 */
export function LevelSelect({
  catalog,
  progress,
  selectedTopic,
  onSelectTopic,
  onSelectLevel,
  onFreePlay,
}: LevelSelectProps) {
  const selected = catalog.concepts.get(selectedTopic) ?? catalog.concepts.values().next().value!
  const detailsRef = useRef<HTMLElement>(null)
  const firstTopic = useRef(true)

  // When the columns are stacked, bring the details into view after picking a topic.
  useEffect(() => {
    if (firstTopic.current) {
      firstTopic.current = false
      return
    }
    if (window.matchMedia?.(STACKED).matches) detailsRef.current?.scrollIntoView({ block: 'start' })
  }, [selected.id])

  // Topics are numbered continuously across sections (1, 2, 3, ...).
  const topicNumbers = new Map(conceptsInOrder(catalog).map((concept, i) => [concept.id, i + 1]))
  return (
    <PageLayout
      title="Choose a topic"
      actions={
        <button type="button" className="toolbar-button" onClick={onFreePlay}>
          Free Play
        </button>
      }
    >
      <div className="learn-layout">
        <nav className="topic-list" aria-label="Topics">
          {catalog.sections.map((section) => {
            const { completed, total } = sectionProgress(section, catalog, progress)
            const headingId = `section-${section.id}`
            return (
              <section key={section.id} className="topic-section" aria-labelledby={headingId}>
                <h2 id={headingId} className="topic-section-title">
                  {section.title}
                </h2>
                <div className="progress-row">
                  <div
                    className="progress-bar"
                    role="progressbar"
                    aria-label={`${section.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={total}
                    aria-valuenow={completed}
                    aria-valuetext={`${completed} of ${total} lessons complete`}
                  >
                    <div
                      className="progress-fill"
                      style={{ width: `${total ? (completed / total) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="progress-text">
                    {completed} / {total}
                  </span>
                </div>
                <ol className="topic-items">
                  {section.conceptIds.map((id) => {
                    const concept = catalog.concepts.get(id)!
                    return (
                      <li key={id}>
                        <TopicLink
                          concept={concept}
                          index={topicNumbers.get(id)! - 1}
                          progress={progress}
                          selected={concept.id === selected.id}
                          onSelect={onSelectTopic}
                        />
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          })}
        </nav>
        <section
          ref={detailsRef}
          className="topic-details"
          aria-labelledby="topic-details-title"
          data-testid="topic-details"
        >
          <TopicDetails concept={selected} progress={progress} onSelectLevel={onSelectLevel} />
        </section>
      </div>
    </PageLayout>
  )
}
