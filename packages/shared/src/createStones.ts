import { Stone } from './stone'

/** Number of stones (battle lines) contested in a match. */
export const STONE_COUNT = 7

/** Cards each player may commit to a single stone. */
export const CARDS_PER_STONE_SIDE = 3

export function createStones(): Stone[] {
  return Array.from({ length: STONE_COUNT }, (_, index) => ({
    id: String(index + 1),
    totalCardsStone: 0,
    winner: null,
    firstToComplete: null,
    top: { cards: [], points: 0 },
    bottom: { cards: [], points: 0 },
  }))
}
