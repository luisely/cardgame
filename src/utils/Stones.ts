import { Stone } from '../app/entities/Stone'

export function createStones(): Stone[] {
  return Array.from({ length: 5 }, (_, index) => ({
    id: String(index + 1),
    totalCardsStone: 0,
    winner: null,
    top: { cards: [], points: 0 },
    bottom: { cards: [], points: 0 },
  }))
}
