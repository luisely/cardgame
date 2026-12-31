import { afterEach, describe, expect, it } from 'vitest'
import { roomUrl, settingsFromUrl } from './room'

const visit = (search: string) => window.history.replaceState(null, '', `/${search}`)

afterEach(() => visit(''))

describe('match settings in the address', () => {
  it.each([
    ['?room=abc', { mode: 'classic', stoneCount: 7 }],
    ['?room=abc&mode=special&stones=9', { mode: 'special', stoneCount: 9 }],
    ['?local=1&stones=9', { mode: 'classic', stoneCount: 9 }],
    ['?local=1&mode=chaos&stones=8', { mode: 'classic', stoneCount: 7 }],
  ])('reads %s', (search, settings) => {
    visit(search)
    expect(settingsFromUrl()).toEqual(settings)
  })

  it('stay out of the invite', () => {
    visit('?room=abc&mode=special&stones=9')
    expect(new URL(roomUrl('abc')).search).toBe('?room=abc')
  })
})
