import type { StoneCount } from '@shared/createStones'
import type { ReactNode } from 'react'
import { MAX_MISSED_TURNS } from '@shared/mode'
import type { GameErrorCode, PlayerView } from '@shared/protocol'
import { ServerGameProvider, useGame } from '../../../mp/ServerGameContext'
import { createRoomId, goToRoom, goHome } from '../../../mp/room'
import { BoardMotion } from '../../motion/BoardMotion'
import { GameBoard } from './GameBoard'
import { WaitingScreen } from './WaitingScreen'

const ERROR_LABELS: Record<GameErrorCode, string> = {
  'room-full': 'Esta sala já está cheia',
  'not-in-room': 'Você ainda não entrou na sala',
  'not-in-progress': 'A partida não está em andamento',
  'not-finished': 'A partida ainda não terminou',
  'not-your-turn': 'Não é a sua vez',
  'invalid-stone': 'Pedra inválida',
  'stone-claimed': 'Esta pedra já tem dono',
  'cannot-claim': 'O oponente ainda pode vencer esta pedra',
  'stone-full': 'Seu lado desta pedra já está completo',
  'card-not-in-hand': 'Esta carta não está na sua mão',
  'opponent-away': 'O oponente está desconectado',
  'wrong-step': 'Termine primeiro a jogada em andamento',
  'special-limit': 'Você já jogou uma especial a mais que o oponente',
  'sapphire-used': 'Você já tem uma Safira na mesa',
  'invalid-target': 'Esta carta não pode ser usada aí',
  'deck-empty': 'Este baralho acabou',
  'invalid-return': 'Escolha as cartas a devolver',
  'cannot-pass': 'Você ainda pode jogar uma carta normal',
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-zinc-800 text-white flex items-center justify-center p-6 text-center">
      <div className="text-lg space-y-4">{children}</div>
    </main>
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

/** What became of the turn that ran out. Short enough for one line on a phone. */
function timeOutNotice({ clock, mySeat, winner }: PlayerView): string | null {
  // Nothing from a server that has no clock yet.
  if (!clock?.timedOut || winner) return null
  const count = `(${clock.missed[clock.timedOut]}/${MAX_MISSED_TURNS})`
  return clock.timedOut === mySeat ? `Tempo esgotado: jogamos por você ${count}` : `O oponente ficou sem tempo ${count}`
}

function RoomScreen({ roomId }: { roomId: string }) {
  const { view, status, error, actions, rematch } = useGame()

  if (!view) {
    if (error === 'room-full') return <RoomFull />
    return <Centered>{status === 'open' ? 'Entrando na sala…' : 'Conectando à sala…'}</Centered>
  }

  if (view.phase === 'waiting') {
    return (
      <WaitingScreen
        roomId={roomId}
        mode={view.mode}
        stoneCount={view.stones.length as StoneCount}
        isTimed={!!view.clock}
      />
    )
  }

  const isOnline = status === 'open'
  // One notice at a time, most blocking first.
  let notice: string | null = null
  if (!isOnline) notice = 'Conexão perdida. Reconectando…'
  else if (error) notice = ERROR_LABELS[error]
  else if (!view.opponentConnected) notice = 'Oponente desconectado'
  else notice = timeOutNotice(view)

  return (
    <main className="relative h-dvh">
      {notice && (
        // Below the header, so it never hides whose turn it is.
        <div
          role="status"
          className="absolute top-12 tall:top-18 roomy:top-14 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-red-900/90 text-red-100 text-sm px-3 py-1 rounded-md border border-red-700"
        >
          {notice}
        </div>
      )}
      <GameBoard view={view} isOnline={isOnline} actions={actions} onRematch={rematch} />
    </main>
  )
}

export function Room({ roomId }: { roomId: string }) {
  return (
    <ServerGameProvider room={roomId}>
      <BoardMotion>
        <RoomScreen roomId={roomId} />
      </BoardMotion>
    </ServerGameProvider>
  )
}
