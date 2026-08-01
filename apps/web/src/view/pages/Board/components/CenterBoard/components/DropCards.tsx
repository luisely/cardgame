import { useDrop } from 'react-dnd'
import { Card, CardColor } from '@shared/card'
import { Player } from '@shared/player'
import { memo } from 'react'
import { CardButton } from '../../../../../components/CardButton'

export const colorVariants: Record<CardColor, string> = {
  blue: 'from-blue-700',
  yellow: 'from-violet-700',
  green: 'from-green-700',
  orange: 'from-orange-700',
  red: 'from-red-700',
  zinc: 'from-zinc-700',
}

type DropCardsProps = {
  player: Player
  onDrop: (item: { card: Card; player: Player }) => void
  isAllowDrop(item: { player: Player }): boolean
  cards: Card[]
  /** Dims this side once the opponent has claimed the stone. */
  hasLostStone?: boolean
}

export const DropCards = memo(function DropCards({
  cards,
  player,
  onDrop,
  isAllowDrop,
  hasLostStone = false,
}: DropCardsProps) {
  const [{ canDrop, isOver }, drop] = useDrop(
    () => ({
      accept: player,
      canDrop: isAllowDrop,
      drop: onDrop,
      collect: (monitor) => ({
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
      }),
    }),
    [onDrop, player, isAllowDrop],
  )
  const isActive = canDrop && isOver

  return (
    <div
      ref={(node) => {
        drop(node)
      }}
      data-active={isActive}
      data-candrop={canDrop}
      data-player={player}
      data-lost={hasLostStone}
      // Fading the side that lost leaves the winning hand as the only crisp one, which
      // reads at a glance across the whole board.
      className="flex data-[candrop=true]:bg-zinc-900/30 items-end justify-center data-[player=bottom]:items-start data-[player=bottom]:pt-1 h-full transition-opacity duration-500 data-[lost=true]:opacity-40"
    >
      {cards.map((card) => (
        <CardButton
          key={card.id}
          card={card}
          isDisabled={true}
          player={player}
          canDrag={false}
          // Sized per breakpoint so a full stone side (3 cards) always fits inside one
          // grid column: column width is (container - padding - gaps) / 7.
          className="w-6 h-8 md:w-8 md:h-11 lg:w-11 lg:h-15 xl:w-14 xl:h-19"
          dropClassName="text-xs md:text-sm lg:text-lg xl:text-2xl"
        />
      ))}
    </div>
  )
})
