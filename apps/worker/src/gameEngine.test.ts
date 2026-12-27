import { describe, it, expect } from 'vitest'
import { GameEngine } from './gameEngine'
import { Card } from '@shared/card'
import { STONE_COUNT } from '@shared/createStones'
import { STONES_TO_WIN } from '@shared/winCondition'

// Deterministic "shuffle" that keeps the deck in its natural order, so deals are predictable:
// top hand  -> red1..red6
// bottom hand-> blue1,blue2,blue3,red7,red8,red9
// deck[0]    -> blue4
const identity = (cards: Card[]) => [...cards]

const P1 = 'player-one'
const P2 = 'player-two'

function seatedGame() {
  const engine = new GameEngine(identity)
  engine.join(P1) // top
  engine.join(P2) // bottom (triggers deal)
  return engine
}

const idOf = { top: P1, bottom: P2 }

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
