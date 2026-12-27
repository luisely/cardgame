import { describe, it, expect } from 'vitest'
import { deck, DECK_COLORS, CARD_VALUES, HAND_SIZE, shuffle } from './deck'
import { STONE_COUNT, CARDS_PER_STONE_SIDE } from './createStones'

describe('deck', () => {
  it('holds one card per colour/value pair', () => {
    expect(DECK_COLORS).toHaveLength(6)
    expect(CARD_VALUES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(deck).toHaveLength(DECK_COLORS.length * CARD_VALUES.length)
    expect(deck).toHaveLength(54)
  })

  it('has no duplicate cards', () => {
    expect(new Set(deck.map((card) => card.id)).size).toBe(deck.length)
  })

  it('covers every colour the same number of times', () => {
    for (const color of DECK_COLORS) {
      expect(deck.filter((card) => card.color === color)).toHaveLength(CARD_VALUES.length)
    }
  })

  it('covers every value the same number of times', () => {
    for (const value of CARD_VALUES) {
      expect(deck.filter((card) => card.cardValue === value)).toHaveLength(DECK_COLORS.length)
    }
  })

  it('deals both hands and still covers the whole board', () => {
    const boardSlots = STONE_COUNT * CARDS_PER_STONE_SIDE * 2
    expect(HAND_SIZE).toBe(6)
    // Both opening hands come off the top, and what is left must still fill every stone.
    expect(deck.length - HAND_SIZE * 2).toBeGreaterThanOrEqual(boardSlots)
    expect(deck.length - HAND_SIZE * 2).toBe(42)
  })

  it('a three of a kind is always multi-coloured, since a colour repeats no value', () => {
    // This is why "trinca" and "mesma cor" can never score together.
    const sameColorSameValue = deck.filter(
      (a, i) => deck.findIndex((b, j) => j !== i && b.color === a.color && b.cardValue === a.cardValue) !== -1,
    )
    expect(sameColorSameValue).toHaveLength(0)
  })
})

describe('shuffle', () => {
  it('keeps every card and leaves the source deck untouched', () => {
    const before = [...deck]
    const shuffled = shuffle(deck)
    const ids = (cards: typeof deck) => cards.map((card) => card.id).sort()
    expect(ids(shuffled)).toEqual(ids(deck))
    expect(deck).toEqual(before)
  })
})
