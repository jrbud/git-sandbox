import { useCallback, useEffect, useState } from 'react'
import { parseRoute, routeHref, type Route } from './route'

export interface Navigate {
  /** Go to a page, adding a browser history entry (so Back returns here). */
  (route: Route, options?: { replace?: boolean }): void
}

/** The current page, read from the URL, kept in sync with Back/Forward. */
export function useRoute(): [Route, Navigate] {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  const navigate = useCallback<Navigate>((next, options = {}) => {
    const href = routeHref(next)
    if (options.replace) {
      window.history.replaceState(window.history.state, '', href)
    } else if (window.location.hash !== href) {
      window.history.pushState(window.history.state, '', href)
    }
    setRoute(parseRoute(href))
  }, [])

  return [route, navigate]
}
