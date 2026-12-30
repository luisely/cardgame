import { describe, it, expect } from 'vitest'
import { reducer, StoneAction } from './stoneReducer'
import { createStones } from './createStones'
import { checkScore } from './checkScore'
import { Card, CardColor } from './card'
import { Player } from './player'

const card = (cardValue: number, color: CardColor): Card => ({
  id: `${cardValue}${color}`,
  cardValue,
  color,
})

const add = (stoneIndex: number, c: Card, player: Player): StoneAction => ({
  type: 'ADD_CARD',
  payload: { stoneIndex, card: c, player },
})

const playAll = (plays: Array<[Card, Player]>) =>
  plays.reduce((state, [c, p]) => reducer(state, add(0, c, p)), createStones())

describe('stone reducer', () => {
  it('adds a card: updates points, keeps it sorted and counts it', () => {
    const state = reducer(createStones(), add(0, card(5, 'red'), 'top'))
    expect(state[0].top.cards).toHaveLength(1)
    expect(state[0].top.points).toBe(5)
    expect(state[0].totalCardsStone).toBe(1)
    expect(state[0].winner).toBeNull()
  })

  it('adds the combination bonus once a side has 3 cards', () => {
    // red 1,2,3 => sum 6 + sequence-same-color 500 = 506
    const state = playAll([
      [card(1, 'red'), 'top'],
      [card(3, 'red'), 'top'],
      [card(2, 'red'), 'top'],
    ])
    expect(state[0].top.points).toBe(506)
    expect(state[0].top.cards.map((c) => c.id)).toEqual([card(1, 'red'), card(2, 'red'), card(3, 'red')].map((c) => c.id))
  })

  it('decides the stone winner when both sides are full', () => {
    const state = playAll([
      [card(1, 'red'), 'top'],
      [card(2, 'red'), 'top'],
      [card(3, 'red'), 'top'], // 506
      [card(1, 'blue'), 'bottom'],
      [card(1, 'green'), 'bottom'],
      [card(1, 'zinc'), 'bottom'], // three of a kind: sum 3 + 400 = 403
    ])
    expect(state[0].totalCardsStone).toBe(6)
    expect(state[0].top.points).toBe(506)
    expect(state[0].bottom.points).toBe(403)
    expect(state[0].winner).toBe('top')
  })

  it('breaks a points tie in favour of whoever completed the stone first', () => {
    const state = playAll([
      [card(1, 'red'), 'top'],
      [card(3, 'green'), 'top'],
      [card(9, 'zinc'), 'top'], // no combo, sum 13 — top completes first
      [card(2, 'blue'), 'bottom'],
      [card(4, 'green'), 'bottom'],
      [card(7, 'orange'), 'bottom'], // no combo, sum 13
    ])
    expect(state[0].top.points).toBe(13)
    expect(state[0].bottom.points).toBe(13)
    expect(state[0].firstToComplete).toBe('top')
    expect(state[0].winner).toBe('top')
  })

  it('gives a tied stone to bottom when bottom completed it first', () => {
    const state = playAll([
      [card(2, 'blue'), 'bottom'],
      [card(4, 'green'), 'bottom'],
      [card(7, 'orange'), 'bottom'], // bottom completes first, sum 13
      [card(1, 'red'), 'top'],
      [card(3, 'green'), 'top'],
      [card(9, 'zinc'), 'top'], // sum 13
    ])
    expect(state[0].top.points).toBe(13)
    expect(state[0].bottom.points).toBe(13)
    expect(state[0].firstToComplete).toBe('bottom')
    expect(state[0].winner).toBe('bottom')
  })

  it('tracks who completed first even when points decide the stone', () => {
    const state = playAll([
      [card(1, 'blue'), 'bottom'],
      [card(1, 'green'), 'bottom'],
      [card(1, 'zinc'), 'bottom'], // bottom fills first: three of a kind, 403
      [card(1, 'red'), 'top'],
      [card(2, 'red'), 'top'],
      [card(3, 'red'), 'top'], // top fills second but scores 506
    ])
    expect(state[0].firstToComplete).toBe('bottom')
    // points still take precedence over the completion order
    expect(state[0].winner).toBe('top')
  })

  it('never leaves a resolved stone without an owner', () => {
    const state = playAll([
      [card(1, 'red'), 'top'],
      [card(3, 'green'), 'top'],
      [card(9, 'zinc'), 'top'],
      [card(2, 'blue'), 'bottom'],
      [card(4, 'green'), 'bottom'],
      [card(7, 'orange'), 'bottom'],
    ])
    expect(state[0].totalCardsStone).toBe(6)
    expect(state[0].winner).not.toBeNull()
  })

  it('RESET returns a fresh, empty board', () => {
    const played = reducer(createStones(), add(0, card(5, 'red'), 'top'))
    const reset = reducer(played, { type: 'RESET' })
    expect(reset[0].top.cards).toHaveLength(0)
    expect(reset[0].top.points).toBe(0)
    expect(reset[0].totalCardsStone).toBe(0)
    expect(reset[0].winner).toBeNull()
    expect(reset[0].firstToComplete).toBeNull()
  })
})

describe('same combination bonus — the higher card sum decides the winner', () => {
  type SumScenario = {
    name: string
    bonus: number
    top: Card[]
    bottom: Card[]
    topPoints: number
    bottomPoints: number
  }

  const scenarios: SumScenario[] = [
    {
      name: 'sequence of the same color (500)',
      bonus: 500,
      top: [card(4, 'red'), card(5, 'red'), card(6, 'red')], // 15 + 500
      bottom: [card(1, 'blue'), card(2, 'blue'), card(3, 'blue')], // 6 + 500
      topPoints: 515,
      bottomPoints: 506,
    },
    {
      name: 'three of a kind (400) — 4,4,4 beats 3,3,3',
      bonus: 400,
      top: [card(4, 'green'), card(4, 'red'), card(4, 'zinc')], // 12 + 400
      bottom: [card(3, 'blue'), card(3, 'green'), card(3, 'orange')], // 9 + 400
      topPoints: 412,
      bottomPoints: 409,
    },
    {
      name: 'sequence with mixed colors (300)',
      bonus: 300,
      top: [card(5, 'red'), card(6, 'blue'), card(7, 'green')], // 18 + 300
      bottom: [card(1, 'blue'), card(2, 'green'), card(3, 'red')], // 6 + 300
      topPoints: 318,
      bottomPoints: 306,
    },
    {
      name: 'same color without a sequence (200)',
      bonus: 200,
      top: [card(3, 'red'), card(5, 'red'), card(9, 'red')], // 17 + 200
      bottom: [card(1, 'blue'), card(2, 'blue'), card(4, 'blue')], // 7 + 200
      topPoints: 217,
      bottomPoints: 207,
    },
    {
      name: 'no combination — pure sum (0)',
      bonus: 0,
      top: [card(4, 'green'), card(7, 'red'), card(9, 'zinc')], // 20 + 0
      bottom: [card(1, 'blue'), card(3, 'green'), card(8, 'orange')], // 12 + 0
      topPoints: 20,
      bottomPoints: 12,
    },
  ]

  it.each(scenarios)(
    '$name: same bonus on both sides, higher sum wins',
    ({ bonus, top, bottom, topPoints, bottomPoints }) => {
      // both hands earn the identical combination bonus...
      expect(checkScore(top)).toBe(bonus)
      expect(checkScore(bottom)).toBe(bonus)

      // ...so only the card sum breaks the tie (top is the higher sum here)
      const state = playAll([
        ...top.map((c): [Card, Player] => [c, 'top']),
        ...bottom.map((c): [Card, Player] => [c, 'bottom']),
      ])

      expect(state[0].top.points).toBe(topPoints)
      expect(state[0].bottom.points).toBe(bottomPoints)
      expect(state[0].winner).toBe('top')
    },
  )
})
