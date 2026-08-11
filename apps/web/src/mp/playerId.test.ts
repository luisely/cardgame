import { describe, it, expect, afterEach, vi } from 'vitest'
import { getPlayerId } from './playerId'
import { createRoomId } from './room'
import { randomId } from './randomId'

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

/**
 * Regression: ids used to come from `crypto.randomUUID`, which only exists in a secure
 * context. Served over a LAN address (how the app is opened on a phone in dev) it is
 * undefined, and the room screen died on a blank page before rendering anything.
 */
describe('ids without a secure context', () => {
  /** Leaves `getRandomValues` in place and takes away only what an insecure context lacks. */
  const withoutRandomUUID = () => {
    const { subtle, getRandomValues } = crypto
    vi.stubGlobal('crypto', { subtle, getRandomValues: getRandomValues.bind(crypto) })
    expect((crypto as Partial<Crypto>).randomUUID).toBeUndefined()
  }

  it('mints a player id', () => {
    withoutRandomUUID()
    expect(getPlayerId()).toMatch(/^[0-9a-f]{32}$/)
  })

  it('mints a room id', () => {
    withoutRandomUUID()
    expect(createRoomId()).toMatch(/^[0-9a-f]{18}$/)
  })
})

describe('player id', () => {
  it('is stable across calls, so a reconnection reclaims the same seat', () => {
    const first = getPlayerId()
    expect(getPlayerId()).toBe(first)
  })

  it('reuses an id stored by an earlier version, including UUIDs', () => {
    const legacy = '123e4567-e89b-42d3-a456-426614174000'
    localStorage.setItem('cardgame:playerId', legacy)
    expect(getPlayerId()).toBe(legacy)
  })
})

describe('randomId', () => {
  it('returns two hex chars per byte', () => {
    expect(randomId(4)).toMatch(/^[0-9a-f]{8}$/)
  })

  it('does not repeat itself', () => {
    const ids = new Set(Array.from({ length: 50 }, () => randomId(9)))
    expect(ids.size).toBe(50)
  })
})
