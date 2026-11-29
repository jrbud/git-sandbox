import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** The header button of a concept's box on the level list. */
export function conceptHeader(conceptId: string): HTMLElement {
  return within(screen.getByTestId(`concept-${conceptId}`)).getByRole('button', {
    name: /^\d+\. /,
  })
}

/** Open a concept's box (they all start closed), as a player would before pressing Start. */
export async function openConcept(user: UserEvent, conceptId: string): Promise<void> {
  const header = conceptHeader(conceptId)
  if (header.getAttribute('aria-expanded') !== 'true') await user.click(header)
}

/** The Start button for a level; works whether or not its box is open. */
export function startButton(conceptId: string, name: RegExp): HTMLElement {
  return within(screen.getByTestId(`concept-${conceptId}`)).getByRole('button', {
    name,
    hidden: true,
  })
}
