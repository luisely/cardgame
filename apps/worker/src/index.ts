import { Server, routePartykitRequest, type Connection } from 'partyserver'
import type { ClientMessage, ServerMessage, Seat } from '@shared/protocol'
import { GameEngine } from './gameEngine'

export interface Env {
  GameRoom: DurableObjectNamespace<GameRoom>
}

type ConnState = { playerId: string; seat: Seat }

/** One Durable Object instance = one game room/match. Holds the authoritative state. */
export class GameRoom extends Server<Env> {
  private engine = new GameEngine()

  onMessage(connection: Connection, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string') return

    let msg: ClientMessage
    try {
      msg = JSON.parse(raw) as ClientMessage
    } catch {
      return
    }

    switch (msg.type) {
      case 'join':
        this.handleJoin(connection, msg.playerId)
        break
      case 'placeCard':
        this.handlePlaceCard(connection, msg.stoneIndex, msg.cardId)
        break
      case 'rematch':
        this.engine.rematch()
        this.broadcastState()
        break
    }
  }

  onClose(connection: Connection) {
    const state = this.stateOf(connection)
    if (!state) return

    // Only mark the seat disconnected if no other live connection still holds it.
    const seatStillHeld = [...this.getConnections()].some(
      (c) => c.id !== connection.id && this.stateOf(c)?.seat === state.seat,
    )
    if (!seatStillHeld) {
      this.engine.setConnected(state.seat, false)
      this.broadcastState()
    }
  }

  private handleJoin(connection: Connection, playerId: string) {
    const seat = this.engine.join(playerId)
    if (!seat) {
      this.send(connection, { type: 'error', message: 'Sala cheia' })
      return
    }
    connection.setState({ playerId, seat } satisfies ConnState)
    this.broadcastState()
  }

  private handlePlaceCard(connection: Connection, stoneIndex: number, cardId: string) {
    const state = this.stateOf(connection)
    if (!state) {
      this.send(connection, { type: 'error', message: 'Você ainda não entrou na sala' })
      return
    }
    const result = this.engine.placeCard(state.playerId, stoneIndex, cardId)
    if (!result.ok) {
      this.send(connection, { type: 'error', message: result.error })
      return
    }
    this.broadcastState()
  }

  /** Send each connected player its own filtered view (opponent hand/deck stay hidden). */
  private broadcastState() {
    for (const connection of this.getConnections()) {
      const state = this.stateOf(connection)
      if (!state) continue
      this.send(connection, { type: 'state', view: this.engine.viewFor(state.seat) })
    }
  }

  private stateOf(connection: Connection): ConnState | null {
    return (connection.state as ConnState | null) ?? null
  }

  private send(connection: Connection, message: ServerMessage) {
    connection.send(JSON.stringify(message))
  }
}

export default {
  async fetch(request, env) {
    return (await routePartykitRequest(request, env)) ?? new Response('Not Found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
