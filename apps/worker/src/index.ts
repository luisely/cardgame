import { Server, routePartykitRequest, type Connection } from 'partyserver'
import { parseClientMessage, type ClientMessage, type ServerMessage, type Seat } from '@shared/protocol'
import { GameEngine, type ActionResult, type EngineSnapshot } from '@shared/gameEngine'

export interface Env {
  GameRoom: DurableObjectNamespace<GameRoom>
}

type ConnState = { playerId: string; seat: Seat }

const SNAPSHOT_KEY = 'engine'

/** How long an untouched, empty room is kept before its storage is wiped. */
const ROOM_TTL_MS = 24 * 60 * 60 * 1000

/**
 * One Durable Object instance = one game room/match. Holds the authoritative state.
 *
 * Hibernation evicts the instance from memory while its sockets stay open, so every
 * change must be persisted: `onStart` rebuilds the engine when the room wakes up.
 */
export class GameRoom extends Server<Env> {
  static options = { hibernate: true }

  private engine = new GameEngine()

  async onStart() {
    const snapshot = await this.ctx.storage.get<EngineSnapshot>(SNAPSHOT_KEY)
    if (!snapshot) return

    this.engine.restore(snapshot)
    for (const connection of this.getConnections()) {
      const state = this.stateOf(connection)
      if (state) this.engine.setConnected(state.seat, true)
    }
  }

  onMessage(connection: Connection, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string') return

    const msg = parseClientMessage(raw)
    if (!msg) return

    switch (msg.type) {
      case 'join':
        this.handleJoin(connection, msg)
        break
      case 'placeCard':
        this.handleAction(connection, (playerId) => this.engine.placeCard(playerId, msg.stoneIndex, msg.cardId))
        break
      case 'claimStone':
        this.handleAction(connection, (playerId) => this.engine.claimStone(playerId, msg.stoneIndex))
        break
      case 'playSpecial':
        this.handleAction(connection, (playerId) => this.engine.playSpecial(playerId, msg.cardId, msg.move))
        break
      case 'drawCard':
        this.handleAction(connection, (playerId) => this.engine.drawCard(playerId, msg.deck))
        break
      case 'undoPlay':
        this.handleAction(connection, (playerId) => this.engine.undoPlay(playerId))
        break
      case 'returnCards':
        this.handleAction(connection, (playerId) => this.engine.returnCards(playerId, msg.cardIds))
        break
      case 'pass':
        this.handleAction(connection, (playerId) => this.engine.pass(playerId))
        break
      case 'rematch':
        this.handleAction(connection, (playerId) => this.engine.rematch(playerId))
        break
    }
  }

  onClose(connection: Connection) {
    this.releaseSeat(connection)
  }

  onError(connection: Connection, error: unknown) {
    console.error('connection error:', error)
    this.releaseSeat(connection)
  }

  async onAlarm() {
    if (this.engine.timeOut()) {
      this.persist()
      this.broadcastState()
      return
    }
    // Woken up too early for the turn, or only to renew a room still in use.
    if (this.engine.deadline() !== null || [...this.getConnections()].length > 0) {
      this.persist()
      return
    }
    await this.ctx.storage.deleteAll()
    this.engine = new GameEngine()
  }

  private releaseSeat(connection: Connection) {
    const state = this.stateOf(connection)
    if (!state) return

    // Only mark the seat disconnected if no other live connection still holds it. Compared
    // by identity: a reconnecting client reuses its connection id, so ids can collide.
    const seatStillHeld = [...this.getConnections()].some(
      (c) => c !== connection && this.stateOf(c)?.seat === state.seat,
    )
    if (!seatStillHeld) {
      this.engine.setConnected(state.seat, false)
      // The clock stops when both are away.
      this.persist()
      this.broadcastState()
    }
  }

  private handleJoin(connection: Connection, msg: Extract<ClientMessage, { type: 'join' }>) {
    const { playerId, mode, stoneCount, isTimed } = msg
    const seat = this.engine.join(playerId, mode, stoneCount, isTimed)
    if (!seat) {
      this.send(connection, { type: 'error', code: 'room-full' })
      return
    }
    connection.setState({ playerId, seat } satisfies ConnState)
    this.persist()
    this.broadcastState()
  }

  private handleAction(connection: Connection, action: (playerId: string) => ActionResult) {
    const state = this.stateOf(connection)
    const result: ActionResult = state ? action(state.playerId) : { ok: false, error: 'not-in-room' }
    if (!result.ok) {
      this.send(connection, { type: 'error', code: result.error })
      return
    }
    this.persist()
    this.broadcastState()
  }

  /**
   * Saves the match and renews the room's expiry. There is a single alarm per room, so it also
   * serves the clock of the turn, which always comes first. Not awaited on purpose: the runtime
   * holds outgoing messages until pending writes are durable, so players never see a
   * state that could still be lost.
   */
  private persist() {
    void this.ctx.storage.put(SNAPSHOT_KEY, this.engine.snapshot())
    void this.ctx.storage.setAlarm(this.engine.deadline() ?? Date.now() + ROOM_TTL_MS)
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
