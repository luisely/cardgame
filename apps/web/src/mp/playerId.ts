import { randomId } from './randomId'

const KEY = 'cardgame:playerId'

/** 128 bits, matching what a v4 UUID would have carried. */
const PLAYER_ID_BYTES = 16

/** Stable anonymous identity so reconnections reclaim the same seat. */
export function getPlayerId(): string {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = randomId(PLAYER_ID_BYTES)
    localStorage.setItem(KEY, id)
  }
  return id
}
