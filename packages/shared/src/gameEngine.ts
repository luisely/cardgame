import type { AnyCard, Card } from './card'
import { Stone } from './stone'
import { ClockView, DeckKind, GameErrorCode, GamePhase, PlayerView, Seat, TurnStep } from './protocol'
import { deck as fullDeck, shuffle as defaultShuffle } from './deck'
import { handSizeOf, MAX_MISSED_TURNS, TURN_SECONDS, type GameMode } from './mode'
import { canClaimStone, findClaimableStones, otherPlayer as other } from './claimStone'
import { createStones, isSideComplete, type StoneCount } from './createStones'
import { hideCards, revealId } from './faceDown'
import {
  findSapphires,
  isDiamond,
  isNormal,
  isSameMove,
  isSpecial,
  isSpellKind,
  isWithinSpecialLimit,
  listSpecialMoves,
  SPECIAL_DECK,
  type SpecialCard,
  type SpecialContext,
  type SpecialKind,
  type SpecialMove,
} from './specialCards'
import { reducer } from './stoneReducer'
import { canPlaceFromHand, isOpenFor, turnAfterClaiming, turnAfterPlacing } from './turn'
import { findWinner } from './winCondition'

type Hands = { top: AnyCard[]; bottom: AnyCard[] }
type Shuffle = <T>(cards: readonly T[]) => T[]

const SEATS: Seat[] = ['top', 'bottom']

/** Cards Hermes draws. All but one of them are then paid back from the hand. */
export const HERMES_DRAWS = 3

/** Normal cards by value, then the special ones in the order of their deck. */
const handOrder = (card: AnyCard) =>
  isNormal(card) ? card.cardValue : 100 + SPECIAL_DECK.findIndex(({ id }) => id === card.id)
const byHandOrder = (a: AnyCard, b: AnyCard) => handOrder(a) - handOrder(b)

export type ActionResult = { ok: true } | { ok: false; error: GameErrorCode }

const OK: ActionResult = { ok: true }
const fail = (error: GameErrorCode): ActionResult => ({ ok: false, error })

/** Everything a match with special cards keeps on top of a classic one. */
type SpecialState = {
  step: TurnStep
  pending: { draws: number; returns: number }
  deck: SpecialCard[]
  discard: AnyCard[]
  specialsPlayed: Record<Seat, number>
  passedBy: Seat | null
  lastSpecial: { seat: Seat; kind: SpecialKind } | null
  /**
   * Nyx: cards this player cannot see on their next turn. It is set as she is played, and only
   * in force once the turn is theirs.
   */
  veil?: { seat: Seat; cards: string[] } | null
  /** The match before the card just played, while it can still be taken back. */
  undo?: UndoState | null
}

/** Everything a play may change before a card is drawn. */
type UndoState = { hand: AnyCard[]; stones: Stone[] } & Pick<
  SpecialState,
  'discard' | 'specialsPlayed' | 'passedBy' | 'lastSpecial' | 'veil'
>

/** Kept only in matches against the clock. */
type ClockState = {
  /** When the turn runs out. Null while nobody is playing or both players are away. */
  deadline: number | null
  missed: Record<Seat, number>
  timedOut: Seat | null
  forfeitedBy: Seat | null
}

/** Added to what players are shown, for a play sent at the last moment to still arrive. */
const LATENCY_GRACE_MS = 1000

const newClock = (): ClockState => ({
  deadline: null,
  missed: { top: 0, bottom: 0 },
  timedOut: null,
  forfeitedBy: null,
})

export type EngineSnapshot = {
  phase: GamePhase
  turn: Seat
  seats: { top: string | null; bottom: string | null }
  hands: Hands
  deck: Card[]
  stones: Stone[]
  /** Missing from matches saved before the special mode existed: those are classic. */
  mode?: GameMode
  special?: SpecialState | null
  /** Missing from matches saved before there was a time limit. */
  clock?: ClockState | null
}

/**
 * Authoritative game state for a single match. Pure (no I/O), so it can be unit-tested,
 * driven by the Durable Object and run in the browser by the local mode. The opponent's
 * hand and the order of the decks live here and are NEVER exposed through {@link viewFor}.
 */
export class GameEngine {
  phase: GamePhase = 'waiting'
  turn: Seat = 'top'
  mode: GameMode = 'classic'
  private seats: { top: string | null; bottom: string | null } = { top: null, bottom: null }
  private connected: { top: boolean; bottom: boolean } = { top: false, bottom: false }
  private hands: Hands = { top: [], bottom: [] }
  private deck: Card[] = []
  private stones: Stone[] = createStones()
  /** Null in the classic mode, and until the cards are dealt. */
  private special: SpecialState | null = null

  /** Null without a time limit. */
  private clock: ClockState | null = null

  /** The time of day comes from outside, as the engine has no timer: see {@link timeOut}. */
  constructor(
    private readonly shuffle: Shuffle = defaultShuffle,
    private readonly now: () => number = Date.now,
  ) {}

  seatOf(playerId: string): Seat | null {
    if (this.seats.top === playerId) return 'top'
    if (this.seats.bottom === playerId) return 'bottom'
    return null
  }

  occupiedSeats(): Seat[] {
    return SEATS.filter((seat) => this.seats[seat] !== null)
  }

  /**
   * Assign a seat by arrival order, or reclaim an existing seat (reconnection). Null if the
   * room is full. The settings of the match are settled by whoever arrives first and
   * never change after.
   */
  join(playerId: string, mode: GameMode = 'classic', stoneCount?: StoneCount, isTimed = false): Seat | null {
    const existing = this.seatOf(playerId)
    if (existing) {
      this.connected[existing] = true
      // It stopped when both were away.
      if (this.clock && this.clock.deadline === null) this.startClock()
      return existing
    }

    const free = SEATS.find((seat) => this.seats[seat] === null)
    if (!free) return null

    if (this.occupiedSeats().length === 0) {
      this.mode = mode
      this.stones = createStones(stoneCount)
      this.clock = isTimed ? newClock() : null
    }
    this.seats[free] = playerId
    this.connected[free] = true

    if (this.seats.top && this.seats.bottom && this.phase === 'waiting') {
      this.deal()
    }
    return free
  }

  setConnected(seat: Seat, value: boolean) {
    this.connected[seat] = value
    // With nobody there to play, the match waits for them.
    if (this.clock && !this.connected.top && !this.connected.bottom) this.clock.deadline = null
  }

  isConnected(seat: Seat): boolean {
    return this.connected[seat]
  }

  private deal() {
    const handSize = handSizeOf(this.mode)
    const shuffled = this.shuffle(fullDeck)
    this.hands = {
      top: shuffled.slice(0, handSize).sort(byHandOrder),
      bottom: shuffled.slice(handSize, handSize * 2).sort(byHandOrder),
    }
    this.deck = shuffled.slice(handSize * 2)
    this.special =
      this.mode === 'special'
        ? {
            step: 'play',
            pending: { draws: 0, returns: 0 },
            deck: this.shuffle(SPECIAL_DECK),
            discard: [],
            specialsPlayed: { top: 0, bottom: 0 },
            passedBy: null,
            lastSpecial: null,
            veil: null,
          }
        : null
    // As many as there were: a rematch keeps the length of the match.
    this.stones = createStones(this.stones.length)
    this.turn = 'top'
    this.phase = 'playing'
    if (this.clock) this.clock = newClock()
    this.startClock()
  }

  winner(): '' | Seat {
    if (this.clock?.forfeitedBy) return other(this.clock.forfeitedBy)
    return findWinner(this.stones)
  }

  /** When {@link timeOut} is due, as a time of day, or null if no clock is running. */
  deadline(): number | null {
    return this.phase === 'playing' ? (this.clock?.deadline ?? null) : null
  }

  /**
   * To be called at the {@link deadline}. The game finishes the turn for the player, or ends the
   * match if they let too many go by. Skipping the turn instead would be a favour: not having to
   * play is often an advantage. False when it was not due yet.
   */
  timeOut(): boolean {
    const deadline = this.deadline()
    const { clock, turn: seat } = this
    if (!clock || deadline === null || this.now() < deadline) return false

    const missed = clock.missed[seat] + 1
    if (missed >= MAX_MISSED_TURNS) {
      clock.forfeitedBy = seat
      this.phase = 'finished'
    } else {
      this.finishTurnFor(seat)
    }
    // After the turn, which counted as one the player finished.
    clock.missed = { ...clock.missed, [seat]: missed }
    clock.timedOut = seat
    return true
  }

  /**
   * A dull turn that does little harm to the plans of whoever was away: their weakest normal card,
   * where they have the fewest. Anything smarter would make running out of time worth it.
   */
  private finishTurnFor(seat: Seat) {
    const playerId = this.seats[seat]!
    if ((this.special?.step ?? 'play') === 'play') {
      const card = this.hands[seat].find(isNormal)
      const open = this.stones.flatMap((stone, index) => (isOpenFor(stone, seat) ? [index] : []))
      if (card && open.length > 0) {
        const cardsOn = (index: number) => this.stones[index][seat].cards.length
        const fewest = Math.min(...open.map(cardsOn))
        this.placeCard(playerId, this.shuffle(open.filter((index) => cardsOn(index) === fewest))[0], card.id)
      } else if (this.special) {
        this.pass(playerId)
      } else {
        // Nowhere to play: the turn was only theirs because of the stones they can claim.
        for (const index of findClaimableStones(this.stones, seat)) this.claimStone(playerId, index)
      }
    }
    // Whatever a play, by them or by the game, still asks for.
    while (this.phase === 'playing' && this.special && this.special.step !== 'play') {
      const { step, pending } = this.special
      if (step === 'hermesReturn') {
        this.returnCards(playerId, this.hands[seat].slice(0, pending.returns).map(({ id }) => id))
      } else {
        this.drawCard(playerId, this.deck.length > 0 ? 'normal' : 'special')
      }
    }
  }

  /** Gives a whole turn to whoever is on it now. */
  private startClock() {
    if (!this.clock || this.phase !== 'playing') return
    this.clock.deadline = this.now() + TURN_SECONDS[this.mode] * 1000 + LATENCY_GRACE_MS
  }

  /** A turn finished by choice: what was missed before it is forgiven. */
  private forgive(seat: Seat) {
    if (!this.clock) return
    this.clock.missed = { ...this.clock.missed, [seat]: 0 }
    this.clock.timedOut = null
  }

  placeCard(playerId: string, stoneIndex: number, cardId: string): ActionResult {
    const refusal = this.refusal(playerId, 'play')
    if (refusal) return fail(refusal)
    const seat = this.turn

    const stone = this.stones[stoneIndex]
    if (!stone) return fail('invalid-stone')
    if (isSideComplete(stone, seat)) return fail('stone-full')
    if (stone.winner) return fail('stone-claimed')

    const card = this.hands[seat].filter(isNormal).find((c) => c.id === cardId)
    if (!card) return fail('card-not-in-hand')

    if (this.special) this.rememberForUndo(seat, this.special)
    this.stones = reducer(this.stones, {
      type: 'ADD_CARD',
      payload: { stoneIndex, card, player: seat, isManual: this.special !== null },
    })
    this.takeFromHand(seat, [cardId])

    if (this.special) {
      if (this.special.lastSpecial?.seat !== seat) this.special.lastSpecial = null
      this.drawAfterPlay()
      return OK
    }

    this.draw(seat, 'normal')
    this.turn = turnAfterPlacing(this.stones, seat)
    if (this.winner()) this.phase = 'finished'
    this.forgive(seat)
    this.startClock()
    return OK
  }

  /** Take a stone the opponent can no longer win. Part of the turn, before playing a card. */
  claimStone(playerId: string, stoneIndex: number): ActionResult {
    const seat = this.seatOf(playerId)
    if (!seat) return fail('not-in-room')

    const stone = this.stones[stoneIndex]
    if (!stone) return fail('invalid-stone')
    // A double tap on a claim that already went through, which may have ended the turn or
    // the match. The player got what they asked for, so it is not an error.
    if (stone.winner === seat) return OK

    const refusal = this.refusal(playerId, 'play')
    if (refusal) return fail(refusal)
    if (this.isVeiled(seat)) return fail('cannot-claim')
    if (!canClaimStone(this.stones, stoneIndex, seat, this.special?.discard)) return fail('cannot-claim')

    this.stones = reducer(this.stones, { type: 'CLAIM_STONE', payload: { stoneIndex, player: seat } })
    if (this.winner()) this.phase = 'finished'

    if (this.special) {
      // The board changed, so an earlier pass no longer counts towards a deadlock.
      this.special.passedBy = null
      this.passWhileIdle()
    } else {
      this.turn = turnAfterClaiming(this.stones, seat)
      // Claiming is only part of a turn, and gives no more time for the rest of it.
      if (this.turn !== seat) this.startClock()
    }
    return OK
  }

  /** Play a special card on one of the targets {@link listSpecialMoves} allows. */
  playSpecial(playerId: string, cardId: string, move: SpecialMove): ActionResult {
    const refusal = this.refusal(playerId, 'play')
    if (refusal) return fail(refusal)
    const special = this.special
    if (!special) return fail('card-not-in-hand')

    const seat = this.turn
    const card = this.hands[seat].filter(isSpecial).find((c) => c.id === cardId)
    if (!card) return fail('card-not-in-hand')

    // Whoever plays in the dark points at a card without knowing which.
    const hidden = this.isVeiled(seat) ? special.veil!.cards : []
    const target = move.cardId === undefined ? move : { ...move, cardId: revealId(move.cardId, hidden) }

    const context = this.contextFor(seat, special)
    if (!isWithinSpecialLimit(context)) return fail('special-limit')
    if (card.special === 'sapphire' && context.hasSapphire[seat]) return fail('sapphire-used')
    if (!listSpecialMoves(card.special, context).some((legal) => isSameMove(legal, target))) return fail('invalid-target')

    this.rememberForUndo(seat, special)
    this.takeFromHand(seat, [cardId])
    special.specialsPlayed = { ...special.specialsPlayed, [seat]: special.specialsPlayed[seat] + 1 }
    special.lastSpecial = { seat, kind: card.special }
    this.applySpecial(seat, card, target, special)
    return OK
  }

  /** The move was checked against the legal ones, so its fields are the ones the card needs. */
  private applySpecial(seat: Seat, card: SpecialCard, move: SpecialMove, special: SpecialState) {
    if (isDiamond(card)) {
      this.stones = reducer(this.stones, {
        type: 'ADD_CARD',
        payload: { stoneIndex: move.stoneIndex!, card, player: seat, isManual: true },
      })
      this.drawAfterPlay()
      return
    }
    if (isSpellKind(card.special)) {
      this.stones = reducer(this.stones, {
        type: 'CAST_SPELL',
        payload: { stoneIndex: move.stoneIndex!, spell: card.special },
      })
      this.drawAfterPlay()
      return
    }

    special.discard = [...special.discard, card]
    if (card.special === 'hermes') {
      const draws = Math.min(HERMES_DRAWS, this.drawable(special))
      special.passedBy = null
      // It draws right away, and a card that was seen cannot be unseen.
      special.undo = null
      special.step = 'hermesDraw'
      special.pending = { draws, returns: draws - 1 }
      this.continueHermes(special)
      return
    }

    if (card.special === 'nyx') {
      const open = this.stones.filter((stone) => !stone.winner)
      special.veil = { seat: other(seat), cards: open.flatMap((stone) => stone[other(seat)].cards.map(({ id }) => id)) }
      this.drawAfterPlay()
      return
    }

    // Odin, Ares and Loki: a card leaves a stone, for another one or for the discard pile.
    const owner = card.special === 'odin' ? seat : other(seat)
    const stoneIndex = move.stoneIndex!
    const moved = this.stones[stoneIndex][owner].cards.find((c) => c.id === move.cardId)!
    this.stones = reducer(this.stones, {
      type: 'REMOVE_CARD',
      payload: { stoneIndex, cardId: moved.id, player: owner },
    })
    if (move.toStoneIndex === undefined) {
      special.discard = [...special.discard, moved]
    } else {
      this.stones = reducer(this.stones, {
        type: 'ADD_CARD',
        payload: { stoneIndex: move.toStoneIndex, card: moved, player: seat, isManual: true },
      })
    }
    this.drawAfterPlay()
  }

  /** Take back the card just played. Only until one is drawn, as nothing hidden was seen yet. */
  undoPlay(playerId: string): ActionResult {
    const refusal = this.refusal(playerId, 'draw')
    if (refusal) return fail(refusal)
    const special = this.special!
    // A match saved in the middle of a draw, before plays could be taken back.
    if (!special.undo) return fail('wrong-step')

    const { hand, stones, ...rest } = special.undo
    this.hands = { ...this.hands, [this.turn]: hand }
    this.stones = stones
    this.special = { ...special, ...rest, step: 'play', undo: null }
    return OK
  }

  private rememberForUndo(seat: Seat, special: SpecialState) {
    const { discard, specialsPlayed, passedBy, lastSpecial, veil } = special
    special.undo = {
      hand: this.hands[seat],
      stones: this.stones,
      discard,
      specialsPlayed,
      passedBy,
      lastSpecial,
      veil,
    }
  }

  /** Draw from the chosen deck, to end the turn or as part of Hermes. */
  drawCard(playerId: string, from: DeckKind): ActionResult {
    const refusal = this.refusal(playerId, 'draw', 'hermesDraw')
    if (refusal) return fail(refusal)
    const special = this.special!
    if (!this.draw(this.turn, from)) return fail('deck-empty')

    if (special.step === 'hermesDraw') {
      special.pending = { ...special.pending, draws: special.pending.draws - 1 }
      this.continueHermes(special)
    } else {
      this.endTurn()
    }
    return OK
  }

  /** Give back the cards Hermes asks for, each to the bottom of its own deck. */
  returnCards(playerId: string, cardIds: string[]): ActionResult {
    const refusal = this.refusal(playerId, 'hermesReturn')
    if (refusal) return fail(refusal)
    const special = this.special!

    const cards = [...new Set(cardIds)].flatMap((id) => this.hands[this.turn].filter((card) => card.id === id))
    if (cards.length !== cardIds.length || cards.length !== special.pending.returns) return fail('invalid-return')

    this.takeFromHand(this.turn, cardIds)
    this.deck = [...this.deck, ...cards.filter(isNormal)]
    special.deck = [...special.deck, ...cards.filter(isSpecial)]
    this.endTurn()
    return OK
  }

  /** Give up the turn. Only for those who cannot play a normal card. */
  pass(playerId: string): ActionResult {
    const refusal = this.refusal(playerId, 'play')
    if (refusal) return fail(refusal)
    const special = this.special
    if (!special || canPlaceFromHand(this.stones, this.hands[this.turn], this.turn)) return fail('cannot-pass')

    if (special.lastSpecial?.seat !== this.turn) special.lastSpecial = null
    this.forgive(this.turn)
    this.passTurn(special)
    this.passWhileIdle()
    return OK
  }

  /** Start a fresh match with the same players. Only a seated player may, and only once the match is over. */
  rematch(playerId: string): ActionResult {
    const seat = this.seatOf(playerId)
    if (!seat) return fail('not-in-room')
    if (this.phase !== 'finished') return fail('not-finished')
    if (!this.connected[other(seat)]) return fail('opponent-away')

    this.deal()
    return OK
  }

  /** Why this player cannot act now, or null when it is their turn and at one of the steps. */
  private refusal(playerId: string, ...steps: TurnStep[]): GameErrorCode | null {
    if (this.phase !== 'playing') return 'not-in-progress'
    const seat = this.seatOf(playerId)
    if (!seat) return 'not-in-room'
    if (seat !== this.turn) return 'not-your-turn'
    return steps.includes(this.special?.step ?? 'play') ? null : 'wrong-step'
  }

  private takeFromHand(seat: Seat, cardIds: string[]) {
    this.hands = { ...this.hands, [seat]: this.hands[seat].filter((card) => !cardIds.includes(card.id)) }
  }

  private drawable(special: SpecialState): number {
    return this.deck.length + special.deck.length
  }

  /** Moves the top card of a deck to the hand. False when that deck is empty. */
  private draw(seat: Seat, from: DeckKind): boolean {
    const pile: AnyCard[] = from === 'normal' ? this.deck : (this.special?.deck ?? [])
    if (pile.length === 0) return false

    if (from === 'normal') this.deck = this.deck.slice(1)
    else if (this.special) this.special.deck = this.special.deck.slice(1)
    this.hands = { ...this.hands, [seat]: [...this.hands[seat], pile[0]].sort(byHandOrder) }
    return true
  }

  /** The only deck with cards left, or null while there is a choice to make (or nothing). */
  private onlyDeck(special: SpecialState): DeckKind | null {
    if (this.deck.length > 0 === special.deck.length > 0) return null
    return this.deck.length > 0 ? 'normal' : 'special'
  }

  /**
   * After a play: waits for a card to be drawn. Even with a single deck left, as this is also
   * the moment to take the play back.
   */
  private drawAfterPlay() {
    const special = this.special!
    special.passedBy = null

    if (this.drawable(special) === 0) this.endTurn()
    else special.step = 'draw'
  }

  /** Moves Hermes on as far as it goes without a choice from the player. */
  private continueHermes(special: SpecialState) {
    let { draws } = special.pending
    const only = this.onlyDeck(special)
    while (only && draws > 0 && this.draw(this.turn, only)) draws--
    special.pending = { ...special.pending, draws }

    if (draws > 0) return
    if (special.pending.returns > 0) special.step = 'hermesReturn'
    else this.endTurn()
  }

  private endTurn() {
    const special = this.special!
    special.step = 'play'
    special.pending = { draws: 0, returns: 0 }
    special.undo = null
    this.liftVeil(special)
    this.forgive(this.turn)
    this.turn = other(this.turn)
    this.startClock()
    this.passWhileIdle()
  }

  /** Whether this player is on turn with their cards face down. */
  private isVeiled(seat: Seat): boolean {
    return this.turn === seat && this.special?.veil?.seat === seat
  }

  /** As a turn ends, if it was the one Nyx covered. */
  private liftVeil(special: SpecialState) {
    if (special.veil?.seat === this.turn) special.veil = null
  }

  private contextFor(seat: Seat, special: SpecialState): SpecialContext {
    return {
      stones: this.stones,
      player: seat,
      specialsPlayed: special.specialsPlayed,
      hasSapphire: findSapphires(this.stones),
      drawable: this.drawable(special),
    }
  }

  private hasAnyAction(special: SpecialState): boolean {
    const hand = this.hands[this.turn]
    const context = this.contextFor(this.turn, special)
    return (
      canPlaceFromHand(this.stones, hand, this.turn) ||
      hand.filter(isSpecial).some((card) => listSpecialMoves(card.special, context).length > 0) ||
      (!this.isVeiled(this.turn) && findClaimableStones(this.stones, this.turn, special.discard).length > 0)
    )
  }

  /** Passes for whoever has nothing to do. Ends at the latest when both do, one after the other. */
  private passWhileIdle() {
    const special = this.special!
    while (this.phase === 'playing' && !this.hasAnyAction(special)) this.passTurn(special)
  }

  private passTurn(special: SpecialState) {
    if (special.passedBy === other(this.turn)) {
      this.settleDeadlock(special.passedBy)
      return
    }
    special.passedBy = this.turn
    this.liftVeil(special)
    this.turn = other(this.turn)
    this.startClock()
  }

  /**
   * Both players passed in a row, so nothing would ever change again. The open stones are
   * decided in order until someone wins, which must happen: all of them would have an owner.
   */
  private settleDeadlock(firstToPass: Seat) {
    for (const [stoneIndex, stone] of this.stones.entries()) {
      if (stone.winner) continue
      if (this.winner()) break
      this.stones = reducer(this.stones, {
        type: 'CLAIM_STONE',
        payload: { stoneIndex, player: ownerInDeadlock(stone, firstToPass) },
      })
    }
    this.phase = 'finished'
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
      mode: this.mode,
      special: this.special && { ...this.special },
      clock: this.clock && { ...this.clock },
    }
  }

  /** Restore from a snapshot. Connection flags reset to false; (re)joins mark them live again. */
  restore(snapshot: EngineSnapshot) {
    this.phase = snapshot.phase
    this.turn = snapshot.turn
    this.seats = { ...snapshot.seats }
    this.hands = { top: [...snapshot.hands.top], bottom: [...snapshot.hands.bottom] }
    this.deck = [...snapshot.deck]
    // Stones saved before spells existed do not have the field.
    this.stones = snapshot.stones.map((stone) => ({ ...stone, spells: stone.spells ?? [] }))
    this.mode = snapshot.mode ?? 'classic'
    this.special = snapshot.special ? { ...snapshot.special } : null
    this.clock = snapshot.clock ? { ...snapshot.clock } : null
    this.connected = { top: false, bottom: false }
  }

  private clockView(): ClockView | null {
    if (!this.clock) return null
    const { deadline, missed, timedOut, forfeitedBy } = this.clock
    const limit = TURN_SECONDS[this.mode]
    const left = deadline === null ? limit * 1000 : deadline - LATENCY_GRACE_MS - this.now()
    return { limit, remaining: Math.max(0, left), missed, timedOut, forfeitedBy }
  }

  /** Per-player, filtered projection. The opponent's hand and the decks are only counted. */
  viewFor(seat: Seat): PlayerView {
    const { special } = this
    const opponentHand = this.hands[other(seat)]
    const isVeiled = this.isVeiled(seat)
    // Nyx comes as a surprise: until the turn is theirs, her target is not told she was played.
    const isUnaware = special?.veil?.seat === seat && !isVeiled
    return {
      phase: this.phase,
      mode: this.mode,
      mySeat: seat,
      turn: this.turn,
      myHand: this.hands[seat],
      opponentHandCount: opponentHand.length,
      deckCount: this.deck.length,
      stones: isVeiled ? hideCards(this.stones, seat, special!.veil!.cards) : this.stones,
      winner: this.winner(),
      opponentConnected: this.connected[other(seat)],
      // Field by field: spreading the state would leak the order of the special deck.
      special: special && {
        step: special.step,
        pending: special.pending,
        deckCount: special.deck.length,
        opponentSpecialCount: opponentHand.filter(isSpecial).length,
        discard: isUnaware ? special.discard.filter((card) => !isSpecial(card) || card.special !== 'nyx') : special.discard,
        specialsPlayed: special.specialsPlayed,
        sapphirePlayed: findSapphires(this.stones),
        passedBy: special.passedBy,
        lastSpecial: isUnaware ? null : special.lastSpecial,
        veiled: this.isVeiled(this.turn) ? this.turn : null,
        // Only whether: the state itself holds the hand of whoever played.
        canUndo: special.step === 'draw' && !!special.undo,
      },
      clock: this.clockView(),
    }
  }
}

/** A complete side beats an incomplete one; then points, then who completed or held out. */
function ownerInDeadlock(stone: Stone, firstToPass: Seat): Seat {
  const [isTopComplete, isBottomComplete] = SEATS.map((seat) => isSideComplete(stone, seat))
  if (isTopComplete !== isBottomComplete) return isTopComplete ? 'top' : 'bottom'
  if (stone.top.points !== stone.bottom.points) return stone.top.points > stone.bottom.points ? 'top' : 'bottom'
  return stone.firstToComplete ?? other(firstToPass)
}
