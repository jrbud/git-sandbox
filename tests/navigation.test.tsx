import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { MemoryProgressStore } from '../src/state/progress'
import { makeCatalog, SOLUTION } from './fixtures/catalog'
import { selectTopic, startButton } from './fixtures/levelList'

beforeEach(() => {
  window.localStorage.clear()
})

async function solve(user: ReturnType<typeof userEvent.setup>) {
  const input = screen.getByRole('textbox', { name: 'Command' })
  for (const line of SOLUTION) await user.type(input, `${line}{Enter}`)
  await screen.findByText('Level complete!')
}

const count = (id: string) => within(screen.getByTestId(`topic-${id}`)).getByTestId('count')

// Phase 3 step 6: the full navigation loop.
describe('navigation', () => {
  it('topics -> lesson -> complete -> back -> practice -> complete, with progress saved', async () => {
    const user = userEvent.setup()
    const store = new MemoryProgressStore()
    render(<App catalog={makeCatalog()} store={store} />)

    // Start on the Learn page, which opens on the first unfinished topic.
    await screen.findByRole('heading', { name: 'Choose a topic' })
    await waitFor(() => expect(window.location.hash).toBe('#/learn/alpha'))
    await user.click(startButton(/^Start Lesson:/))

    // Play the main level and finish it.
    expect(screen.getByRole('heading', { level: 1, name: 'alpha main' })).toBeInTheDocument()
    await solve(user)
    await waitFor(async () =>
      expect((await store.load()).levels['alpha.main']?.completed).toBe(true),
    )

    // Back on the Learn page, still on the same topic, now in progress.
    await user.click(screen.getAllByRole('button', { name: /Back to topics/ })[0])
    expect(window.location.hash).toBe('#/learn/alpha')
    expect(count('alpha')).toHaveTextContent('1 / 3')
    expect(screen.getByRole('progressbar', { name: 'Basics progress' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    )

    // A practice level, then "Next level" goes straight to the other practice level.
    await user.click(startButton(/^Start Practice 1/))
    expect(screen.queryByRole('table', { name: 'Commands' })).not.toBeInTheDocument()
    await solve(user)
    await user.click(screen.getByRole('button', { name: /Next level/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'alpha practice 2' })).toBeInTheDocument()
    await solve(user)

    // Both practice levels done without hints: mastered.
    await user.click(screen.getAllByRole('button', { name: /Back to topics/ })[0])
    expect(count('alpha')).toHaveTextContent('3 / 3')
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
    await screen.findByTestId('topic-alpha')
    await selectTopic(user, 'alpha')
    await user.click(startButton(/^Start Practice 2/))
    await user.click(screen.getByRole('button', { name: 'Need help?' }))
    await user.click(screen.getByRole('button', { name: /Show a hint/ }))
    await solve(user)
    await user.click(screen.getAllByRole('button', { name: /Back to topics/ })[0])
    expect(count('alpha')).toHaveTextContent('3 / 3')
    // Hint use is still recorded for mastery, even though the list no longer shows it.
    expect((await store.load()).levels['alpha.var2']).toEqual({ completed: true, hintUsed: true })
  })

  it('reaches Free Play from the topics page and returns', async () => {
    const user = userEvent.setup()
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await user.click(await screen.findByRole('button', { name: /Free Play/ }))
    expect(screen.getByRole('heading', { name: 'Free Play' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
    await user.click(screen.getByRole('button', { name: /Back to topics/ }))
    expect(screen.getByRole('heading', { name: 'Choose a topic' })).toBeInTheDocument()
  })

  it('remembers progress across a reload', async () => {
    const user = userEvent.setup()
    const store = new MemoryProgressStore()
    const { unmount } = render(<App catalog={makeCatalog()} store={store} />)
    await screen.findByTestId('topic-alpha')
    await selectTopic(user, 'alpha')
    await user.click(startButton(/^Start Lesson:/))
    await solve(user)
    unmount()

    // The URL still points at the level, so a reload reopens it.
    render(<App catalog={makeCatalog()} store={store} />)
    expect(await screen.findByRole('heading', { level: 1, name: 'alpha main' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to topics' }))
    const row = await screen.findByTestId('level-alpha.main')
    expect(within(row).getByTestId('status')).toHaveTextContent('Completed')
  })
})

describe('page URLs', () => {
  it('gives every page its own address', async () => {
    const user = userEvent.setup()
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await screen.findByRole('heading', { name: 'Choose a topic' })
    await waitFor(() => expect(window.location.hash).toBe('#/learn/alpha'))
    await selectTopic(user, 'beta')
    expect(window.location.hash).toBe('#/learn/beta')
    await user.click(startButton(/^Start Lesson:/))
    expect(window.location.hash).toBe('#/learn/beta/lesson')
    await user.click(screen.getByRole('button', { name: 'Back to topics' }))
    expect(window.location.hash).toBe('#/learn/beta')
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(window.location.hash).toBe('#/free-play')
  })

  it('goes back and forward with the browser buttons', async () => {
    const user = userEvent.setup()
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await screen.findByRole('heading', { name: 'Choose a topic' })
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Free Play' })).toBeInTheDocument()

    // History moves are asynchronous; allow extra time on busy machines.
    const slow = { timeout: 5000 }
    window.history.back()
    expect(await screen.findByRole('heading', { name: 'Choose a topic' }, slow)).toBeInTheDocument()
    window.history.forward()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Free Play' }, slow),
    ).toBeInTheDocument()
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

  it('opens any task directly, since nothing is locked', async () => {
    window.history.replaceState(null, '', '/#/learn/delta/practice-1')
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'delta practice 1' }),
    ).toBeInTheDocument()
  })

  it('opens a topic from its link, and moves Back between topics', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/#/learn/gamma')
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    const details = await screen.findByTestId('topic-details')
    expect(within(details).getByRole('heading', { level: 2, name: 'Gamma' })).toBeInTheDocument()
    await selectTopic(user, 'delta')
    window.history.back()
    expect(
      await within(screen.getByTestId('topic-details')).findByRole('heading', { name: 'Gamma' }),
    ).toBeInTheDocument()
  })

  it('sends links to unknown topics or tasks back to the Learn page', async () => {
    window.history.replaceState(null, '', '/#/learn/no-such-topic/lesson')
    const { unmount } = render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    expect(await screen.findByRole('heading', { name: 'Choose a topic' })).toBeInTheDocument()
    await waitFor(() => expect(window.location.hash).toBe('#/learn/alpha'))
    unmount()

    window.history.replaceState(null, '', '/#/learn/no-such-topic')
    render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await waitFor(() => expect(window.location.hash).toBe('#/learn/alpha'))
  })
})
