import { useLayoutEffect, useRef, type RefObject } from 'react'
import * as m from 'motion/react-m'
import type { Card, StoneCard } from '@shared/card'
import { anchorBox } from '../motion/anchors'
import { findDeparture, findOrigin, offsetBetween, rememberDeparture } from '../motion/cardOrigin'
import { useCardFlight } from '../motion/useCardFlight'
import { isFaceDown } from '@shared/faceDown'
import { isNormal } from '@shared/specialCards'
import { CardBack } from './CardBack'
import { COLOR_NAMES } from './CardFace'
import { SPECIAL_NAMES } from './specialLabels'
import { AnyCardFace } from './SpecialCardFace'

/** Which half of the screen a side of the board is drawn on, regardless of its seat. */
export type BoardSide = 'up' | 'down'

/**
 * Box of a card on a stone, shared with the empty slots so both line up.
 *
 * Phones stack the three cards, from md up they sit side by side. Either way they overlap,
 * leaving the corner with value and symbol visible: three cards minus two overlaps must fit
 * in (container - padding - gaps) / 7, at the *start* of each range, its tightest point.
 * The `nine:` steps do the same for the columns of a long match.
 * The last step is 1800px, in rem because Tailwind cannot order px next to its own.
 */
const PLAYED_CARD_SIZE =
  'shrink-0 w-10 h-14 md:w-11 md:h-15 lg:w-14 lg:h-19 xl:w-18 xl:h-25 2xl:w-21 2xl:h-29 min-[112.5rem]:w-24 min-[112.5rem]:h-34 ' +
  'nine:max-md:w-[min(2.5rem,calc((100vw-2.5rem)/9))] '

export const PLAYED_CARD_BOX =
  PLAYED_CARD_SIZE +
  'not-first:-mt-(--pile-overlap) md:not-first:mt-0 md:not-first:-ml-4 xl:not-first:-ml-5 2xl:not-first:-ml-6 ' +
  'nine:md:not-first:-ml-[26px] nine:lg:not-first:-ml-[30px] nine:xl:not-first:-ml-10 nine:2xl:not-first:-ml-[46px] nine:min-[112.5rem]:not-first:-ml-[49px]'

/** Same, for the four cards of a stone under symmetry: they take the room of three. */
export const PLAYED_CARD_BOX_OF_FOUR =
  PLAYED_CARD_SIZE +
  'not-first:-mt-(--pile-overlap-of-four) md:not-first:mt-0 md:not-first:-ml-[26px] lg:not-first:-ml-[30px] xl:not-first:-ml-[38px] 2xl:not-first:-ml-11 min-[112.5rem]:not-first:-ml-12 ' +
  'nine:md:not-first:-ml-8 nine:lg:not-first:-ml-[39px] nine:xl:not-first:-ml-[51px] nine:2xl:not-first:-ml-[59px] nine:min-[112.5rem]:not-first:-ml-[65px]'

/** Below this a card did not leave the table: React is only rehearsing in development. */
const MIN_STAY_MS = 100

function labelOf(card: StoneCard): string {
  if (isFaceDown(card)) return 'carta virada'
  return isNormal(card) ? `${card.cardValue} ${COLOR_NAMES[card.color]}` : SPECIAL_NAMES[card.special]
}

type PlayedCardProps = {
  card: StoneCard
  /** What a diamond stands for, once its side is complete. */
  assumed?: Card
  isColorRelevant: boolean
  /** Size and overlap, which depend on how many cards the stone takes. */
  box: string
  /** Set while a god may be pointed at this card. */
  onPick?: () => void
  /** Whether a god was pointed at it. */
  isPicked: boolean
  side: BoardSide
  /** False while the board itself is appearing: cards already in play must not fly in. */
  isBoardReady: RefObject<boolean>
  /** Whether this side had cards face down until now: the new ones are those, turned. */
  wasCovered: RefObject<boolean>
}

/** A card resting on a stone. It flies in from wherever it was played. */
export function PlayedCard({
  card,
  assumed,
  isColorRelevant,
  box,
  onPick,
  isPicked,
  side,
  isBoardReady,
  wasCovered,
}: PlayedCardProps) {
  const { slotRef, cardRef } = useCardFlight((target) => {
    if (!isBoardReady.current) return null

    const origin = findOrigin(card.id) ?? findDeparture(card.id)
    if (origin) {
      return {
        from: { ...offsetBetween(origin, target), rotate: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 27 },
      }
    }
    if (isFaceDown(card) || wasCovered.current) {
      return {
        from: { x: 0, y: 0, scale: 1, rotate: 0, rotateY: 90 },
        // The night sweeps the table from one end to the other.
        transition: { duration: 0.35, ease: 'easeOut', delay: 0.15 + (target.left / window.innerWidth) * 0.5 },
      }
    }
    // Neither from a hand on this screen nor from another stone: it is the opponent's.
    const hand = anchorBox('opponentHand')
    return {
      from: hand
        ? { ...offsetBetween(hand, target), scale: 0.8, rotate: -12 }
        : { x: 0, y: side === 'up' ? -target.bottom : window.innerHeight - target.top, scale: 1.4, rotate: -12 },
      transition: { type: 'spring', stiffness: 170, damping: 22 },
    }
  })

  const arrivedAt = useRef(0)
  useLayoutEffect(() => {
    arrivedAt.current ||= Date.now()
    const slot = slotRef.current
    return () => {
      if (!slot || Date.now() - arrivedAt.current < MIN_STAY_MS) return
      const { x, y, width, height } = slot.getBoundingClientRect()
      rememberDeparture(card.id, { x, y, width, height })
    }
  }, [card.id, slotRef])

  return (
    // Slides over when another card joins the same side. On its own layer: otherwise each card
    // that lands makes Chrome draw its neighbours again, engravings and all.
    <m.div ref={slotRef} layout="position" className={`relative will-change-transform ${box}`}>
      {/* flow-root keeps the face's margin inside, leaving the same gap on every edge. */}
      {/* Never `transition` or `transition-all` here: CSS would also ease the transform that the
          flight writes, and Firefox then plays it twice. */}
      <div
        ref={cardRef}
        data-pickable={!!onPick}
        data-picked={isPicked}
        className="relative flow-root h-full rounded-md shadow-md shadow-black/40 transition-colors cursor-not-allowed data-[pickable=true]:ring-2 data-[pickable=true]:ring-fuchsia-400 data-[pickable=true]:hover:brightness-125 data-[picked=true]:ring-2 data-[picked=true]:ring-emerald-400"
      >
        {isFaceDown(card) ? (
          <>
            <span className="sr-only">Carta virada</span>
            <CardBack className="h-[calc(100%-4px)] m-[2px]" />
          </>
        ) : (
          <AnyCardFace card={card} assumed={assumed} isColorRelevant={isColorRelevant} />
        )}
        {onPick && (
          <button
            type="button"
            onClick={onPick}
            aria-label={`Escolher ${labelOf(card)}`}
            className="absolute inset-0 rounded-md touch-manipulation focus-visible:outline-2 focus-visible:outline-emerald-400"
          />
        )}
      </div>
    </m.div>
  )
}
