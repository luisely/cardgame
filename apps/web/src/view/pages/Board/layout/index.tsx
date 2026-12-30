import type { Card } from '@shared/card'
import { findMatchPoints } from '@shared/winCondition'
import { MatchPointNotice } from '../../../components/MatchPointNotice'
import { useCardSelection } from '../../../components/useCardSelection'
import { useBoard } from '../components/BoardContext/useBoard'
import { CardsPlayer } from '../components/CardsPlayer'
import { CenterBoard } from '../components/CenterBoard/index'
import { Header } from '../components/Header'

const NO_CARDS: Card[] = []

export function Layout() {
  const { playersCards, stones, turnPlayer, winner } = useBoard()
  const { selectedCard, toggleCard, takeSelected } = useCardSelection(winner ? NO_CARDS : playersCards[turnPlayer])

  return (
    <main className="flex flex-col items-center justify-center h-full table-surface">
      {/* Capped rather than fully fluid so ultrawide screens don't stretch the board into
          near-empty columns; px-6 keeps it off the edges at the 2xl breakpoint itself. */}
      <div className="flex flex-col text-white w-full h-full max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl 2xl:max-w-[1800px] 2xl:px-6">
        <Header />
        <div className="flex flex-col h-full">
          <div className="relative">
            <CardsPlayer
              data={playersCards.top}
              isDisabled={!!winner || turnPlayer !== 'top'}
              isTurn={!winner && turnPlayer === 'top'}
              side="up"
              selectedId={selectedCard?.id}
              onSelect={toggleCard}
            />
            {findMatchPoints(stones, 'top').length > 0 && <MatchPointNotice side="up" name="TOP" />}
          </div>

          <div className="flex-1">
            <CenterBoard selectedCard={selectedCard} takeSelected={takeSelected} />
          </div>

          <div className="relative">
            <CardsPlayer
              data={playersCards.bottom}
              isDisabled={!!winner || turnPlayer !== 'bottom'}
              isTurn={!winner && turnPlayer === 'bottom'}
              side="down"
              selectedId={selectedCard?.id}
              onSelect={toggleCard}
            />
            {findMatchPoints(stones, 'bottom').length > 0 && <MatchPointNotice side="down" name="BOTTOM" />}
          </div>
        </div>
      </div>
    </main>
  )
}
