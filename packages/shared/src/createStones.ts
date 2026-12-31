import type { Player } from './player'
import { Stone } from './stone'

/** Number of stones (battle lines) contested in a match, and in a long one. */
export const STONE_COUNT = 7
export const LONG_STONE_COUNT = 9

/** Always odd, or a match could end in a draw. */
export type StoneCount = typeof STONE_COUNT | typeof LONG_STONE_COUNT

export const isStoneCount = (value: unknown): value is StoneCount =>
  value === STONE_COUNT || value === LONG_STONE_COUNT

/** Cards each player may commit to a single stone. */
export const CARDS_PER_STONE_SIDE = 3

export function createStones(count: number = STONE_COUNT): Stone[] {
  return Array.from({ length: count }, (_, index) => ({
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
