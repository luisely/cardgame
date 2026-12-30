import type { DiamondCard, SpecialCard } from './specialCards'

export type CardColor = 'red' | 'blue' | 'zinc' | 'yellow' | 'green' | 'orange'

export type Card = {
  id: string
  cardValue: number
  color: CardColor
}

/** Anything a hand or a deck can hold. */
export type AnyCard = Card | SpecialCard

/** Anything that can lie on a side of a stone. */
export type StoneCard = Card | DiamondCard
