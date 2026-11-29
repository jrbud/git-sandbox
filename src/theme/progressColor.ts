/**
 * Colour for a "completed / total" count: grey when nothing is done, yellow when partly done,
 * green when everything is done. The numbers are always shown too, so colour is never the only
 * cue.
 */
export function progressColor(completed: number, total: number): string {
  if (completed <= 0) return 'var(--color-text-muted)'
  if (completed >= total) return 'var(--color-success)'
  return 'var(--color-progress)'
}
