import type { Card, CardColor, StoneCard } from './card'
import { CARD_VALUES, DECK_COLORS } from './deck'
import type { DiamondKind } from './specialCards'

/** Reads '7red' as a normal card and 'pearl' as a diamond. For tests. */
export function stoneCard(id: string): StoneCard {
  if (/^\d/.test(id)) return normalCard(id)
  return { id, special: id.split('-')[0] as DiamondKind }
}

export const normalCard = (id: string): Card => ({ id, cardValue: Number(id[0]), color: id.slice(1) as CardColor })

export const cardsOf = (ids: string) => ids.split(' ').filter(Boolean).map(stoneCard)

/** Every card a stone card can stand for. */
export function readings(card: StoneCard): Card[] {
  if (!('special' in card)) return [card]
  const values = { sapphire: CARD_VALUES, pearl: [7], topaz: [1, 2, 3] }[card.special]
  return values.flatMap((cardValue) => DECK_COLORS.map((color) => ({ id: card.id, cardValue, color })))
}
