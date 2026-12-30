import { produce } from 'immer'
import { bestHand } from './bestHand'
import type { StoneCard } from './card'
import { createStones, isSideComplete } from './createStones'
import { Player } from './player'
import { isNormal, type SpellKind } from './specialCards'
import { Stone } from './stone'

export type StoneAction =
  | {
      type: 'ADD_CARD'
      payload: {
        stoneIndex: number
        card: StoneCard
        player: Player
        /** Leaves a full stone open until someone claims it, as the special mode plays. */
        isManual?: boolean
      }
    }
  | { type: 'REMOVE_CARD'; payload: { stoneIndex: number; cardId: string; player: Player } }
  | { type: 'CAST_SPELL'; payload: { stoneIndex: number; spell: SpellKind } }
  | { type: 'CLAIM_STONE'; payload: { stoneIndex: number; player: Player } }
  | { type: 'RESET' }

const PLAYERS: Player[] = ['top', 'bottom']

/** Normal cards by value. A diamond has none of its own, so it goes last. */
const orderOf = (card: StoneCard) => (isNormal(card) ? card.cardValue : Infinity)

/** Recomputes everything that follows from the cards and spells on the stone. */
function settle(stone: Stone) {
  const isSumOnly = stone.spells.includes('nullify')

  for (const player of PLAYERS) {
    const side = stone[player]
    side.cards.sort((a, b) => (orderOf(a) === orderOf(b) ? 0 : orderOf(a) - orderOf(b)))
    // Combinations only exist on a complete side; until then it is worth its values.
    const hand = bestHand({ cards: side.cards, isSumOnly: isSumOnly || !isSideComplete(stone, player) })
    side.points = hand?.points ?? 0
  }
  stone.totalCardsStone = stone.top.cards.length + stone.bottom.cards.length

  // The race is what breaks a tie. A side that lost a card, or that symmetry reopened, is
  // out of it, and whoever is still complete takes the lead.
  if (stone.firstToComplete && !isSideComplete(stone, stone.firstToComplete)) stone.firstToComplete = null
  stone.firstToComplete ??= PLAYERS.find((player) => isSideComplete(stone, player)) ?? null
}

/** Owner of a stone with both sides complete. */
function winnerOf(stone: Stone): Player | null {
  if (stone.top.points === stone.bottom.points) return stone.firstToComplete
  return stone.top.points > stone.bottom.points ? 'top' : 'bottom'
}

export const reducer = (state: Stone[], action: StoneAction): Stone[] => {
  if (action.type === 'RESET') return createStones()

  return produce(state, (draft) => {
    const stone = draft[action.payload.stoneIndex]

    switch (action.type) {
      case 'CLAIM_STONE':
        stone.winner = action.payload.player
        break
      case 'CAST_SPELL':
        stone.spells.push(action.payload.spell)
        settle(stone)
        break
      case 'REMOVE_CARD': {
        const side = stone[action.payload.player]
        side.cards = side.cards.filter((card) => card.id !== action.payload.cardId)
        settle(stone)
        break
      }
      case 'ADD_CARD':
        stone[action.payload.player].cards.push(action.payload.card)
        settle(stone)
        if (!action.payload.isManual && PLAYERS.every((player) => isSideComplete(stone, player))) {
          stone.winner = winnerOf(stone)
        }
    }
  })
}
