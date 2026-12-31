import { STONE_COUNT } from './createStones'
import { Player } from './player'
import { Stone } from './stone'

/**
 * Stones a player must claim anywhere on a board of this many to win outright: most of them.
 * With an odd number of stones someone always gets there, so there are no draws.
 */
export function stonesToWin(stoneCount: number): number {
  return Math.floor(stoneCount / 2) + 1
}

export const STONES_TO_WIN = stonesToWin(STONE_COUNT)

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
    if (claimedCount(stones, player) >= stonesToWin(stones.length)) return player
    if (hasAdjacentRun(stones, player)) return player
  }
  return ''
}

/** Which of the two conditions the winner met; a run is named first, as the rarer feat. */
export function findWinReason(stones: Stone[], winner: Player): 'adjacent' | 'total' {
  return hasAdjacentRun(stones, winner) ? 'adjacent' : 'total'
}

/**
 * Indexes of the open stones that would each win the match for this player if claimed
 * next. Empty when no single stone is enough, or when the match is already decided.
 */
export function findMatchPoints(stones: Stone[], player: Player): number[] {
  if (findWinner(stones)) return []
  return stones.flatMap((stone, index) => {
    if (stone.winner) return []
    const claimed = stones.map((other) => (other === stone ? { ...stone, winner: player } : other))
    return findWinner(claimed) === player ? [index] : []
  })
}
