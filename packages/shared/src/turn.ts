import { findClaimableStones, otherPlayer } from './claimStone'
import type { AnyCard } from './card'
import { isSideComplete } from './createStones'
import { Player } from './player'
import { isNormal } from './specialCards'
import { Stone } from './stone'

/** Whether the player's side of the stone still takes cards. Claimed stones are closed. */
export function isOpenFor(stone: Stone, player: Player): boolean {
  return !stone.winner && !isSideComplete(stone, player)
}

/** Whether the player has anywhere left to play a card. */
export function canPlaceCard(stones: Stone[], player: Player): boolean {
  return stones.some((stone) => isOpenFor(stone, player))
}

/**
 * Whether the player holds a normal card and has where to play it. Those who do not may pass
 * in the special mode.
 */
export function canPlaceFromHand(stones: Stone[], hand: AnyCard[], player: Player): boolean {
  return hand.some(isNormal) && canPlaceCard(stones, player)
}

/**
 * Whether a turn of the classic mode is of any use to the player. Claims close stones, so someone may run out
 * of places to play; they still get the turn if they can claim, which may win the match.
 */
export function canAct(stones: Stone[], player: Player): boolean {
  return canPlaceCard(stones, player) || findClaimableStones(stones, player).length > 0
}

/**
 * Whose turn it is after `player` places a card: the opponent, unless they must pass.
 * While the match is undecided one of the two can always act, because a stone that is
 * full on both sides has already been resolved.
 */
export function turnAfterPlacing(stones: Stone[], player: Player): Player {
  const opponent = otherPlayer(player)
  return canAct(stones, opponent) ? opponent : player
}

/** Whose turn it is after a claim. It costs nothing, so the claimer goes on if they can. */
export function turnAfterClaiming(stones: Stone[], player: Player): Player {
  return canAct(stones, player) ? player : otherPlayer(player)
}
