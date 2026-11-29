export interface ObjectiveBannerProps {
  objective: string
  completed?: boolean
}

/** The level's goal, shown under the page title, with a text label that changes on completion. */
export function ObjectiveBanner({ objective, completed = false }: ObjectiveBannerProps) {
  return (
    <p className={`objective-text${completed ? ' is-complete' : ''}`}>
      <span className="objective-status">{completed ? 'Complete:' : 'Goal:'}</span> {objective}
    </p>
  )
}
