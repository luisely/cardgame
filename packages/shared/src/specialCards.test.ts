import { describe, it, expect } from 'vitest'
import { canClaimStone } from './claimStone'
import { createStones, isSideComplete } from './createStones'
import type { Player } from './player'
import { findSapphires, listSpecialMoves, SPECIAL_DECK, type SpecialContext, type SpecialKind, type SpellKind } from './specialCards'
import type { Stone } from './stone'
import { reducer } from './stoneReducer'
import { normalCard, stoneCard } from './testCards'

function put(stones: Stone[], stoneIndex: number, player: Player, ids: string) {
  return ids.split(' ').reduce(
    (current, id) =>
      reducer(current, { type: 'ADD_CARD', payload: { stoneIndex, card: stoneCard(id), player, isManual: true } }),
    stones,
  )
}
const cast = (stones: Stone[], stoneIndex: number, spell: SpellKind) =>
  reducer(stones, { type: 'CAST_SPELL', payload: { stoneIndex, spell } })
const remove = (stones: Stone[], stoneIndex: number, player: Player, cardId: string) =>
  reducer(stones, { type: 'REMOVE_CARD', payload: { stoneIndex, player, cardId } })
const claim = (stones: Stone[], stoneIndex: number, player: Player) =>
  reducer(stones, { type: 'CLAIM_STONE', payload: { stoneIndex, player } })

const moves = (kind: SpecialKind, stones: Stone[], context: Partial<SpecialContext> = {}) =>
  listSpecialMoves(kind, {
    stones,
    player: 'top',
    specialsPlayed: { top: 0, bottom: 0 },
    hasSapphire: findSapphires(stones),
    drawable: 40,
    ...context,
  })

/** Stone 1 full for top, stone 2 claimed, a card of each player on stone 3. */
function board() {
  let stones = put(createStones(), 0, 'top', '1red 2red 3red')
  stones = claim(put(put(stones, 1, 'top', '4red'), 1, 'bottom', '4blue'), 1, 'bottom')
  return put(put(stones, 2, 'top', '5red'), 2, 'bottom', '5blue pearl')
}

describe('special deck', () => {
  it('has eleven cards, two of them sapphires', () => {
    expect(SPECIAL_DECK).toHaveLength(11)
    expect(new Set(SPECIAL_DECK.map((card) => card.id)).size).toBe(11)
    expect(SPECIAL_DECK.filter((card) => card.special === 'sapphire')).toHaveLength(2)
  })
})

describe('listSpecialMoves', () => {
  it('plays diamonds where a card of mine still fits', () => {
    for (const kind of ['sapphire', 'pearl', 'topaz'] as const) {
      expect(moves(kind, board()).map((move) => move.stoneIndex)).toEqual([2, 3, 4, 5, 6])
    }
  })

  it('refuses a second sapphire to the same player only', () => {
    const stones = put(board(), 3, 'top', 'sapphire-1')
    expect(moves('sapphire', stones)).toEqual([])
    expect(moves('sapphire', stones, { player: 'bottom' })).not.toEqual([])
  })

  it('counts a sapphire on a claimed stone, and not one that left the table', () => {
    const stones = put(board(), 3, 'top', 'sapphire-1')
    expect(moves('sapphire', claim(stones, 3, 'top'))).toEqual([])
    expect(moves('sapphire', remove(stones, 3, 'top', 'sapphire-1'))).not.toEqual([])
  })

  it('casts spells on any stone without an owner, once each', () => {
    const stones = cast(board(), 0, 'nullify')
    expect(moves('nullify', stones).map((move) => move.stoneIndex)).toEqual([2, 3, 4, 5, 6])
    expect(moves('symmetry', stones).map((move) => move.stoneIndex)).toEqual([0, 2, 3, 4, 5, 6])
  })

  it('lets Ares discard any card of the opponent on an open stone', () => {
    expect(moves('ares', board())).toEqual([
      { stoneIndex: 2, cardId: '5blue' },
      { stoneIndex: 2, cardId: 'pearl' },
    ])
  })

  it('lets Loki take normal cards only, to a stone where they fit', () => {
    const found = moves('loki', board())
    expect(new Set(found.map((move) => move.cardId))).toEqual(new Set(['5blue']))
    expect(found.map((move) => move.toStoneIndex)).toEqual([2, 3, 4, 5, 6])
  })

  it('lets Odin discard a card of mine or move it to another stone', () => {
    const found = moves('odin', board()).filter((move) => move.cardId === '5red')
    expect(found.map((move) => move.toStoneIndex)).toEqual([undefined, 3, 4, 5, 6])
    expect(moves('odin', board()).some((move) => move.cardId === '4red')).toBe(false)
  })

  it('needs something to draw for Hermes', () => {
    expect(moves('hermes', board())).toEqual([{}])
    expect(moves('hermes', board(), { drawable: 0 })).toEqual([])
  })

  it('needs a card of the opponent without an owner for Nyx', () => {
    expect(moves('nyx', board())).toEqual([{}])
    // Only the claimed stone has cards of bottom.
    const decided = claim(put(createStones(), 1, 'bottom', '4blue'), 1, 'bottom')
    expect(moves('nyx', decided)).toEqual([])
  })

  it('keeps a player at most one special card ahead', () => {
    expect(moves('pearl', board(), { specialsPlayed: { top: 1, bottom: 1 } })).not.toEqual([])
    expect(moves('pearl', board(), { specialsPlayed: { top: 2, bottom: 1 } })).toEqual([])
  })
})

describe('stones in the special mode', () => {
  it('stay open when full, until whoever is ahead claims them', () => {
    const stones = put(put(createStones(), 0, 'top', '1red 5blue 9red'), 0, 'bottom', '7red 8red 9green')
    expect(stones[0].winner).toBeNull()
    expect(canClaimStone(stones, 0, 'top')).toBe(false)
    expect(canClaimStone(stones, 0, 'bottom')).toBe(true)
  })

  it('go to whoever completed first on a tie', () => {
    const stones = put(put(createStones(), 0, 'bottom', '1red 5blue 9red'), 0, 'top', '1blue 5red 9blue')
    expect(canClaimStone(stones, 0, 'top')).toBe(false)
    expect(canClaimStone(stones, 0, 'bottom')).toBe(true)
  })

  it('hand the tie over when the first to complete loses a card', () => {
    let stones = put(put(createStones(), 0, 'bottom', '1red 5blue 9red'), 0, 'top', '1blue 5red 9blue')
    stones = put(remove(stones, 0, 'bottom', '9red'), 0, 'bottom', '9green')
    expect(stones[0].firstToComplete).toBe('top')
    expect(canClaimStone(stones, 0, 'top')).toBe(true)
  })

  it('restart the race and drop the bonus when symmetry reopens them', () => {
    const stones = cast(put(createStones(), 0, 'top', '7red 8red 9red'), 0, 'symmetry')
    expect(isSideComplete(stones[0], 'top')).toBe(false)
    expect(stones[0]).toMatchObject({ firstToComplete: null, top: { points: 24 } })
    expect(put(stones, 0, 'top', '6red')[0]).toMatchObject({ firstToComplete: 'top', top: { points: 530 } })
  })

  it('count only values once nullified, with symmetry too', () => {
    let stones = cast(put(createStones(), 0, 'top', '7red 8red 9red'), 0, 'nullify')
    expect(stones[0].top.points).toBe(24)
    stones = put(cast(stones, 0, 'symmetry'), 0, 'top', '6red')
    expect(stones[0].top.points).toBe(30)
  })

  it('keep a sapphire useful for the opponent in the proof of a claim', () => {
    // Every 7 red run is dead without the sapphire: 9red lies elsewhere and 6red too.
    const elsewhere = put(createStones(), 1, 'top', '9red 6red')
    const full = put(elsewhere, 0, 'top', '1green 1blue 1red')
    expect(canClaimStone(put(full, 0, 'bottom', '7red 8red'), 0, 'top')).toBe(true)
    expect(canClaimStone(put(full, 0, 'bottom', '7red sapphire-1'), 0, 'top')).toBe(false)
  })

  it('treat discarded cards as seen', () => {
    const stones = put(put(createStones(), 0, 'top', '1green 1blue 1red'), 0, 'bottom', '8red 9red')
    expect(canClaimStone(stones, 0, 'top')).toBe(false)
    expect(canClaimStone(stones, 0, 'top', [normalCard('7red')])).toBe(true)
  })
})
