import type { AnyCard } from './card'
import { bestHand } from './bestHand'
import { isSideComplete, sideSize } from './createStones'
import { deck } from './deck'
import { Player } from './player'
import { Stone } from './stone'

export const otherPlayer = (player: Player): Player => (player === 'top' ? 'bottom' : 'top')

/**
 * Whether the player may take this stone now. Their own side must be complete, and:
 *
 * - against a complete side, be worth more, or the same and have been completed first;
 * - against an incomplete one, be out of reach of every card that could still complete it.
 *
 * Only what is face up counts, on the table or discarded. A card in the claimer's own hand
 * is treated as still available, since accepting the claim would reveal that they hold it.
 * Special cards nobody has played are not held against the claim: no stone could ever be
 * proven otherwise.
 */
export function canClaimStone(stones: Stone[], stoneIndex: number, player: Player, discard: AnyCard[] = []): boolean {
  const stone = stones[stoneIndex]
  if (!stone || stone.winner || !isSideComplete(stone, player)) return false

  const mine = stone[player]
  const opponent = stone[otherPlayer(player)]
  if (isSideComplete(stone, otherPlayer(player))) {
    if (mine.points !== opponent.points) return mine.points > opponent.points
    return stone.firstToComplete === player
  }

  const seen = new Set(
    [...stones.flatMap(({ top, bottom }) => [...top.cards, ...bottom.cards]), ...discard].map((card) => card.id),
  )
  const best = bestHand({
    cards: opponent.cards,
    missing: sideSize(stone) - opponent.cards.length,
    pool: deck.filter((card) => !seen.has(card.id)),
    isSumOnly: stone.spells.includes('nullify'),
  })
  // An equal score is no way out for the opponent: ties go to the side completed first.
  return !best || best.points <= mine.points
}

/** Indexes of every stone the player may claim right now. */
export function findClaimableStones(stones: Stone[], player: Player, discard: AnyCard[] = []): number[] {
  return stones.flatMap((_, index) => (canClaimStone(stones, index, player, discard) ? [index] : []))
}
