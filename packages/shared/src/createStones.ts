import type { Player } from './player'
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
    spells: [],
    firstToComplete: null,
    top: { cards: [], points: 0 },
    bottom: { cards: [], points: 0 },
  }))
}

/** Cards each side of this stone takes: symmetry asks for one more. */
export function sideSize(stone: Stone): number {
  return stone.spells.includes('symmetry') ? CARDS_PER_STONE_SIDE + 1 : CARDS_PER_STONE_SIDE
}

export function isSideComplete(stone: Stone, player: Player): boolean {
  return stone[player].cards.length >= sideSize(stone)
}
