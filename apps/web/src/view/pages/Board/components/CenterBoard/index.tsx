import React from 'react'
import { useBoard } from '../BoardContext/useBoard'
import { DropCards } from './components/DropCards'

export function CenterBoard() {
  const { stones, handlePlaceCardOnStone, isAllowDrop } = useBoard()

  return (
    <div className="flex flex-col justify-center h-full px-1">
      <div
        className="grid grid-rows-[74px_32px_74px] xl:grid-rows-[84px_32px_84px] grid-flow-col gap-x-1"
        style={{ gridTemplateColumns: `repeat(${stones.length}, minmax(0, 1fr))` }}
      >
        {stones.map((stone, index) => (
          <React.Fragment key={stone.id}>
            <DropCards
              onDrop={({ card, player }) => handlePlaceCardOnStone(player, index, card)}
              isAllowDrop={({ player }) => isAllowDrop(index, player)}
              player="top"
              cards={stone.top.cards}
            />

            <div
              data-winner={!!stone.winner}
              className="stones data-[winner=true]:opacity-50 flex items-center justify-center"
            >
              <span className="tracking-tight md:tracking-normal italic">
                {stone.winner ? stone.winner.toUpperCase() + ' WIN' : 'STONE ' + stone.id}
              </span>
            </div>

            <DropCards
              player="bottom"
              onDrop={({ card, player }) => handlePlaceCardOnStone(player, index, card)}
              isAllowDrop={({ player }) => isAllowDrop(index, player)}
              cards={stone.bottom.cards}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
