import { CARDS_PER_STONE_SIDE } from '@shared/createStones'

/**
 * Seconds before a stone reacts to getting an owner. When a card decided it, that card has
 * to land and its combination be shown first; a claimed stone has nothing to wait for.
 */
export function settleDelay(cardsOnStone: number): number {
  return cardsOnStone === CARDS_PER_STONE_SIDE * 2 ? 0.9 : 0
}
