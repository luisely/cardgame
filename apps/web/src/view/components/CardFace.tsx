import { twMerge } from 'tailwind-merge'
import { Card, CardColor } from '@shared/card'

import diamond from '../assets/diamond.svg'

const colorVariants: Record<CardColor, string> = {
  blue: 'bg-blue-700',
  yellow: 'bg-violet-700',
  green: 'bg-green-700',
  orange: 'bg-amber-700',
  red: 'bg-red-700',
  zinc: 'bg-zinc-700',
}

type CardFaceProps = {
  card: Card
  /** Extra classes for the coloured panel. It fills the height of its parent. */
  className?: string
  /** Sizing for the card value, which scales independently of the panel. */
  valueClassName?: string
}

/**
 * The face of a card, with no interaction attached. Shared by the draggable
 * {@link CardButton} on the board and by decorative uses outside the game, which
 * have no drag-and-drop context available.
 */
export function CardFace({ card, className, valueClassName }: CardFaceProps) {
  return (
    <div
      className={twMerge(
        ' h-[96%] m-[2px] rounded flex items-center justify-center',
        colorVariants[card.color],
        className,
      )}
    >
      <div className="relative flex h-full w-full items-center justify-center">
        {/*
          Sized from the card instead of a fixed 80px: the placed cards on a phone are
          smaller than that, so the diamond used to spill out of them (same in the rules
          panel). `object-contain` keeps it square whatever box it lands in.
        */}
        <img src={diamond} alt="" className="h-full w-full object-contain p-[6%]" />
        <p className={twMerge('drop-shadow-2xl absolute italic', valueClassName)}>{card.cardValue}</p>
      </div>
    </div>
  )
}
