import { useId, type CSSProperties, type ReactNode } from 'react'
import { isDiamondKind, type SpecialKind } from '@shared/specialCards'

// The ink is a variable so that the metal gradient can replace it, see SpecialSymbol.
const line = {
  fill: 'none',
  style: { stroke: 'var(--ink-paint, currentColor)' },
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

/** One drawing per special card, in a 24x24 box with `currentColor`, like the suit symbols. */
const SYMBOLS: Record<SpecialKind, ReactNode> = {
  // Cut gem
  sapphire: (
    <>
      <path d="M6.5 3h11L22 9 12 21.5 2 9Z" opacity="0.55" />
      <path d="M6.5 3h11L22 9 12 21.5 2 9ZM2 9h20M6.5 3 9 9l3 12.5L15 9l2.5-6M9 9l3-6 3 6" {...line} strokeWidth={1.3} />
    </>
  ),
  // Pearl with its glint
  pearl: (
    <>
      <circle cx="12" cy="12" r="9.5" opacity="0.6" />
      <circle cx="12" cy="12" r="9.5" {...line} strokeWidth={1.3} />
      <path d="M6.5 11A5.8 5.8 0 0 1 11 6.4" {...line} />
    </>
  ),
  // Hexagonal stone
  topaz: (
    <>
      <path d="M12 2l8.7 5v10L12 22l-8.7-5V7Z" opacity="0.55" />
      <path d="M12 2l8.7 5v10L12 22l-8.7-5V7ZM12 7l4.3 2.5v5L12 17l-4.3-2.5v-5ZM12 2v5M12 17v5M3.3 7l4.4 2.5M20.7 7l-4.4 2.5M3.3 17l4.4-2.5M20.7 17l-4.4-2.5" {...line} strokeWidth={1.3} />
    </>
  ),
  // Struck-out circle
  nullify: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM5.8 5.8l12.4 12.4" {...line} strokeWidth={2.6} />,
  // Two halves facing each other
  symmetry: (
    <>
      <path d="M9.5 5v14L2 12ZM14.5 5v14l7.5-7Z" />
      <path d="M12 2.5v3M12 10.5v3M12 18.5v3" {...line} />
    </>
  ),
  // Wing
  hermes: (
    <path d="M22 4C14 3.5 7 5.5 4.5 11 3.5 13.5 3 17 2 20c2-1 3.5-2 5-2.3 3 0 5.5-.7 7.5-2.7-1.7.2-3 0-4-.5 3.5 0 6.5-1.3 8.2-4-1.7.6-3.2.7-4.7.4C18 10 21 7.5 22 4Z" />
  ),
  // The eye he kept
  odin: (
    <>
      <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z" {...line} />
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 1v1.5M12 21.5V23" {...line} />
    </>
  ),
  // Sword
  ares: (
    <>
      <path d="M22 2l-1 5L10.5 17.5l-4-4L17 3Z" />
      <path d="M4 12.5l7.5 7.5M7.5 16.5 2.5 21.5" {...line} strokeWidth={2.6} />
    </>
  ),
  // Night sky: a thin moon and its stars
  nyx: (
    <>
      <path d="M12.5 2.2A10 10 0 1 0 21.8 15 8.3 8.3 0 1 1 12.5 2.2Z" />
      <path d="M16.5 4.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2L12 9l3.2-1.3ZM21 2l.6 1.4 1.4.6-1.4.6L21 6l-.6-1.4L19 4l1.4-.6Z" />
    </>
  ),
  // Horned mask
  loki: (
    <path
      fillRule="evenodd"
      d="M2 2c0 4 1.5 6.5 4 7.5V14c0 4 3 7 6 8 3-1 6-4 6-8V9.5c2.5-1 4-3.5 4-7.5-2 2.5-4.5 3.5-7 3.5H9C6.5 5.5 4 4.5 2 2ZM8 11.5l3 1.5c-.5 1.3-2.7 1.2-3-1.5Zm8 0-3 1.5c.5 1.3 2.7 1.2 3-1.5ZM9 17c2 1 4 1 6 0-1 2.3-5 2.3-6 0Z"
    />
  ),
}

type SpecialSymbolProps = {
  kind: SpecialKind
  className?: string
  /** Shaded as polished metal, in tones of `currentColor`, instead of flat. */
  isMetal?: boolean
}

export function SpecialSymbol({ kind, className, isMetal = false }: SpecialSymbolProps) {
  // Per drawing: a gradient takes `currentColor` from where it is defined.
  const id = `metal-${useId().replace(/\W/g, '')}`
  // The cuts of a gem are drawn over its body, and need a plain ink to be seen on it.
  const isGem = isDiamondKind(kind)
  const paint = isMetal ? `url(#${id})` : 'currentColor'

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className={className}
      style={{ fill: paint, '--ink-paint': isGem ? 'currentColor' : paint } as CSSProperties}
    >
      {isMetal && (
        // In the units of the drawing, or straight lines, which have no box, would vanish.
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="7" y1="1" x2="15" y2="23">
          <stop offset="0" style={{ stopColor: 'color-mix(in srgb, currentColor 35%, white)' }} />
          <stop offset="0.45" style={{ stopColor: 'currentColor' }} />
          {/* The hard edge of a reflection. Stone has none, it just falls into shadow. */}
          {!isGem && <stop offset="0.52" style={{ stopColor: 'color-mix(in srgb, currentColor 72%, black)' }} />}
          {!isGem && <stop offset="0.6" style={{ stopColor: 'color-mix(in srgb, currentColor 60%, white)' }} />}
          <stop offset="1" style={{ stopColor: `color-mix(in srgb, currentColor ${isGem ? 45 : 78}%, black)` }} />
        </linearGradient>
      )}
      {SYMBOLS[kind]}
    </svg>
  )
}
