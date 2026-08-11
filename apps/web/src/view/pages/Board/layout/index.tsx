import { useBoard } from '../components/BoardContext/useBoard'
import { CardsPlayer } from '../components/CardsPlayer'
import { CenterBoard } from '../components/CenterBoard/index'
import { Header } from '../components/Header'

export function Layout() {
  const { playersCards, turnPlayer, selectedCard, toggleSelectedCard } = useBoard()

  return (
    <div className="flex flex-col items-center justify-center h-full overflow-hidden bg-zinc-800">
      {/* Capped rather than fully fluid so ultrawide screens don't stretch the board into
          near-empty columns; px-6 keeps it off the edges at the 2xl breakpoint itself. */}
      <div className="flex flex-col text-white w-full h-full min-h-0 max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl 2xl:max-w-[1800px] 2xl:px-6">
        <Header />
        {/* Both hands and the board share whatever the header leaves. `min-h-0` is what lets
            them shrink to it instead of overflowing, and the gaps are fixed and small so no
            leftover space piles up between the board and a hand. */}
        <div className="flex flex-1 min-h-0 flex-col gap-1 md:gap-2">
          <div className="flex shrink-0 items-center justify-center gap-0.5 md:gap-1 h-[76px] md:h-32 w-full px-1">
            <CardsPlayer
              data={playersCards.top}
              isDisabled={turnPlayer !== 'top'}
              player="top"
              selectedCardId={turnPlayer === 'top' ? (selectedCard?.id ?? null) : null}
              onSelectCard={toggleSelectedCard}
            />
          </div>

          <div className="flex-1 min-h-0">
            <CenterBoard />
          </div>

          <div className="flex shrink-0 items-center justify-center gap-0.5 md:gap-1 h-[76px] md:h-32 w-full px-1 pb-1">
            <CardsPlayer
              data={playersCards.bottom}
              isDisabled={turnPlayer !== 'bottom'}
              player="bottom"
              selectedCardId={turnPlayer === 'bottom' ? (selectedCard?.id ?? null) : null}
              onSelectCard={toggleSelectedCard}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
