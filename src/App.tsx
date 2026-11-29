import { useEffect, useState } from 'react'
import { getCatalog } from './content/catalog'
import type { ContentCatalog } from './content/types'
import { AppShell } from './layouts/AppShell'
import { FreePlay } from './pages/FreePlay'
import { LevelSelect } from './pages/LevelSelect'
import { PlayScreen } from './pages/PlayScreen'
import { routeForLevel, levelForTask } from './routing/levelRoutes'
import { routeHref } from './routing/route'
import { useRoute } from './routing/useRoute'
import { createDefaultProgressStore, type ProgressStore } from './state/progress'
import { useProgress } from './state/progressContext'
import { ProgressProvider } from './state/ProgressProvider'
import { isLevelUnlocked, nextLevel } from './state/progression'
import { ThemeProvider } from './theme/ThemeProvider'

/** Picks the page for the current URL. Each page has its own address, so Back/Forward work. */
function Game({ catalog }: { catalog: ContentCatalog }) {
  const { progress, loaded, recordCompletion } = useProgress()
  const [route, navigate] = useRoute()
  const toLearn = () => navigate({ name: 'learn' })
  const openLevel = (levelId: string) => navigate(routeForLevel(catalog, levelId))

  // Show the canonical address, e.g. a bare URL or #/ becomes #/learn.
  useEffect(() => {
    if (window.location.hash !== routeHref(route)) navigate(route, { replace: true })
  }, [route, navigate])

  // A link to a task that doesn't exist, or isn't unlocked yet, goes back to the Learn page.
  const level = route.name === 'task' ? levelForTask(catalog, route.topic, route.task) : undefined
  const unavailable =
    loaded && route.name === 'task' && (!level || !isLevelUnlocked(level, catalog, progress))
  useEffect(() => {
    if (unavailable) navigate({ name: 'learn' }, { replace: true })
  }, [unavailable, navigate])

  let page
  if (!loaded) {
    page = <p className="panel-empty">Loading your progress…</p>
  } else if (route.name === 'task' && level && !unavailable) {
    const next = nextLevel(level, catalog, progress)
    page = (
      <PlayScreen
        key={level.id}
        level={level}
        onComplete={(result) => recordCompletion(level.id, result)}
        onNextLevel={next ? () => openLevel(next.id) : undefined}
        onBackToMap={toLearn}
      />
    )
  } else if (route.name === 'free-play') {
    page = <FreePlay onBackToMap={toLearn} />
  } else {
    page = (
      <LevelSelect
        catalog={catalog}
        progress={progress}
        onSelectLevel={openLevel}
        onFreePlay={() => navigate({ name: 'free-play' })}
      />
    )
  }

  return <AppShell pageKey={routeHref(route)}>{page}</AppShell>
}

export interface AppProps {
  /** Defaults to the bundled content files. */
  catalog?: ContentCatalog
  /** Defaults to localStorage (or memory if storage is unavailable). */
  store?: ProgressStore
}

function App({ catalog: catalogProp, store: storeProp }: AppProps) {
  const [catalog] = useState(() => catalogProp ?? getCatalog())
  const [store] = useState(() => storeProp ?? createDefaultProgressStore())
  return (
    <ThemeProvider>
      <ProgressProvider store={store}>
        <Game catalog={catalog} />
      </ProgressProvider>
    </ThemeProvider>
  )
}

export default App
