import { FaCircleQuestion } from 'react-icons/fa6'
import { MuteButton } from '../../../../components/MuteButton'
import { Scoreboard } from '../../../../components/Scoreboard'
import { TurnCorner } from '../../../../components/TurnCorner'
import type { Turn } from '../../../../components/useTurn'
import { winReasonText } from '../../../../components/winReasonText'
import { useBoard } from '../BoardContext/useBoard'

const NAMES = { top: 'TOP', bottom: 'BOTTOM' }

export function Header({ turn }: { turn: Turn }) {
  const { views, openRulesModal, startNewGame } = useBoard()
  const { stones, mode, turn: turnPlayer, winner, deckCount, special } = views.top

  return (
    <div className="after:content-[''] after:w-full after:h-1 after:block after:my-1 after:bg-linear-to-r after:from-zinc-800 after:via-green-500 after:to-zinc-800">
      <div className="flex h-11 tall:h-17 roomy:h-12 justify-between items-center pl-2 gap-1.5 md:gap-2 w-full">
        <div className="flex-1 flex items-center gap-1.5 md:gap-2">
          <button
            type="button"
            className="hover:text-emerald-500 transition-colors"
            onClick={openRulesModal}
            aria-label="Regras do jogo"
          >
            <FaCircleQuestion className="h-5 w-5 2xl:h-7 2xl:w-7" />
          </button>

          <MuteButton />

          {winner && (
            <button
              type="button"
              className="whitespace-nowrap text-xs md:text-sm 2xl:text-base font-medium px-1.5 md:px-2 py-1 rounded-md bg-emerald-700 hover:bg-emerald-600 transition-colors"
              onClick={startNewGame}
            >
              Novo jogo
            </button>
          )}
        </div>

        <Scoreboard stones={stones} mode={mode} up="top" down="bottom" names={NAMES} />

        <div className="flex-1 flex h-full justify-end">
          <TurnCorner
            deckCount={deckCount}
            special={special}
            headline={winner ? `${winner.toUpperCase()} WIN!` : `${turnPlayer.toUpperCase()} TURN`}
            detail={winner ? null : turn.prompt}
            fallback={winner ? winReasonText(stones, winner) : 'Escolha uma carta'}
            side={(winner || turnPlayer) === 'top' ? 'up' : 'down'}
          />
        </div>
      </div>
    </div>
  )
}
