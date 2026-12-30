import { Card } from './card'

/** Bonus added on top of the sum of the card values, per combination. */
export const COMBO_POINTS = {
  run: 300,
  three: 400,
  colors: 200,
} as const

export type ComboKey = 'runSameColor' | 'three' | 'run' | 'sameColor' | 'sum'

// 1. Run + Colors: 500P
// 2. Three:        400P
// 3. Run:          300P
// 4. Colors:       200P
// 5. Sum:          Sum of Points

function isSequence(array: Card[]) {
  return array.every((card, i) => i === 0 || card.cardValue === array[i - 1].cardValue + 1)
}

function hasSameColors(array: Card[]) {
  return array.every((card) => card.color === array[0].color)
}

function threeOfKind(array: Card[]) {
  return array.every((card) => card.cardValue === array[0].cardValue)
}

const byValue = (cards: Card[]) => cards.slice().sort((a, b) => a.cardValue - b.cardValue)

/** Names the combination a complete side makes. */
export function findCombo(cards: Card[]): ComboKey {
  const ordered = byValue(cards)
  if (threeOfKind(ordered)) return 'three'
  if (isSequence(ordered)) return hasSameColors(ordered) ? 'runSameColor' : 'run'
  return hasSameColors(ordered) ? 'sameColor' : 'sum'
}

const COMBO_BONUS: Record<ComboKey, number> = {
  runSameColor: COMBO_POINTS.run + COMBO_POINTS.colors,
  three: COMBO_POINTS.three,
  run: COMBO_POINTS.run,
  sameColor: COMBO_POINTS.colors,
  sum: 0,
}

export const bonusOf = (combo: ComboKey): number => COMBO_BONUS[combo]

/**
 * Bonus of the combination the cards make. Exactly one counts: diamonds can stand for
 * cards alike in both value and colour, and that is still just three of a kind.
 */
export const checkScore = (cards: Card[]): number => bonusOf(findCombo(cards))
