import type { AnyCard } from './card'
import { isStoneCount, LONG_STONE_COUNT, type StoneCount } from './createStones'
import { isGameMode, type GameMode } from './mode'
import { Player } from './player'
import type { SpecialKind, SpecialMove } from './specialCards'
import { Stone } from './stone'

export type Seat = Player // 'top' | 'bottom'
export type GamePhase = 'waiting' | 'playing' | 'finished'

export type DeckKind = 'normal' | 'special'

/**
 * Where a turn of the special mode stands. Claims and plays happen in `play`; `draw` waits
 * for the choice of a deck, or for the play to be taken back; Hermes has its own draws, then the cards it gives back.
 */
export type TurnStep = 'play' | 'draw' | 'hermesDraw' | 'hermesReturn'

/** The part of a match that only the special mode has. Everything here is public. */
export type SpecialView = {
  step: TurnStep
  /** What Hermes still asks of the player whose turn it is. */
  pending: { draws: number; returns: number }
  deckCount: number
  /** How many of the opponent's cards are special. Their backs tell them apart. */
  opponentSpecialCount: number
  discard: AnyCard[]
  specialsPlayed: Record<Seat, number>
  /**
   * Who has a sapphire on the table now. Sent because under Nyx a player cannot find theirs. The
   * name is from when one was the limit for a whole match: pages already open still read it.
   */
  sapphirePlayed: Record<Seat, boolean>
  /** Who passed the turn just before this one. */
  passedBy: Seat | null
  /** Latest special card, until the other player acts. */
  lastSpecial: { seat: Seat; kind: SpecialKind } | null
  /**
   * Who plays this turn with their cards face down, because of Nyx, and cannot claim. Their own
   * view has blank cards in place of those (see faceDown.ts); the other player sees them all.
   */
  veiled: Seat | null
  /** Whether the card just played can still go back to the hand. */
  canUndo: boolean
}

/** The time of the turn, in matches against the clock. Public. */
export type ClockView = {
  /** Seconds a turn has. */
  limit: number
  /** Milliseconds left as this was sent. Not a time of day: the clocks of the players may be off. */
  remaining: number
  /** Turns in a row each player let run out. */
  missed: Record<Seat, number>
  /** Who ran out of time last, until someone finishes a turn by themselves. */
  timedOut: Seat | null
  /** Who lost the match for running out of time too often. */
  forfeitedBy: Seat | null
}

/**
 * The per-player, filtered projection of the authoritative game state.
 * The server MUST NOT include the opponent's hand cards nor the deck order.
 */
export type PlayerView = {
  phase: GamePhase
  mode: GameMode
  mySeat: Seat
  turn: Seat
  myHand: AnyCard[]
  opponentHandCount: number
  deckCount: number
  stones: Stone[]
  winner: '' | Seat
  opponentConnected: boolean
  /** Null in the classic mode. */
  special: SpecialView | null
  /** Null without a time limit. */
  clock: ClockView | null
}

export type ClientMessage =
  // The settings of the match are heeded only from whoever opens the room.
  | { type: 'join'; playerId: string; mode?: GameMode; stoneCount?: StoneCount; isTimed?: boolean }
  | { type: 'placeCard'; stoneIndex: number; cardId: string }
  | { type: 'claimStone'; stoneIndex: number }
  | { type: 'playSpecial'; cardId: string; move: SpecialMove }
  | { type: 'drawCard'; deck: DeckKind }
  | { type: 'undoPlay' }
  | { type: 'returnCards'; cardIds: string[] }
  | { type: 'pass' }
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
  | 'wrong-step'
  | 'special-limit'
  | 'sapphire-used'
  | 'invalid-target'
  | 'deck-empty'
  | 'invalid-return'
  | 'cannot-pass'

export type ServerMessage =
  | { type: 'state'; view: PlayerView }
  | { type: 'error'; code: GameErrorCode }

const MAX_PLAYER_ID_LENGTH = 64
/** More than any effect ever asks for; the engine checks the exact number. */
const MAX_RETURNED_CARDS = 3

/** Of any match. Whether this one has the stone is for the engine to say. */
const isStoneIndex = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < LONG_STONE_COUNT

const isOptional = <T>(value: unknown, check: (value: unknown) => value is T): value is T | undefined =>
  value === undefined || check(value)

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

const isString = (value: unknown): value is string => typeof value === 'string'

/** Copies only the known fields, so nothing else a client sends gets any further. */
function parseMove(value: unknown): SpecialMove | null {
  if (typeof value !== 'object' || value === null) return null
  const { stoneIndex, cardId, toStoneIndex } = value as Record<string, unknown>
  if (!isOptional(stoneIndex, isStoneIndex) || !isOptional(toStoneIndex, isStoneIndex)) return null
  if (!isOptional(cardId, isString)) return null
  return { stoneIndex, cardId, toStoneIndex }
}

/** Validates a raw client frame. Anything malformed yields null and must be ignored. */
export function parseClientMessage(raw: string): ClientMessage | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) return null

  const { type, playerId, stoneIndex, cardId, mode, stoneCount, isTimed, move, deck, cardIds } = data as Record<string, unknown>
  switch (type) {
    case 'join':
      if (typeof playerId !== 'string' || !playerId || playerId.length > MAX_PLAYER_ID_LENGTH) return null
      if (!isOptional(mode, isGameMode) || !isOptional(stoneCount, isStoneCount)) return null
      if (!isOptional(isTimed, isBoolean)) return null
      return { type, playerId, mode, stoneCount, isTimed }
    case 'placeCard':
      if (!isStoneIndex(stoneIndex) || typeof cardId !== 'string') return null
      return { type, stoneIndex, cardId }
    case 'claimStone':
      if (!isStoneIndex(stoneIndex)) return null
      return { type, stoneIndex }
    case 'playSpecial': {
      const parsed = parseMove(move)
      return parsed && isString(cardId) ? { type, cardId, move: parsed } : null
    }
    case 'drawCard':
      return deck === 'normal' || deck === 'special' ? { type, deck } : null
    case 'returnCards':
      if (!Array.isArray(cardIds) || cardIds.length > MAX_RETURNED_CARDS || !cardIds.every(isString)) return null
      return { type, cardIds }
    case 'undoPlay':
    case 'pass':
    case 'rematch':
      return { type }
    default:
      return null
  }
}
