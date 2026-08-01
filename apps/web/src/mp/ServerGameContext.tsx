import { createContext, useContext, type ReactNode } from 'react'
import { useServerGame, type ServerGame } from './useServerGame'

const ServerGameContext = createContext<ServerGame | null>(null)

export function ServerGameProvider({ room, children }: { room: string; children: ReactNode }) {
  const game = useServerGame(room)
  return <ServerGameContext.Provider value={game}>{children}</ServerGameContext.Provider>
}

export function useGame(): ServerGame {
  const ctx = useContext(ServerGameContext)
  if (!ctx) {
    throw new Error('useGame must be used within a ServerGameProvider')
  }
  return ctx
}
