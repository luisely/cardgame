import { produce } from 'immer'
import { Stone } from './stone'
import { Card } from './card'
import { Player } from './player'
import { checkScore } from './checkScore'
import { createStones, CARDS_PER_STONE_SIDE } from './createStones'

const CARDS_TO_RESOLVE_STONE = CARDS_PER_STONE_SIDE * 2

export type StoneAction =
  | { type: 'ADD_CARD'; payload: { stoneIndex: number; card: Card; player: Player } }
  | { type: 'CLAIM_STONE'; payload: { stoneIndex: number; player: Player } }
  | { type: 'RESET' }

export const reducer = (state: Stone[], action: StoneAction): Stone[] => {
  if (action.type === 'RESET') {
    return createStones()
  }

  if (action.type === 'CLAIM_STONE') {
    return produce(state, (draft) => {
      draft[action.payload.stoneIndex].winner = action.payload.player
    })
  }

  return produce(state, (draft) => {
    const { stoneIndex, card, player } = action.payload
    const stone = draft[stoneIndex]

    stone[player].cards.push(card)
    stone[player].cards.sort((a, b) => a.cardValue - b.cardValue)
    stone[player].points += card.cardValue
    stone.totalCardsStone++

    if (stone[player].cards.length === CARDS_PER_STONE_SIDE) {
      stone[player].points += checkScore(stone[player].cards)
      // Record the race, not just the fact: this is what breaks a points tie below.
      if (!stone.firstToComplete) stone.firstToComplete = player
    }

    if (stone.totalCardsStone === CARDS_TO_RESOLVE_STONE) {
      if (stone.top.points > stone.bottom.points) {
        stone.winner = 'top'
      } else if (stone.top.points < stone.bottom.points) {
        stone.winner = 'bottom'
      } else {
        // Equal points: the side that filled the stone first takes it. Both sides are
        // necessarily complete here, so this always yields an owner.
        stone.winner = stone.firstToComplete
      }
    }
  })
}
