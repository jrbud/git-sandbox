import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** A topic's link in the left column of the Learn page. */
export function topicLink(conceptId: string): HTMLElement {
  return screen.getByTestId(`topic-${conceptId}`)
}

/** Select a topic so its details and tasks show in the right column. */
export async function selectTopic(user: UserEvent, conceptId: string): Promise<void> {
  await user.click(topicLink(conceptId))
}

/** A Start button in the selected topic's task list. */
export function startButton(name: RegExp): HTMLElement {
  return within(screen.getByTestId('topic-details')).getByRole('button', { name })
}
