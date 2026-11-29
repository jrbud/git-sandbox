import type { ReactNode } from 'react'

export interface PageLayoutProps {
  title: string
  /** At most one short line under the title. */
  subtitle?: ReactNode
  /** Buttons shown on the right of the header. */
  actions?: ReactNode
  /** Accessible name for the actions toolbar. */
  actionsLabel?: string
  children: ReactNode
}

/**
 * The template every page uses: a header with the title, an optional subtitle and action
 * buttons, then the page's content. Styling lives in the .page-* rules in index.css.
 */
export function PageLayout({
  title,
  subtitle,
  actions,
  actionsLabel = 'Page actions',
  children,
}: PageLayoutProps) {
  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <h1 className="page-title">{title}</h1>
          {subtitle && <div className="page-subtitle">{subtitle}</div>}
        </div>
        {actions && (
          <div className="page-actions" role="toolbar" aria-label={actionsLabel}>
            {actions}
          </div>
        )}
      </header>
      <div className="page-body">{children}</div>
    </div>
  )
}
