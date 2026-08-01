import { useCallback, useEffect, useRef, useState } from 'react'
import type PartySocket from 'partysocket'
import type { ClientMessage, PlayerView, ServerMessage } from '@shared/protocol'
import { createGameSocket } from './socket'
import { getPlayerId } from './playerId'

export type ConnectionStatus = 'connecting' | 'open' | 'closed'

export type ServerGame = {
  view: PlayerView | null
  status: ConnectionStatus
  error: string | null
  placeCard: (stoneIndex: number, cardId: string) => void
  rematch: () => void
}

export function useServerGame(room: string): ServerGame {
  const [view, setView] = useState<PlayerView | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [error, setError] = useState<string | null>(null)
  const socketRef = useRef<PartySocket | null>(null)

  useEffect(() => {
    const playerId = getPlayerId()
    const socket = createGameSocket(room, playerId)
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
        setError(message.message)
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

  const placeCard = useCallback((stoneIndex: number, cardId: string) => {
    socketRef.current?.send(JSON.stringify({ type: 'placeCard', stoneIndex, cardId } satisfies ClientMessage))
  }, [])

  const rematch = useCallback(() => {
    socketRef.current?.send(JSON.stringify({ type: 'rematch' } satisfies ClientMessage))
  }, [])

  return { view, status, error, placeCard, rematch }
}
