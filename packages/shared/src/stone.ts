import { Card } from './card'
import { Player } from './player'

export type Stone = {
  id: string
  totalCardsStone: number
  winner: Player | 'tie' | null
  top: {
    cards: Card[]
    points: number
  }
  bottom: {
    cards: Card[]
    points: number
  }
}
