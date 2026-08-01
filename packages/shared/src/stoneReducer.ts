import { produce } from 'immer'
import { Stone } from './stone'
import { Card } from './card'
import { Player } from './player'
import { checkScore } from './checkScore'
import { createStones } from './createStones'

export type StoneAction =
  | { type: 'ADD_CARD'; payload: { stoneIndex: number; card: Card; player: Player } }
  | { type: 'RESET' }

export const reducer = (state: Stone[], action: StoneAction): Stone[] => {
  if (action.type === 'RESET') {
    return createStones()
  }

  return produce(state, (draft) => {
    const { stoneIndex, card, player } = action.payload
    const stone = draft[stoneIndex]

    stone[player].cards.push(card)
    stone[player].cards.sort((a, b) => a.cardValue - b.cardValue)
    stone[player].points += card.cardValue
    stone.totalCardsStone++

    if (stone[player].cards.length === 3) {
      stone[player].points += checkScore(stone[player].cards)
    }

    if (stone.totalCardsStone === 6) {
      if (stone.top.points > stone.bottom.points) {
        stone.winner = 'top'
      } else if (stone.top.points < stone.bottom.points) {
        stone.winner = 'bottom'
      } else {
        stone.winner = 'tie'
      }
    }
  })
}
