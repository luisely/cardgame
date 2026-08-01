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
  const { stones, handlePlaceCardOnStone, isAllowDrop } = useBoard()

  return (
    <div className="flex flex-col justify-center h-full px-1">
      <div
        // Tall rows on phones because each side stacks its 3 cards; short rows from md up
        // where they sit side by side, growing again as the board widens.
        className="grid grid-rows-[176px_32px_176px] md:grid-rows-[74px_32px_74px] xl:grid-rows-[84px_32px_84px] 2xl:grid-rows-[96px_32px_96px] min-[1800px]:grid-rows-[104px_32px_104px] grid-flow-col gap-x-1"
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
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
