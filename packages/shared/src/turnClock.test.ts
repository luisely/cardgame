import { describe, expect, it } from 'vitest'
import type { AnyCard } from './card'
import { createStones } from './createStones'
import { GameEngine, type EngineSnapshot } from './gameEngine'
import type { GameMode } from './mode'
import type { Seat } from './protocol'
import { SPECIAL_DECK } from './specialCards'
import { reducer } from './stoneReducer'
import { normalCard, stoneCard } from './testCards'

const identity = <T,>(cards: readonly T[]) => [...cards]
const ID = { top: 'player-one', bottom: 'player-two' }
const ids = (cards: AnyCard[]) => cards.map((card) => card.id)
const hand = (list: string) =>
  list.split(' ').map((id): AnyCard => (/^\d/.test(id) ? normalCard(id) : SPECIAL_DECK.find((card) => card.id === id)!))

const onStones = (...sides: Array<[number, Seat, string]>) =>
  sides
    .flatMap(([stoneIndex, player, list]) => list.split(' ').map((id) => ({ stoneIndex, player, card: stoneCard(id) })))
    .reduce((stones, play) => reducer(stones, { type: 'ADD_CARD', payload: { ...play, isManual: true } }), createStones())

/** A match against the clock, whose time only passes when told to. */
function start(mode: GameMode = 'classic', changes: Partial<EngineSnapshot> = {}) {
  let now = 1_000_000
  const engine = new GameEngine(identity, () => now)
  engine.join(ID.top, mode, undefined, true)
  engine.join(ID.bottom)
  engine.restore({ ...engine.snapshot(), ...changes })
  engine.join(ID.top)
  engine.join(ID.bottom)
  const wait = (seconds: number) => (now += seconds * 1000)
  /** Nobody does a thing until the turn runs out. */
  const expire = () => {
    now = engine.deadline()!
    expect(engine.timeOut()).toBe(true)
  }
  const clock = () => engine.viewFor('top').clock!
  return { engine, wait, expire, clock }
}

describe('turn clock', () => {
  it('is only there when asked for by whoever opens the room', () => {
    const engine = new GameEngine(identity)
    engine.join(ID.top)
    engine.join(ID.bottom, 'classic', undefined, true)
    expect(engine.viewFor('top').clock).toBeNull()
    expect(engine.deadline()).toBeNull()
    expect(engine.timeOut()).toBe(false)
  })

  it.each([
    ['classic', 60],
    ['special', 90],
  ] as const)('gives a %s turn %i seconds', (mode, seconds) => {
    const { engine, wait, clock } = start(mode)
    expect(clock()).toMatchObject({ limit: seconds, remaining: seconds * 1000 })
    wait(10)
    expect(clock().remaining).toBe((seconds - 10) * 1000)
    wait(seconds - 10)
    // A play sent at the last moment may still be on its way.
    expect(clock().remaining).toBe(0)
    expect(engine.timeOut()).toBe(false)
  })

  it('starts over with each turn', () => {
    const { engine, wait, clock } = start()
    wait(40)
    engine.placeCard(ID.top, 0, '1red')
    expect(clock().remaining).toBe(60_000)
  })

  it('lasts for all the steps of a turn, and taking a play back gains no time', () => {
    const { engine, wait, clock } = start('special')
    wait(30)
    engine.placeCard(ID.top, 0, '1red')
    expect(clock().remaining).toBe(60_000)
    engine.undoPlay(ID.top)
    expect(clock().remaining).toBe(60_000)
    engine.placeCard(ID.top, 0, '1red')
    engine.drawCard(ID.top, 'normal')
    expect(clock().remaining).toBe(90_000)
  })

  it('survives the room going to sleep', () => {
    const { engine, wait } = start()
    wait(20)
    const resumed = new GameEngine(identity)
    resumed.restore(JSON.parse(JSON.stringify(engine.snapshot())) as EngineSnapshot)
    expect(resumed.deadline()).toBe(engine.deadline())
  })

  it('stops while both players are away, and not for one', () => {
    const { engine, wait, clock } = start()
    wait(50)
    engine.setConnected('top', false)
    expect(engine.deadline()).not.toBeNull()
    engine.setConnected('bottom', false)
    expect(engine.deadline()).toBeNull()
    wait(5000)
    engine.join(ID.bottom)
    expect(clock().remaining).toBe(60_000)
  })
})

describe('a turn that runs out', () => {
  it('plays the weakest card where the player has the fewest', () => {
    const { engine, expire } = start('classic', {
      hands: { top: hand('3red 8blue'), bottom: hand('1blue') },
      stones: onStones([0, 'top', '7red 7blue'], [1, 'top', '5red'], [2, 'bottom', '5blue']),
    })
    expire()
    const view = engine.viewFor('top')
    expect(ids(view.stones[2].top.cards)).toEqual(['3red'])
    expect(view).toMatchObject({ turn: 'bottom', clock: { timedOut: 'top', missed: { top: 1, bottom: 0 }, remaining: 60_000 } })
    expect(view.myHand).toHaveLength(2)
  })

  it('draws a normal card in the special mode, and keeps the special ones', () => {
    const { engine, expire } = start('special', { hands: { top: hand('4red pearl'), bottom: hand('1blue') } })
    expire()
    const view = engine.viewFor('top')
    expect(ids(view.stones[0].top.cards)).toEqual(['4red'])
    expect(ids(view.myHand)).toContain('pearl')
    expect(view).toMatchObject({ turn: 'bottom', special: { step: 'play', deckCount: 11 } })
  })

  it('keeps a play already made, and only draws', () => {
    const { engine, expire } = start('special')
    engine.placeCard(ID.top, 4, '5red')
    expire()
    const { stones, turn } = engine.viewFor('top')
    expect(stones.flatMap((stone) => ids(stone.top.cards))).toEqual(['5red'])
    expect(turn).toBe('bottom')
  })

  it('finishes what Hermes asks for, from either step', () => {
    for (const draws of [0, 3]) {
      const { engine, expire } = start('special', { hands: { top: hand('4red 5red hermes'), bottom: hand('1blue') } })
      engine.playSpecial(ID.top, 'hermes', {})
      for (let i = 0; i < draws; i++) engine.drawCard(ID.top, 'special')
      expire()
      const view = engine.viewFor('top')
      expect(view).toMatchObject({ turn: 'bottom', special: { step: 'play' } })
      expect(view.myHand).toHaveLength(3)
    }
  })

  it('passes for who has no normal card', () => {
    const { engine, expire } = start('special', { hands: { top: hand('pearl'), bottom: hand('1blue') } })
    expire()
    expect(engine.viewFor('bottom')).toMatchObject({ turn: 'bottom', special: { passedBy: 'top' } })
  })

  it('claims for who can do nothing else in the classic mode', () => {
    // Every side of top is full, and the first stone is beyond the reach of bottom.
    const { engine, expire } = start('classic', {
      hands: { top: hand('1zinc'), bottom: hand('1blue') },
      stones: onStones(
        [0, 'top', '7red 8red 9red'],
        ...[1, 2, 3, 4, 5, 6].map((index): [number, Seat, string] => [index, 'top', `${index}blue ${index}green ${index + 2}orange`]),
      ),
    })
    expire()
    expect(engine.viewFor('top').stones[0].winner).toBe('top')
    expect(engine.turn).toBe('bottom')
  })

  it('loses the match at the third in a row', () => {
    const { engine, expire, clock } = start()
    for (const card of ['7red', '8red']) {
      expire()
      expect(engine.turn).toBe('bottom')
      expect(engine.viewFor('bottom').myHand.some(({ id }) => id === card)).toBe(true)
      engine.placeCard(ID.bottom, 6, card)
    }
    expect(clock()).toMatchObject({ missed: { top: 2, bottom: 0 }, timedOut: null })
    expire()
    expect(engine.viewFor('bottom')).toMatchObject({ phase: 'finished', winner: 'bottom', clock: { forfeitedBy: 'top' } })
    expect(engine.deadline()).toBeNull()

    expect(engine.rematch(ID.top)).toEqual({ ok: true })
    expect(engine.winner()).toBe('')
    expect(clock()).toMatchObject({ missed: { top: 0, bottom: 0 }, forfeitedBy: null, remaining: 60_000 })
  })

  it('is forgiven once the player finishes a turn, and not just by playing and taking it back', () => {
    const { engine, expire, clock } = start('special')
    const bottomPlays = () => {
      engine.placeCard(ID.bottom, 6, ids(engine.viewFor('bottom').myHand)[0])
      engine.drawCard(ID.bottom, 'normal')
    }
    expire()
    bottomPlays()
    const [card] = ids(engine.viewFor('top').myHand)
    engine.placeCard(ID.top, 5, card)
    engine.undoPlay(ID.top)
    expect(clock().missed.top).toBe(1)
    engine.placeCard(ID.top, 5, card)
    engine.drawCard(ID.top, 'normal')
    expect(clock().missed.top).toBe(0)
  })

  it('always moves the match on, whatever the position', () => {
    for (const mode of ['classic', 'special'] as const) {
      for (let match = 0; match < 40; match++) {
        let now = 0
        const engine = new GameEngine(undefined, () => now)
        engine.join(ID.top, mode, undefined, true)
        engine.join(ID.bottom)
        let turns = 0
        while (engine.phase === 'playing') {
          expect(++turns).toBeLessThan(200)
          const before = engine.deadline()!
          now = before
          expect(engine.timeOut()).toBe(true)
          // Forgiven, to get to the end of the match by playing.
          const state = engine.snapshot()
          if (state.phase !== 'playing') break
          expect(engine.deadline()).toBeGreaterThan(before)
          engine.restore({ ...state, clock: { ...state.clock!, missed: { top: 0, bottom: 0 } } })
        }
        expect(engine.winner()).not.toBe('')
        expect(engine.viewFor('top').clock!.forfeitedBy).toBeNull()
      }
    }
  })
})
