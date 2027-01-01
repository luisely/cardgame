import type { CSSProperties, ReactNode } from 'react'
import type { Card } from '@shared/card'
import { CardBack } from './CardBack'
import { CardFace } from './CardFace'
import { RuneCircle } from './RuneCircle'

/** The brand motif, also printed on the back of the cards. */
export const DIAMOND_PATH =
  'M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0Z'

const red = (cardValue: number): Card => ({ id: `${cardValue}red`, cardValue, color: 'red' })

/** Back to front, each with its place in the fan, counted from the middle. */
const FAN: Array<{ place: number; card: ReactNode }> = [
  { place: -2, card: <CardBack className="h-[calc(100%-4px)] m-[2px]" /> },
  { place: 2, card: <CardBack deck="special" className="h-[calc(100%-4px)] m-[2px]" /> },
  { place: -1, card: <CardFace card={red(3)} /> },
  { place: 1, card: <CardFace card={red(5)} /> },
  { place: 0, card: <CardFace card={red(4)} /> },
]

/**
 * Game logo: the strongest hand in the game (a run of one colour) opened like a fan, between
 * the backs of the two decks. Made of the same cards as the board, so it always looks like
 * the game it opens. Its size follows `--logo-card`, the width of a card.
 */
export function GameLogo({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`logo ${className}`}>
      <RuneCircle className="w-[calc(var(--logo-card)*2.2)] opacity-45" />
      {FAN.map(({ place, card }) => (
        <div key={place} className="logo-card" style={{ '--place': place } as CSSProperties}>
          {card}
        </div>
      ))}
    </div>
  )
}
