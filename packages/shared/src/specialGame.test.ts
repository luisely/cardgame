import { describe, it, expect } from 'vitest'
import type { AnyCard } from './card'
import { findClaimableStones } from './claimStone'
import { deck, shuffle } from './deck'
import { isFaceDown } from './faceDown'
import { LONG_STONE_COUNT, STONE_COUNT } from './createStones'
import { GameEngine, type EngineSnapshot } from './gameEngine'
import type { Seat } from './protocol'
import { isNormal, isSpecial, listSpecialMoves, SPECIAL_DECK, type SpecialCard } from './specialCards'
import { reducer } from './stoneReducer'
import { createStones } from './createStones'
import { normalCard, stoneCard } from './testCards'
import { isOpenFor } from './turn'

const identity = <T,>(cards: readonly T[]) => [...cards]
const ID = { top: 'player-one', bottom: 'player-two' }
const special = (id: string) => SPECIAL_DECK.find((card) => card.id === id)!
const anyCard = (id: string): AnyCard => (/^\d/.test(id) ? normalCard(id) : special(id))
const hand = (ids: string) => ids.split(' ').filter(Boolean).map(anyCard)

function start(order = identity) {
  const engine = new GameEngine(order)
  engine.join(ID.top, 'special')
  engine.join(ID.bottom)
  return engine
}

type Setup = Partial<Omit<EngineSnapshot, 'hands' | 'special'>> & {
  top?: string
  bottom?: string
  special?: Partial<NonNullable<EngineSnapshot['special']>>
}

/** A match with chosen hands. Top plays. */
function setUp({ top = '1red 2red', bottom = '1blue 2blue', special: extra, ...rest }: Setup) {
  const engine = start()
  const base = engine.snapshot()
  engine.restore({
    ...base,
    ...rest,
    hands: { top: hand(top), bottom: hand(bottom) },
    special: { ...base.special!, ...extra },
  })
  return engine
}

const onStone = (stoneIndex: number, player: Seat, ids: string, stones = createStones()) =>
  ids.split(' ').reduce(
    (current, id) =>
      reducer(current, { type: 'ADD_CARD', payload: { stoneIndex, player, card: stoneCard(id), isManual: true } }),
    stones,
  )

const ids = (cards: AnyCard[]) => cards.map((card) => card.id)

describe('special mode setup', () => {
  it('is chosen by the first player, whatever the second asks for', () => {
    expect(start().viewFor('bottom').mode).toBe('special')
    const classic = new GameEngine(identity)
    classic.join(ID.top)
    classic.join(ID.bottom, 'special')
    expect(classic.viewFor('top')).toMatchObject({ mode: 'classic', special: null })
  })

  it('deals seven normal cards to each', () => {
    const view = start().viewFor('top')
    expect(view.myHand).toHaveLength(7)
    expect(view.myHand.every(isNormal)).toBe(true)
    expect(view).toMatchObject({ opponentHandCount: 7, deckCount: 40, special: { deckCount: 11, step: 'play' } })
  })

  it('survives a rematch', () => {
    const engine = setUp({ phase: 'finished' })
    engine.join(ID.top)
    engine.join(ID.bottom)
    expect(engine.rematch(ID.top)).toEqual({ ok: true })
    expect(engine.viewFor('top')).toMatchObject({ mode: 'special', special: { deckCount: 11 } })
  })
})

describe('drawing', () => {
  it('waits for the choice of a deck before the turn passes', () => {
    const engine = start()
    expect(engine.placeCard(ID.top, 0, '1red')).toEqual({ ok: true })
    expect(engine.viewFor('top')).toMatchObject({ turn: 'top', special: { step: 'draw' } })
    expect(engine.placeCard(ID.top, 0, '2red')).toEqual({ ok: false, error: 'wrong-step' })
    expect(engine.drawCard(ID.bottom, 'normal')).toEqual({ ok: false, error: 'not-your-turn' })

    expect(engine.drawCard(ID.top, 'special')).toEqual({ ok: true })
    expect(engine.viewFor('top')).toMatchObject({ turn: 'bottom', special: { step: 'play', deckCount: 10 } })
    expect(ids(engine.viewFor('top').myHand)).toContain('sapphire-1')
    expect(engine.viewFor('bottom')).toMatchObject({ opponentHandCount: 7, special: { opponentSpecialCount: 1 } })
  })

  it('still waits when only one deck is left, and skips it when none is', () => {
    const oneDeck = setUp({ special: { deck: [] } })
    oneDeck.placeCard(ID.top, 0, '1red')
    expect(oneDeck.viewFor('top')).toMatchObject({ turn: 'top', special: { step: 'draw', canUndo: true } })
    expect(oneDeck.drawCard(ID.top, 'special')).toEqual({ ok: false, error: 'deck-empty' })
    oneDeck.drawCard(ID.top, 'normal')
    expect(oneDeck.viewFor('top')).toMatchObject({ turn: 'bottom', deckCount: 39 })

    const noDeck = setUp({ deck: [], special: { deck: [] } })
    noDeck.placeCard(ID.top, 0, '1red')
    expect(noDeck.viewFor('top').turn).toBe('bottom')
    expect(noDeck.viewFor('top').myHand).toHaveLength(1)
  })

  it('is refused outside its step', () => {
    expect(start().drawCard(ID.top, 'normal')).toEqual({ ok: false, error: 'wrong-step' })
  })
})

describe('playing special cards', () => {
  it('refuses cards not held, illegal targets, a second sapphire and going two ahead', () => {
    const play = (setup: Setup, id: string, move = {}) => setUp(setup).playSpecial(ID.top, id, move)
    const at = { stoneIndex: 0 }
    expect(play({}, 'pearl', at)).toEqual({ ok: false, error: 'card-not-in-hand' })
    expect(play({ top: 'pearl' }, 'pearl')).toEqual({ ok: false, error: 'invalid-target' })
    expect(play({ top: 'ares 1red' }, 'ares', { stoneIndex: 0, cardId: '9red' })).toMatchObject({ ok: false })
    expect(
      play({ top: 'sapphire-2 1red', stones: onStone(1, 'top', 'sapphire-1') }, 'sapphire-2', at),
    ).toEqual({ ok: false, error: 'sapphire-used' })
    expect(
      play({ top: 'pearl 1red', special: { specialsPlayed: { top: 2, bottom: 1 } } }, 'pearl', at),
    ).toEqual({ ok: false, error: 'special-limit' })
  })

  it('never lets a special card through as a normal one, nor into a classic match', () => {
    expect(setUp({ top: 'odin 1red' }).placeCard(ID.top, 0, 'odin')).toEqual({ ok: false, error: 'card-not-in-hand' })
    const classic = new GameEngine(identity)
    classic.join(ID.top)
    classic.join(ID.bottom)
    expect(classic.playSpecial(ID.top, 'odin', {})).toEqual({ ok: false, error: 'card-not-in-hand' })
    expect(classic.pass(ID.top)).toEqual({ ok: false, error: 'cannot-pass' })
    expect(classic.drawCard(ID.top, 'normal')).toEqual({ ok: false, error: 'wrong-step' })
  })

  describe('a second sapphire', () => {
    const AGAIN = { stoneIndex: 2 }
    const onTable = { stones: onStone(0, 'top', 'sapphire-1') }

    /** Top holds the other sapphire, and it is their turn again after this play. */
    const after = (setup: Setup, play: (engine: GameEngine) => unknown, next: Seat) => {
      const engine = setUp({ ...onTable, ...setup })
      expect(play(engine)).toEqual({ ok: true })
      engine.drawCard(ID[next === 'top' ? 'bottom' : 'top'], 'normal')
      if (next === 'bottom') {
        engine.placeCard(ID.bottom, 5, '1blue')
        engine.drawCard(ID.bottom, 'normal')
      }
      expect(engine.viewFor('top').turn).toBe('top')
      return engine
    }
    const even = { specialsPlayed: { top: 1, bottom: 2 } }

    it('is free once Odin discards the first', () => {
      const engine = after(
        { top: 'odin sapphire-2 1red', special: even },
        (match) => match.playSpecial(ID.top, 'odin', { stoneIndex: 0, cardId: 'sapphire-1' }),
        'bottom',
      )
      expect(engine.viewFor('top').special!.sapphirePlayed.top).toBe(false)
      expect(engine.playSpecial(ID.top, 'sapphire-2', AGAIN)).toEqual({ ok: true })
    })

    it('is free once Ares discards the first', () => {
      const engine = after(
        { top: 'sapphire-2 1red', bottom: 'ares 1blue', turn: 'bottom' },
        (match) => match.playSpecial(ID.bottom, 'ares', { stoneIndex: 0, cardId: 'sapphire-1' }),
        'top',
      )
      expect(engine.playSpecial(ID.top, 'sapphire-2', AGAIN)).toEqual({ ok: true })
    })

    it('is refused while Odin only moved the first', () => {
      const engine = after(
        { top: 'odin sapphire-2 1red', special: even },
        (match) => match.playSpecial(ID.top, 'odin', { stoneIndex: 0, cardId: 'sapphire-1', toStoneIndex: 1 }),
        'bottom',
      )
      expect(engine.playSpecial(ID.top, 'sapphire-2', AGAIN)).toEqual({ ok: false, error: 'sapphire-used' })
    })

    it('is refused again when the discard is taken back', () => {
      const engine = setUp({ top: 'odin sapphire-2 1red', special: even, ...onTable })
      engine.playSpecial(ID.top, 'odin', { stoneIndex: 0, cardId: 'sapphire-1' })
      engine.undoPlay(ID.top)
      expect(engine.playSpecial(ID.top, 'sapphire-2', AGAIN)).toEqual({ ok: false, error: 'sapphire-used' })
    })

    it('is known to be refused even by who plays in the dark', () => {
      const veil = { seat: 'top' as const, cards: ['sapphire-1'] }
      const view = setUp({ top: 'sapphire-2 1red', special: { veil }, ...onTable }).viewFor('top')
      expect(JSON.stringify(view.stones)).not.toContain('sapphire')
      expect(view.special!.sapphirePlayed.top).toBe(true)
    })
  })

  it('lays a sapphire on the stone and remembers it', () => {
    const engine = setUp({ top: 'sapphire-1 1red' })
    engine.playSpecial(ID.top, 'sapphire-1', { stoneIndex: 3 })
    const view = engine.viewFor('bottom')
    expect(ids(view.stones[3].top.cards)).toEqual(['sapphire-1'])
    expect(view.special).toMatchObject({
      sapphirePlayed: { top: true, bottom: false },
      specialsPlayed: { top: 1, bottom: 0 },
      lastSpecial: { seat: 'top', kind: 'sapphire' },
      discard: [],
    })
  })

  it('discards with Ares', () => {
    const engine = setUp({ top: 'ares 1red', stones: onStone(0, 'bottom', '8red 9red') })
    engine.playSpecial(ID.top, 'ares', { stoneIndex: 0, cardId: '9red' })
    const view = engine.viewFor('top')
    expect(ids(view.stones[0].bottom.cards)).toEqual(['8red'])
    expect(ids(view.special!.discard)).toEqual(['ares', '9red'])
  })

  it('moves or discards with Odin', () => {
    const setup = { top: 'odin 1red', stones: onStone(0, 'top', '8red 9red') }
    const moving = setUp(setup)
    moving.playSpecial(ID.top, 'odin', { stoneIndex: 0, cardId: '9red', toStoneIndex: 4 })
    expect(ids(moving.viewFor('top').stones[4].top.cards)).toEqual(['9red'])
    expect(ids(moving.viewFor('top').special!.discard)).toEqual(['odin'])

    const discarding = setUp(setup)
    discarding.playSpecial(ID.top, 'odin', { stoneIndex: 0, cardId: '9red' })
    expect(ids(discarding.viewFor('top').special!.discard)).toEqual(['odin', '9red'])
  })

  it('takes a card with Loki, even to the same stone', () => {
    const engine = setUp({ top: 'loki 1red', stones: onStone(0, 'bottom', '8red 9red') })
    engine.playSpecial(ID.top, 'loki', { stoneIndex: 0, cardId: '9red', toStoneIndex: 0 })
    const [stone] = engine.viewFor('top').stones
    expect([ids(stone.top.cards), ids(stone.bottom.cards)]).toEqual([['9red'], ['8red']])
  })
})

describe('Nyx', () => {
  /** Bottom holds stone 1 for sure and has a card on stone 2; top has just played Nyx. */
  function nightFalls(bottom = '1blue 2blue') {
    const stones = onStone(1, 'bottom', '5blue', onStone(0, 'top', '1green', onStone(0, 'bottom', '7red 8red 9red')))
    const engine = setUp({ top: 'nyx 2red', bottom, stones })
    expect(engine.playSpecial(ID.top, 'nyx', {})).toEqual({ ok: true })
    return engine
  }
  const seen = (engine: GameEngine, seat: Seat, stoneIndex: number) => engine.viewFor(seat).stones[stoneIndex].bottom.cards

  it('covers the cards of the opponent on their next turn, from them only', () => {
    const engine = nightFalls()
    expect(engine.viewFor('bottom').special!.veiled).toBeNull()
    expect(seen(engine, 'bottom', 0).some(isFaceDown)).toBe(false)

    engine.drawCard(ID.top, 'normal')
    expect(engine.viewFor('bottom').special!.veiled).toBe('bottom')
    expect(engine.viewFor('bottom').stones[0].bottom).toMatchObject({ points: 0 })
    expect([...seen(engine, 'bottom', 0), ...seen(engine, 'bottom', 1)].every(isFaceDown)).toBe(true)
    expect(ids(engine.viewFor('bottom').stones[0].top.cards)).toEqual(['1green'])
    expect(ids(seen(engine, 'top', 0))).toEqual(['7red', '8red', '9red'])
  })

  it('is kept from the opponent until the turn is theirs', () => {
    const engine = nightFalls()
    expect(engine.viewFor('top').special!.lastSpecial).toEqual({ seat: 'top', kind: 'nyx' })
    expect(JSON.stringify(engine.viewFor('bottom'))).not.toContain('nyx')
    engine.drawCard(ID.top, 'normal')
    expect(engine.viewFor('bottom').special).toMatchObject({
      lastSpecial: { seat: 'top', kind: 'nyx' },
      discard: [special('nyx')],
    })
  })

  it('leaves what is played in the dark face up, and ends with the turn', () => {
    const engine = nightFalls()
    engine.drawCard(ID.top, 'normal')
    engine.placeCard(ID.bottom, 1, '1blue')
    expect(seen(engine, 'bottom', 1).map(isFaceDown)).toEqual([true, false])
    engine.undoPlay(ID.bottom)
    expect(seen(engine, 'bottom', 1).map(isFaceDown)).toEqual([true])
    engine.placeCard(ID.bottom, 1, '1blue')
    engine.drawCard(ID.bottom, 'normal')
    expect(ids(seen(engine, 'bottom', 1))).toEqual(['1blue', '5blue'])
    expect(engine.viewFor('bottom').special!.veiled).toBeNull()
  })

  it('puts claims off by a turn', () => {
    const engine = nightFalls()
    engine.drawCard(ID.top, 'normal')
    expect(engine.claimStone(ID.bottom, 0)).toEqual({ ok: false, error: 'cannot-claim' })
    engine.placeCard(ID.bottom, 1, '1blue')
    engine.drawCard(ID.bottom, 'normal')
    engine.placeCard(ID.top, 3, '2red')
    engine.drawCard(ID.top, 'normal')
    expect(engine.claimStone(ID.bottom, 0)).toEqual({ ok: true })
  })

  it('lets Odin move a card nobody showed him, still covered', () => {
    const engine = nightFalls('odin 1blue')
    engine.drawCard(ID.top, 'normal')
    const [card] = seen(engine, 'bottom', 1)
    expect(engine.playSpecial(ID.bottom, 'odin', { stoneIndex: 1, cardId: card.id, toStoneIndex: 4 })).toEqual({ ok: true })
    expect(seen(engine, 'bottom', 4)).toEqual([card])
    expect(ids(seen(engine, 'top', 4))).toEqual(['5blue'])
  })

  it('survives the room going to sleep', () => {
    const engine = nightFalls()
    engine.drawCard(ID.top, 'normal')
    const resumed = new GameEngine(identity)
    resumed.restore(JSON.parse(JSON.stringify(engine.snapshot())) as EngineSnapshot)
    expect(resumed.viewFor('bottom').stones).toEqual(engine.viewFor('bottom').stones)
  })

  it('passes with whoever could only claim', () => {
    const engine = nightFalls('')
    engine.drawCard(ID.top, 'normal')
    expect(engine.viewFor('top')).toMatchObject({ turn: 'top', special: { passedBy: 'bottom', veiled: null } })
  })
})

describe('taking a play back', () => {
  const stones = onStone(1, 'bottom', '8blue 9blue', onStone(0, 'top', '8red 9red'))
  const lastSpecial = { seat: 'bottom', kind: 'pearl' } as const

  it.each([
    ['1red', { stoneIndex: 0 }],
    ['sapphire-1', { stoneIndex: 0 }],
    ['nullify', { stoneIndex: 0 }],
    ['odin', { stoneIndex: 0, cardId: '9red', toStoneIndex: 2 }],
    ['ares', { stoneIndex: 1, cardId: '9blue' }],
    ['nyx', {}],
    ['loki', { stoneIndex: 1, cardId: '9blue', toStoneIndex: 0 }],
  ])('leaves the match as it was before %s', (id, move) => {
    const engine = setUp({ top: `${id} 2red`, stones, special: { lastSpecial, passedBy: 'bottom', undo: null } })
    const before = engine.snapshot()
    const play = () =>
      id === '1red' ? engine.placeCard(ID.top, 0, id) : engine.playSpecial(ID.top, id, move)
    expect(play()).toEqual({ ok: true })
    expect(engine.undoPlay(ID.bottom)).toEqual({ ok: false, error: 'not-your-turn' })

    // The room may have slept in between.
    engine.restore(JSON.parse(JSON.stringify(engine.snapshot())) as EngineSnapshot)
    expect(engine.undoPlay(ID.top)).toEqual({ ok: true })
    expect(engine.snapshot()).toEqual(before)
    expect(play()).toEqual({ ok: true })
  })

  it('is over once a card was drawn', () => {
    const engine = start()
    expect(engine.undoPlay(ID.top)).toEqual({ ok: false, error: 'wrong-step' })
    engine.placeCard(ID.top, 0, '1red')
    engine.drawCard(ID.top, 'normal')
    expect(engine.undoPlay(ID.top)).toEqual({ ok: false, error: 'not-your-turn' })

    const hermes = setUp({ top: 'hermes 1red' })
    hermes.playSpecial(ID.top, 'hermes', {})
    expect(hermes.viewFor('top').special!.canUndo).toBe(false)
    expect(hermes.undoPlay(ID.top)).toEqual({ ok: false, error: 'wrong-step' })
  })

  it('keeps a stone claimed before the play', () => {
    const engine = setUp({ stones: onStone(0, 'bottom', '1blue 3green 5blue', onStone(0, 'top', '7red 8red 9red')) })
    expect(engine.claimStone(ID.top, 0)).toEqual({ ok: true })
    engine.placeCard(ID.top, 1, '1red')
    engine.undoPlay(ID.top)
    expect(engine.viewFor('top').stones[0].winner).toBe('top')
  })
})

describe('Hermes', () => {
  it('draws three from either deck, then pays two back to the bottom', () => {
    const engine = setUp({ top: 'hermes 1red 2red 3red 4red 5red 6red' })
    engine.playSpecial(ID.top, 'hermes', {})
    expect(engine.viewFor('bottom').special).toMatchObject({ step: 'hermesDraw', pending: { draws: 3, returns: 2 } })
    engine.drawCard(ID.top, 'normal')
    engine.drawCard(ID.top, 'special')
    engine.drawCard(ID.top, 'normal')
    expect(engine.viewFor('top').special!.step).toBe('hermesReturn')
    expect(engine.viewFor('top').myHand).toHaveLength(9)

    for (const wrong of [['1red'], ['1red', '1red'], ['1red', '9zinc']]) {
      expect(engine.returnCards(ID.top, wrong)).toEqual({ ok: false, error: 'invalid-return' })
    }
    expect(engine.returnCards(ID.top, ['1red', 'sapphire-1'])).toEqual({ ok: true })
    const { deck: normals, special: state, hands } = engine.snapshot()
    expect(hands.top).toHaveLength(7)
    expect(normals.at(-1)?.id).toBe('1red')
    expect(state!.deck.at(-1)?.id).toBe('sapphire-1')
    expect(engine.turn).toBe('bottom')
  })

  it('makes do with the cards there are', () => {
    const engine = setUp({ top: 'hermes 1red', deck: [normalCard('9red'), normalCard('8red')], special: { deck: [] } })
    engine.playSpecial(ID.top, 'hermes', {})
    expect(engine.viewFor('top').special).toMatchObject({ step: 'hermesReturn', pending: { returns: 1 } })

    const last = setUp({ top: 'hermes 1red', deck: [normalCard('9red')], special: { deck: [] } })
    last.playSpecial(ID.top, 'hermes', {})
    expect(last.turn).toBe('bottom')
    expect(ids(last.viewFor('top').myHand)).toEqual(['1red', '9red'])
  })

  it('hides from the opponent what was drawn and returned', () => {
    const engine = setUp({ top: 'hermes 1red 2red' })
    engine.playSpecial(ID.top, 'hermes', {})
    engine.drawCard(ID.top, 'special')
    expect(JSON.stringify(engine.viewFor('bottom'))).not.toContain('sapphire-1')
  })
})

describe('passing', () => {
  const noDecks = { deck: [], special: { deck: [] as SpecialCard[] } }

  it('is refused to whoever can play a normal card', () => {
    expect(setUp({}).pass(ID.top)).toEqual({ ok: false, error: 'cannot-pass' })
  })

  it('is a choice for whoever holds only special cards', () => {
    const engine = setUp({ top: 'pearl topaz' })
    expect(engine.pass(ID.top)).toEqual({ ok: true })
    expect(engine.viewFor('bottom')).toMatchObject({ turn: 'bottom', special: { passedBy: 'top' } })
    // Passing does not draw.
    expect(engine.viewFor('top').myHand).toHaveLength(2)
  })

  it('happens by itself for whoever has nothing to do', () => {
    const engine = setUp({ ...noDecks, top: '1red 2red', bottom: '' })
    engine.placeCard(ID.top, 0, '1red')
    expect(engine.viewFor('top')).toMatchObject({ turn: 'top', special: { passedBy: 'bottom' } })
  })

  it('settles the open stones once both pass in a row', () => {
    let stones = onStone(0, 'top', '9red')
    stones = onStone(1, 'bottom', '1blue 1red 1green', onStone(1, 'top', '8red 9green', stones))
    const engine = setUp({ ...noDecks, stones, top: 'pearl', bottom: 'topaz' })
    engine.pass(ID.top)
    expect(engine.phase).toBe('playing')
    engine.pass(ID.bottom)
    const view = engine.viewFor('top')
    // Points, then the complete side, then whoever passed last for the empty stones.
    expect(view.stones.map((stone) => stone.winner)).toEqual(['top', 'bottom', 'bottom', 'bottom', null, null, null])
    expect(view).toMatchObject({ phase: 'finished', winner: 'bottom' })
  })
})

describe('special mode snapshots', () => {
  it('resumes in the middle of a draw and of Hermes', () => {
    for (const step of ['draw', 'hermesDraw', 'hermesReturn'] as const) {
      const engine = setUp({ top: 'hermes 1red 2red 3red' })
      if (step === 'draw') engine.placeCard(ID.top, 0, '1red')
      else engine.playSpecial(ID.top, 'hermes', {})
      if (step === 'hermesReturn') for (let i = 0; i < 3; i++) engine.drawCard(ID.top, 'normal')

      const resumed = new GameEngine(identity)
      resumed.restore(JSON.parse(JSON.stringify(engine.snapshot())) as EngineSnapshot)
      expect(resumed.viewFor('top').special!.step).toBe(step)
      expect(resumed.snapshot()).toEqual(engine.snapshot())
    }
  })

  it('reads matches saved before the mode existed as classic', () => {
    const classic = new GameEngine(identity)
    classic.join(ID.top)
    classic.join(ID.bottom)
    const { mode: _mode, special: _special, stones, ...old } = classic.snapshot()
    const oldStones = stones.map(({ spells: _spells, ...stone }) => stone)
    const engine = new GameEngine(identity)
    engine.restore({ ...old, stones: oldStones } as unknown as EngineSnapshot)
    expect(engine.viewFor('top')).toMatchObject({ mode: 'classic', special: null })
    expect(engine.placeCard(ID.top, 0, '1red')).toEqual({ ok: true })
    expect(engine.turn).toBe('bottom')
  })
})

describe('random matches', () => {
  const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]

  /** Every action the player on turn has, built only from what that player can see. */
  function actionsOf(engine: GameEngine): Array<() => { ok: boolean }> {
    const seat = engine.turn
    const view = engine.viewFor(seat)
    const { special: state, stones, myHand } = view
    const me = ID[seat]
    if (state && state.step === 'hermesReturn') {
      return [() => engine.returnCards(me, ids(shuffle(myHand)).slice(0, state.pending.returns))]
    }
    if (state && state.step !== 'play') {
      return [
        ...(view.deckCount ? [() => engine.drawCard(me, 'normal')] : []),
        ...(state.deckCount ? [() => engine.drawCard(me, 'special')] : []),
        ...(state.canUndo && Math.random() < 0.3 ? [() => engine.undoPlay(me)] : []),
      ]
    }
    const open = stones.flatMap((stone, index) => (isOpenFor(stone, seat) ? [index] : []))
    const plays = myHand.filter(isNormal).flatMap((card) => open.map((index) => () => engine.placeCard(me, index, card.id)))
    const claimable = state?.veiled ? [] : findClaimableStones(stones, seat, state?.discard)
    const claims = claimable.map((index) => () => engine.claimStone(me, index))
    const specials = state
      ? myHand.filter(isSpecial).flatMap((card) =>
          listSpecialMoves(card.special, {
            stones,
            player: seat,
            specialsPlayed: state.specialsPlayed,
            hasSapphire: state.sapphirePlayed,
            drawable: view.deckCount + state.deckCount,
          }).map((move) => () => engine.playSpecial(me, card.id, move)),
        )
      : []
    // Claims half of the time, so that boards fill up and deadlocks happen too.
    if (claims.length > 0 && Math.random() < 0.5) return claims
    const passes = state && plays.length === 0 ? [() => engine.pass(me)] : []
    const played = specials.length > 0 && Math.random() < 0.4 ? specials : plays
    if (played.length > 0) return played
    return [...specials, ...passes, ...claims]
  }

  it.each([
    ['classic', STONE_COUNT],
    ['special', STONE_COUNT],
    ['classic', LONG_STONE_COUNT],
    ['special', LONG_STONE_COUNT],
  ] as const)('always end, losing no card and leaking none (%s, %i stones)', (mode, stoneCount) => {
    const all = [...ids(deck), ...(mode === 'special' ? ids(SPECIAL_DECK) : [])].sort()
    for (let match = 0; match < 60; match++) {
      const engine = new GameEngine()
      engine.join(ID.top, mode, stoneCount)
      engine.join(ID.bottom)
      expect(engine.viewFor('top').stones).toHaveLength(stoneCount)

      let turns = 0
      while (engine.phase === 'playing') {
        expect(++turns).toBeLessThan(400)
        const actions = actionsOf(engine)
        expect(actions.length).toBeGreaterThan(0)
        expect(pick(actions)()).toEqual({ ok: true })

        const state = engine.snapshot()
        const onTable = state.stones.flatMap((stone) => [...ids(stone.top.cards), ...ids(stone.bottom.cards), ...stone.spells])
        const discarded = ids(state.special?.discard ?? [])
        const hidden = [...ids(state.deck), ...ids(state.special?.deck ?? [])]
        const everywhere = [...onTable, ...discarded, ...hidden, ...ids(state.hands.top), ...ids(state.hands.bottom)]
        expect(everywhere.sort()).toEqual(all)

        for (const seat of ['top', 'bottom'] as const) {
          const view = JSON.stringify(engine.viewFor(seat))
          const veil = state.special?.veil
          const covered = veil?.seat === seat && engine.turn === seat ? veil.cards : []
          const face = state.stones.flatMap((stone) => ids(stone[seat].cards))
          const secret = [...covered.filter((id) => face.includes(id)), ...hidden, ...ids(state.hands[seat === 'top' ? 'bottom' : 'top'])]
          expect(secret.filter((id) => view.includes(`"id":"${id}"`))).toEqual([])
        }
      }
      expect(engine.winner()).not.toBe('')
    }
  })
})
