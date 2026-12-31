import { memo } from 'react'
import type { AnyCard } from '@shared/card'
import { twMerge } from 'tailwind-merge'

import { resetFoil, tiltFoil } from './foilTilt'
import type { BoardSide } from './PlayedCard'
import { AnyCardFace } from './SpecialCardFace'

type CardButtonProps = {
  card: AnyCard
  isDisabled: boolean
  isSelected: boolean
  side: BoardSide
  /** Receives the element too, so the play can later take off from where it is. */
  onSelect: (card: AnyCard, element: HTMLElement) => void
}

/** A card in the hand. Tapping picks it; the stone is chosen afterwards. */
export const CardButton = memo(function CardButton({
  card,
  isDisabled,
  isSelected,
  side,
  onSelect,
}: CardButtonProps) {
  return (
    <button
      data-testid="card"
      data-side={side}
      type="button"
      disabled={isDisabled}
      aria-pressed={isSelected}
      onPointerMove={tiltFoil}
      onPointerLeave={resetFoil}
      onClick={(event) => onSelect(card, event.currentTarget)}
      className={twMerge(
        // Phones: as wide as the number of cards allows, see CardsPlayer.
        'block w-(--hand-card) aspect-[7/10] md:w-20 wide:w-(--wide-hand-card)',
        // No double-tap zoom, which would swallow quick taps on phones.
        'rounded-md touch-manipulation disabled:cursor-not-allowed',
        'foil-tilt',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400',
        // Cards lift towards the board, which is below the hand drawn on top.
        isSelected
          ? 'bg-zinc-950 ring-2 ring-emerald-400 -translate-y-3 data-[side=up]:translate-y-3'
          : 'motion-safe:group-hover:enabled:-translate-y-1 motion-safe:group-hover:enabled:data-[side=up]:translate-y-1',
      )}
    >
      <AnyCardFace card={card} />
    </button>
  )
})
