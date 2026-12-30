import { CARDS_PER_STONE_SIDE } from '@shared/createStones'
import type { GameMode } from '@shared/mode'

/**
 * Seconds before a stone reacts to getting an owner. When a card decided it, that card has
 * to land and its combination be shown first; a claimed stone has nothing to wait for, and
 * the special mode knows no other way.
 */
export function settleDelay(cardsOnStone: number, mode: GameMode): number {
  return mode === 'classic' && cardsOnStone === CARDS_PER_STONE_SIDE * 2 ? 0.9 : 0
}
