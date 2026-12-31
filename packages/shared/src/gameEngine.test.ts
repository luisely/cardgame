import { describe, it, expect } from 'vitest'
import { GameEngine } from './gameEngine'
import { Card } from './card'
import { reducer } from './stoneReducer'
import { deck } from './deck'
import type { Seat } from './protocol'
import type { Stone } from './stone'
import { LONG_STONE_COUNT, STONE_COUNT } from './createStones'
import { STONES_TO_WIN } from './winCondition'

// Deterministic "shuffle" that keeps the deck in its natural order, so deals are predictable:
// top hand  -> red1..red6
// bottom hand-> blue1,blue2,blue3,red7,red8,red9
// deck[0]    -> blue4
const identity = <T,>(cards: readonly T[]) => [...cards]

const P1 = 'player-one'
const P2 = 'player-two'

function seatedGame() {
  const engine = new GameEngine(identity)
  engine.join(P1) // top
  engine.join(P2) // bottom (triggers deal)
  return engine
}

const idOf = { top: P1, bottom: P2 }

describe('GameEngine long matches', () => {
  const longGame = () => {
    const engine = new GameEngine(identity)
    engine.join(P1, 'classic', LONG_STONE_COUNT)
    engine.join(P2, 'classic', STONE_COUNT)
    return engine
  }

  it('has the stones the first player asked for, whatever the second does', () => {
    const { stones } = longGame().viewFor('bottom')
    expect(stones.map(({ id }) => id)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
  })

  it('takes a card on the last stone, which a normal match does not have', () => {
    expect(longGame().placeCard(P1, LONG_STONE_COUNT - 1, '1red')).toEqual({ ok: true })
    expect(seatedGame().placeCard(P1, LONG_STONE_COUNT - 1, '1red')).toEqual({ ok: false, error: 'invalid-stone' })
  })

  it('stays long after a rematch and after the server wakes up', () => {
    const engine = new GameEngine(identity)
    engine.restore({ ...longGame().snapshot(), phase: 'finished' })
    engine.join(P1)
    engine.join(P2)
    expect(engine.rematch(P1)).toEqual({ ok: true })
    expect(engine.viewFor('top').stones).toHaveLength(LONG_STONE_COUNT)
  })
})

describe('GameEngine seats & deal', () => {
  it('waits for a second player before dealing', () => {
    const engine = new GameEngine(identity)
    expect(engine.join(P1)).toBe('top')
    expect(engine.phase).toBe('waiting')
    expect(engine.join(P2)).toBe('bottom')
    expect(engine.phase).toBe('playing')
  })

  it('deals 6 cards to each hand, rest to the deck, top starts', () => {
    const engine = seatedGame()
    const top = engine.viewFor('top')
    expect(top.myHand).toHaveLength(6)
    expect(top.opponentHandCount).toBe(6)
    expect(top.deckCount).toBe(54 - 12)
    expect(top.turn).toBe('top')
    expect(top.myHand.map((c) => c.id)).toEqual(['1red', '2red', '3red', '4red', '5red', '6red'])
  })

  it('rejects a third distinct player (room full)', () => {
    const engine = seatedGame()
    expect(engine.join('player-three')).toBeNull()
  })

  it('reconnection with the same id reclaims the same seat', () => {
    const engine = seatedGame()
    expect(engine.join(P1)).toBe('top')
    expect(engine.join(P2)).toBe('bottom')
    expect(engine.occupiedSeats()).toEqual(['top', 'bottom'])
  })
})

describe('GameEngine.placeCard validation', () => {
  it('rejects moves before the game starts', () => {
    const engine = new GameEngine(identity)
    engine.join(P1)
    const res = engine.placeCard(P1, 0, '1red')
    expect(res).toEqual({ ok: false, error: 'not-in-progress' })
  })

  it('rejects a move when it is not your turn', () => {
    const engine = seatedGame()
    const res = engine.placeCard(P2, 0, '1blue')
    expect(res).toEqual({ ok: false, error: 'not-your-turn' })
  })

  it('rejects a card that is not in your hand', () => {
    const engine = seatedGame()
    // '9red' belongs to bottom, not top
    const res = engine.placeCard(P1, 0, '9red')
    expect(res).toEqual({ ok: false, error: 'card-not-in-hand' })
  })

  it('rejects a move from someone who is not in the room', () => {
    const engine = seatedGame()
    const res = engine.placeCard('stranger', 0, '1red')
    expect(res).toEqual({ ok: false, error: 'not-in-room' })
  })

  it('rejects placing on a side that already has 3 cards', () => {
    const engine = seatedGame()
    const play = (stoneIndex: number) => {
      const seat = engine.turn
      const view = engine.viewFor(seat)
      return engine.placeCard(idOf[seat], stoneIndex, view.myHand[0].id)
    }
    // top fills its side of stone 0 (interleaved with bottom playing on stone 1)
    play(0) // top -> stone0 (1)
    play(1) // bottom -> stone1
    play(0) // top -> stone0 (2)
    play(1) // bottom -> stone1
    play(0) // top -> stone0 (3) => top side full
    play(1) // bottom -> stone1
    // now top's turn again
    const view = engine.viewFor('top')
    const res = engine.placeCard(P1, 0, view.myHand[0].id)
    expect(res).toEqual({ ok: false, error: 'stone-full' })
  })
})

describe('GameEngine.placeCard happy path', () => {
  it('moves the card to the stone, draws a replacement, and switches turn', () => {
    const engine = seatedGame()
    const res = engine.placeCard(P1, 0, '1red')
    expect(res).toEqual({ ok: true })

    const top = engine.viewFor('top')
    expect(top.turn).toBe('bottom')
    expect(top.myHand).toHaveLength(6) // played one, drew one
    expect(top.myHand.some((c) => c.id === '1red')).toBe(false)
    expect(top.deckCount).toBe(41)
    expect(top.stones[0].top.cards.map((c) => c.id)).toEqual(['1red'])
  })
})

describe('GameEngine hidden information (critical)', () => {
  it("never exposes the opponent's hand or the deck order in a player view", () => {
    const engine = seatedGame()

    const vTop = engine.viewFor('top')
    const vBottom = engine.viewFor('bottom')

    // structural: no opponent hand array, no deck array — only counts
    expect(vTop).not.toHaveProperty('deck')
    expect(vTop).not.toHaveProperty('opponentHand')
    expect(typeof vTop.deckCount).toBe('number')
    expect(vTop.opponentHandCount).toBe(6)

    // top's view must not contain any of bottom's card ids (their hand is secret)
    const bottomHandIds = ['1blue', '2blue', '3blue', '7red', '8red', '9red']
    const topJson = JSON.stringify(vTop)
    for (const id of bottomHandIds) {
      expect(topJson).not.toContain(id)
    }

    // and vice-versa: bottom's view must not leak top's hand ids
    const topHandIds = ['1red', '2red', '3red', '4red', '5red', '6red']
    const bottomJson = JSON.stringify(vBottom)
    for (const id of topHandIds) {
      expect(bottomJson).not.toContain(id)
    }
  })
})

describe('GameEngine full game', () => {
  it('plays a deterministic game to the end with consistent, locked results', () => {
    const engine = seatedGame()

    let moves = 0
    while (engine.phase === 'playing' && moves < 100) {
      const seat = engine.turn
      const view = engine.viewFor(seat)
      const card = view.myHand[0]
      const stoneIndex = view.stones.findIndex((s) => s[seat].cards.length < 3)
      if (!card || stoneIndex === -1) break
      const res = engine.placeCard(idOf[seat], stoneIndex, card.id)
      if (!res.ok) break
      moves++
    }

    // The board fills completely with this deal: 7 stones x 6 cards.
    expect(moves).toBe(42)

    const stones = engine.viewFor('top').stones
    const counts = stones.reduce(
      (acc, s) => {
        if (s.winner === 'top') acc.top++
        else if (s.winner === 'bottom') acc.bottom++
        return acc
      },
      { top: 0, bottom: 0 },
    )

    // Tie-break by completion order means every resolved stone has an owner, so the
    // counts must account for all stones — no stalemate is reachable.
    expect(stones.every((s) => s.winner !== null)).toBe(true)
    expect(counts.top + counts.bottom).toBe(STONE_COUNT)

    // this specific deterministic deal resolves in bottom's favour and locks the game
    expect(counts).toEqual({ top: 3, bottom: 4 })
    expect(engine.winner()).toBe('bottom')
    expect(engine.phase).toBe('finished')

    // bottom won on the 4-stone rule, not on adjacency: its stones are 2, 4, 5 and 7
    expect(counts.bottom).toBeGreaterThanOrEqual(STONES_TO_WIN)
    expect(stones.map((s) => s.winner)).toEqual(['top', 'bottom', 'top', 'bottom', 'bottom', 'top', 'bottom'])

    // once finished, further moves are rejected (game-over lock)
    const view = engine.viewFor(engine.turn)
    const blocked = engine.placeCard(idOf[engine.turn], 0, view.myHand[0]?.id ?? 'x')
    expect(blocked).toEqual({ ok: false, error: 'not-in-progress' })
  })
})

/** Plays the first legal move for whoever holds the turn. */
function playNext(engine: GameEngine) {
  const seat = engine.turn
  const view = engine.viewFor(seat)
  const stoneIndex = view.stones.findIndex((s) => s[seat].cards.length < 3)
  return engine.placeCard(idOf[seat], stoneIndex, view.myHand[0].id)
}

function finishedGame() {
  const engine = seatedGame()
  while (engine.phase === 'playing') expect(playNext(engine)).toEqual({ ok: true })
  return engine
}

describe('GameEngine.rematch', () => {
  it('is refused mid-match, leaving the board untouched', () => {
    const engine = seatedGame()
    playNext(engine)
    const before = engine.snapshot()
    expect(engine.rematch(P1)).toEqual({ ok: false, error: 'not-finished' })
    expect(engine.snapshot()).toEqual(before)
  })

  it('is refused for someone without a seat', () => {
    expect(finishedGame().rematch('stranger')).toEqual({ ok: false, error: 'not-in-room' })
  })

  it('is refused while the opponent is away', () => {
    const engine = finishedGame()
    engine.setConnected('bottom', false)
    expect(engine.rematch(P1)).toEqual({ ok: false, error: 'opponent-away' })
  })

  it('deals a fresh match once finished', () => {
    const engine = finishedGame()
    expect(engine.rematch(P2)).toEqual({ ok: true })
    expect(engine.phase).toBe('playing')
    expect(engine.viewFor('top').deckCount).toBe(54 - 12)
  })
})

describe('GameEngine snapshot/restore', () => {
  it('resumes a match exactly where it was after a serialization round trip', () => {
    const engine = seatedGame()
    for (let i = 0; i < 9; i++) playNext(engine)

    const restored = new GameEngine(identity)
    restored.restore(JSON.parse(JSON.stringify(engine.snapshot())))
    // Connection flags are not persisted; the players come back through join.
    expect(restored.isConnected('top')).toBe(false)
    expect(restored.join(P1)).toBe('top')
    expect(restored.join(P2)).toBe('bottom')

    expect(restored.viewFor('top')).toEqual(engine.viewFor('top'))
    expect(restored.viewFor('bottom')).toEqual(engine.viewFor('bottom'))
    expect(playNext(restored)).toEqual({ ok: true })
  })
})

describe('GameEngine.claimStone', () => {
  const put = (stones: Stone[], stoneIndex: number, player: Seat, ids: string[]) =>
    ids.reduce((current, id) => {
      const card = deck.find((c) => c.id === id)!
      return reducer(current, { type: 'ADD_CARD', payload: { stoneIndex, card, player } })
    }, stones)

  /** A running match with the given board, resumed from storage as the server would. */
  function matchWith(edit: (stones: Stone[]) => Stone[], turn: Seat = 'top') {
    const snapshot = seatedGame().snapshot()
    const engine = new GameEngine(identity)
    engine.restore({ ...snapshot, turn, stones: edit(snapshot.stones) })
    return engine
  }

  const unbeatable = (stoneIndex: number) => (stones: Stone[]) =>
    put(stones, stoneIndex, 'top', ['7green', '8green', '9green'])

  const own = (stones: Stone[], owners: Record<number, Seat>) =>
    stones.map((stone, index) => ({ ...stone, winner: owners[index] ?? stone.winner }))

  it('takes the stone and keeps the turn, so a card can still be played', () => {
    const engine = matchWith(unbeatable(0))
    expect(engine.claimStone(P1, 0)).toEqual({ ok: true })

    const view = engine.viewFor('top')
    expect(view.stones[0].winner).toBe('top')
    expect(view.turn).toBe('top')
    expect(view.myHand).toHaveLength(6)
    expect(engine.placeCard(P1, 1, '1red')).toEqual({ ok: true })
    expect(engine.turn).toBe('bottom')
  })

  it('refuses a claim the table does not prove', () => {
    const engine = matchWith((stones) => put(stones, 0, 'top', ['1green', '3zinc', '5orange']))
    expect(engine.claimStone(P1, 0)).toEqual({ ok: false, error: 'cannot-claim' })
    expect(engine.viewFor('top').stones[0].winner).toBeNull()
  })

  it('does not count a card in the claimer\'s own hand as seen', () => {
    // Top holds 1red..6red. Only the 6red would save bottom.
    const threeOfAKind = (stones: Stone[]) =>
      put(put(stones, 0, 'top', ['4green', '4zinc', '4orange']), 0, 'bottom', ['7red', '8red'])
    const withNineSeen = (stones: Stone[]) => put(threeOfAKind(stones), 1, 'bottom', ['9red'])

    const engine = matchWith(withNineSeen)
    expect(engine.claimStone(P1, 0)).toEqual({ ok: false, error: 'cannot-claim' })
    expect(matchWith((s) => put(withNineSeen(s), 2, 'top', ['6red'])).claimStone(P1, 0)).toEqual({ ok: true })
  })

  it('refuses out of turn, strangers and unknown stones', () => {
    const engine = matchWith(unbeatable(0), 'bottom')
    expect(engine.claimStone(P1, 0)).toEqual({ ok: false, error: 'not-your-turn' })
    expect(engine.claimStone('stranger', 0)).toEqual({ ok: false, error: 'not-in-room' })
    expect(engine.claimStone(P2, 99)).toEqual({ ok: false, error: 'invalid-stone' })
  })

  it('closes the stone to the opponent', () => {
    const engine = matchWith(unbeatable(0))
    engine.claimStone(P1, 0)
    engine.placeCard(P1, 1, '1red')
    expect(engine.placeCard(P2, 0, '1blue')).toEqual({ ok: false, error: 'stone-claimed' })
  })

  it('ends the match when it gives the winning stone, and forgives a double tap', () => {
    const engine = matchWith((stones) => own(unbeatable(2)(stones), { 0: 'top', 1: 'top' }))
    expect(engine.claimStone(P1, 2)).toEqual({ ok: true })
    expect(engine.phase).toBe('finished')
    expect(engine.winner()).toBe('top')
    expect(engine.claimStone(P1, 2)).toEqual({ ok: true })
  })

  it('lets the opponent play again while the other player has nowhere to play', () => {
    const engine = matchWith(
      (stones) =>
        put(own(stones, { 0: 'top', 1: 'bottom', 2: 'top', 3: 'bottom', 4: 'top', 5: 'bottom' }), 6, 'top', [
          '1green',
          '3zinc',
          '5orange',
        ]),
      'bottom',
    )
    expect(engine.placeCard(P2, 6, '1blue')).toEqual({ ok: true })
    expect(engine.turn).toBe('bottom')
    expect(engine.placeCard(P2, 6, '2blue')).toEqual({ ok: true })
    expect(engine.placeCard(P2, 6, '9red')).toEqual({ ok: true })
    expect(engine.phase).toBe('finished')
  })
})
