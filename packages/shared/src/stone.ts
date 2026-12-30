import type { StoneCard } from './card'
import { Player } from './player'
import type { SpellKind } from './specialCards'

export type Stone = {
  id: string
  totalCardsStone: number
  winner: Player | null
  /** Spells cast on the stone. They apply to both sides and never leave. */
  spells: SpellKind[]
  /**
   * Side that first committed all of its cards to this stone. Breaks point ties,
   * so a resolved stone always has an owner.
   */
  firstToComplete: Player | null
  top: {
    cards: StoneCard[]
    points: number
  }
  bottom: {
    cards: StoneCard[]
    points: number
  }
}
