import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { MemoryProgressStore } from '../src/state/progress'
import { makeCatalog, SOLUTION } from './fixtures/catalog'
import { openConcept, startButton } from './fixtures/levelList'

beforeEach(() => {
  window.localStorage.clear()
})

async function solve(user: ReturnType<typeof userEvent.setup>) {
  const input = screen.getByRole('textbox', { name: 'Command' })
  for (const line of SOLUTION) await user.type(input, `${line}{Enter}`)
  await screen.findByText('Level complete!')
}

const cluster = (id: string) => screen.getByTestId(`concept-${id}`)

// Phase 3 step 6: the full navigation loop.
describe('navigation', () => {
  it('map -> lesson -> complete -> map -> practice -> complete -> mastery, with progress saved', async () => {
    const user = userEvent.setup()
    const store = new MemoryProgressStore()
    render(<App catalog={makeCatalog()} store={store} />)

    // Start on the map, with only the first lesson open.
    await screen.findByRole('heading', { name: 'Choose a level' })
    expect(startButton('beta', /^Start Lesson:/)).toBeDisabled()
    await openConcept(user, 'alpha')
    await user.click(startButton('alpha', /^Start Lesson:/))

    // Play the main level and finish it.
    expect(screen.getByRole('heading', { level: 1, name: 'alpha main' })).toBeInTheDocument()
    await solve(user)
    await waitFor(async () =>
      expect((await store.load()).levels['alpha.main']?.completed).toBe(true),
    )

    // Back on the map: next concept and practice levels are open.
    await user.click(screen.getAllByRole('button', { name: /Back to levels/ })[0])
    expect(startButton('beta', /^Start Lesson:/)).toBeEnabled()
    expect(within(cluster('alpha')).getByTestId('mastery')).toHaveTextContent('In progress')
    expect(screen.getByRole('progressbar', { name: 'Basics progress' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    )

    // A practice level, then "Next level" goes straight to the other practice level.
    await openConcept(user, 'alpha')
    await user.click(startButton('alpha', /^Start Practice 1/))
    expect(screen.queryByRole('button', { name: /Cheatsheet/ })).not.toBeInTheDocument()
    await solve(user)
    await user.click(screen.getByRole('button', { name: /Next level/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'alpha practice 2' })).toBeInTheDocument()
    await solve(user)

    // Both practice levels done without hints: mastered.
    await user.click(screen.getAllByRole('button', { name: /Back to levels/ })[0])
    expect(within(cluster('alpha')).getByTestId('mastery')).toHaveTextContent(/^Mastered$/)
    expect(await store.load()).toEqual({
      version: 1,
      levels: {
        'alpha.main': { completed: true, hintUsed: false },
        'alpha.var1': { completed: true, hintUsed: false },
        'alpha.var2': { completed: true, hintUsed: false },
      },
    })
  })

  it('records hint use on a practice level as "with assistance"', async () => {
    const user = userEvent.setup()
    const store = new MemoryProgressStore({
      version: 1,
      levels: {
        'alpha.main': { completed: true, hintUsed: false },
        'alpha.var1': { completed: true, hintUsed: false },
      },
    })
    render(<App catalog={makeCatalog()} store={store} />)
    await screen.findByTestId('concept-alpha')
    await openConcept(user, 'alpha')
    await user.click(startButton('alpha', /^Start Practice 2/))
    await user.click(screen.getByRole('button', { name: 'Need help?' }))
    await user.click(screen.getByRole('button', { name: /Show a hint/ }))
    await solve(user)
    await user.click(screen.getAllByRole('button', { name: /Back to levels/ })[0])
    expect(within(cluster('alpha')).getByTestId('mastery')).toHaveTextContent(
      'Mastered (with assistance)',
    )
  })

  it('reaches Free Play from the map and returns', async () => {
    const user = userEvent.setup()
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await user.click(await screen.findByRole('button', { name: /Free Play/ }))
    expect(screen.getByRole('heading', { name: 'Free Play' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /Back to levels/ }))
    expect(screen.getByRole('heading', { name: 'Choose a level' })).toBeInTheDocument()
  })

  it('remembers progress across a reload', async () => {
    const user = userEvent.setup()
    const store = new MemoryProgressStore()
    const { unmount } = render(<App catalog={makeCatalog()} store={store} />)
    await screen.findByTestId('concept-alpha')
    await openConcept(user, 'alpha')
    await user.click(startButton('alpha', /^Start Lesson:/))
    await solve(user)
    unmount()

    // The URL still points at the level, so a reload reopens it.
    render(<App catalog={makeCatalog()} store={store} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'alpha main' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to levels' }))
    const row = await screen.findByTestId('level-alpha.main')
    expect(within(row).getByTestId('status')).toHaveTextContent('Completed')
  })
})

describe('page URLs', () => {
  it('gives every page its own address', async () => {
    const user = userEvent.setup()
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await screen.findByRole('heading', { name: 'Choose a level' })
    expect(window.location.hash).toBe('#/learn')
    await openConcept(user, 'alpha')
    await user.click(startButton('alpha', /^Start Lesson:/))
    expect(window.location.hash).toBe('#/learn/alpha/lesson')
    await user.click(screen.getByRole('button', { name: 'Back to levels' }))
    expect(window.location.hash).toBe('#/learn')
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(window.location.hash).toBe('#/free-play')
  })

  it('goes back and forward with the browser buttons', async () => {
    const user = userEvent.setup()
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await screen.findByRole('heading', { name: 'Choose a level' })
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Free Play' })).toBeInTheDocument()

    window.history.back()
    expect(await screen.findByRole('heading', { name: 'Choose a level' })).toBeInTheDocument()
    window.history.forward()
    expect(await screen.findByRole('heading', { level: 1, name: 'Free Play' })).toBeInTheDocument()
  })

  it('opens a page directly from its link', async () => {
    window.history.replaceState(null, '', '/#/free-play')
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Free Play' })).toBeInTheDocument()
  })

  it('opens a practice task from its /learn/<topic>/practice-<n> link', async () => {
    window.history.replaceState(null, '', '/#/learn/alpha/practice-2')
    const store = new MemoryProgressStore({
      version: 1,
      levels: { 'alpha.main': { completed: true, hintUsed: false } },
    })
    render(<App catalog={makeCatalog()} store={store} />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'alpha practice 2' }),
    ).toBeInTheDocument()
  })

  it('sends links to locked or unknown levels back to the level list', async () => {
    window.history.replaceState(null, '', '/#/learn/beta/lesson')
    const { unmount } = render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    expect(await screen.findByRole('heading', { name: 'Choose a level' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/learn')
    unmount()

    window.history.replaceState(null, '', '/#/learn/no-such-topic/lesson')
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    expect(await screen.findByRole('heading', { name: 'Choose a level' })).toBeInTheDocument()
  })
})
