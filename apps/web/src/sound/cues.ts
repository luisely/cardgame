import type { PlayerView } from '@shared/protocol'
import { settleDelay } from '../view/motion/settleDelay'

export type Sound = 'deal' | 'place' | 'draw' | 'stone' | 'turn'

/** A sound to play, `delay` seconds from now. */
export type Cue = { sound: Sound; delay: number }

/** When a card played reaches the stone. The opponent's flies in more slowly, see PlayedCard. */
const LANDING = 0.22
const OPPONENT_LANDING = 0.28

/** Once the cards have settled, so the call is not lost among them. */
const TURN_DELAY = 0.55
const TURN_DELAY_AFTER_DEAL = 0.9

const cardsOnTable = (view: PlayerView) => view.stones.reduce((total, stone) => total + stone.totalCardsStone, 0)

const cardsInDecks = (view: PlayerView) => view.deckCount + (view.special?.deckCount ?? 0)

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

  // The first cards of a match or of a rematch. Anything else seen first is a reload.
  if (isFresh(after) && (!before || !isFresh(before))) {
    return [{ sound: 'deal', delay: 0 }, ...(isMyTurn ? [{ sound: 'turn' as const, delay: TURN_DELAY_AFTER_DEAL }] : [])]
  }
  if (!before) return []

  const cues: Cue[] = []
  if (cardsInDecks(after) !== cardsInDecks(before)) cues.push({ sound: 'draw', delay: 0 })

  const already = placements(before)
  if ([...placements(after)].some((placement) => !already.has(placement))) {
    const isMine = isHotseat || before.turn === before.mySeat
    cues.push({ sound: 'place', delay: isMine ? LANDING : OPPONENT_LANDING })
  }

  const claimed = after.stones.find((stone, index) => stone.winner && !before.stones[index].winner)
  if (claimed) cues.push({ sound: 'stone', delay: settleDelay(claimed.totalCardsStone, after.mode) })

  if (isMyTurn && before.turn !== after.turn) cues.push({ sound: 'turn', delay: TURN_DELAY })
  return cues
}
