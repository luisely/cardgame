import { Card, CardColor } from './card'

/** Every colour in the deck. One card exists per colour/value pair. */
export const DECK_COLORS: CardColor[] = ['red', 'blue', 'zinc', 'yellow', 'green', 'orange']

/** Every face value in the deck. */
export const CARD_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Cards each player holds, dealt at the start and topped up after every play. */
export const HAND_SIZE = 6

export const deck: Card[] = DECK_COLORS.flatMap((color) =>
  CARD_VALUES.map((value) => ({
    id: `${value}${color}`,
    cardValue: value,
    color,
  })),
)
