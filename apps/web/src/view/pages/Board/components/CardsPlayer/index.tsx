import type { CSSProperties } from 'react'
import * as m from 'motion/react-m'
import type { AnyCard } from '@shared/card'
import { isSpecial } from '@shared/specialCards'
import type { BoardSide } from '../../../../components/PlayedCard'
import { CardButton } from '../../../../components/CardButton'
import { anchorBox } from '../../../../motion/anchors'
import { findDeparture, isLastPlayed, offsetBetween } from '../../../../motion/cardOrigin'
import type { Turn } from '../../../../components/useTurn'
import { useCardFlight } from '../../../../motion/useCardFlight'

type HandCardProps = {
  card: AnyCard
  index: number
  isDisabled: boolean
  isSelected: boolean
  side: BoardSide
  onSelect: (card: AnyCard, element: HTMLElement) => void
}

/** A card in the hand, which flies out of the deck when it is dealt or drawn, or back from its stone. */
function HandCard({ card, index, ...button }: HandCardProps) {
  const { slotRef, cardRef } = useCardFlight((target) => {
    const stone = findDeparture(card.id)
    if (stone) {
      return {
        from: { ...offsetBetween(stone, target), rotate: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 27 },
      }
    }
    // A spell or a god taken back: no card lay on the table, and it does not come from the deck.
    if (isLastPlayed(card.id)) return null

    const deck = anchorBox(isSpecial(card) ? 'specialDeck' : 'deck')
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
      // Its own layer, as the whole hand slides on every play. See useCardFlight.
      className="group relative will-change-transform"
    >
      <div ref={cardRef}>
        <CardButton card={card} {...button} />
      </div>
    </m.div>
  )
}

/**
 * Height of the hand on large screens. It takes a share of the height left over by the board,
 * so that two open hands (local mode) still fit, and is never smaller than on a laptop.
 */
const WIDE_HAND_HEIGHT = 'round(down, clamp(8rem, 40vh - 185px, 14rem), 2px)'

type CardsPlayerProps = {
  data: AnyCard[]
  turn: Turn
  /** Called on every tap, before the card reacts. */
  onTap?: () => void
  /** Where this hand is drawn. Online it does not follow from the seat. */
  side: BoardSide
}

export function CardsPlayer({ data, turn, onTap, side }: CardsPlayerProps) {
  return (
    <div
      // Lit on the turn, even while the cards are locked by a lost connection.
      data-turn={turn.isMyTurn}
      className={`hand ${side === 'up' ? 'hand-up' : ''} flex items-center justify-center gap-0.5 md:gap-1 h-22 md:h-32 wide:h-(--wide-hand) w-full`}
      style={
        {
          // Phones: every card shrinks a little rather than letting the hand overflow.
          '--hand-card': `min(3.5rem, calc((100vw - 0.5rem) / ${data.length || 1} - 2px))`,
          '--wide-hand': WIDE_HAND_HEIGHT,
          // The 40rem are for the corner of the decks, beside the hand drawn on top.
          '--wide-hand-card': `round(down, min((${WIDE_HAND_HEIGHT} - 1rem) * 0.7, (100vw - 40rem) / ${data.length || 1} - 4px), 2px)`,
        } as CSSProperties
      }
    >
      {data.map((card, index) => (
        <HandCard
          key={card.id}
          card={card}
          index={index}
          isDisabled={!turn.selectableHand.includes(card)}
          isSelected={turn.selectedIds.includes(card.id)}
          side={side}
          onSelect={(tapped, element) => {
            onTap?.()
            turn.tapCard(tapped, element)
          }}
        />
      ))}
    </div>
  )
}
