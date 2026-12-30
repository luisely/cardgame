import { describe, it, expect } from 'vitest'
import type { Card, CardColor } from './card'
import { canClaimStone, findClaimableStones } from './claimStone'
import { createStones } from './createStones'
import { deck } from './deck'
import type { Player } from './player'
import type { Stone } from './stone'
import { reducer } from './stoneReducer'
import { canAct, canPlaceCard, turnAfterClaiming, turnAfterPlacing } from './turn'

const card = (id: string): Card => ({ id, cardValue: Number(id[0]), color: id.slice(1) as CardColor })

/** Plays cards such as '7red 8red' on one side of a stone. */
function put(stones: Stone[], stoneIndex: number, player: Player, ids: string): Stone[] {
  return ids
    .split(' ')
    .filter(Boolean)
    .reduce(
      (current, id) => reducer(current, { type: 'ADD_CARD', payload: { stoneIndex, card: card(id), player } }),
      stones,
    )
}

/** Stone 0 contested by top (complete) and bottom; `elsewhere` lies on other stones. */
function contest(top: string, bottom: string, elsewhere = '') {
  let stones = put(put(createStones(), 0, 'top', top), 0, 'bottom', bottom)
  elsewhere
    .split(' ')
    .filter(Boolean)
    .forEach((id, index) => {
      stones = put(stones, 1 + Math.floor(index / 3), 'bottom', id)
    })
  return stones
}

const claims = (top: string, bottom: string, elsewhere?: string) => canClaimStone(contest(top, bottom, elsewhere), 0, 'top')

const allOfValue = (value: number) => deck.filter((c) => c.cardValue === value).map((c) => c.id)

describe('canClaimStone', () => {
  it('accepts a run the opponent can only answer with a lower one', () => {
    expect(claims('7red 8blue 9green', '3red 4blue')).toBe(true)
  })

  it('refuses while the opponent can still make a run of one colour', () => {
    expect(claims('7red 8blue 9green', '3red 4red')).toBe(false)
    expect(claims('7red 8blue 9green', '3red 4red', '2red')).toBe(false)
    expect(claims('7red 8blue 9green', '3red 4red', '2red 5red')).toBe(true)
  })

  it('three of a kind only fears the card that completes the run of one colour', () => {
    expect(claims('4red 4blue 4green', '8red 9blue')).toBe(true)
    expect(claims('4red 4blue 4green', '8red 9red', '7blue')).toBe(false)
    expect(claims('4red 4blue 4green', '8red 9red', '7red')).toBe(true)
  })

  it('a side weaker than a run needs every card that would complete one', () => {
    // 26 against 8-9 of different colours: any 7 makes a run, whatever its colour.
    const sevens = allOfValue(7)
    expect(claims('9red 9green 8orange', '8blue 9orange', sevens.slice(1).join(' '))).toBe(false)
    expect(claims('9red 9green 8orange', '8blue 9orange', sevens.join(' '))).toBe(true)
  })

  it('treats an equal score as won, since the claimer completed first', () => {
    // The 9blue is still out there and would make 26 as well, or the very same run.
    expect(claims('9red 9green 8orange', '8blue 9orange', allOfValue(7).join(' '))).toBe(true)
    expect(claims('7red 8red 9red', '7blue 8blue')).toBe(true)
  })

  it('needs no card from the opponent when nothing can beat the claim', () => {
    expect(claims('7red 8red 9red', '')).toBe(true)
    expect(claims('6red 7red 8red', '')).toBe(false)
  })

  it('needs the claimer to be complete and the opponent not to be', () => {
    expect(claims('8red 9red', '1blue')).toBe(false)
    expect(claims('7red 8red 9red', '1blue 2green 9zinc')).toBe(false)
  })

  it('refuses a stone that already has an owner', () => {
    const stones = reducer(contest('7red 8red 9red', '1blue'), {
      type: 'CLAIM_STONE',
      payload: { stoneIndex: 0, player: 'top' },
    })
    expect(stones[0].winner).toBe('top')
    expect(findClaimableStones(stones, 'top')).toEqual([])
  })

  it('agrees with scoring every possible answer one by one', () => {
    const stones = contest('2red 3blue 4green', '1zinc 9zinc', '5zinc 6zinc')
    const onTable = new Set(stones.flatMap((s) => [...s.top.cards, ...s.bottom.cards]).map((c) => c.id))
    const loses = deck
      .filter((c) => !onTable.has(c.id))
      .every((c) => put(stones, 0, 'bottom', c.id)[0].winner === 'top')
    expect(canClaimStone(stones, 0, 'top')).toBe(loses)
  })
})

describe('turns once stones can be closed', () => {
  /** Every stone is top's except the last, which is open for bottom but not for top. */
  function topIsStuck(topCards: string) {
    const stones = createStones().map<Stone>((stone, index) => ({
      ...stone,
      winner: ([0, 2, 5].includes(index) ? 'top' : 'bottom') as Player,
    }))
    stones[6] = createStones()[6]
    return put(stones, 6, 'top', topCards)
  }

  it('closes a claimed stone to both players', () => {
    const stones = createStones().map((stone) => ({ ...stone, winner: 'top' as Player }))
    expect(canPlaceCard(stones, 'bottom')).toBe(false)
  })

  it('passes over a player with nowhere to play and nothing to claim', () => {
    const stones = topIsStuck('1red 3blue 5green')
    expect(canAct(stones, 'top')).toBe(false)
    expect(turnAfterPlacing(stones, 'bottom')).toBe('bottom')
    expect(turnAfterClaiming(stones, 'top')).toBe('bottom')
  })

  it('still gives the turn to a player who can only claim', () => {
    const stones = topIsStuck('7red 8red 9red')
    expect(canPlaceCard(stones, 'top')).toBe(false)
    expect(turnAfterPlacing(stones, 'bottom')).toBe('top')
  })

  it('alternates as usual otherwise', () => {
    expect(turnAfterPlacing(createStones(), 'top')).toBe('bottom')
    expect(turnAfterClaiming(createStones(), 'top')).toBe('top')
  })
})
