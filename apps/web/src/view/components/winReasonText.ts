import type { Player } from '@shared/player'
import type { Stone } from '@shared/stone'
import { ADJACENT_STONES_TO_WIN, findWinReason, stonesToWin } from '@shared/winCondition'

export function winReasonText(stones: Stone[], winner: Player): string {
  return findWinReason(stones, winner) === 'adjacent'
    ? `${ADJACENT_STONES_TO_WIN} pedras vizinhas`
    : `${stonesToWin(stones.length)} pedras conquistadas`
}
