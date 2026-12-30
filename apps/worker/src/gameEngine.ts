import { Card } from '@shared/card'
import { Stone } from '@shared/stone'
import { GameErrorCode, GamePhase, PlayerView, Seat } from '@shared/protocol'
import { deck as fullDeck, HAND_SIZE, shuffle as defaultShuffle } from '@shared/deck'
import { canClaimStone, otherPlayer as other } from '@shared/claimStone'
import { CARDS_PER_STONE_SIDE, createStones } from '@shared/createStones'
import { reducer } from '@shared/stoneReducer'
import { turnAfterClaiming, turnAfterPlacing } from '@shared/turn'
import { findWinner } from '@shared/winCondition'

type Hands = { top: Card[]; bottom: Card[] }
type Shuffle = (cards: Card[]) => Card[]

const SEATS: Seat[] = ['top', 'bottom']
const byCardValue = (a: Card, b: Card) => a.cardValue - b.cardValue

export type ActionResult = { ok: true } | { ok: false; error: GameErrorCode }

export type EngineSnapshot = {
  phase: GamePhase
  turn: Seat
  seats: { top: string | null; bottom: string | null }
  hands: { top: Card[]; bottom: Card[] }
  deck: Card[]
  stones: Stone[]
}

/**
 * Authoritative game state for a single room/match. Pure (no I/O), so it can be
 * unit-tested and driven by the Durable Object. The opponent's hand and the deck
 * order live here and are NEVER exposed through {@link viewFor}.
 */
export class GameEngine {
  phase: GamePhase = 'waiting'
  turn: Seat = 'top'
  private seats: { top: string | null; bottom: string | null } = { top: null, bottom: null }
  private connected: { top: boolean; bottom: boolean } = { top: false, bottom: false }
  private hands: Hands = { top: [], bottom: [] }
  private deck: Card[] = []
  private stones: Stone[] = createStones()

  constructor(private readonly shuffle: Shuffle = defaultShuffle) {}

  seatOf(playerId: string): Seat | null {
    if (this.seats.top === playerId) return 'top'
    if (this.seats.bottom === playerId) return 'bottom'
    return null
  }

  occupiedSeats(): Seat[] {
    return SEATS.filter((seat) => this.seats[seat] !== null)
  }

  /** Assign a seat by arrival order, or reclaim an existing seat (reconnection). Null if the room is full. */
  join(playerId: string): Seat | null {
    const existing = this.seatOf(playerId)
    if (existing) {
      this.connected[existing] = true
      return existing
    }

    const free = SEATS.find((seat) => this.seats[seat] === null)
    if (!free) return null

    this.seats[free] = playerId
    this.connected[free] = true

    if (this.seats.top && this.seats.bottom && this.phase === 'waiting') {
      this.deal()
    }
    return free
  }

  setConnected(seat: Seat, value: boolean) {
    this.connected[seat] = value
  }

  isConnected(seat: Seat): boolean {
    return this.connected[seat]
  }

  private deal() {
    const shuffled = this.shuffle(fullDeck)
    this.hands = {
      top: shuffled.slice(0, HAND_SIZE).sort(byCardValue),
      bottom: shuffled.slice(HAND_SIZE, HAND_SIZE * 2).sort(byCardValue),
    }
    this.deck = shuffled.slice(HAND_SIZE * 2)
    this.stones = createStones()
    this.turn = 'top'
    this.phase = 'playing'
  }

  winner(): '' | Seat {
    return findWinner(this.stones)
  }

  placeCard(playerId: string, stoneIndex: number, cardId: string): ActionResult {
    if (this.phase !== 'playing') return { ok: false, error: 'not-in-progress' }

    const seat = this.seatOf(playerId)
    if (!seat) return { ok: false, error: 'not-in-room' }
    if (seat !== this.turn) return { ok: false, error: 'not-your-turn' }

    const stone = this.stones[stoneIndex]
    if (!stone) return { ok: false, error: 'invalid-stone' }
    if (stone.winner && stone[seat].cards.length < CARDS_PER_STONE_SIDE) return { ok: false, error: 'stone-claimed' }
    if (stone[seat].cards.length >= CARDS_PER_STONE_SIDE) return { ok: false, error: 'stone-full' }

    const card = this.hands[seat].find((c) => c.id === cardId)
    if (!card) return { ok: false, error: 'card-not-in-hand' }

    this.stones = reducer(this.stones, { type: 'ADD_CARD', payload: { stoneIndex, card, player: seat } })
    this.hands[seat] = this.hands[seat].filter((c) => c.id !== cardId)

    if (this.deck.length > 0) {
      const [next, ...rest] = this.deck
      this.deck = rest
      this.hands[seat] = [...this.hands[seat], next].sort(byCardValue)
    }

    this.turn = turnAfterPlacing(this.stones, seat)
    if (this.winner()) this.phase = 'finished'
    return { ok: true }
  }

  /** Take a stone the opponent can no longer win. Part of the turn, before placing a card. */
  claimStone(playerId: string, stoneIndex: number): ActionResult {
    const seat = this.seatOf(playerId)
    if (!seat) return { ok: false, error: 'not-in-room' }

    const stone = this.stones[stoneIndex]
    if (!stone) return { ok: false, error: 'invalid-stone' }
    // A double tap on a claim that already went through, which may have ended the turn or
    // the match. The player got what they asked for, so it is not an error.
    if (stone.winner === seat) return { ok: true }

    if (this.phase !== 'playing') return { ok: false, error: 'not-in-progress' }
    if (seat !== this.turn) return { ok: false, error: 'not-your-turn' }
    if (!canClaimStone(this.stones, stoneIndex, seat)) return { ok: false, error: 'cannot-claim' }

    this.stones = reducer(this.stones, { type: 'CLAIM_STONE', payload: { stoneIndex, player: seat } })
    this.turn = turnAfterClaiming(this.stones, seat)
    if (this.winner()) this.phase = 'finished'
    return { ok: true }
  }

  /** Start a fresh match with the same players. Only a seated player may, and only once the match is over. */
  rematch(playerId: string): ActionResult {
    const seat = this.seatOf(playerId)
    if (!seat) return { ok: false, error: 'not-in-room' }
    if (this.phase !== 'finished') return { ok: false, error: 'not-finished' }
    if (!this.connected[other(seat)]) return { ok: false, error: 'opponent-away' }

    this.deal()
    return { ok: true }
  }

  /** Serializable snapshot for Durable Object storage (excludes live connection flags). */
  snapshot(): EngineSnapshot {
    return {
      phase: this.phase,
      turn: this.turn,
      seats: { ...this.seats },
      hands: { top: [...this.hands.top], bottom: [...this.hands.bottom] },
      deck: [...this.deck],
      stones: this.stones,
    }
  }

  /** Restore from a snapshot. Connection flags reset to false; (re)joins mark them live again. */
  restore(snapshot: EngineSnapshot) {
    this.phase = snapshot.phase
    this.turn = snapshot.turn
    this.seats = { ...snapshot.seats }
    this.hands = { top: [...snapshot.hands.top], bottom: [...snapshot.hands.bottom] }
    this.deck = [...snapshot.deck]
    this.stones = snapshot.stones
    this.connected = { top: false, bottom: false }
  }

  /** Per-player, filtered projection. Opponent hand is a count; deck is a count. */
  viewFor(seat: Seat): PlayerView {
    return {
      phase: this.phase,
      mySeat: seat,
      turn: this.turn,
      myHand: this.hands[seat],
      opponentHandCount: this.hands[other(seat)].length,
      deckCount: this.deck.length,
      stones: this.stones,
      winner: this.winner(),
      opponentConnected: this.connected[other(seat)],
    }
  }
}
