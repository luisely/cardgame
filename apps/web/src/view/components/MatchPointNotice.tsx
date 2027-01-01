import * as m from 'motion/react-m'
import type { BoardSide } from './PlayedCard'

type MatchPointNoticeProps = {
  side: BoardSide
  /** Who is one stone away, as in "falta 1 pedra para…". */
  name: string
}

/**
 * Tells that whoever holds this hand is one stone away from winning. Goes inside a
 * `relative` wrapper around the hand, and floats on its board side without taking space.
 *
 * Hidden on short screens, where it would cover the combinations; the header says it there.
 * The lower one also steps aside for the text of `DrawButtons`, which takes the same place.
 */
export function MatchPointNotice({ side, name }: MatchPointNoticeProps) {
  return (
    <div
      data-side={side}
      className="absolute inset-x-0 z-10 flex justify-center pointer-events-none data-[side=up]:top-full data-[side=up]:pt-4 data-[side=down]:bottom-full data-[side=down]:pb-4 [@media(max-height:720px)]:hidden [:has(.draw-guidance)>&]:data-[side=down]:hidden"
    >
      <m.p
        role="status"
        data-side={side}
        initial={{ opacity: 0, y: side === 'up' ? -10 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        // Once the stone that brought them here has settled on their side.
        transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 1.4 }}
        className="rounded-full border px-3 py-1 text-[11px] md:text-sm leading-none font-medium whitespace-nowrap bg-zinc-900/90 data-[side=up]:border-amber-400/50 data-[side=up]:text-amber-400 data-[side=down]:border-emerald-400/50 data-[side=down]:text-emerald-400"
      >
        Falta 1 pedra para {name}
      </m.p>
    </div>
  )
}
