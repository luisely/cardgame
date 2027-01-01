import { useMemo, useState } from 'react'
import type { AnyCard } from '@shared/card'
import { findClaimableStones, otherPlayer } from '@shared/claimStone'
import type { DeckKind, PlayerView } from '@shared/protocol'
import {
  isSpecial,
  isSpellKind,
  isWithinSpecialLimit,
  listSpecialMoves,
  type SpecialCard,
  type SpecialContext,
  type SpecialMove,
} from '@shared/specialCards'
import { canPlaceCard, canPlaceFromHand, isOpenFor } from '@shared/turn'
import { useCardSelection } from './useCardSelection'

/** What a player can do. Sent to the server online, applied to the engine in local mode. */
export type GameActions = {
  placeCard: (stoneIndex: number, cardId: string) => void
  claimStone: (stoneIndex: number) => void
  playSpecial: (cardId: string, move: SpecialMove) => void
  drawCard: (deck: DeckKind) => void
  undoPlay: () => void
  returnCards: (cardIds: string[]) => void
  pass: () => void
}

/** Where a card would go: a side of the stone, or the stone itself, for spells. */
export type StoneTarget = 'side' | 'stone' | null

const NO_IDS: ReadonlySet<string> = new Set()

/** Why a card cannot be played, in full and as short as a phone needs it. */
export type BlockedReason = { full: string; short: string }

function blockedReason(card: SpecialCard, context: SpecialContext): BlockedReason {
  if (!isWithinSpecialLimit(context)) {
    return { full: 'Você já jogou uma especial a mais que o oponente', short: 'Limite atingido' }
  }
  if (card.special === 'sapphire' && context.hasSapphire[context.player]) {
    return { full: 'Você já tem uma Safira na mesa', short: 'Já há uma na mesa' }
  }
  return { full: 'Não há onde usar esta carta agora', short: 'Sem alvo agora' }
}

/**
 * Leads a player through a turn, one tap at a time: a card, then its target or, for the
 * gods, a card on the table and where it goes. Shared by both boards, and the only place
 * that knows the order of the steps.
 *
 * Works for the player who is waiting too, who can only read their special cards.
 *
 * @param view the match as seen by the player.
 * @param isLocked true while nothing can be sent.
 */
export function useTurn(view: PlayerView, actions: GameActions, isLocked = false) {
  const { stones, mySeat: seat, myHand, special } = view
  const step = special?.step ?? 'play'
  const isMyTurn = view.phase === 'playing' && view.turn === seat && !view.winner

  // Online the answer takes a moment, and a second tap would draw or return again. Any new
  // view is an answer.
  const [answeredView, setAnsweredView] = useState<PlayerView | null>(null)
  const isActive = isMyTurn && !isLocked && answeredView !== view
  const isPlayStep = isActive && step === 'play'
  /** Nyx turned my cards on the table face down for this turn. */
  const isVeiled = special?.veiled === seat

  const selectable = useMemo(() => {
    const canPlace = isPlayStep && canPlaceCard(stones, seat)
    // Special cards can be read at any time; what they can do is up to `moves`.
    return myHand.filter((card) => isSpecial(card) || canPlace)
  }, [isPlayStep, stones, seat, myHand])
  const { selectedCard, toggleCard, takeSelected, clearSelection } = useCardSelection(selectable)
  const selectedSpecial = selectedCard && isSpecial(selectedCard) ? selectedCard : null

  const context: SpecialContext | null = special && {
    stones,
    player: seat,
    specialsPlayed: special.specialsPlayed,
    hasSapphire: special.sapphirePlayed,
    drawable: view.deckCount + special.deckCount,
  }
  const moves = isPlayStep && selectedSpecial && context ? listSpecialMoves(selectedSpecial.special, context) : []

  // The card on the table a god was pointed at. Bound to that god and to what it can do now:
  // the turn may have passed since, or the card left the table.
  const [aim, setAim] = useState<{ by: string; cardId: string } | null>(null)
  const isAimValid = aim?.by === selectedCard?.id && moves.some((move) => move.cardId === aim?.cardId)
  const aimedId = aim && isAimValid ? aim.cardId : null
  const isAiming = !aimedId && moves.some((move) => move.cardId)
  const pickable: ReadonlySet<string> = isAiming ? new Set(moves.map((move) => move.cardId!)) : NO_IDS
  // Moves that only miss the stone, once the card on the table is known.
  const destinations = isAiming ? [] : moves.filter((move) => !aimedId || move.cardId === aimedId)

  const playSpecial = (move: SpecialMove) => {
    const card = takeSelected()
    if (card) actions.playSpecial(card.id, move)
  }

  const moveTo = (stoneIndex: number) =>
    destinations.find((move) => (aimedId ? move.toStoneIndex : move.stoneIndex) === stoneIndex)
  const untargeted = destinations.find((move) => (aimedId ? move.toStoneIndex : move.stoneIndex) === undefined)

  const targetOf = (stoneIndex: number): StoneTarget => {
    if (!selectedCard) return null
    if (!selectedSpecial) return isOpenFor(stones[stoneIndex], seat) ? 'side' : null
    if (!moveTo(stoneIndex)) return null
    return isSpellKind(selectedSpecial.special) ? 'stone' : 'side'
  }

  const playOn = (stoneIndex: number) => {
    if (selectedSpecial) {
      const move = moveTo(stoneIndex)
      if (move) playSpecial(move)
      return
    }
    const card = takeSelected()
    if (card) actions.placeCard(stoneIndex, card.id)
  }

  /** Points the god at a card. Ares needs nothing else, so that already plays it. */
  const pick = (cardId: string) => {
    if (!selectedSpecial) return
    const options = moves.filter((move) => move.cardId === cardId)
    if (selectedSpecial.special === 'ares' && options.length === 1) playSpecial(options[0])
    else setAim({ by: selectedSpecial.id, cardId })
  }

  /** Every pick starts over, or a god put back would come out still pointed at its last card. */
  const tapCard = (card: AnyCard, element: HTMLElement) => {
    setAim(null)
    toggleCard(card, element)
  }

  const returnsNeeded = isActive && step === 'hermesReturn' ? (special?.pending.returns ?? 0) : 0
  const [returnIds, setReturnIds] = useState<string[]>([])
  const returning = returnsNeeded ? returnIds.filter((id) => myHand.some((card) => card.id === id)) : []

  const toggleReturn = (card: AnyCard) => {
    if (returning.includes(card.id)) setReturnIds(returning.filter((id) => id !== card.id))
    // Past the limit the oldest choice gives way, so a change of mind takes one tap.
    else setReturnIds([...returning, card.id].slice(-returnsNeeded))
  }

  const once = (send: () => void) => {
    setAnsweredView(view)
    send()
  }

  const prompt = () => {
    if (!isMyTurn) return null
    const pending = special?.pending
    if (step === 'draw') return 'Compre uma carta'
    if (step === 'hermesDraw') return pending!.draws === 1 ? 'Compre mais 1 carta' : `Compre ${pending!.draws} cartas`
    if (step === 'hermesReturn') return pending!.returns === 1 ? 'Devolva 1 carta' : `Devolva ${pending!.returns} cartas`
    if (!selectedCard) return null
    if (!selectedSpecial) return 'Escolha a pedra'
    if (moves.length === 0) return null
    if (isAiming) return selectedSpecial.special === 'odin' ? 'Escolha uma carta sua' : 'Escolha o alvo'
    if (selectedSpecial.special === 'hermes' || selectedSpecial.special === 'nyx') return 'Toque em usar'
    return destinations.some((move) => move !== untargeted) ? 'Escolha a pedra' : 'Confirme o descarte'
  }

  const claimable = useMemo(
    () => (isPlayStep && !isVeiled ? findClaimableStones(stones, seat, special?.discard) : []),
    [isPlayStep, isVeiled, stones, seat, special?.discard],
  )

  // What the opponent could claim if the turn passed now. No secret: it takes only face-up
  // cards to tell, and none when mine are not. Kept through the whole turn, so it also shows what a play has changed.
  const threatened = useMemo(
    () => (isMyTurn && !isVeiled ? findClaimableStones(stones, otherPlayer(seat), special?.discard) : []),
    [isMyTurn, isVeiled, stones, seat, special?.discard],
  )

  return {
    seat,
    isMyTurn,
    isVeiled,
    step,
    prompt: prompt(),
    /** Cards of the hand that react to a tap now. */
    selectableHand: returnsNeeded ? myHand : selectable,
    selectedIds: returnsNeeded ? returning : selectedCard ? [selectedCard.id] : [],
    tapCard: returnsNeeded ? toggleReturn : tapCard,
    selectedCard,
    selectedSpecial,
    blocked: isPlayStep && selectedSpecial && context && moves.length === 0 ? blockedReason(selectedSpecial, context) : null,
    clearSelection,
    /** Special card tapped last among those going back, to be explained too. */
    returningSpecial: returning.length > 0 ? (myHand.filter(isSpecial).find((card) => card.id === returning.at(-1)) ?? null) : null,
    cancel: () => (aimedId ? setAim(null) : clearSelection()),
    targetOf,
    playOn,
    pickable,
    aimedId,
    pick,
    /** Plays the card where it needs no stone: Hermes and Nyx, or Odin discarding. */
    playUntargeted: untargeted ? () => playSpecial(untargeted) : null,
    claimable,
    threatened,
    claim: actions.claimStone,
    draw: isActive && (step === 'draw' || step === 'hermesDraw') ? (deck: DeckKind) => once(() => actions.drawCard(deck)) : null,
    /** Takes the card just played back to the hand, while none was drawn. */
    undo: isActive && special?.canUndo ? () => once(actions.undoPlay) : null,
    returnsNeeded,
    confirmReturn:
      returnsNeeded && returning.length === returnsNeeded ? () => once(() => actions.returnCards(returning)) : null,
    pass: special && isPlayStep && !canPlaceFromHand(stones, myHand, seat) ? () => once(actions.pass) : null,
  }
}

export type Turn = ReturnType<typeof useTurn>

