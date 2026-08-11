import { ComponentProps, memo } from 'react'
import { Card } from '@shared/card'
import { Player } from '@shared/player'
import { useDrag } from 'react-dnd'
import { twMerge } from 'tailwind-merge'

import { CardFace } from './CardFace'

type CardButtonProps = ComponentProps<'button'> & {
  card: Card
  isDisabled: boolean
  player: Player
  canDrag?: boolean
  /** Armed by tap-to-play: the next tap on a stone commits this card. */
  isSelected?: boolean
  className?: string
  dropClassName?: string
}

export const CardButton = memo(function CardButton({
  card,
  isDisabled,
  player,
  canDrag,
  isSelected = false,
  className,
  dropClassName,
  ...props
}: CardButtonProps) {
  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: player,
      item: { card, player },
      canDrag: canDrag ?? !isDisabled,
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
        handlerId: monitor.getHandlerId(),
      }),
    }),
    [card, player, canDrag, isDisabled],
  )

  return (
    <button
      {...props}
      ref={(node) => {
        drag(node)
      }}
      data-testid={`card`}
      data-d={isDragging}
      data-selected={isSelected}
      type="button"
      disabled={isDisabled}
      className={twMerge(
        // Small enough that a full hand of 6 still fits a 320px phone; the desktop size is
        // unchanged.
        'text-center w-12 h-16 md:w-20 md:h-28 text-2xl md:text-4xl',
        'rounded-md ',
        'transition-all hover:bg-slate-100',
        'data-[d=true]:opacity-20 disabled:cursor-not-allowed cursor-grab',
        // Armed for tap-to-play: lifted and ringed, so it is obvious which card the next
        // tap on a stone will commit.
        'data-[selected=true]:-translate-y-1 data-[selected=true]:ring-2 data-[selected=true]:ring-emerald-400',
        'animate-slideDownAndFade',
        className,
      )}
    >
      <CardFace card={card} valueClassName={dropClassName} />
    </button>
  )
})
