import { HAND_SIZE } from './deck'

/** Classic: the original rules. Special: seven cards in hand and a deck of special cards. */
export type GameMode = 'classic' | 'special'

/** Hand size of the special mode, one card above the classic one. */
export const SPECIAL_HAND_SIZE = HAND_SIZE + 1

export const handSizeOf = (mode: GameMode) => (mode === 'special' ? SPECIAL_HAND_SIZE : HAND_SIZE)

export const isGameMode = (value: unknown): value is GameMode => value === 'classic' || value === 'special'
