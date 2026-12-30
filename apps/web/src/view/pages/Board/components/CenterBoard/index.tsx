import { useMemo } from 'react'
import type { Card } from '@shared/card'
import { findClaimableStones } from '@shared/claimStone'
import { findMatchPoints } from '@shared/winCondition'
import { useBoard } from '../BoardContext/useBoard'
import { StoneColumn } from '../../../../components/StoneColumn'
import type { ClaimSide } from '../../../../components/StoneMarker'

/** Hotseat board: seats are absolute, so 'top' is drawn up and 'bottom' down. */
const claimSideOf = (winner: string | null): ClaimSide => {
  if (winner === 'top') return 'up'
  if (winner === 'bottom') return 'down'
  return null
}

type CenterBoardProps = {
  selectedCard: Card | null
  /** Consumes the selection, returning the card to play. */
  takeSelected: () => Card | null
}

export function CenterBoard({ selectedCard, takeSelected }: CenterBoardProps) {
  const { stones, turnPlayer, winner, handlePlaceCardOnStone, handleClaimStone, canPlaceOn } = useBoard()
  const claimable = useMemo(
    () => (winner ? [] : findClaimableStones(stones, turnPlayer)),
    [winner, stones, turnPlayer],
  )
  const topMatchPoints = findMatchPoints(stones, 'top')
  const bottomMatchPoints = findMatchPoints(stones, 'bottom')

  return (
    <div className="flex flex-col justify-center h-full px-1">
      <div className="grid gap-x-1" style={{ gridTemplateColumns: `repeat(${stones.length}, minmax(0, 1fr))` }}>
        {stones.map((stone, index) => (
          <StoneColumn
            key={stone.id}
            stoneId={stone.id}
            up={stone.top}
            down={stone.bottom}
            claimedBy={claimSideOf(stone.winner)}
            ownerLabel={stone.winner?.toUpperCase() ?? ''}
            target={selectedCard && canPlaceOn(index, turnPlayer) ? claimSideOf(turnPlayer) : null}
            isDecisiveFor={{ up: topMatchPoints.includes(index), down: bottomMatchPoints.includes(index) }}
            claimableBy={claimable.includes(index) ? claimSideOf(turnPlayer) : null}
            onClaim={() => handleClaimStone(turnPlayer, index)}
            onPlay={() => {
              const card = takeSelected()
              if (card) handlePlaceCardOnStone(turnPlayer, index, card)
            }}
          />
        ))}
      </div>
    </div>
  )
}
