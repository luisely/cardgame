import { useEffect, useMemo, useRef, useState } from 'react'
import type PartySocket from 'partysocket'
import type { ClientMessage, GameErrorCode, PlayerView, ServerMessage } from '@shared/protocol'
import type { GameActions } from '../view/components/useTurn'
import { settingsFromUrl } from './room'
import { createGameSocket } from './socket'
import { getPlayerId } from './playerId'

export type ConnectionStatus = 'connecting' | 'open' | 'closed'

export type ServerGame = {
  view: PlayerView | null
  status: ConnectionStatus
  error: GameErrorCode | null
  actions: GameActions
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
      send({ type: 'join', playerId, ...settingsFromUrl() }) // (re)claim our seat on connect/reconnect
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

  const { actions, rematch } = useMemo(() => {
    const send = (message: ClientMessage) => socketRef.current?.send(JSON.stringify(message))
    const actions: GameActions = {
      placeCard: (stoneIndex, cardId) => send({ type: 'placeCard', stoneIndex, cardId }),
      claimStone: (stoneIndex) => send({ type: 'claimStone', stoneIndex }),
      playSpecial: (cardId, move) => send({ type: 'playSpecial', cardId, move }),
      drawCard: (deck) => send({ type: 'drawCard', deck }),
      undoPlay: () => send({ type: 'undoPlay' }),
      returnCards: (cardIds) => send({ type: 'returnCards', cardIds }),
      pass: () => send({ type: 'pass' }),
    }
    return { actions, rematch: () => send({ type: 'rematch' }) }
  }, [])

  return { view, status, error: error?.code ?? null, actions, rematch }
}
