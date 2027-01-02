import { useEffect, useMemo, useState } from 'react'
import type { ClockView } from '@shared/protocol'
import { play } from '../../sound/player'

/** From here on the time left is a warning, to whoever has to play. */
const SHORT_SECONDS = 15
/** The last seconds of my own turn are heard, for whoever is not looking. */
const TICKING_SECONDS = 5

type TurnClockProps = {
  /** A new object with each message of the server, which is what sets the clock right. */
  clock: ClockView
  isMyTurn: boolean
}

/** The time left in the turn, in the colour of whoever is playing it. Only the server acts on it. */
export function TurnClock({ clock, isMyTurn }: TurnClockProps) {
  // Measured on a clock of this device that never jumps, from the time left the server sent.
  const end = useMemo(() => performance.now() + clock.remaining, [clock])
  const secondsLeft = () => Math.max(0, Math.ceil((end - performance.now()) / 1000))
  const [, setTick] = useState(0)
  const seconds = secondsLeft()

  useEffect(() => {
    const interval = window.setInterval(() => setTick((tick) => tick + 1), 250)
    return () => window.clearInterval(interval)
  }, [])

  const isTicking = isMyTurn && seconds > 0 && seconds <= TICKING_SECONDS
  useEffect(() => {
    if (isTicking) play([{ sound: 'tick', delay: 0 }])
  }, [isTicking, seconds])

  return (
    <div
      role="timer"
      aria-label={`${seconds} segundos para ${isMyTurn ? 'você' : 'o oponente'} jogar`}
      data-side={isMyTurn ? 'down' : 'up'}
      data-short={isMyTurn && seconds <= SHORT_SECONDS}
      className="group/clock flex items-center gap-1 md:gap-1.5 text-[11px] md:text-sm leading-none font-bold tabular-nums text-emerald-400 data-[side=up]:text-amber-400 data-[short=true]:text-red-400"
    >
      <span aria-hidden className="h-1 w-9 md:h-1.5 md:w-20 overflow-hidden rounded-full bg-zinc-700">
        <span
          className="block h-full origin-left rounded-full bg-current transition-transform duration-250 ease-linear"
          style={{ transform: `scaleX(${Math.min(1, seconds / clock.limit)})` }}
        />
      </span>
      <span aria-hidden className="w-[2ch] text-right motion-safe:group-data-[short=true]/clock:animate-pulse">
        {seconds}
      </span>
    </div>
  )
}
