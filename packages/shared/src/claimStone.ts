import { Card } from './card'
import { checkScore } from './checkScore'
import { CARDS_PER_STONE_SIDE } from './createStones'
import { deck } from './deck'
import { Player } from './player'
import { Stone } from './stone'

export const otherPlayer = (player: Player): Player => (player === 'top' ? 'bottom' : 'top')

const pointsOf = (cards: Card[]) => cards.reduce((sum, card) => sum + card.cardValue, checkScore(cards))

/** Whether some way of completing `cards` from `pool` scores more than `points`. */
function canBeat(points: number, cards: Card[], pool: Card[]): boolean {
  if (cards.length === CARDS_PER_STONE_SIDE) return pointsOf(cards) > points
  return pool.some((card, index) => canBeat(points, [...cards, card], pool.slice(index + 1)))
}

/**
 * Whether the player may take this stone before the opponent completes it: their own side
 * is complete and the cards on the table prove the opponent can no longer win it.
 *
 * Only the table counts. A card in the claimer's own hand is treated as still available,
 * since accepting the claim would reveal that they hold it. An equal score is no way out
 * for the opponent either: ties go to the side completed first.
 */
export function canClaimStone(stones: Stone[], stoneIndex: number, player: Player): boolean {
  const stone = stones[stoneIndex]
  if (!stone || stone.winner) return false

  const opponent = stone[otherPlayer(player)]
  if (stone[player].cards.length < CARDS_PER_STONE_SIDE) return false
  if (opponent.cards.length >= CARDS_PER_STONE_SIDE) return false

  const onTable = new Set(stones.flatMap(({ top, bottom }) => [...top.cards, ...bottom.cards]).map((card) => card.id))
  const unseen = deck.filter((card) => !onTable.has(card.id))
  return !canBeat(stone[player].points, opponent.cards, unseen)
}

/** Indexes of every stone the player may claim right now. */
export function findClaimableStones(stones: Stone[], player: Player): number[] {
  return stones.flatMap((_, index) => (canClaimStone(stones, index, player) ? [index] : []))
}
