import { randomId } from './randomId'

/** Long, unguessable room id (no auth, so the link is the secret). */
export function createRoomId(): string {
  return randomId(9)
}

/** Absolute shareable URL for a room. */
export function roomUrl(roomId: string): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('room', roomId)
  return url.toString()
}

export function goToRoom(roomId: string): void {
  window.location.assign(roomUrl(roomId))
}

export function goHome(): void {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  window.location.assign(url.toString())
}

/** Accept either a full invite link or a bare room code. */
export function extractRoomId(input: string): string {
  const trimmed = input.trim()
  try {
    const asUrl = new URL(trimmed)
    return asUrl.searchParams.get('room') ?? trimmed
  } catch {
    return trimmed
  }
}
