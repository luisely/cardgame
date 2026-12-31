import { describe, expect, it } from 'vitest'
import { createStones } from '@shared/createStones'
import { GameEngine } from '@shared/gameEngine'
import type { GameMode } from '@shared/mode'
import type { PlayerView } from '@shared/protocol'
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

  it('calls nobody once the match is over, and deals again on a rematch', () => {
    const engine = newMatch()
    const start = engine.viewFor('bottom')
    engine.placeCard('top', 0, engine.viewFor('top').myHand[0].id)
    const over: PlayerView = { ...engine.viewFor('bottom'), phase: 'finished', winner: 'top' }
    expect(names(start, over)).not.toContain('turn')
    expect(names(over, start)).toEqual(['deal'])
  })
})
