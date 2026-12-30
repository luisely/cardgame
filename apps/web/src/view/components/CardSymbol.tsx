import type { ReactNode } from 'react'
import type { CardColor } from '@shared/card'

/**
 * One silhouette per colour, so suits can be told apart without relying on hue.
 * Drawn in a 24x24 box with `currentColor`.
 */
const SYMBOLS: Record<CardColor, ReactNode> = {
  // Flame
  red: (
    <path d="M12.5 1.5c.8 4.3-5.9 6.7-5.9 12.9a5.7 5.7 0 0 0 11.4.2c0-2.9-1.3-4.5-2.2-6.3-.4 1.5-1 2.4-1.9 2.8.5-3.6-.1-7.2-1.4-9.6Z" />
  ),
  // Sun
  orange: (
    <>
      <circle cx="12" cy="12" r="4.8" />
      <path
        d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  // Leaf
  green: (
    <>
      <path d="M21 3C10.5 3 4.5 7 4.5 13.5c0 3.3 2.3 5.8 5.8 5.8C17 19.3 21 13 21 3Z" />
      <path d="M9 15.5 3.5 21.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  // Drop
  blue: <path d="M12 1.8S5 10 5 15a7 7 0 0 0 14 0C19 10 12 1.8 12 1.8Z" />,
  // Moon
  yellow: <path d="M20.5 14.8A9 9 0 1 1 9.2 3.5a7.3 7.3 0 0 0 11.3 11.3Z" />,
  // Mountains
  zinc: <path d="M1.5 20 9 5.5l4.3 7.6 2.4-3.3L22.5 20Z" />,
}

export function CardSymbol({ color, className }: { color: CardColor; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false" className={className}>
      {SYMBOLS[color]}
    </svg>
  )
}
