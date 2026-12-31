import { describe, it, expect } from 'vitest'
import { findMatchPoints, findWinner, findWinReason, STONES_TO_WIN, ADJACENT_STONES_TO_WIN, stonesToWin } from './winCondition'
import { createStones } from './createStones'
import { Player } from './player'
import { Stone } from './stone'

/** Builds a board from a compact claim map, e.g. 'tt.b...' -> stones 1,2 to top, 4 to bottom. */
function board(claims: string, stoneCount?: number): Stone[] {
  const owner: Record<string, Player | null> = { t: 'top', b: 'bottom', '.': null }
  return createStones(stoneCount).map((stone, index) => ({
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

describe('nine stones', () => {
  const nine = (claims: string) => board(claims, 9)

  it('asks for 5 stones, or the same 3 adjacent', () => {
    expect(stonesToWin(9)).toBe(5)
    expect(findWinner(nine('t.t.t.t..'))).toBe('')
    expect(findWinner(nine('t.t.t.t.t'))).toBe('top')
    expect(findWinner(nine('......bbb'))).toBe('bottom')
  })

  it('warns at 4 stones, not at 3', () => {
    expect(findMatchPoints(nine('t.tb.b..t'), 'top')).toEqual([1])
    expect(findMatchPoints(nine('t.t.t.t..'), 'top')).toEqual([1, 3, 5, 7, 8])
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

describe('findMatchPoints', () => {
  it('is empty while no single stone can end the match', () => {
    expect(findMatchPoints(board('t.b....'), 'top')).toEqual([])
  })

  it('finds the stones on either end of, or inside, a run', () => {
    expect(findMatchPoints(board('..tt...'), 'top')).toEqual([1, 4])
    expect(findMatchPoints(board('t.t....'), 'top')).toEqual([1])
  })

  it('counts every open stone once three are held', () => {
    expect(findMatchPoints(board('b.b.bt.'), 'bottom')).toEqual([1, 3, 6])
  })

  it('is separate for each player', () => {
    expect(findMatchPoints(board('tt.bb..'), 'top')).toEqual([2])
    expect(findMatchPoints(board('tt.bb..'), 'bottom')).toEqual([2, 5])
  })

  it('is empty once the match is decided', () => {
    expect(findMatchPoints(board('ttt.b..'), 'top')).toEqual([])
  })
})

describe('findWinReason', () => {
  it('tells a run from a total', () => {
    expect(findWinReason(board('.ttt...'), 'top')).toBe('adjacent')
    expect(findWinReason(board('tt.t.t.'), 'top')).toBe('total')
  })
})
