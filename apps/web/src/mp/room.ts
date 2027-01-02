import { isStoneCount, STONE_COUNT, type StoneCount } from '@shared/createStones'
import { isGameMode, type GameMode } from '@shared/mode'

/** What whoever creates a match gets to choose. */
export type MatchSettings = { mode: GameMode; stoneCount: StoneCount; isTimed: boolean }

const DEFAULTS: MatchSettings = { mode: 'classic', stoneCount: STONE_COUNT, isTimed: true }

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

/** Settings asked for in the address, set by whoever creates a match. */
export function settingsFromUrl(): MatchSettings {
  const params = new URLSearchParams(window.location.search)
  const mode = params.get('mode')
  const stoneCount = Number(params.get('stones'))
  return {
    mode: isGameMode(mode) ? mode : DEFAULTS.mode,
    stoneCount: isStoneCount(stoneCount) ? stoneCount : DEFAULTS.stoneCount,
    isTimed: params.get('time') !== 'off',
  }
}

/** Only what differs from the usual match, to keep addresses short. */
function goTo(url: URL, { mode, stoneCount, isTimed }: MatchSettings): void {
  if (mode !== DEFAULTS.mode) url.searchParams.set('mode', mode)
  if (stoneCount !== DEFAULTS.stoneCount) url.searchParams.set('stones', String(stoneCount))
  if (!isTimed) url.searchParams.set('time', 'off')
  window.location.assign(url.toString())
}

/**
 * The settings travel only in the creator's address, never in the invite: the room keeps
 * the ones it was opened with.
 */
export function goToRoom(roomId: string, settings = DEFAULTS): void {
  goTo(new URL(roomUrl(roomId)), settings)
}

/** Never against the clock: the two players are side by side. */
export function goToLocal(settings: Omit<MatchSettings, 'isTimed'>): void {
  const url = new URL(window.location.href)
  url.search = '?local=1'
  url.hash = ''
  goTo(url, { ...settings, isTimed: true })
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
