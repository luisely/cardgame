import type { PlayerView } from '@shared/protocol'
import { isDiamondKind, isSpellKind, type SpecialKind } from '@shared/specialCards'
import { RESULT_DELAY_MS } from '../view/components/MatchResult'
import { settleDelay } from '../view/motion/settleDelay'

export type Sound = 'deal' | 'place' | 'draw' | 'stone' | 'turn' | 'diamond' | 'spell' | 'god' | 'prize' | 'win' | 'lose' | 'tick'

/** A sound to play, `delay` seconds from now. */
export type Cue = { sound: Sound; delay: number }

/** When a card played reaches the stone. The opponent's flies in more slowly, see PlayedCard. */
const LANDING = 0.22
const OPPONENT_LANDING = 0.28

/** Once the cards have settled, so the call is not lost among them. */
const TURN_DELAY = 0.55
const TURN_DELAY_AFTER_DEAL = 0.9
/** Right after the stone hits the cards of its owner. */
const PRIZE_DELAY = 0.45
/** With the letters of the result, which drop in a moment after it shows. */
const RESULT_DELAY = RESULT_DELAY_MS / 1000 + 0.3

const cardsOnTable = (view: PlayerView) => view.stones.reduce((total, stone) => total + stone.totalCardsStone, 0)

const cardsInDecks = (view: PlayerView) => view.deckCount + (view.special?.deckCount ?? 0)

/** Whether cards were turned face down or up between the two views, which renames them. */
const isTurning = (before: PlayerView, after: PlayerView) =>
  (before.special?.veiled ?? null) !== (after.special?.veiled ?? null)

/** What has been put on the table, and where. A card that changes stones counts as put again. */
function placements(view: PlayerView): Set<string> {
  const found = new Set<string>()
  view.stones.forEach((stone, index) => {
    for (const card of stone.top.cards) found.add(`${index} top ${card.id}`)
    for (const card of stone.bottom.cards) found.add(`${index} bottom ${card.id}`)
    for (const spell of stone.spells) found.add(`${index} ${spell}`)
  })
  for (const card of view.special?.discard ?? []) found.add(`discard ${card.id}`)
  return found
}

/** The special card played between two views, if any. */
function playedSpecial(before: PlayerView, after: PlayerView): SpecialKind | null {
  const count = (view: PlayerView) =>
    view.special ? view.special.specialsPlayed.top + view.special.specialsPlayed.bottom : 0
  return count(after) > count(before) ? (after.special?.lastSpecial?.kind ?? null) : null
}

/** Whether the card just played went back to the hand. Drawing one instead would shrink a deck. */
const isUndo = (before: PlayerView, after: PlayerView) =>
  !!before.special?.canUndo &&
  after.special?.step === 'play' &&
  after.turn === before.turn &&
  cardsInDecks(after) === cardsInDecks(before)

const isFresh = (view: PlayerView) =>
  !view.winner && cardsOnTable(view) === 0 && !view.special?.discard.length && view.stones.every((stone) => !stone.spells.length)

/**
 * The sounds of going from one view of the match to the next. Read from the state and not from
 * the taps, so that the opponent's plays are heard too and a refused one is not.
 *
 * @param isHotseat Both players share this screen, where nobody has to be called.
 */
export function cuesBetween(before: PlayerView | null, after: PlayerView, isHotseat = false): Cue[] {
  const isMyTurn = !isHotseat && !after.winner && after.turn === after.mySeat

  // Before the deal: taking back the very first card leaves the table as empty as a new one.
  if (before && isUndo(before, after)) return [{ sound: 'draw', delay: 0 }]

  // The first cards of a match or of a rematch. Anything else seen first is a reload.
  if (isFresh(after) && (!before || !isFresh(before))) {
    return [{ sound: 'deal', delay: 0 }, ...(isMyTurn ? [{ sound: 'turn' as const, delay: TURN_DELAY_AFTER_DEAL }] : [])]
  }
  if (!before) return []

  const cues: Cue[] = []
  if (cardsInDecks(after) !== cardsInDecks(before)) cues.push({ sound: 'draw', delay: 0 })

  const landing = isHotseat || before.turn === before.mySeat ? LANDING : OPPONENT_LANDING
  const special = playedSpecial(before, after)
  const isSpell = !!special && isSpellKind(special)

  const already = placements(before)
  // A spell turns into a mark on the stone: no card lands anywhere.
  const isPlaced = isTurning(before, after)
    ? cardsOnTable(after) !== cardsOnTable(before)
    : [...placements(after)].some((placement) => !already.has(placement))
  if (!isSpell && isPlaced) {
    cues.push({ sound: 'place', delay: landing })
  }
  // Nyx sounds as the night falls, when the turn passes, and not as she is played.
  if (after.special?.veiled && !before.special?.veiled) cues.push({ sound: 'god', delay: 0 })
  if (special && special !== 'nyx') {
    // A diamond rings as it touches the stone; the others act from the moment they are played.
    if (isDiamondKind(special)) cues.push({ sound: 'diamond', delay: landing })
    else cues.push({ sound: isSpell ? 'spell' : 'god', delay: 0 })
  }

  const claimed = after.stones.find((stone, index) => stone.winner && !before.stones[index].winner)
  if (claimed) {
    const delay = settleDelay(claimed.totalCardsStone, after.mode)
    cues.push({ sound: 'stone', delay })
    // Only for whoever got it. The stone that ends the match leaves the celebration to the result.
    const isMine = isHotseat || claimed.winner === after.mySeat
    if (isMine && !after.winner) cues.push({ sound: 'prize', delay: delay + PRIZE_DELAY })
  }

  if (after.winner && !before.winner) {
    cues.push({ sound: isHotseat || after.winner === after.mySeat ? 'win' : 'lose', delay: RESULT_DELAY })
  }

  if (isMyTurn && before.turn !== after.turn) cues.push({ sound: 'turn', delay: TURN_DELAY })
  return cues
}
