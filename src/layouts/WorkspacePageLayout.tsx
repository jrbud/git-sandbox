import type { Dispatch, ReactNode } from 'react'
import { Workspace } from '../components/Workspace'
import type { SessionAction, SessionState } from '../state/levelSession'
import { PageLayout, type PageLayoutProps } from './PageLayout'

export interface WorkspacePageLayoutProps extends Omit<PageLayoutProps, 'children'> {
  state: SessionState
  dispatch: Dispatch<SessionAction>
  /** Anything shown between the header and the workspace (briefing, hints, results). */
  children?: ReactNode
}

/**
 * The template for pages where the player types commands: a page header, optional content,
 * then the shared workspace (terminal, file editor, commit graph and file status). Used by
 * lessons, practice levels and Free Play.
 */
export function WorkspacePageLayout({
  state,
  dispatch,
  children,
  ...page
}: WorkspacePageLayoutProps) {
  return (
    <PageLayout {...page}>
      {children && <div className="workspace-extras">{children}</div>}
      <Workspace state={state} dispatch={dispatch} />
    </PageLayout>
  )
}
