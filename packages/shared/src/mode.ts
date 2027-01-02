import { HAND_SIZE } from './deck'

/** Classic: the original rules. Special: seven cards in hand and a deck of special cards. */
export type GameMode = 'classic' | 'special'

/** Hand size of the special mode, one card above the classic one. */
export const SPECIAL_HAND_SIZE = HAND_SIZE + 1

export const handSizeOf = (mode: GameMode) => (mode === 'special' ? SPECIAL_HAND_SIZE : HAND_SIZE)

/** Seconds for a whole turn, in matches against the clock. The special mode has more to read and choose. */
export const TURN_SECONDS: Record<GameMode, number> = { classic: 60, special: 90 }

/** Turns in a row that may run out. The last one loses the match, so nobody waits for who left. */
export const MAX_MISSED_TURNS = 3

export const isGameMode = (value: unknown): value is GameMode => value === 'classic' || value === 'special'
