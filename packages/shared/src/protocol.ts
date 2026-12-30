import { Card } from './card'
import { STONE_COUNT } from './createStones'
import { Player } from './player'
import { Stone } from './stone'

export type Seat = Player // 'top' | 'bottom'
export type GamePhase = 'waiting' | 'playing' | 'finished'

/**
 * The per-player, filtered projection of the authoritative game state.
 * The server MUST NOT include the opponent's hand cards nor the deck order.
 */
export type PlayerView = {
  phase: GamePhase
  mySeat: Seat
  turn: Seat
  myHand: Card[]
  opponentHandCount: number
  deckCount: number
  stones: Stone[]
  winner: '' | Seat
  opponentConnected: boolean
}

export type ClientMessage =
  | { type: 'join'; playerId: string }
  | { type: 'placeCard'; stoneIndex: number; cardId: string }
  | { type: 'claimStone'; stoneIndex: number }
  | { type: 'rematch' }

/** Why the server refused a message. Codes, not text: the client owns the wording. */
export type GameErrorCode =
  | 'room-full'
  | 'not-in-room'
  | 'not-in-progress'
  | 'not-finished'
  | 'not-your-turn'
  | 'invalid-stone'
  | 'stone-full'
  | 'stone-claimed'
  | 'cannot-claim'
  | 'card-not-in-hand'
  | 'opponent-away'

export type ServerMessage =
  | { type: 'state'; view: PlayerView }
  | { type: 'error'; code: GameErrorCode }

const MAX_PLAYER_ID_LENGTH = 64

const isStoneIndex = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < STONE_COUNT

/** Validates a raw client frame. Anything malformed yields null and must be ignored. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) return null

  const { type, playerId, stoneIndex, cardId } = data as Record<string, unknown>
  switch (type) {
    case 'join':
      if (typeof playerId !== 'string' || !playerId || playerId.length > MAX_PLAYER_ID_LENGTH) return null
      return { type, playerId }
    case 'placeCard':
      if (!isStoneIndex(stoneIndex) || typeof cardId !== 'string') return null
      return { type, stoneIndex, cardId }
    case 'claimStone':
      if (!isStoneIndex(stoneIndex)) return null
      return { type, stoneIndex }
    case 'rematch':
      return { type }
    default:
      return null
  }
}
