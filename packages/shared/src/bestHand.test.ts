import { describe, it, expect } from 'vitest'
import { bestHand } from './bestHand'
import type { Card, StoneCard } from './card'
import { checkScore } from './checkScore'
import { deck, shuffle } from './deck'
import { cardsOf, readings } from './testCards'

const pointsOf = (cards: Card[]) => cards.reduce((sum, card) => sum + card.cardValue, checkScore(cards))

/** Tries every reading of every diamond and every way of completing the side. */
function exhaustive(cards: StoneCard[], missing: number, pool: Card[], chosen: Card[] = []): number {
  if (cards.length > 0) {
    const [first, ...rest] = cards
    return Math.max(...readings(first).map((card) => exhaustive(rest, missing, pool, [...chosen, card])))
  }
  if (missing === 0) return pointsOf(chosen)
  return Math.max(
    -1,
    ...pool.map((card, index) => exhaustive([], missing - 1, pool.slice(index + 1), [...chosen, card])),
  )
}

const best = (ids: string, isSumOnly = false) => bestHand({ cards: cardsOf(ids), isSumOnly })!

describe('bestHand with diamonds', () => {
  it.each([
    ['7red 8red sapphire-1', 'runSameColor', 524],
    ['8red 9red pearl', 'runSameColor', 524],
    ['1blue 2blue topaz', 'runSameColor', 506],
    ['2blue 2red topaz', 'three', 406],
    ['7blue 7red pearl', 'three', 421],
    ['5blue 6red pearl', 'run', 318],
    ['1blue 9blue pearl', 'sameColor', 217],
    ['1blue 9red pearl', 'sum', 17],
    ['sapphire-1 pearl 9green', 'runSameColor', 524],
  ])('reads %s as %s', (ids, combo, points) => {
    expect(best(ids)).toMatchObject({ combo, points })
  })

  it('says what each diamond stands for, in the order given', () => {
    const hand = best('sapphire-1 7red 8red')
    expect(hand.cards.map(({ id, cardValue, color }) => [id, cardValue, color])).toEqual([
      ['sapphire-1', 9, 'red'],
      ['7red', 7, 'red'],
      ['8red', 8, 'red'],
    ])
  })

  it('counts only values on a nullified stone, diamonds at their highest', () => {
    expect(best('7red 8red 9red', true)).toMatchObject({ combo: 'sum', points: 24 })
    expect(best('1red topaz sapphire-1', true).points).toBe(13)
  })

  it('makes combinations of four', () => {
    expect(best('6red 7red 8red 9red').points).toBe(530)
    expect(best('6red 7red 8red 1red')).toMatchObject({ combo: 'sameColor', points: 222 })
    expect(best('4red 4blue 4green sapphire-1').points).toBe(416)
  })
})

describe('bestHand against an exhaustive search', () => {
  const DIAMONDS = ['pearl', 'topaz', 'sapphire-1']

  it.each([3, 4])('agrees on sides of %i cards', (size) => {
    for (let round = 0; round < 150; round++) {
      const cards = shuffle(deck)
      const diamonds = shuffle(DIAMONDS).slice(0, round % 3)
      const missing = round % 2 === 0 ? 0 : 1 + (round % 3 === 0 ? 1 : 0)
      const known = shuffle<StoneCard>([
        ...cardsOf(diamonds.join(' ')),
        ...cards.slice(0, size - missing - diamonds.length),
      ]).slice(0, size - missing)
      const pool = cards.slice(10, 10 + (round % 14))
      const expected = exhaustive(known, missing, pool)
      const found = bestHand({ cards: known, missing, pool })
      expect(found?.points ?? -1, JSON.stringify({ known, missing, pool })).toBe(expected)
      // The reading it reports must be worth what it claims.
      if (found && missing === 0) expect(pointsOf(found.cards)).toBe(found.points)
    }
  })
})
