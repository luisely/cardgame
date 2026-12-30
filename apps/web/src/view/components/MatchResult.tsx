import { useEffect, useState, type CSSProperties } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import type { CardColor } from '@shared/card'
import { DECK_COLORS } from '@shared/deck'
import { colorVariants } from './CardFace'
import { CardSymbol } from './CardSymbol'

/** Lets the deciding stone finish moving before anything covers the board. */
export const RESULT_DELAY_MS = 1400
/** How long the result stays up. The header keeps announcing it afterwards. */
export const RESULT_DURATION_MS = 5500

const PARTICLE_COUNT = 54

const PARTICLE_COLORS: Record<CardColor, string> = {
  red: 'text-red-500',
  orange: 'text-amber-400',
  green: 'text-green-500',
  blue: 'text-blue-500',
  yellow: 'text-violet-500',
  zinc: 'text-slate-300',
}

type Tone = 'emerald' | 'amber' | 'defeat'

const TONES: Record<Tone, { text: string; pill: string; rays: string }> = {
  emerald: {
    text: 'text-emerald-300 [text-shadow:0_0_28px_var(--color-emerald-500)]',
    pill: 'border-emerald-400/50 text-emerald-300',
    rays: 'text-emerald-400',
  },
  amber: {
    text: 'text-amber-300 [text-shadow:0_0_28px_var(--color-amber-500)]',
    pill: 'border-amber-400/50 text-amber-300',
    rays: 'text-amber-400',
  },
  defeat: { text: 'text-zinc-300', pill: 'border-zinc-500/50 text-zinc-400', rays: '' },
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

/** Suit symbols thrown from the centre. Plain CSS animations: there are too many for JS. */
function SymbolBurst() {
  const [particles] = useState(() =>
    Array.from({ length: PARTICLE_COUNT }, (_, index) => ({
      color: DECK_COLORS[index % DECK_COLORS.length],
      size: between(14, 34),
      style: {
        '--burst-x': `${between(-55, 55)}vw`,
        '--burst-up': `${between(-48, -8)}vh`,
        '--burst-spin': `${between(-900, 900)}deg`,
        '--burst-time': `${between(2.4, 4.2)}s`,
        '--burst-delay': `${between(0.25, 0.6)}s`,
      } as CSSProperties,
    })),
  )

  return (
    <div data-testid="symbol-burst" className="absolute left-1/2 top-1/2 motion-reduce:hidden">
      {particles.map(({ color, size, style }, index) => (
        <span key={index} className="burst-drift" style={style}>
          <span className="burst-fall">
            <span className={`block ${PARTICLE_COLORS[color]}`} style={{ width: size }}>
              <CardSymbol color={color} />
            </span>
          </span>
        </span>
      ))}
    </div>
  )
}

/** The six suits in a circle: they spin around a win, and fall off a defeat. */
function SymbolRing({ isWin }: { isWin: boolean }) {
  return (
    <m.div
      className="absolute inset-0"
      animate={{ rotate: isWin ? 360 : 0 }}
      transition={{ duration: 24, ease: 'linear', repeat: Infinity }}
    >
      {DECK_COLORS.map((color, index) => {
        const angle = (index / DECK_COLORS.length) * 360
        return (
          // Two rotations place the symbol on the circle and keep it upright.
          <span
            key={color}
            className="absolute left-1/2 top-1/2"
            style={{ transform: `rotate(${angle}deg) translateY(calc(var(--ring) * -1)) rotate(${-angle}deg)` }}
          >
            <m.span
              className="block -ml-5 -mt-5 md:-ml-8 md:-mt-8"
              initial={{ scale: 0, rotate: -180, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 15, delay: 0.15 + index * 0.08 }}
            >
              <m.span
                className="block"
                // Undoes the spin of the whole ring, or lets go of it.
                animate={isWin ? { rotate: -360 } : { y: 420, rotate: index % 2 ? 160 : -160, opacity: 0 }}
                transition={
                  isWin
                    ? { duration: 24, ease: 'linear', repeat: Infinity }
                    : { duration: 1.1, ease: 'easeIn', delay: 1.3 + index * 0.14 }
                }
              >
                <span
                  data-win={isWin}
                  className={`flex size-10 md:size-16 items-center justify-center rounded-lg md:rounded-xl bg-linear-to-br from-white/25 to-black/20 shadow-lg shadow-black/50 data-[win=false]:grayscale-75 ${colorVariants[color]}`}
                >
                  <CardSymbol color={color} className="w-6 md:w-10" />
                </span>
              </m.span>
            </m.span>
          </span>
        )
      })}
    </m.div>
  )
}

/** One word per line, letters dropping in one after the other. */
function Title({ message, className }: { message: string; className: string }) {
  let position = 0
  return (
    <p aria-hidden className={`flex flex-col items-center font-bold leading-none tracking-tight ${className}`}>
      {message.split(' ').map((word) => (
        <span key={word} className="flex text-5xl md:text-7xl">
          {[...word].map((letter, index) => (
            <m.span
              key={index}
              className="block"
              initial={{ opacity: 0, y: -50, scale: 1.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 17, delay: 0.45 + position++ * 0.05 }}
            >
              {letter}
            </m.span>
          ))}
        </span>
      ))}
    </p>
  )
}

type MatchResultProps = {
  /** Result text. Empty string means the match is still on. */
  message: string
  /** Why the match ended, e.g. "3 pedras vizinhas". */
  reason: string
  tone: Tone
}

/**
 * The moment a match is decided, shared by both boards. It goes away by itself or on the
 * first tap, and never blocks one: the buttons underneath stay usable the whole time.
 */
export function MatchResult({ message, reason, tone }: MatchResultProps) {
  const [isVisible, setIsVisible] = useState(false)
  const isWin = tone !== 'defeat'
  const { text, pill, rays } = TONES[tone]

  useEffect(() => {
    setIsVisible(false)
    if (!message) return

    const showId = window.setTimeout(() => setIsVisible(true), RESULT_DELAY_MS)
    const hideId = window.setTimeout(() => setIsVisible(false), RESULT_DELAY_MS + RESULT_DURATION_MS)
    return () => {
      window.clearTimeout(showId)
      window.clearTimeout(hideId)
    }
  }, [message])

  useEffect(() => {
    if (!isVisible) return
    const dismiss = () => setIsVisible(false)
    window.addEventListener('pointerdown', dismiss)
    return () => window.removeEventListener('pointerdown', dismiss)
  }, [isVisible])

  return (
    <AnimatePresence>
      {isVisible && message && (
        <m.div
          key="result"
          role="status"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-40 overflow-hidden pointer-events-none flex items-center justify-center bg-[radial-gradient(circle,rgb(9_9_11/0.93)_0%,rgb(9_9_11/0.78)_100%)] [--ring:8.5rem] md:[--ring:14rem]"
        >
          <span className="sr-only">{`${message}. ${reason}`}</span>

          {isWin && (
            <>
              <div aria-hidden className={`result-rays motion-reduce:animate-none ${rays}`} />
              <SymbolBurst />
            </>
          )}

          <div aria-hidden className="relative flex size-0 items-center justify-center">
            <SymbolRing isWin={isWin} />
            <div className="flex flex-col items-center gap-4 md:gap-6">
              <Title message={message} className={text} />
              <m.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.4 }}
                className={`rounded-full border bg-zinc-950/70 px-3 py-1.5 md:px-4 md:py-2 text-xs md:text-base leading-none whitespace-nowrap ${pill}`}
              >
                {reason}
              </m.p>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
