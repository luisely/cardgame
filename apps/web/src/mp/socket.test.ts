import { describe, it, expect } from 'vitest'
import { resolvePartyHost } from './socket'

const phone = { hostname: '10.1.1.112', host: '10.1.1.112:5173' }
const desktop = { hostname: 'localhost', host: 'localhost:5173' }
const production = { hostname: 'cardgame.pages.dev', host: 'cardgame.pages.dev' }

describe('resolvePartyHost', () => {
  it('uses an explicit host above everything else', () => {
    expect(resolvePartyHost('cardgame-party.workers.dev', true, desktop)).toBe('cardgame-party.workers.dev')
    expect(resolvePartyHost('cardgame-party.workers.dev', false, production)).toBe('cardgame-party.workers.dev')
  })

  it('follows the page in dev, so a LAN address reaches the worker on that same machine', () => {
    // The whole point: on a phone, `localhost` would be the phone itself.
    expect(resolvePartyHost(undefined, true, phone)).toBe('10.1.1.112:8787')
    expect(resolvePartyHost(undefined, true, desktop)).toBe('localhost:8787')
  })

  it('ignores an empty value, which is what an unset variable looks like', () => {
    expect(resolvePartyHost('', true, phone)).toBe('10.1.1.112:8787')
  })

  it('falls back to the serving host in production, where the worker sits behind the same name', () => {
    expect(resolvePartyHost(undefined, false, production)).toBe('cardgame.pages.dev')
  })
})
