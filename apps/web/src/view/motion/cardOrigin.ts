export type Box = { x: number; y: number; width: number; height: number }

type Origin = { cardId: string; box: Box; at: number }

/**
 * How long an origin stays valid. Online, the card only lands once the server confirms
 * the play; past this it is old news (e.g. the play was refused, and the same
 * card shows up again in a rematch).
 */
export const ORIGIN_TTL_MS = 3000

// Written by the play and read by the card that appears because of it. It never drives
// rendering, so it lives outside React. One slot is enough: only one card is played at a time.
let lastOrigin: Origin | null = null

/** Remembers where on screen a card was when it got played. */
export function rememberOrigin(cardId: string, box: Box, now = Date.now()) {
  lastOrigin = { cardId, box, at: now }
}

/** Where this card was just played from, or null if it did not come from a hand on this screen. */
export function findOrigin(cardId: string, now = Date.now()): Box | null {
  if (lastOrigin?.cardId !== cardId) return null
  return now - lastOrigin.at <= ORIGIN_TTL_MS ? lastOrigin.box : null
}

/** Whether this is the last card played from a hand on this screen, however long ago. */
export const isLastPlayed = (cardId: string) => lastOrigin?.cardId === cardId

let lastDeparture: Origin | null = null

/** Remembers where a card on the table was when it left, for the gods that move cards and for plays taken back. */
export function rememberDeparture(cardId: string, box: Box, now = Date.now()) {
  lastDeparture = { cardId, box, at: now }
}

/** Where this card has just been lifted from, or null if it was not on the table. */
export function findDeparture(cardId: string, now = Date.now()): Box | null {
  if (lastDeparture?.cardId !== cardId) return null
  return now - lastDeparture.at <= ORIGIN_TTL_MS ? lastDeparture.box : null
}

/** Transform that makes a card resting at `to` look as if it were at `from`. */
export function offsetBetween(from: Box, to: Box) {
  return {
    x: from.x + from.width / 2 - (to.x + to.width / 2),
    y: from.y + from.height / 2 - (to.y + to.height / 2),
    // Guards the 0-sized boxes of an element that is not laid out.
    scale: from.width && to.width ? from.width / to.width : 1,
  }
}
