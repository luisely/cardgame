import { Card } from './card'
import { Player } from './player'

export type Stone = {
  id: string
  totalCardsStone: number
  winner: Player | null
  /**
   * Side that first committed all of its cards to this stone. Breaks point ties,
   * so a resolved stone always has an owner.
   */
  firstToComplete: Player | null
  top: {
    cards: Card[]
    points: number
  }
  bottom: {
    cards: Card[]
    points: number
  }
}
