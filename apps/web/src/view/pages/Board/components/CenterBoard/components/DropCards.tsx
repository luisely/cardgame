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
      // The side's cards hug the centre marker: bottom-anchored on top, top-anchored on
      // bottom. Fading the side that lost leaves the winning hand as the only crisp one.
      className="flex flex-col items-center justify-end data-[player=bottom]:justify-start data-[player=bottom]:pt-1 data-[candrop=true]:bg-zinc-900/30 h-full transition-opacity duration-500 data-[lost=true]:opacity-40"
    >
      {/*
        Stacked on phones, side by side from md up. A column then only needs the width of
        a single card instead of three, which is what makes 7 stones fit on a 360px screen
        while letting the cards grow. Portrait has vertical room to spare, not horizontal.
      */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-px md:gap-0">
        {cards.map((card) => (
          <CardButton
            key={card.id}
            card={card}
            isDisabled={true}
            player={player}
            canDrag={false}
            // Phones: one card per column, so it can be large. From md up three sit side by
            // side, so each must fit in (container - padding - gaps) / 7 divided by three.
            // Each step is sized for the *start* of its range, which is its tightest point.
            className="w-10 h-14 md:w-8 md:h-11 lg:w-11 lg:h-15 xl:w-14 xl:h-19 2xl:w-16 2xl:h-22 min-[1800px]:w-18 min-[1800px]:h-24"
            dropClassName="text-lg md:text-sm lg:text-lg xl:text-2xl 2xl:text-3xl"
          />
        ))}
      </div>
    </div>
  )
})
