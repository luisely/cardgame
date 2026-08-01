import { describe, it, expect } from 'vitest'
import { createStones, STONE_COUNT, CARDS_PER_STONE_SIDE } from './createStones'
import { deck } from './deck'

describe('createStones', () => {
  it('creates 7 stones', () => {
    expect(STONE_COUNT).toBe(7)
    expect(createStones()).toHaveLength(7)
  })

  it('numbers stones sequentially from 1', () => {
    expect(createStones().map((s) => s.id)).toEqual(['1', '2', '3', '4', '5', '6', '7'])
  })

  it('starts every stone empty and unclaimed', () => {
    for (const stone of createStones()) {
      expect(stone.winner).toBeNull()
      expect(stone.firstToComplete).toBeNull()
      expect(stone.totalCardsStone).toBe(0)
      expect(stone.top).toEqual({ cards: [], points: 0 })
      expect(stone.bottom).toEqual({ cards: [], points: 0 })
    }
  })

  it('deck can fill every stone side after both opening hands are dealt', () => {
    const boardSlots = STONE_COUNT * CARDS_PER_STONE_SIDE * 2
    const openingHands = 12
    expect(boardSlots).toBe(42)
    expect(deck).toHaveLength(54)
    // What is left in the deck after dealing must still cover the whole board.
    expect(deck.length - openingHands).toBeGreaterThanOrEqual(boardSlots)
  })
})
