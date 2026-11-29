import { useState } from 'react'
import { ResetButton } from '../components/ResetButton'
import { createFreePlayWorld, PLAYGROUND_URL } from '../content/freePlay'
import { WorkspacePageLayout } from '../layouts/WorkspacePageLayout'
import { useLevelSession } from '../state/levelSession'

/** A sandbox with every command unlocked, no objective and no grading. */
export function FreePlay({ onBackToMap }: { onBackToMap?(): void }) {
  // No allowedCommands and no successPredicate: everything is allowed and nothing is graded.
  const [config] = useState(() => ({ startingState: createFreePlayWorld() }))
  const [state, dispatch] = useLevelSession(config)

  return (
    <WorkspacePageLayout
      title="Free Play"
      subtitle={
        <p>
          Practice remote: <code>{PLAYGROUND_URL}</code>
        </p>
      }
      actionsLabel="Free Play tools"
      actions={
        <>
          {onBackToMap && (
            <button type="button" className="toolbar-button" onClick={onBackToMap}>
              Back to levels
            </button>
          )}
          <ResetButton onReset={() => dispatch({ type: 'reset' })} />
        </>
      }
      state={state}
      dispatch={dispatch}
    />
  )
}
