import { describe, it, expect } from 'vitest'
import { checkScore, findCombo } from './checkScore'
import { COMBO_EXAMPLES } from './comboExamples'
import { Card, CardColor } from './card'
import { CARDS_PER_STONE_SIDE } from './createStones'
import { CARD_VALUES } from './deck'

const card = (cardValue: number, color: CardColor): Card => ({
  id: `${cardValue}${color}`,
  cardValue,
  color,
})

describe('checkScore', () => {
  it('sequence of the same color scores 500 (300 run + 200 colors)', () => {
    // Regression test for the old bitwise-OR bug that produced 492 instead of 500.
    expect(checkScore([card(3, 'red'), card(1, 'red'), card(2, 'red')])).toBe(500)
  })

  it('three of a kind scores 400', () => {
    expect(checkScore([card(3, 'red'), card(3, 'green'), card(3, 'zinc')])).toBe(400)
  })

  it('a plain sequence (mixed colors) scores 300', () => {
    expect(checkScore([card(1, 'red'), card(2, 'green'), card(3, 'zinc')])).toBe(300)
  })

  it('same color without a sequence scores 200', () => {
    expect(checkScore([card(1, 'red'), card(3, 'red'), card(5, 'red')])).toBe(200)
  })

  it('no combination scores 0', () => {
    expect(checkScore([card(1, 'red'), card(3, 'green'), card(9, 'zinc')])).toBe(0)
  })

  it('sorts the cards internally regardless of input order', () => {
    expect(checkScore([card(2, 'blue'), card(3, 'blue'), card(1, 'blue')])).toBe(500)
  })
})

describe('findCombo', () => {
  it.each(COMBO_EXAMPLES)('names $key, in any card order', ({ key, cards }) => {
    expect(findCombo(cards)).toBe(key)
    expect(findCombo([...cards].reverse())).toBe(key)
  })
})

describe('combination ranking', () => {
  it('is never overturned by card values, as the rules tell players', () => {
    const highestSum = Math.max(...CARD_VALUES) * CARDS_PER_STONE_SIDE
    COMBO_EXAMPLES.slice(1).forEach((worse, index) => {
      expect(COMBO_EXAMPLES[index].bonus - worse.bonus).toBeGreaterThan(highestSum)
    })
  })
})
