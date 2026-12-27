import { Card, CardColor } from './card'

/** Every colour in the deck. One card exists per colour/value pair. */
export const DECK_COLORS: CardColor[] = ['red', 'blue', 'zinc', 'yellow', 'green', 'orange']

/** Every face value in the deck. */
export const CARD_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Fisher-Yates shuffle. Returns a new array and leaves the input untouched. */
export function shuffle<T>(items: readonly T[]): T[] {
  const arr = items.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** Cards each player holds, dealt at the start and topped up after every play. */
export const HAND_SIZE = 6

export const deck: Card[] = DECK_COLORS.flatMap((color) =>
  CARD_VALUES.map((value) => ({
    id: `${value}${color}`,
    cardValue: value,
    color,
  })),
)
