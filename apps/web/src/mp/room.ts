import { isGameMode, type GameMode } from '@shared/mode'

/** Long, unguessable room id (no auth, so the link is the secret). */
export function createRoomId(): string {
  const bytes = new Uint8Array(9)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Absolute shareable URL for a room. */
export function roomUrl(roomId: string): string {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('room', roomId)
  return url.toString()
}

/** Mode asked for in the address, set by whoever creates a match. */
export function modeFromUrl(): GameMode {
  const mode = new URLSearchParams(window.location.search).get('mode')
  return isGameMode(mode) ? mode : 'classic'
}

/**
 * The mode travels only in the creator's address, never in the invite: the room keeps the
 * one it was opened with.
 */
export function goToRoom(roomId: string, mode: GameMode = 'classic'): void {
  const url = new URL(roomUrl(roomId))
  if (mode !== 'classic') url.searchParams.set('mode', mode)
  window.location.assign(url.toString())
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
