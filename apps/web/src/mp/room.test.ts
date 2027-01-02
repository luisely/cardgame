import { afterEach, describe, expect, it } from 'vitest'
import { roomUrl, settingsFromUrl } from './room'

const visit = (search: string) => window.history.replaceState(null, '', `/${search}`)

afterEach(() => visit(''))

describe('match settings in the address', () => {
  it.each([
    ['?room=abc', { mode: 'classic', stoneCount: 7, isTimed: true }],
    ['?room=abc&mode=special&stones=9', { mode: 'special', stoneCount: 9, isTimed: true }],
    ['?room=abc&time=off', { mode: 'classic', stoneCount: 7, isTimed: false }],
    ['?local=1&stones=9', { mode: 'classic', stoneCount: 9, isTimed: true }],
    ['?local=1&mode=chaos&stones=8', { mode: 'classic', stoneCount: 7, isTimed: true }],
  ])('reads %s', (search, settings) => {
    visit(search)
    expect(settingsFromUrl()).toEqual(settings)
  })

  it('stay out of the invite', () => {
    visit('?room=abc&mode=special&stones=9&time=off')
    expect(new URL(roomUrl('abc')).search).toBe('?room=abc')
  })
})
