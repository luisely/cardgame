import { describe, expect, it } from 'vitest'
import { createStones } from '@shared/createStones'
import { GameEngine } from '@shared/gameEngine'
import type { GameMode } from '@shared/mode'
import type { StoneCard } from '@shared/card'
import type { PlayerView } from '@shared/protocol'
import type { SpecialKind } from '@shared/specialCards'
import type { Stone } from '@shared/stone'
import { cuesBetween } from './cues'

function newMatch(mode: GameMode = 'classic') {
  const engine = new GameEngine((cards) => [...cards])
  engine.join('top', mode)
  engine.join('bottom')
  return engine
}

const names = (before: PlayerView | null, after: PlayerView, isHotseat?: boolean) =>
  cuesBetween(before, after, isHotseat).map((cue) => cue.sound)

describe('cuesBetween', () => {
  it('deals at the start and calls only who begins', () => {
    const engine = newMatch()
    expect(names(null, engine.viewFor('top'))).toEqual(['deal', 'turn'])
    expect(names(null, engine.viewFor('bottom'))).toEqual(['deal'])
    expect(names(null, engine.viewFor('top'), true)).toEqual(['deal'])
  })

  it('is silent when a running match is opened again, or nothing changed', () => {
    const engine = newMatch()
    engine.placeCard('top', 0, engine.viewFor('top').myHand[0].id)
    const view = engine.viewFor('bottom')
    expect(names(null, view)).toEqual([])
    expect(names(view, engine.viewFor('bottom'))).toEqual([])
  })

  it('lets both hear a play, and calls whoever is next', () => {
    const engine = newMatch()
    const before = { top: engine.viewFor('top'), bottom: engine.viewFor('bottom') }
    engine.placeCard('top', 0, before.top.myHand[0].id)
    expect(names(before.top, engine.viewFor('top'))).toEqual(['draw', 'place'])
    expect(names(before.bottom, engine.viewFor('bottom'))).toEqual(['draw', 'place', 'turn'])
    expect(names(before.top, engine.viewFor('top'), true)).toEqual(['draw', 'place'])
  })

  it('waits for the choice of a deck in the special mode', () => {
    const engine = newMatch('special')
    const start = engine.viewFor('bottom')
    const hand = engine.viewFor('top').myHand
    engine.placeCard('top', 0, hand[0].id)
    const placed = engine.viewFor('bottom')
    expect(names(start, placed)).toEqual(['place'])
    engine.drawCard('top', 'special')
    expect(names(placed, engine.viewFor('bottom'))).toEqual(['draw', 'turn'])
  })

  it('takes a card back without dealing again, even the first of the match', () => {
    const engine = newMatch('special')
    engine.placeCard('top', 0, engine.viewFor('top').myHand[0].id)
    const placed = engine.viewFor('bottom')
    engine.undoPlay('top')
    expect(names(placed, engine.viewFor('bottom'))).toEqual(['draw'])
  })

  it('moves a stone when it gets an owner, after the cards that decided it', () => {
    const before = newMatch().viewFor('top')
    const claim = (totalCardsStone: number): PlayerView => {
      const stones = createStones()
      stones[2] = { ...stones[2], winner: 'top', totalCardsStone }
      return { ...before, stones }
    }
    const delayOf = (view: PlayerView) => cuesBetween(before, view).find((cue) => cue.sound === 'stone')?.delay
    expect(delayOf(claim(3))).toBe(0)
    expect(delayOf(claim(6))).toBeGreaterThan(0.5)
  })

  it('celebrates a stone with its new owner, unless it ends the match', () => {
    const before = newMatch().viewFor('top')
    const stones = createStones()
    stones[2] = { ...stones[2], winner: 'top', totalCardsStone: 3 }
    const mine: PlayerView = { ...before, stones }
    expect(names(before, mine)).toEqual(['stone', 'prize'])
    expect(names(before, { ...mine, mySeat: 'bottom' }, true)).toEqual(['stone', 'prize'])
    expect(names({ ...before, mySeat: 'bottom', turn: 'bottom' }, { ...mine, mySeat: 'bottom', turn: 'bottom' })).toEqual(['stone'])
    expect(names(before, { ...mine, phase: 'finished', winner: 'top' })).toEqual(['stone', 'win'])
  })

  it('gives each kind of special card its own sound', () => {
    const start = newMatch('special').viewFor('top')
    const played = (kind: SpecialKind, overrides: Partial<PlayerView>): PlayerView => ({
      ...start,
      ...overrides,
      special: {
        ...start.special!,
        specialsPlayed: { top: 1, bottom: 0 },
        lastSpecial: { seat: 'top', kind },
        ...overrides.special,
      },
    })
    const onStone = (change: Partial<Stone>) => {
      const stones = createStones()
      stones[0] = { ...stones[0], ...change }
      return { stones }
    }
    const pearl: StoneCard = { id: 'pearl', special: 'pearl' }

    expect(names(start, played('pearl', onStone({ top: { cards: [pearl], points: 0 } })))).toEqual(['place', 'diamond'])
    expect(names(start, played('nullify', onStone({ spells: ['nullify'] })))).toEqual(['spell'])
    expect(names(start, played('odin', {}))).toEqual(['god'])
  })

  it('plays Nyx as the night falls, and does not take cards turned for cards played', () => {
    const engine = newMatch('special')
    engine.placeCard('top', 0, engine.viewFor('top').myHand[0].id)
    engine.drawCard('top', 'normal')
    const { special, hands, ...rest } = engine.snapshot()
    engine.restore({ ...rest, hands: { ...hands, bottom: [...hands.bottom, { id: 'nyx', special: 'nyx' }] }, special })
    const before = { top: engine.viewFor('top'), bottom: engine.viewFor('bottom') }
    engine.playSpecial('bottom', 'nyx', {})
    const cast = engine.viewFor('top')
    const mine = engine.viewFor('bottom')
    expect(names(before.top, cast)).toEqual([])
    expect(names(before.bottom, mine)).toEqual(['place'])
    engine.drawCard('bottom', 'normal')
    expect(names(mine, engine.viewFor('bottom'))).toEqual(['draw', 'god'])
    const dark = engine.viewFor('top')
    expect(names(cast, dark)).toEqual(['draw', 'god', 'turn'])
    engine.placeCard('top', 1, dark.myHand[0].id)
    const placed = engine.viewFor('top')
    expect(names(dark, placed)).toEqual(['place'])
    engine.drawCard('top', 'normal')
    expect(names(placed, engine.viewFor('top'))).toEqual(['draw'])
  })

  it('tells a win from a defeat, and celebrates either on a shared screen', () => {
    const before = newMatch().viewFor('top')
    const won: PlayerView = { ...before, phase: 'finished', winner: 'top' }
    const lost: PlayerView = { ...won, winner: 'bottom' }
    expect(names(before, won)).toEqual(['win'])
    expect(names(before, lost)).toEqual(['lose'])
    expect(names(before, lost, true)).toEqual(['win'])
    expect(names(won, won)).toEqual([])
    expect(names(null, { ...lost, stones: before.stones })).toEqual([])
  })

  it('calls nobody once the match is over, and deals again on a rematch', () => {
    const engine = newMatch()
    const start = engine.viewFor('bottom')
    engine.placeCard('top', 0, engine.viewFor('top').myHand[0].id)
    const over: PlayerView = { ...engine.viewFor('bottom'), phase: 'finished', winner: 'top' }
    expect(names(start, over)).not.toContain('turn')
    expect(names(over, start)).toEqual(['deal'])
  })
})
