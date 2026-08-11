import React from 'react'
import { useBoard } from '../BoardContext/useBoard'
import { DropCards } from './components/DropCards'
import { StoneMarker, type ClaimSide } from '../../../../components/StoneMarker'

/** Hotseat board: seats are absolute, so 'top' is drawn up and 'bottom' down. */
const claimSideOf = (winner: string | null): ClaimSide => {
  if (winner === 'top') return 'up'
  if (winner === 'bottom') return 'down'
  return null
}

export function CenterBoard() {
  const { stones, handlePlaceCardOnStone, isAllowDrop, selectedCard, placeSelectedCardOnStone } = useBoard()

  return (
    <div className="flex flex-col justify-center h-full min-h-0 px-1">
      <div
        // Phones: the rows split the height that is actually available (the cards size
        // themselves to it), instead of a fixed height that forced the layout taller than a
        // short viewport. From md up the sides sit side by side, so the rows are short and
        // fixed again, growing as the board widens.
        className="grid h-full md:h-auto grid-rows-[minmax(0,1fr)_28px_minmax(0,1fr)] md:grid-rows-[74px_32px_74px] xl:grid-rows-[84px_32px_84px] 2xl:grid-rows-[96px_32px_96px] min-[1800px]:grid-rows-[104px_32px_104px] grid-flow-col gap-x-1"
        style={{ gridTemplateColumns: `repeat(${stones.length}, minmax(0, 1fr))` }}
      >
        {stones.map((stone, index) => (
          <React.Fragment key={stone.id}>
            <DropCards
              onDrop={({ card, player }) => handlePlaceCardOnStone(player, index, card)}
              isAllowDrop={({ player }) => isAllowDrop(index, player)}
              player="top"
              cards={stone.top.cards}
              hasLostStone={stone.winner === 'bottom'}
              // Only the seat on turn can have a card armed, so this lights up one side only.
              canTapPlace={!!selectedCard && isAllowDrop(index, 'top')}
              onTapPlace={() => placeSelectedCardOnStone(index)}
              tapLabel={`Jogar carta ${selectedCard?.cardValue ?? ''} na pedra ${stone.id}`}
            />

            <StoneMarker
              claimedBy={claimSideOf(stone.winner)}
              label={stone.winner ? stone.winner.toUpperCase() : 'PEDRA ' + stone.id}
            />

            <DropCards
              player="bottom"
              onDrop={({ card, player }) => handlePlaceCardOnStone(player, index, card)}
              isAllowDrop={({ player }) => isAllowDrop(index, player)}
              cards={stone.bottom.cards}
              hasLostStone={stone.winner === 'top'}
              canTapPlace={!!selectedCard && isAllowDrop(index, 'bottom')}
              onTapPlace={() => placeSelectedCardOnStone(index)}
              tapLabel={`Jogar carta ${selectedCard?.cardValue ?? ''} na pedra ${stone.id}`}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
