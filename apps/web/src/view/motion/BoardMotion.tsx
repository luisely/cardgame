import type { ReactNode } from 'react'
import { domMax, LazyMotion, MotionConfig } from 'motion/react'

/**
 * Enables the `m.*` components of a board. Imported only by the board pages, which are
 * loaded on demand, so the animation code stays out of the home screen bundle.
 */
export function BoardMotion({ children }: { children: ReactNode }) {
  return (
    // domMax rather than domAnimation: the hand relies on layout animations.
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
