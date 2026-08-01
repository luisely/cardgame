import { Player } from './player'
import { Stone } from './stone'

/** Stones a player must claim anywhere on the board to win outright. */
export const STONES_TO_WIN = 4

/** Consecutive claimed stones that win immediately, regardless of the total. */
export const ADJACENT_STONES_TO_WIN = 3

const PLAYERS: Player[] = ['top', 'bottom']

function claimedCount(stones: Stone[], player: Player): number {
  return stones.reduce((total, stone) => (stone.winner === player ? total + 1 : total), 0)
}

/**
 * Whether the player holds {@link ADJACENT_STONES_TO_WIN} neighbouring stones.
 * Stones are adjacent by array order, which is also the order they are rendered
 * and numbered (1..n). Any stone not owned by the player resets the run.
 */
function hasAdjacentRun(stones: Stone[], player: Player): boolean {
  let run = 0
  for (const stone of stones) {
    run = stone.winner === player ? run + 1 : 0
    if (run >= ADJACENT_STONES_TO_WIN) return true
  }
  return false
}

/**
 * The match winner, or '' while the match is undecided.
 *
 * Evaluated after every card placement, and a single placement can only ever
 * resolve a stone in favour of one player, so both players can never satisfy a
 * winning condition on the same evaluation.
 */
export function findWinner(stones: Stone[]): Player | '' {
  for (const player of PLAYERS) {
    if (claimedCount(stones, player) >= STONES_TO_WIN) return player
    if (hasAdjacentRun(stones, player)) return player
  }
  return ''
}
