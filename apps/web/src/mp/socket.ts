import { PartySocket } from 'partysocket'

// Must match the kebab-cased Durable Object binding name (GameRoom -> game-room).
export const PARTY = 'game-room'

/** Port `wrangler dev` serves the worker on. */
const DEV_WORKER_PORT = 8787

/**
 * Decides where the game server lives, from the app's point of view.
 *
 * An explicit `VITE_PARTY_HOST` always wins — that is how production points at the deployed
 * worker. Otherwise, in dev, the host is *derived from the page* rather than configured: the
 * worker runs next to the app on port 8787 of whichever machine is serving it, so opening the
 * app on `localhost` and opening it on a LAN address (which is what a phone must do) both
 * reach it, with no env file to edit when the address changes.
 *
 * Kept separate from {@link partyHost} so the rule is testable without stubbing `import.meta`.
 */
export function resolvePartyHost(
  configured: string | undefined,
  isDev: boolean,
  location: { hostname: string; host: string },
): string {
  if (configured) return configured
  if (isDev) return `${location.hostname}:${DEV_WORKER_PORT}`
  return location.host
}

/** WebSocket host for the Cloudflare worker. */
export function partyHost(): string {
  return resolvePartyHost(import.meta.env.VITE_PARTY_HOST, import.meta.env.DEV, window.location)
}

export function createGameSocket(room: string, id?: string): PartySocket {
  return new PartySocket({
    host: partyHost(),
    party: PARTY,
    room,
    id,
  })
}
