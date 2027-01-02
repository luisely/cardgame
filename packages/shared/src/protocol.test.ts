import { describe, it, expect } from 'vitest'
import { parseClientMessage } from './protocol'
import { LONG_STONE_COUNT, STONE_COUNT } from './createStones'

const parse = (value: unknown) => parseClientMessage(JSON.stringify(value))

describe('parseClientMessage', () => {
  it.each([
    { type: 'join', playerId: 'abc' },
    { type: 'placeCard', stoneIndex: 0, cardId: '1red' },
    { type: 'placeCard', stoneIndex: LONG_STONE_COUNT - 1, cardId: '1red' },
    { type: 'claimStone', stoneIndex: 0 },
    { type: 'join', playerId: 'abc', mode: 'special' },
    { type: 'join', playerId: 'abc', stoneCount: STONE_COUNT },
    { type: 'join', playerId: 'abc', mode: 'special', stoneCount: LONG_STONE_COUNT },
    { type: 'join', playerId: 'abc', isTimed: true },
    { type: 'playSpecial', cardId: 'hermes', move: {} },
    { type: 'playSpecial', cardId: 'odin', move: { stoneIndex: 0, cardId: '1red', toStoneIndex: 2 } },
    { type: 'drawCard', deck: 'special' },
    { type: 'undoPlay' },
    { type: 'returnCards', cardIds: ['1red', 'odin'] },
    { type: 'pass' },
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
    { type: 'placeCard', stoneIndex: LONG_STONE_COUNT, cardId: '1red' },
    { type: 'placeCard', stoneIndex: 0 },
    { type: 'join', playerId: 'abc', mode: 'chaos' },
    { type: 'join', playerId: 'abc', stoneCount: 8 },
    { type: 'join', playerId: 'abc', stoneCount: '9' },
    { type: 'join', playerId: 'abc', isTimed: 'yes' },
    { type: 'playSpecial', cardId: 'odin' },
    { type: 'playSpecial', move: {} },
    { type: 'playSpecial', cardId: 'odin', move: { stoneIndex: LONG_STONE_COUNT } },
    { type: 'playSpecial', cardId: 'odin', move: { stoneIndex: 0, cardId: 3 } },
    { type: 'drawCard', deck: 'discard' },
    { type: 'returnCards', cardIds: '1red' },
    { type: 'returnCards', cardIds: [1, 2] },
    { type: 'returnCards', cardIds: ['a', 'b', 'c', 'd'] },
    { type: 'claimStone' },
    { type: 'claimStone', stoneIndex: LONG_STONE_COUNT },
  ])('rejects %j', (message) => {
    expect(parse(message)).toBeNull()
  })

  it('rejects invalid JSON', () => {
    expect(parseClientMessage('{nope')).toBeNull()
  })
})
