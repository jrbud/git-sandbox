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
import { nextLevel, nextTopic } from './state/progression'
import { ThemeProvider } from './theme/ThemeProvider'

/** Picks the page for the current URL. Each page has its own address, so Back/Forward work. */
function Game({ catalog }: { catalog: ContentCatalog }) {
  const { progress, loaded, recordCompletion } = useProgress()
  const [route, navigate] = useRoute()
  const openLevel = (levelId: string) => navigate(routeForLevel(catalog, levelId))

  // Show the canonical address, e.g. a bare URL or #/ becomes #/learn.
  useEffect(() => {
    if (window.location.hash !== routeHref(route)) navigate(route, { replace: true })
  }, [route, navigate])

  // #/learn (or an unknown topic) opens on the next unfinished topic.
  const topicMissing =
    loaded && route.name === 'learn' && !(route.topic && catalog.concepts.has(route.topic))
  const defaultTopic = loaded ? nextTopic(catalog, progress).id : undefined
  useEffect(() => {
    if (topicMissing && defaultTopic) {
      navigate({ name: 'learn', topic: defaultTopic }, { replace: true })
    }
  }, [topicMissing, defaultTopic, navigate])

  // A link to a task that doesn't exist goes back to the Learn page.
  const level = route.name === 'task' ? levelForTask(catalog, route.topic, route.task) : undefined
  const missingTask = loaded && route.name === 'task' && !level
  useEffect(() => {
    if (missingTask) navigate({ name: 'learn' }, { replace: true })
  }, [missingTask, navigate])

  let page
  if (!loaded) {
    page = <p className="panel-empty">Loading your progress…</p>
  } else if (route.name === 'task' && level) {
    const next = nextLevel(level, catalog, progress)
    const backToTopic = () => navigate({ name: 'learn', topic: level.conceptId })
    page = (
      <PlayScreen
        key={level.id}
        level={level}
        onComplete={(result) => recordCompletion(level.id, result)}
        onNextLevel={next ? () => openLevel(next.id) : undefined}
        onBackToMap={backToTopic}
      />
    )
  } else if (route.name === 'free-play') {
    page = <FreePlay onBackToMap={() => navigate({ name: 'learn' })} />
  } else {
    const topic = route.name === 'learn' && route.topic ? route.topic : (defaultTopic ?? '')
    page = (
      <LevelSelect
        catalog={catalog}
        progress={progress}
        selectedTopic={topic}
        onSelectTopic={(id) => navigate({ name: 'learn', topic: id })}
        onSelectLevel={openLevel}
        onFreePlay={() => navigate({ name: 'free-play' })}
      />
    )
  }

  // Switching topics on the Learn page is not a new page, so focus stays where it is.
  const pageKey = route.name === 'learn' ? '#/learn' : routeHref(route)
  return <AppShell pageKey={pageKey}>{page}</AppShell>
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
