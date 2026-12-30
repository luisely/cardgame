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
  for (let i = 1; i < array.length; i++) {
    if (array[i].cardValue !== array[i - 1].cardValue + 1) {
      return 0
    }
  }
  return COMBO_POINTS.run
}

function hasSameColors(array: Card[]) {
  return array.every((card) => card.color === array[0].color) === true ? COMBO_POINTS.colors : 0
}

function threeOfKind(array: Card[]) {
  return array.every((card) => card.cardValue === array[0].cardValue) === true ? COMBO_POINTS.three : 0
}

const byValue = (cards: Card[]) => cards.slice().sort((a, b) => a.cardValue - b.cardValue)

export const checkScore = (cardsOnBoard: Card[]): number => {
  let totalPoints = 0
  const cardsOrdered = byValue(cardsOnBoard)

  totalPoints += isSequence(cardsOrdered) + hasSameColors(cardsOrdered) + threeOfKind(cardsOrdered)

  return totalPoints
}

/** Names the combination {@link checkScore} rewards, so the board can explain a result. */
export function findCombo(cards: Card[]): ComboKey {
  const ordered = byValue(cards)
  if (threeOfKind(ordered)) return 'three'
  if (isSequence(ordered)) return hasSameColors(ordered) ? 'runSameColor' : 'run'
  return hasSameColors(ordered) ? 'sameColor' : 'sum'
}
