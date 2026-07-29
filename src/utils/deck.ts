import { Card, CardColor } from '../app/entities/Card'

const colors: CardColor[] = ['red', 'blue', 'zinc', 'yellow', 'green', 'orange']
const values = [1, 2, 3, 4, 5, 6, 7, 8, 9]

export const deck: Card[] = colors.flatMap((color) =>
  values.map((value) => ({
    id: `${value}${color}`,
    cardValue: value,
    color,
  })),
)
