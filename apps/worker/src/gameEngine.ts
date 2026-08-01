import { Card } from '@shared/card'
import { Stone } from '@shared/stone'
import { GamePhase, PlayerView, Seat } from '@shared/protocol'
import { deck as fullDeck } from '@shared/deck'
import { createStones } from '@shared/createStones'
import { reducer } from '@shared/stoneReducer'

type Hands = { top: Card[]; bottom: Card[] }
type Shuffle = (cards: Card[]) => Card[]

const SEATS: Seat[] = ['top', 'bottom']
const other = (seat: Seat): Seat => (seat === 'top' ? 'bottom' : 'top')
const byCardValue = (a: Card, b: Card) => a.cardValue - b.cardValue

function defaultShuffle(cards: Card[]): Card[] {
  const arr = cards.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export type PlaceResult = { ok: true } | { ok: false; error: string }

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
      top: shuffled.slice(0, 6).sort(byCardValue),
      bottom: shuffled.slice(6, 12).sort(byCardValue),
    }
    this.deck = shuffled.slice(12)
    this.stones = createStones()
    this.turn = 'top'
    this.phase = 'playing'
  }

  winner(): '' | Seat {
    let top = 0
    let bottom = 0
    for (const stone of this.stones) {
      if (stone.winner === 'top') top++
      else if (stone.winner === 'bottom') bottom++
    }
    if (top >= 3) return 'top'
    if (bottom >= 3) return 'bottom'
    return ''
  }

  placeCard(playerId: string, stoneIndex: number, cardId: string): PlaceResult {
    if (this.phase !== 'playing') return { ok: false, error: 'game not in progress' }

    const seat = this.seatOf(playerId)
    if (!seat) return { ok: false, error: 'not a player in this room' }
    if (seat !== this.turn) return { ok: false, error: 'not your turn' }

    const stone = this.stones[stoneIndex]
    if (!stone) return { ok: false, error: 'invalid stone' }
    if (stone[seat].cards.length >= 3) return { ok: false, error: 'stone side is full' }

    const card = this.hands[seat].find((c) => c.id === cardId)
    if (!card) return { ok: false, error: 'card not in your hand' }

    this.stones = reducer(this.stones, { type: 'ADD_CARD', payload: { stoneIndex, card, player: seat } })
    this.hands[seat] = this.hands[seat].filter((c) => c.id !== cardId)

    if (this.deck.length > 0) {
      const [next, ...rest] = this.deck
      this.deck = rest
      this.hands[seat] = [...this.hands[seat], next].sort(byCardValue)
    }

    this.turn = other(seat)
    if (this.winner()) this.phase = 'finished'
    return { ok: true }
  }

  /** Start a fresh match with the same players. */
  rematch() {
    if (this.seats.top && this.seats.bottom) {
      this.deal()
    }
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
