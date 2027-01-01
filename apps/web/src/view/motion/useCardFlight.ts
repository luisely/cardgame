import { useLayoutEffect, useRef } from 'react'
import { useAnimate, useReducedMotion, type Transition } from 'motion/react'

type Flight = {
  from: { x: number; y: number; scale: number; rotate: number; rotateY?: number }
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
    // Moved as a finished picture. Chrome would draw all of its engraving again on every frame.
    const card = cardRef.current
    card.style.willChange = 'transform'
    const controls = animate(
      cardRef.current,
      { x: [from.x, 0], y: [from.y, 0], scale: [from.scale, 1], rotate: [from.rotate, 0], rotateY: [from.rotateY ?? 0, 0] },
      transition,
    )
    let isCurrent = true
    controls.then(() => {
      if (!isCurrent) return
      slot.style.zIndex = ''
      // Not kept: the picture was taken at the size the card had when it left.
      card.style.willChange = ''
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
