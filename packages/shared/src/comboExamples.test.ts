import { describe, it, expect } from 'vitest'
import { COMBO_EXAMPLES } from './comboExamples'
import { checkScore, COMBO_POINTS } from './checkScore'
import { CARDS_PER_STONE_SIDE } from './createStones'
import { deck } from './deck'

const deckIds = new Set(deck.map((card) => card.id))

describe('combo examples', () => {
  it('covers every combination once', () => {
    const keys = COMBO_EXAMPLES.map((combo) => combo.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toHaveLength(5)
  })

  it.each(COMBO_EXAMPLES)('$key scores exactly the bonus it advertises', ({ bonus, cards }) => {
    expect(checkScore(cards)).toBe(bonus)
  })

  it.each(COMBO_EXAMPLES)('$key is a legal hand of real deck cards', ({ cards }) => {
    expect(cards).toHaveLength(CARDS_PER_STONE_SIDE)
    // no card played twice in the same hand
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length)
    // and every card actually exists in the deck
    for (const c of cards) {
      expect(deckIds.has(c.id)).toBe(true)
      expect(deck).toContainEqual(c)
    }
  })

  it('is ordered from the best bonus to the worst', () => {
    const bonuses = COMBO_EXAMPLES.map((combo) => combo.bonus)
    expect(bonuses).toEqual([...bonuses].sort((a, b) => b - a))
  })

  it('starts with the best possible hand and ends with no bonus at all', () => {
    const best = COMBO_POINTS.run + COMBO_POINTS.colors
    expect(COMBO_EXAMPLES[0].bonus).toBe(best)
    expect(COMBO_EXAMPLES.at(-1)?.bonus).toBe(0)
  })
})
