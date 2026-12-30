import type { RefObject } from 'react'
import * as m from 'motion/react-m'
import type { Card } from '@shared/card'
import { anchorBox } from '../motion/anchors'
import { findOrigin, offsetBetween } from '../motion/cardOrigin'
import { useCardFlight } from '../motion/useCardFlight'
import { CardFace } from './CardFace'

/** Which half of the screen a side of the board is drawn on, regardless of its seat. */
export type BoardSide = 'up' | 'down'

/**
 * Box of a card on a stone, shared with the empty slots so both line up.
 *
 * Phones stack the three cards, from md up they sit side by side. Either way they overlap,
 * leaving the corner with value and symbol visible: three cards minus two overlaps must fit
 * in (container - padding - gaps) / 7, at the *start* of each range, its tightest point.
 * The last step is 1800px, in rem because Tailwind cannot order px next to its own.
 */
export const PLAYED_CARD_BOX =
  'shrink-0 w-10 h-14 md:w-11 md:h-15 lg:w-14 lg:h-19 xl:w-18 xl:h-25 2xl:w-21 2xl:h-29 min-[112.5rem]:w-24 min-[112.5rem]:h-34 ' +
  'not-first:-mt-3 md:not-first:mt-0 md:not-first:-ml-4 xl:not-first:-ml-5 2xl:not-first:-ml-6'

type PlayedCardProps = {
  card: Card
  side: BoardSide
  /** False while the board itself is appearing: cards already in play must not fly in. */
  isBoardReady: RefObject<boolean>
}

/** A card resting on a stone. It flies in from wherever it was played. */
export function PlayedCard({ card, side, isBoardReady }: PlayedCardProps) {
  const { slotRef, cardRef } = useCardFlight((target) => {
    if (!isBoardReady.current) return null

    const origin = findOrigin(card.id)
    if (origin) {
      return {
        from: { ...offsetBetween(origin, target), rotate: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 27 },
      }
    }
    // Not played from a hand on this screen: it is the opponent's.
    const hand = anchorBox('opponentHand')
    return {
      from: hand
        ? { ...offsetBetween(hand, target), scale: 0.8, rotate: -12 }
        : { x: 0, y: side === 'up' ? -target.bottom : window.innerHeight - target.top, scale: 1.4, rotate: -12 },
      transition: { type: 'spring', stiffness: 170, damping: 22 },
    }
  })

  return (
    // Slides over when another card joins the same side.
    <m.div ref={slotRef} layout="position" className={`relative ${PLAYED_CARD_BOX}`}>
      {/* flow-root keeps the face's margin inside, showing the light frame on every edge. */}
      <div
        ref={cardRef}
        className="flow-root h-full rounded-md shadow-md shadow-black/40 transition-colors hover:bg-slate-100 cursor-not-allowed"
      >
        <CardFace card={card} />
      </div>
    </m.div>
  )
}
