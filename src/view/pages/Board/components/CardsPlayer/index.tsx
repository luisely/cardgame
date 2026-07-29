import { memo } from 'react'
import { Card } from '../../../../../app/entities/Card'
import { Player } from '../../../../../app/entities/Player'
import { CardButton } from '../../../../components/CardButton'

type CardsPlayerProps = {
  data: Card[]
  isDisabled: boolean
  player: Player
}

export const CardsPlayer = memo(function CardsPlayer({ data, isDisabled, player }: CardsPlayerProps) {
  return (
    <>
      {data.map((card) => (
        <div key={card.id}>
          <CardButton card={card} isDisabled={isDisabled} player={player} />
        </div>
      ))}
    </>
  )
})
