import { Card } from './card'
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
  | { type: 'rematch' }

export type ServerMessage =
  | { type: 'state'; view: PlayerView }
  | { type: 'error'; message: string }
