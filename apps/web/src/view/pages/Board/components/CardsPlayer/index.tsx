import { memo } from 'react'
import * as m from 'motion/react-m'
import { Card } from '@shared/card'
import type { BoardSide } from '../../../../components/PlayedCard'
import { CardButton } from '../../../../components/CardButton'
import { anchorBox } from '../../../../motion/anchors'
import { offsetBetween } from '../../../../motion/cardOrigin'
import { useCardFlight } from '../../../../motion/useCardFlight'

type HandCardProps = {
  card: Card
  index: number
  isDisabled: boolean
  isSelected: boolean
  side: BoardSide
  onSelect: (card: Card, element: HTMLElement) => void
}

/** A card in the hand, which flies out of the deck when it is dealt or drawn. */
function HandCard({ card, index, ...button }: HandCardProps) {
  const { slotRef, cardRef } = useCardFlight((target) => {
    const deck = anchorBox('deck')
    if (!deck) return null
    return {
      from: { ...offsetBetween(deck, target), rotate: 20 },
      // Staggered, so the opening hand is dealt one card at a time.
      transition: { type: 'spring', stiffness: 200, damping: 25, delay: index * 0.05 },
    }
  })

  return (
    // The hand closes ranks and makes room for the drawn card. `group` lives on this
    // element because it stays still while the card inside lifts on hover.
    <m.div
      ref={slotRef}
      layout="position"
      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
      className="group relative"
    >
      <div ref={cardRef}>
        <CardButton card={card} {...button} />
      </div>
    </m.div>
  )
}

type CardsPlayerProps = {
  data: Card[]
  isDisabled: boolean
  /** Lights the hand up. Not the opposite of disabled: it survives a lost connection. */
  isTurn: boolean
  /** Where this hand is drawn. Online it does not follow from the seat. */
  side: BoardSide
  selectedId: string | undefined
  onSelect: (card: Card, element: HTMLElement) => void
}

export const CardsPlayer = memo(function CardsPlayer({
  data,
  isDisabled,
  isTurn,
  side,
  selectedId,
  onSelect,
}: CardsPlayerProps) {
  return (
    <div
      data-turn={isTurn}
      className={`hand ${side === 'up' ? 'hand-up' : ''} flex items-center justify-center gap-1 h-22 md:h-32 w-full`}
    >
      {data.map((card, index) => (
        <HandCard
          key={card.id}
          card={card}
          index={index}
          isDisabled={isDisabled}
          isSelected={card.id === selectedId}
          side={side}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
})
