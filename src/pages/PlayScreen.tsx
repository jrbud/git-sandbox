import { useEffect, useRef } from 'react'
import { CommandsPanel } from '../components/CommandTable'
import { HintPanel } from '../components/HintPanel'
import { ObjectiveBanner } from '../components/ObjectiveBanner'
import { ResetButton } from '../components/ResetButton'
import type { Level } from '../content/types'
import { WorkspacePageLayout } from '../layouts/WorkspacePageLayout'
import { useLevelSession } from '../state/levelSession'

export interface PlayScreenProps {
  level: Level
  /** Called once each time the objective is met, with whether any hint was revealed. */
  onComplete?(result: { hintUsed: boolean }): void
  /** Shown as a "Next level" button once the objective is met. */
  onNextLevel?(): void
  /** Shown as a "Back to topics" button. */
  onBackToMap?(): void
}

/** A lesson or practice level, built on the shared workspace page template. */
export function PlayScreen({ level, onComplete, onNextLevel, onBackToMap }: PlayScreenProps) {
  const [state, dispatch] = useLevelSession(level)
  const completeRef = useRef<HTMLHeadingElement>(null)
  const { completed } = state
  const onCompleteRef = useRef(onComplete)
  const hintUsedRef = useRef(false)

  useEffect(() => {
    onCompleteRef.current = onComplete
    hintUsedRef.current = state.hintsShown > 0
  })

  useEffect(() => {
    if (!completed) return
    completeRef.current?.focus()
    onCompleteRef.current?.({ hintUsed: hintUsedRef.current })
  }, [completed])

  return (
    <WorkspacePageLayout
      title={level.title}
      subtitle={<ObjectiveBanner objective={level.objective} completed={completed} />}
      actionsLabel="Level tools"
      actions={
        <>
          {onBackToMap && (
            <button type="button" className="toolbar-button" onClick={onBackToMap}>
              Back to topics
            </button>
          )}
          <ResetButton onReset={() => dispatch({ type: 'reset' })} />
        </>
      }
      state={state}
      dispatch={dispatch}
    >
      {level.kind === 'main' && level.briefing && <p className="play-briefing">{level.briefing}</p>}
      {level.kind === 'main' && <CommandsPanel entries={level.cheatsheet} />}
      <HintPanel
        hints={level.hints}
        kind={level.kind}
        shown={state.hintsShown}
        onReveal={() => dispatch({ type: 'revealHint' })}
      />
      {completed && (
        <section className="level-complete" aria-labelledby="level-complete-title" role="status">
          <h2 id="level-complete-title" ref={completeRef} tabIndex={-1}>
            Level complete!
          </h2>
          {level.successMessage && <p>{level.successMessage}</p>}
          <div className="level-complete-actions">
            {onNextLevel && (
              <button type="button" className="primary" onClick={onNextLevel}>
                Next level
              </button>
            )}
            {onBackToMap && (
              <button type="button" onClick={onBackToMap}>
                Back to topics
              </button>
            )}
          </div>
        </section>
      )}
    </WorkspacePageLayout>
  )
}
