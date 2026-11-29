import type { Dispatch, ReactNode } from 'react'
import { Workspace } from '../components/Workspace'
import type { SessionAction, SessionState } from '../state/levelSession'
import { PageLayout, type PageLayoutProps } from './PageLayout'

export interface WorkspacePageLayoutProps extends Omit<PageLayoutProps, 'children'> {
  state: SessionState
  dispatch: Dispatch<SessionAction>
  /** Information about the task (goal, description, commands, hints, result). */
  children?: ReactNode
}

/**
 * The template for pages where the player types commands. With task information (lessons and
 * practice levels) the page has two columns: the information on the left, the workspace
 * (terminal, commit graph, file status and file editor) on the right. Without it (Free Play)
 * the workspace takes the full width.
 */
export function WorkspacePageLayout({
  state,
  dispatch,
  children,
  ...page
}: WorkspacePageLayoutProps) {
  const workspace = <Workspace state={state} dispatch={dispatch} />
  return (
    <PageLayout {...page}>
      {children ? (
        <div className="workspace-split">
          <aside className="workspace-info" aria-label="Task">
            {children}
          </aside>
          <div className="workspace-main">{workspace}</div>
        </div>
      ) : (
        workspace
      )}
    </PageLayout>
  )
}
