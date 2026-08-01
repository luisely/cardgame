const KEY = 'cardgame:playerId'

/** Stable anonymous identity so reconnections reclaim the same seat. */
export function getPlayerId(): string {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(KEY, id)
  }
  return id
}
