import { Card, CardColor } from './card'
import { COMBO_POINTS } from './checkScore'

export type ComboKey = 'runSameColor' | 'three' | 'run' | 'sameColor' | 'sum'

export type ComboExample = {
  key: ComboKey
  /** Bonus checkScore awards for this combination; 0 when it adds nothing. */
  bonus: number
  cards: Card[]
}

const card = (cardValue: number, color: CardColor): Card => ({ id: `${cardValue}${color}`, cardValue, color })

/**
 * Sample hands used to teach the scoring. Every hand is a real, legal deck hand and
 * every bonus is checked against {@link checkScore} in the tests, so the rules shown
 * to players cannot drift from the rules the game enforces.
 */
const UNRANKED: ComboExample[] = [
  {
    key: 'runSameColor',
    bonus: COMBO_POINTS.run + COMBO_POINTS.colors,
    cards: [card(3, 'red'), card(4, 'red'), card(5, 'red')],
  },
  {
    key: 'three',
    bonus: COMBO_POINTS.three,
    cards: [card(7, 'red'), card(7, 'green'), card(7, 'blue')],
  },
  {
    key: 'run',
    bonus: COMBO_POINTS.run,
    cards: [card(2, 'orange'), card(3, 'green'), card(4, 'yellow')],
  },
  {
    key: 'sameColor',
    bonus: COMBO_POINTS.colors,
    cards: [card(1, 'blue'), card(5, 'blue'), card(9, 'blue')],
  },
  {
    key: 'sum',
    bonus: 0,
    cards: [card(6, 'zinc'), card(8, 'green'), card(9, 'red')],
  },
]

/** Ranked best to worst by the bonus the scorer actually awards. */
export const COMBO_EXAMPLES: ComboExample[] = [...UNRANKED].sort((a, b) => b.bonus - a.bonus)
