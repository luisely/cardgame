import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import type { ReactNode } from 'react'
import { ServerGameProvider, useGame } from '../../../mp/ServerGameContext'
import { createRoomId, goToRoom, goHome } from '../../../mp/room'
import { GameBoard } from './GameBoard'
import { WaitingScreen } from './WaitingScreen'

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-zinc-800 text-white flex items-center justify-center p-6 text-center">
      <div className="text-lg space-y-4">{children}</div>
    </div>
  )
}

function RoomFull() {
  return (
    <Centered>
      <p>Esta sala já está cheia (2 jogadores).</p>
      <div className="flex gap-3 justify-center">
        <button
          type="button"
          onClick={() => goToRoom(createRoomId())}
          className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-600 transition-colors"
        >
          Criar nova sala
        </button>
        <button
          type="button"
          onClick={goHome}
          className="px-4 py-2 rounded-md bg-zinc-700 hover:bg-zinc-600 transition-colors"
        >
          Início
        </button>
      </div>
    </Centered>
  )
}

function RoomScreen({ roomId }: { roomId: string }) {
  const { view, status, error, placeCard, rematch } = useGame()

  if (!view) {
    if (error === 'Sala cheia') return <RoomFull />
    return <Centered>{status === 'open' ? 'Entrando na sala…' : 'Conectando à sala…'}</Centered>
  }

  if (view.phase === 'waiting') {
    return <WaitingScreen roomId={roomId} />
  }

  return (
    // `dvh` and not `vh`: on phones `100vh` counts the retractable browser toolbars, so the
    // board was always taller than the visible area and the page scrolled no matter what it
    // contained. `overflow-hidden` keeps the board a fixed surface — it never scrolls, it fits.
    <div className="relative h-[100dvh] overflow-hidden">
      {error && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 bg-red-900/90 text-red-100 text-sm px-3 py-1 rounded-md border border-red-700">
          {error}
        </div>
      )}
      <GameBoard view={view} onPlace={placeCard} onRematch={rematch} />
    </div>
  )
}

export function Room({ roomId }: { roomId: string }) {
  return (
    <ServerGameProvider room={roomId}>
      <DndProvider backend={HTML5Backend}>
        <RoomScreen roomId={roomId} />
      </DndProvider>
    </ServerGameProvider>
  )
}
