import { PartySocket } from 'partysocket'

// Must match the kebab-cased Durable Object binding name (GameRoom -> game-room).
export const PARTY = 'game-room'

/** WebSocket host for the Cloudflare worker. In prod this is set via VITE_PARTY_HOST. */
export function partyHost(): string {
  return import.meta.env.VITE_PARTY_HOST ?? window.location.host
}

export function createGameSocket(room: string, id?: string): PartySocket {
  return new PartySocket({
    host: partyHost(),
    party: PARTY,
    room,
    id,
  })
}
