import { useCallback, useEffect, useRef, useState } from 'react'
import type PartySocket from 'partysocket'
import type { ClientMessage, GameErrorCode, PlayerView, ServerMessage } from '@shared/protocol'
import { createGameSocket } from './socket'
import { getPlayerId } from './playerId'

export type ConnectionStatus = 'connecting' | 'open' | 'closed'

export type ServerGame = {
  view: PlayerView | null
  status: ConnectionStatus
  error: GameErrorCode | null
  placeCard: (stoneIndex: number, cardId: string) => void
  claimStone: (stoneIndex: number) => void
  rematch: () => void
}

/** How long a refused action stays on screen. */
const ERROR_DURATION_MS = 4000

export function useServerGame(room: string): ServerGame {
  const [view, setView] = useState<PlayerView | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [error, setError] = useState<{ code: GameErrorCode } | null>(null)
  const socketRef = useRef<PartySocket | null>(null)

  useEffect(() => {
    const playerId = getPlayerId()
    const socket = createGameSocket(room)
    socketRef.current = socket

    const send = (message: ClientMessage) => socket.send(JSON.stringify(message))

    const handleOpen = () => {
      setStatus('open')
      setError(null)
      send({ type: 'join', playerId }) // (re)claim our seat on connect/reconnect
    }
    const handleClose = () => setStatus('closed')
    const handleError = () => setStatus('closed')
    const handleMessage = (event: MessageEvent) => {
      let message: ServerMessage
      try {
        message = JSON.parse(event.data as string) as ServerMessage
      } catch {
        return
      }
      if (message.type === 'state') {
        setView(message.view)
        setError(null)
      } else if (message.type === 'error') {
        setError({ code: message.code })
      }
    }

    socket.addEventListener('open', handleOpen)
    socket.addEventListener('close', handleClose)
    socket.addEventListener('error', handleError)
    socket.addEventListener('message', handleMessage)

    return () => {
      socket.removeEventListener('open', handleOpen)
      socket.removeEventListener('close', handleClose)
      socket.removeEventListener('error', handleError)
      socket.removeEventListener('message', handleMessage)
      socket.close()
      socketRef.current = null
    }
  }, [room])

  // Refused actions fade on their own; a full room is a permanent answer, so it stays.
  useEffect(() => {
    if (!error || error.code === 'room-full') return
    const timeoutId = window.setTimeout(() => setError(null), ERROR_DURATION_MS)
    return () => window.clearTimeout(timeoutId)
  }, [error])

  const placeCard = useCallback((stoneIndex: number, cardId: string) => {
    socketRef.current?.send(JSON.stringify({ type: 'placeCard', stoneIndex, cardId } satisfies ClientMessage))
  }, [])

  const claimStone = useCallback((stoneIndex: number) => {
    socketRef.current?.send(JSON.stringify({ type: 'claimStone', stoneIndex } satisfies ClientMessage))
  }, [])

  const rematch = useCallback(() => {
    socketRef.current?.send(JSON.stringify({ type: 'rematch' } satisfies ClientMessage))
  }, [])

  return { view, status, error: error?.code ?? null, placeCard, claimStone, rematch }
}
