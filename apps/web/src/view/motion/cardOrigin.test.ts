import { describe, it, expect } from 'vitest'
import { findOrigin, offsetBetween, rememberOrigin, ORIGIN_TTL_MS } from './cardOrigin'

const box = { x: 100, y: 400, width: 80, height: 112 }

describe('findOrigin', () => {
  it('returns the box of the card that was just played', () => {
    rememberOrigin('7red', box, 1000)
    expect(findOrigin('7red', 1000 + ORIGIN_TTL_MS)).toEqual(box)
  })

  it('ignores other cards, such as the ones the opponent plays', () => {
    rememberOrigin('7red', box, 1000)
    expect(findOrigin('8red', 1000)).toBeNull()
  })

  it('forgets an attempt that never became a play', () => {
    rememberOrigin('7red', box, 1000)
    expect(findOrigin('7red', 1001 + ORIGIN_TTL_MS)).toBeNull()
  })
})

describe('offsetBetween', () => {
  it('aligns centres and matches the size of the origin', () => {
    const to = { x: 200, y: 100, width: 40, height: 56 }
    expect(offsetBetween(box, to)).toEqual({ x: -80, y: 328, scale: 2 })
  })

  it('keeps a finite scale when the target has no layout', () => {
    expect(offsetBetween(box, { x: 0, y: 0, width: 0, height: 0 }).scale).toBe(1)
  })
})
