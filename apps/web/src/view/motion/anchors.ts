import type { Box } from './cardOrigin'

type AnchorName = 'deck' | 'specialDeck' | 'opponentHand'

// Fixed places cards come from. Like the card origin, they are only read when a flight
// starts and never drive rendering, so they live outside React.
const anchors: Partial<Record<AnchorName, HTMLElement>> = {}

const refFor = (name: AnchorName) => (node: HTMLElement | null) => {
  if (!node) return
  anchors[name] = node
  return () => {
    // The replacement may have registered already.
    if (anchors[name] === node) delete anchors[name]
  }
}

/** Refs that mark an element as the place cards of that kind fly out of. */
export const deckAnchor = refFor('deck')
export const specialDeckAnchor = refFor('specialDeck')
export const opponentHandAnchor = refFor('opponentHand')

/** Where the anchor is now, or null when it is not on screen (hidden on short phones). */
export function anchorBox(name: AnchorName): Box | null {
  const box = anchors[name]?.getBoundingClientRect()
  if (!box?.width) return null
  return { x: box.x, y: box.y, width: box.width, height: box.height }
}
