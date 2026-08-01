import { describe, it, expect } from 'vitest'
import { findWinner, STONES_TO_WIN, ADJACENT_STONES_TO_WIN } from './winCondition'
import { createStones } from './createStones'
import { Player } from './player'
import { Stone } from './stone'

/** Builds a board from a compact claim map, e.g. 'tt.b...' -> stones 1,2 to top, 4 to bottom. */
function board(claims: string): Stone[] {
  const owner: Record<string, Player | null> = { t: 'top', b: 'bottom', '.': null }
  return createStones().map((stone, index) => ({
    ...stone,
    winner: claims[index] === undefined ? null : owner[claims[index]],
  }))
}

describe('win condition constants', () => {
  it('requires 4 stones outright or 3 adjacent', () => {
    expect(STONES_TO_WIN).toBe(4)
    expect(ADJACENT_STONES_TO_WIN).toBe(3)
  })
})

describe('findWinner — undecided boards', () => {
  it('returns no winner on an empty board', () => {
    expect(findWinner(createStones())).toBe('')
  })

  it('returns no winner for 3 scattered stones', () => {
    // top holds 1, 3, 5: three stones but never adjacent
    expect(findWinner(board('t.t.t..'))).toBe('')
  })

  it('returns no winner for 2 adjacent stones', () => {
    expect(findWinner(board('tt.....'))).toBe('')
  })

  it('returns no winner when both sides are split without either condition', () => {
    expect(findWinner(board('tbtbtb.'))).toBe('')
  })
})

describe('findWinner — 4 stones anywhere', () => {
  it('wins with 4 scattered stones', () => {
    expect(findWinner(board('t.t.t.t'))).toBe('top')
  })

  it('wins with 4 stones for bottom', () => {
    expect(findWinner(board('b.b.b.b'))).toBe('bottom')
  })

  it('counts only stones owned by that player', () => {
    // top has 3, bottom has 4
    expect(findWinner(board('ttbbbbt'))).toBe('bottom')
  })
})

describe('findWinner — 3 adjacent stones', () => {
  it('wins with the first three stones', () => {
    expect(findWinner(board('ttt....'))).toBe('top')
  })

  it('wins with three in the middle', () => {
    expect(findWinner(board('..bbb..'))).toBe('bottom')
  })

  it('wins with the last three stones', () => {
    expect(findWinner(board('....ttt'))).toBe('top')
  })

  it('wins on 3 adjacent even while holding fewer than 4 in total', () => {
    const stones = board('.ttt...')
    const total = stones.filter((s) => s.winner === 'top').length
    expect(total).toBe(3)
    expect(total).toBeLessThan(STONES_TO_WIN)
    expect(findWinner(stones)).toBe('top')
  })
})

describe('findWinner — runs broken by unclaimed stones', () => {
  it('an unresolved stone breaks the run', () => {
    expect(findWinner(board('t.tt...'))).toBe('')
  })

  it("an opponent's stone breaks the run", () => {
    expect(findWinner(board('tbtt...'))).toBe('')
  })

  it('does not wrap around from the last stone to the first', () => {
    // top holds 6, 7 and 1: adjacent only if the board were circular
    expect(findWinner(board('t....tt'))).toBe('')
  })
})
