import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../../src/App'
import { PageLayout } from '../../src/layouts/PageLayout'
import { MemoryProgressStore } from '../../src/state/progress'
import { makeCatalog } from '../fixtures/catalog'
import { selectTopic, startButton } from '../fixtures/levelList'

describe('PageLayout', () => {
  it('renders the title, optional subtitle and actions, then the content', () => {
    render(
      <PageLayout title="Title" subtitle={<p>One line</p>} actions={<button>Act</button>}>
        <p>Body</p>
      </PageLayout>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Title' })).toBeInTheDocument()
    expect(screen.getByText('One line')).toBeInTheDocument()
    expect(
      within(screen.getByRole('toolbar')).getByRole('button', { name: 'Act' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('leaves out the subtitle and toolbar when not given', () => {
    const { container } = render(<PageLayout title="Bare">content</PageLayout>)
    expect(container.querySelector('.page-subtitle')).toBeNull()
    expect(screen.queryByRole('toolbar')).toBeNull()
  })
})

describe('every page uses the shared templates', () => {
  it('the level list, a level and Free Play all render inside the page template', async () => {
    const user = userEvent.setup()
    const { container } = render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    const pageTitle = () => container.querySelector('.page > .page-header .page-title')

    await screen.findByRole('heading', { name: 'Choose a topic' })
    expect(pageTitle()).toHaveTextContent('Choose a topic')

    await selectTopic(user, 'alpha')
    await user.click(startButton(/^Start Lesson:/))
    expect(pageTitle()).toHaveTextContent('alpha main')
    expect(container.querySelector('.page .play-grid')).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Back to topics' }))
    await user.click(screen.getByRole('button', { name: 'Free Play' }))
    expect(pageTitle()).toHaveTextContent('Free Play')
    expect(container.querySelector('.page .play-grid')).not.toBeNull()
  })
})

describe('WorkspacePageLayout columns', () => {
  it('puts task information on the left and the workspace on the right for levels', async () => {
    const user = userEvent.setup()
    const { container } = render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await screen.findByRole('heading', { name: 'Choose a topic' })
    await selectTopic(user, 'alpha')
    await user.click(startButton(/^Start Lesson:/))

    const info = screen.getByRole('complementary', { name: 'Task' })
    expect(info).toHaveTextContent(/^Goal:/)
    expect(within(info).getByRole('table', { name: 'Commands' })).toBeInTheDocument()
    expect(within(info).getByRole('button', { name: /Show a hint/ })).toBeInTheDocument()

    const main = container.querySelector('.workspace-split > .workspace-main')!
    expect(
      within(main as HTMLElement).getByRole('region', { name: 'Terminal' }),
    ).toBeInTheDocument()
    expect(
      within(main as HTMLElement).getByRole('region', { name: 'File editor' }),
    ).toBeInTheDocument()
    expect(within(info).queryByRole('region', { name: 'Terminal' })).not.toBeInTheDocument()
  })

  it('gives Free Play the full width, since it has no task information', async () => {
    const user = userEvent.setup()
    const { container } = render(<App catalog={makeCatalog()} store={new MemoryProgressStore()} />)
    await user.click(await screen.findByRole('button', { name: 'Free Play' }))
    expect(container.querySelector('.workspace-split')).toBeNull()
    expect(screen.queryByRole('complementary', { name: 'Task' })).not.toBeInTheDocument()
  })
})
