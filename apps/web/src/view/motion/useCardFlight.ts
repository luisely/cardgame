import { useLayoutEffect, useRef } from 'react'
import { useAnimate, useReducedMotion, type Transition } from 'motion/react'

type Flight = {
  from: { x: number; y: number; scale: number; rotate: number }
  transition: Transition
}

/**
 * Flies a card in when it mounts. The slot stays put while the card inside it moves, so
 * the destination can be measured at any time.
 *
 * @param plan Decides the flight from the slot's box; null leaves the card where it is.
 */
export function useCardFlight(plan: (target: DOMRect) => Flight | null) {
  const slotRef = useRef<HTMLDivElement>(null)
  const [cardRef, animate] = useAnimate<HTMLDivElement>()
  const reduceMotion = useReducedMotion()

  // Before paint, so the card is never seen at its destination first.
  useLayoutEffect(() => {
    const slot = slotRef.current
    if (!slot || reduceMotion) return
    const flight = plan(slot.getBoundingClientRect())
    if (!flight) return

    const { from, transition } = flight
    // Otherwise whatever is drawn later would cover the card on its way.
    slot.style.zIndex = '20'
    const controls = animate(
      cardRef.current,
      { x: [from.x, 0], y: [from.y, 0], scale: [from.scale, 1], rotate: [from.rotate, 0] },
      transition,
    )
    let isCurrent = true
    controls.then(() => {
      if (isCurrent) slot.style.zIndex = ''
    })

    return () => {
      isCurrent = false
      controls.stop()
    }
    // Only the arrival is animated; later changes to these values must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { slotRef, cardRef }
}
