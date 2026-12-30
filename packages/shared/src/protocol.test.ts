import { describe, it, expect } from 'vitest'
import { parseClientMessage } from './protocol'
import { STONE_COUNT } from './createStones'

const parse = (value: unknown) => parseClientMessage(JSON.stringify(value))

describe('parseClientMessage', () => {
  it.each([
    { type: 'join', playerId: 'abc' },
    { type: 'placeCard', stoneIndex: 0, cardId: '1red' },
    { type: 'placeCard', stoneIndex: STONE_COUNT - 1, cardId: '1red' },
    { type: 'claimStone', stoneIndex: 0 },
    { type: 'rematch' },
  ])('accepts %j', (message) => {
    expect(parse(message)).toEqual(message)
  })

  it.each([
    null,
    42,
    [],
    {},
    { type: 'unknown' },
    { type: 'join' },
    { type: 'join', playerId: '' },
    { type: 'join', playerId: 'x'.repeat(65) },
    { type: 'placeCard', stoneIndex: 'length', cardId: '1red' },
    { type: 'placeCard', stoneIndex: 1.5, cardId: '1red' },
    { type: 'placeCard', stoneIndex: -1, cardId: '1red' },
    { type: 'placeCard', stoneIndex: STONE_COUNT, cardId: '1red' },
    { type: 'placeCard', stoneIndex: 0 },
    { type: 'claimStone' },
    { type: 'claimStone', stoneIndex: STONE_COUNT },
  ])('rejects %j', (message) => {
    expect(parse(message)).toBeNull()
  })

  it('rejects invalid JSON', () => {
    expect(parseClientMessage('{nope')).toBeNull()
  })
})
