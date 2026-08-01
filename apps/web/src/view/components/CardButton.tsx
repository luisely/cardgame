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
  className?: string
  dropClassName?: string
}

export const CardButton = memo(function CardButton({
  card,
  isDisabled,
  player,
  canDrag,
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
      type="button"
      disabled={isDisabled}
      className={twMerge(
        'text-center w-14 h-20 md:w-20 md:h-28 text-3xl md:text-4xl',
        'rounded-md ',
        'transition-all hover:bg-slate-100',
        'data-[d=true]:opacity-20 disabled:cursor-not-allowed cursor-grab',
        'animate-slideDownAndFade',
        className,
      )}
    >
      <CardFace card={card} valueClassName={dropClassName} />
    </button>
  )
})
