import { memo } from 'react'
import { Card } from '@shared/card'
import { twMerge } from 'tailwind-merge'

import { CardFace } from './CardFace'
import type { BoardSide } from './PlayedCard'

type CardButtonProps = {
  card: Card
  isDisabled: boolean
  isSelected: boolean
  side: BoardSide
  /** Receives the element too, so the play can later take off from where it is. */
  onSelect: (card: Card, element: HTMLElement) => void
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
      onClick={(event) => onSelect(card, event.currentTarget)}
      className={twMerge(
        'block w-14 h-20 md:w-20 md:h-28',
        // No double-tap zoom, which would swallow quick taps on phones.
        'rounded-md touch-manipulation disabled:cursor-not-allowed',
        'transition-all hover:bg-slate-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400',
        // Cards lift towards the board, which is below the hand drawn on top.
        isSelected
          ? 'bg-slate-100 ring-2 ring-emerald-400 -translate-y-3 data-[side=up]:translate-y-3'
          : 'motion-safe:group-hover:enabled:-translate-y-1 motion-safe:group-hover:enabled:data-[side=up]:translate-y-1',
      )}
    >
      <CardFace card={card} />
    </button>
  )
})
