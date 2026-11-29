import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { LevelSelect } from '../../src/pages/LevelSelect'
import { emptyProgress, recordCompletion, type Progress } from '../../src/state/progress'
import { makeCatalog } from '../fixtures/catalog'
import { selectTopic, startButton, topicLink } from '../fixtures/levelList'

const catalog = makeCatalog()

function complete(ids: string[], hintUsed = false, progress: Progress = emptyProgress()): Progress {
  return ids.reduce((p, id) => recordCompletion(p, id, { hintUsed }), progress)
}

/** LevelSelect with its selected topic held in state, as the app does through the URL. */
function Harness({
  progress,
  initialTopic = 'alpha',
  onSelectLevel = () => {},
  onFreePlay = () => {},
}: {
  progress: Progress
  initialTopic?: string
  onSelectLevel?(id: string): void
  onFreePlay?(): void
}) {
  const [topic, setTopic] = useState(initialTopic)
  return (
    <LevelSelect
      catalog={catalog}
      progress={progress}
      selectedTopic={topic}
      onSelectTopic={setTopic}
      onSelectLevel={onSelectLevel}
      onFreePlay={onFreePlay}
    />
  )
}

const details = () => screen.getByTestId('topic-details')
const row = (levelId: string) => screen.getByTestId(`level-${levelId}`)
const status = (levelId: string) => within(row(levelId)).getByTestId('status')

// Phase 3 step 4: the Learn page (topics on the left, the selected topic on the right).
describe('LevelSelect', () => {
  it('lists every section and topic in order in the left column', () => {
    render(<Harness progress={emptyProgress()} />)
    const nav = screen.getByRole('navigation', { name: 'Topics' })
    expect(
      within(nav)
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Basics', 'Collaboration'])
    expect(
      within(nav)
        .getAllByRole('link')
        .map((l) => l.getAttribute('aria-label')),
    ).toEqual([
      '1. Alpha, 0 of 3 tasks complete',
      '2. Beta, 0 of 3 tasks complete',
      '3. Gamma, 0 of 3 tasks complete',
      '4. Delta, 0 of 2 tasks complete',
    ])
  })

  it("shows the selected topic's summary, commands and tasks in the right column", () => {
    render(<Harness progress={emptyProgress()} />)
    expect(within(details()).getByRole('heading', { level: 2, name: 'Alpha' })).toBeInTheDocument()
    expect(details()).toHaveTextContent('What alpha does.')
    const commands = within(details()).getByRole('table', { name: 'Commands' })
    expect(
      within(commands)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Command', 'What it does'])
    const firstRow = within(commands).getAllByRole('row')[1]
    expect(
      within(firstRow)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['echo "text" > file', 'Write text into a file'])
    expect(
      within(details())
        .getAllByTestId(/^level-/)
        .map((r) => r.dataset.testid),
    ).toEqual(['level-alpha.main', 'level-alpha.var1', 'level-alpha.var2'])
    expect(topicLink('alpha')).toHaveAttribute('aria-current', 'true')
  })

  it('switches the right column when another topic is clicked', async () => {
    const user = userEvent.setup()
    render(<Harness progress={emptyProgress()} />)
    await selectTopic(user, 'gamma')
    expect(within(details()).getByRole('heading', { level: 2, name: 'Gamma' })).toBeInTheDocument()
    expect(topicLink('gamma')).toHaveAttribute('aria-current', 'true')
    expect(topicLink('alpha')).not.toHaveAttribute('aria-current')
    expect(screen.queryByTestId('level-alpha.main')).not.toBeInTheDocument()
  })

  it('never locks anything: every task in every topic can be started', async () => {
    const user = userEvent.setup()
    render(<Harness progress={emptyProgress()} />)
    for (const id of ['alpha', 'beta', 'gamma', 'delta']) {
      await selectTopic(user, id)
      for (const button of within(details()).getAllByRole('button', { name: /^Start / })) {
        expect(button).toBeEnabled()
      }
    }
    expect(screen.queryByText(/locked/i)).not.toBeInTheDocument()
  })

  it('shows each task as Completed or Not started', () => {
    render(<Harness progress={complete(['alpha.main', 'alpha.var2'])} />)
    expect(status('alpha.main')).toHaveTextContent('Completed')
    expect(status('alpha.var1')).toHaveTextContent('Not started')
    expect(status('alpha.var2')).toHaveTextContent('Completed')
  })

  it('shows completed / total tasks for each topic: grey at 0, yellow when partial, green when done', () => {
    render(
      <Harness progress={complete(['alpha.main', 'alpha.var1', 'alpha.var2', 'gamma.main'])} />,
    )
    const count = (id: string) => within(topicLink(id)).getByTestId('count')
    expect(count('alpha')).toHaveTextContent('3 / 3')
    expect(count('gamma')).toHaveTextContent('1 / 3')
    expect(count('delta')).toHaveTextContent('0 / 2')
    expect(count('alpha').getAttribute('style')).toContain('var(--color-success)')
    expect(count('gamma').getAttribute('style')).toContain('var(--color-progress)')
    expect(count('delta').getAttribute('style')).toContain('var(--color-text-muted)')
  })

  it('shows no status words for topics', () => {
    render(<Harness progress={complete(['alpha.main'])} />)
    const nav = screen.getByRole('navigation', { name: 'Topics' })
    expect(nav).not.toHaveTextContent(/Not started|In progress|Mastered/)
    expect(
      within(details()).getByRole('heading', { level: 2 }).parentElement,
    ).not.toHaveTextContent(/Not started|In progress|Mastered/)
  })

  it('shows section progress from lessons only', () => {
    render(<Harness progress={complete(['alpha.main', 'alpha.var1'])} />)
    const bar = screen.getByRole('progressbar', { name: 'Basics progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '1')
    expect(bar).toHaveAttribute('aria-valuemax', '3')
  })

  it('starts a task or Free Play when chosen', async () => {
    const user = userEvent.setup()
    const onSelectLevel = vi.fn()
    const onFreePlay = vi.fn()
    render(
      <Harness progress={emptyProgress()} onSelectLevel={onSelectLevel} onFreePlay={onFreePlay} />,
    )
    await selectTopic(user, 'beta')
    await user.click(startButton(/^Start Practice 2/))
    expect(onSelectLevel).toHaveBeenCalledWith('beta.var2')
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(onFreePlay).toHaveBeenCalled()
  })

  it('links each topic to its own address', () => {
    render(<Harness progress={emptyProgress()} />)
    expect(topicLink('beta')).toHaveAttribute('href', '#/learn/beta')
  })
})

describe('LevelSelect coming-soon sections', () => {
  it('shows planned topics as stand-ins that cannot be opened', () => {
    const withPlanned = {
      ...catalog,
      sections: [
        ...catalog.sections,
        {
          id: 'future',
          title: 'Future',
          description: 'Later.',
          conceptIds: [],
          comingSoon: ['Stash', 'Tags'],
        },
      ],
    }
    render(
      <LevelSelect
        catalog={withPlanned}
        progress={emptyProgress()}
        selectedTopic="alpha"
        onSelectTopic={() => {}}
        onSelectLevel={() => {}}
        onFreePlay={() => {}}
      />,
    )
    const section = screen.getByRole('region', { name: 'Future' })
    const standIns = within(section).getAllByTestId('coming-soon-topic')
    expect(standIns.map((s) => s.textContent)).toEqual(['StashComing soon', 'TagsComing soon'])
    expect(within(section).queryByRole('link')).not.toBeInTheDocument()
    expect(within(section).queryByRole('button')).not.toBeInTheDocument()
    expect(within(section).queryByRole('progressbar')).not.toBeInTheDocument()
  })
})
