import { FaCircleQuestion } from 'react-icons/fa6'
import { DeckPile } from '../../../../components/DeckPile'
import { Scoreboard } from '../../../../components/Scoreboard'
import { useBoard } from '../BoardContext/useBoard'

const NAMES = { top: 'TOP', bottom: 'BOTTOM' }

export function Header() {
  const { deck, stones, turnPlayer, winner, openRulesModal, startNewGame } = useBoard()

  return (
    <div className="after:content-[''] after:w-full after:h-1 after:block after:my-1 after:bg-linear-to-r after:from-zinc-800 after:via-green-500 after:to-zinc-800">
      <div className="flex h-10 md:h-12 2xl:h-14 justify-between items-center w-full">
        <div className="w-1/3 flex items-center gap-1">
          <button
            className="font-medium px-2 hover:text-emerald-500 transition-colors"
            onClick={openRulesModal}
            aria-label="Regras do jogo"
          >
            <FaCircleQuestion className="h-5 w-5 2xl:h-7 2xl:w-7" />
          </button>

          {winner && (
            <button
              type="button"
              className="text-xs md:text-sm 2xl:text-base font-medium px-2 py-1 rounded-md bg-emerald-700 hover:bg-emerald-600 transition-colors"
              onClick={startNewGame}
            >
              Novo jogo
            </button>
          )}
        </div>

        <div className="text-sm md:text-lg xl:text-xl 2xl:text-2xl flex flex-col text-orange-500 justify-center w-2/3 font-medium text-center leading-tight">
          {(winner && <span>{winner.toUpperCase()} WIN!</span>) || <span>{turnPlayer.toUpperCase()} TURN</span>}
          <Scoreboard stones={stones} up="top" down="bottom" names={NAMES} />
        </div>

        <div className="text-sm md:text-lg xl:text-xl 2xl:text-2xl font-medium px-2 flex justify-end w-1/3">
          <DeckPile count={deck.length} />
        </div>
      </div>
    </div>
  )
}
