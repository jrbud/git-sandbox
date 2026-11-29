import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LevelSelect } from '../../src/pages/LevelSelect'
import { emptyProgress, recordCompletion, type Progress } from '../../src/state/progress'
import { makeCatalog } from '../fixtures/catalog'
import { conceptHeader, openConcept } from '../fixtures/levelList'

const catalog = makeCatalog()

function complete(ids: string[], hintUsed = false, progress: Progress = emptyProgress()): Progress {
  return ids.reduce((p, id) => recordCompletion(p, id, { hintUsed }), progress)
}

function renderList(progress: Progress) {
  const onSelectLevel = vi.fn()
  const onFreePlay = vi.fn()
  render(
    <LevelSelect
      catalog={catalog}
      progress={progress}
      onSelectLevel={onSelectLevel}
      onFreePlay={onFreePlay}
    />,
  )
  return { onSelectLevel, onFreePlay }
}

const row = (levelId: string) => screen.getByTestId(`level-${levelId}`)
const status = (levelId: string) => within(row(levelId)).getByTestId('status')
// hidden: true so state checks work whether or not the concept's box is open.
const start = (levelId: string) =>
  within(row(levelId)).getByRole('button', { name: /^Start /, hidden: true })
const mastery = (conceptId: string) =>
  within(screen.getByTestId(`concept-${conceptId}`)).getByTestId('mastery')

// Phase 3 step 4: the level-select screen (a plain list: one line per task).
describe('LevelSelect', () => {
  it('lists every section in order, with one line per task', () => {
    renderList(emptyProgress())
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Basics', 'Collaboration (locked)'])
    expect(screen.getAllByTestId(/^level-/)).toHaveLength(catalog.levels.size)
    expect(row('alpha.main')).toHaveTextContent('Lesson: alpha main')
    expect(row('alpha.var1')).toHaveTextContent('Practice 1: alpha practice 1')
  })

  it('shows each task as Not started, Completed or Locked, with a Start button', () => {
    renderList(complete(['alpha.main']))
    expect(status('alpha.main')).toHaveTextContent('Completed')
    expect(status('alpha.var1')).toHaveTextContent('Not started')
    expect(status('beta.main')).toHaveTextContent('Not started')
    expect(status('gamma.main')).toHaveTextContent('Locked')
    expect(start('alpha.main')).toBeEnabled()
    expect(start('alpha.var1')).toBeEnabled()
    expect(start('gamma.main')).toBeDisabled()
  })

  it('locks tasks until their prerequisite is complete', () => {
    renderList(emptyProgress())
    expect(start('alpha.main')).toBeEnabled()
    expect(start('alpha.var1')).toBeDisabled()
    expect(start('beta.main')).toBeDisabled()
    expect(mastery('beta')).toHaveTextContent('Locked')
  })

  it('shows mastery for each concept that matches stored progress', () => {
    let progress = complete(['alpha.main', 'alpha.var1', 'alpha.var2', 'beta.main', 'beta.var1'])
    progress = complete(['beta.var2'], true, progress)
    progress = complete(['gamma.main'], false, progress)
    renderList(progress)
    expect(mastery('alpha')).toHaveTextContent(/^Mastered$/)
    expect(mastery('beta')).toHaveTextContent('Mastered (with assistance)')
    expect(mastery('gamma')).toHaveTextContent('In progress')
  })

  it('shows section progress from lessons only, and locks later sections', () => {
    renderList(complete(['alpha.main', 'alpha.var1']))
    const bar = screen.getByRole('progressbar', { name: 'Basics progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '1')
    expect(bar).toHaveAttribute('aria-valuemax', '3')
    expect(start('delta.main')).toBeDisabled()
  })

  it('starts a task or Free Play when chosen', async () => {
    const user = userEvent.setup()
    const { onSelectLevel, onFreePlay } = renderList(emptyProgress())
    await openConcept(user, 'alpha')
    await user.click(start('alpha.main'))
    expect(onSelectLevel).toHaveBeenCalledWith('alpha.main')
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(onFreePlay).toHaveBeenCalled()
  })
})

describe('LevelSelect collapsible concepts', () => {
  const box = (conceptId: string) => screen.getByTestId(`concept-${conceptId}`)
  const percent = (conceptId: string) => within(box(conceptId)).getByTestId('percent')

  it('shows each concept as a percentage of its tasks completed', () => {
    // alpha: 3 tasks, all done. beta: 1 of 3. gamma: none.
    renderList(complete(['alpha.main', 'alpha.var1', 'alpha.var2', 'beta.main']))
    expect(percent('alpha')).toHaveTextContent(/^100%$/)
    expect(percent('beta')).toHaveTextContent(/^33%$/)
    expect(percent('gamma')).toHaveTextContent(/^0%$/)
  })

  it('starts with every box closed', () => {
    renderList(complete(['alpha.main', 'alpha.var1', 'alpha.var2', 'beta.main']))
    for (const id of ['alpha', 'beta', 'gamma', 'delta']) {
      expect(conceptHeader(id)).toHaveAttribute('aria-expanded', 'false')
    }
    // Closed boxes hide their Start buttons from the keyboard and screen readers.
    expect(
      within(box('beta')).queryByRole('button', { name: /^Start Lesson/ }),
    ).not.toBeInTheDocument()
  })

  it('opens and closes a box when its header is clicked', async () => {
    const user = userEvent.setup()
    renderList(emptyProgress())
    await user.click(conceptHeader('alpha'))
    expect(conceptHeader('alpha')).toHaveAttribute('aria-expanded', 'true')
    expect(within(box('alpha')).getByRole('button', { name: /^Start Lesson/ })).toBeInTheDocument()
    await user.click(conceptHeader('alpha'))
    expect(conceptHeader('alpha')).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps only one box open at a time', async () => {
    const user = userEvent.setup()
    renderList(complete(['alpha.main']))
    await user.click(conceptHeader('alpha'))
    await user.click(conceptHeader('beta'))
    expect(conceptHeader('beta')).toHaveAttribute('aria-expanded', 'true')
    expect(conceptHeader('alpha')).toHaveAttribute('aria-expanded', 'false')
    const expanded = screen
      .getAllByRole('button', { expanded: true })
      .filter((b) => b.classList.contains('concept-heading'))
    expect(expanded).toHaveLength(1)
  })

  it('opens with the keyboard', async () => {
    const user = userEvent.setup()
    renderList(emptyProgress())
    conceptHeader('alpha').focus()
    await user.keyboard('{Enter}')
    expect(conceptHeader('alpha')).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('LevelSelect percentage colour', () => {
  it('colours 0% as normal text, part-done in a yellow-to-green blend, and 100% green', () => {
    renderList(complete(['alpha.main', 'alpha.var1', 'alpha.var2', 'beta.main']))
    const colour = (id: string) =>
      within(screen.getByTestId(`concept-${id}`))
        .getByTestId('percent')
        .getAttribute('style')
    expect(colour('gamma')).toContain('var(--color-text)')
    expect(colour('beta')).toContain('var(--color-progress)')
    expect(colour('alpha')).toContain('var(--color-success)')
  })
})

describe('LevelSelect concept details', () => {
  it('shows the concept summary and the commands it needs beside its tasks', () => {
    renderList(emptyProgress())
    const box = screen.getByTestId('concept-alpha')
    const info = box.querySelector('.concept-info') as HTMLElement
    const tasks = box.querySelector('.concept-tasks') as HTMLElement
    expect(info).toHaveTextContent('What alpha does.')
    expect(within(info).getByText('git add <file>')).toBeInTheDocument()
    expect(within(info).getByText('Stage a file for the next commit')).toBeInTheDocument()
    expect(within(tasks).getByTestId('level-alpha.main')).toBeInTheDocument()
    expect(within(info).queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('LevelSelect header text', () => {
  it('reads as separate phrases for screen readers', () => {
    renderList(emptyProgress())
    expect(conceptHeader('alpha')).toHaveAccessibleName('1. Alpha, Not started, 0% complete')
  })
})
