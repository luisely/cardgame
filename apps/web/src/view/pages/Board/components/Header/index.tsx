import { FaCircleQuestion } from 'react-icons/fa6'
import { useBoard } from '../BoardContext/useBoard'

export function Header() {
  const { deck, turnPlayer, winner, openRulesModal, startNewGame } = useBoard()

  return (
    <div className="shrink-0 after:content-[''] after:w-full after:h-1 after:block after:my-1 after:bg-linear-to-r after:from-zinc-800 after:via-green-500 after:to-zinc-800">
      <div className="flex h-9 md:h-12 2xl:h-14 justify-between items-center w-full">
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

        <div className="text-sm md:text-lg xl:text-xl 2xl:text-2xl flex text-orange-500 justify-center w-2/3 font-medium text-center">
          {(winner && <span>{winner.toUpperCase()} WIN!</span>) || <span>{turnPlayer.toUpperCase()} TURN</span>}
        </div>

        <div className="text-sm md:text-lg xl:text-xl 2xl:text-2xl font-medium px-2 text-end w-1/3">
          CARDS {deck.length}
        </div>
      </div>
    </div>
  )
}
