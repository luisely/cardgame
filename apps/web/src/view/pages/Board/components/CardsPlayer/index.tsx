import { memo } from 'react'
import { Card } from '@shared/card'
import { Player } from '@shared/player'
import { CardButton } from '../../../../components/CardButton'

type CardsPlayerProps = {
  data: Card[]
  isDisabled: boolean
  player: Player
  /** The card armed for tap-to-play, if any. */
  selectedCardId?: string | null
  /** Arms (or disarms) a card by tap/click. Dragging keeps working alongside it. */
  onSelectCard?: (card: Card) => void
}

export const CardsPlayer = memo(function CardsPlayer({
  data,
  isDisabled,
  player,
  selectedCardId = null,
  onSelectCard,
}: CardsPlayerProps) {
  return (
    <>
      {data.map((card) => (
        <CardButton
          key={card.id}
          card={card}
          isDisabled={isDisabled}
          player={player}
          isSelected={card.id === selectedCardId}
          aria-pressed={onSelectCard ? card.id === selectedCardId : undefined}
          aria-label={`Carta ${card.cardValue}`}
          onClick={onSelectCard ? () => onSelectCard(card) : undefined}
        />
      ))}
    </>
  )
})
