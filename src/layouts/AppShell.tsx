import { useEffect, useRef, type ReactNode } from 'react'
import { routeHref } from '../routing/route'
import { ThemeToggle } from '../theme/ThemeToggle'

/**
 * The frame around every page: skip link, top bar and the main area. Change it here to change
 * it everywhere.
 */
export function AppShell({ pageKey, children }: { pageKey: string; children: ReactNode }) {
  const mainRef = useRef<HTMLElement>(null)
  const firstPage = useRef(true)

  // On every page change, move focus to the new page so keyboard and screen-reader users land there.
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false
      return
    }
    mainRef.current?.focus()
    window.scrollTo?.(0, 0)
  }, [pageKey])

  return (
    <>
      <a
        href="#main"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to content
      </a>
      <header className="app-header">
        <a className="app-title" href={routeHref({ name: 'learn' })}>
          Git Sandbox
        </a>
        <ThemeToggle />
      </header>
      <main id="main" className="app-main" ref={mainRef} tabIndex={-1}>
        {children}
      </main>
    </>
  )
}
