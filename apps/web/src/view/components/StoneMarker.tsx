import * as m from 'motion/react-m'
import type { SpellKind } from '@shared/specialCards'
import type { BoardSide } from './PlayedCard'
import { SPECIAL_EFFECTS, SPECIAL_NAMES } from './specialLabels'
import { SpecialSymbol } from './SpecialSymbol'

/** Which visual side of the board owns the stone, or null while it is unclaimed. */
export type ClaimSide = 'up' | 'down' | null

/** One carving per stone, as strokes in a 12x16 box. */
const RUNES = [
  'M3 1v14M3 7l6-5M3 12l6-5',
  'M2 15V1l8 5v9',
  'M3 1v14M3 4l6 4-6 4',
  'M3 1v14M3 1l6 5M3 6l6 5',
  'M3 15V1l6 3.5L3 8l6 7',
  'M9 1 3 8l6 7',
  'M1 2l10 12M11 2 1 14',
  'M3 15V1l6 4-6 4',
  'M2 1v14M10 1v14M2 6l8 4',
]

/** Two silhouettes, alternated so the row does not look stamped. */
const ROCKS = [
  'M17 3 38 2l12 12 4 21-7 20-18 7-19-5L2 38l3-22Z',
  'M20 2l19 4 13 15 2 19-10 17-20 5L6 52 2 30 8 11Z',
]

type StoneMarkerProps = {
  stoneId: string
  claimedBy: ClaimSide
  /** Name of the owner, read out once the stone is claimed. */
  ownerLabel: string
  /** Sides that would win the match by claiming it. */
  isDecisiveFor: Record<BoardSide, boolean>
  spells: SpellKind[]
  /** Whether a spell could be cast on it now. */
  isTarget: boolean
  /** Seconds to wait before showing a new owner. */
  delay: number
}

/**
 * The stone being fought over. Once claimed it slides to its owner's side and its
 * carving lights up. Position alone tells the owner, so the colour is only a second cue:
 * green for the lower side (always the viewer online), amber for the upper one.
 */
export function StoneMarker({ stoneId, claimedBy, ownerLabel, isDecisiveFor, spells, isTarget, delay }: StoneMarkerProps) {
  const index = Number(stoneId) - 1
  const decisiveFor =
    isDecisiveFor.up && isDecisiveFor.down ? 'both' : isDecisiveFor.up ? 'up' : isDecisiveFor.down ? 'down' : null

  return (
    <div
      data-claimed={claimedBy ?? 'none'}
      // Above the cards it comes to rest on.
      className="group/marker relative z-1 flex items-center justify-center text-zinc-300 data-[claimed=up]:text-amber-400 data-[claimed=down]:text-emerald-400"
    >
      <span className="sr-only">{claimedBy ? `Pedra ${stoneId}: ${ownerLabel}` : `Pedra ${stoneId}`}</span>

      {isTarget && (
        <span
          aria-hidden
          className="absolute inset-x-0 h-12 md:h-16 rounded-md bg-fuchsia-500/15 outline-1 -outline-offset-1 outline-dashed outline-fuchsia-400/80 transition-colors group-hover/stone:bg-fuchsia-500/35"
        />
      )}

      {/* The hollow it leaves behind, which makes the shift readable at a glance. */}
      <span
        aria-hidden
        className="absolute h-7 w-9 nine:max-md:w-8 md:h-8 md:w-11 rounded-[50%] bg-black/30 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]"
      />

      {/* Match point: the ring takes the colour of whoever is one stone away. */}
      {decisiveFor && (
        <span
          aria-hidden
          data-for={decisiveFor}
          className="absolute h-11 w-11 nine:max-md:size-10 md:h-14 md:w-14 rounded-full border-2 border-zinc-200 bg-current/10 shadow-[0_0_12px_currentColor] motion-safe:animate-matchPoint data-[for=up]:border-amber-400 data-[for=up]:text-amber-400 data-[for=down]:border-emerald-400 data-[for=down]:text-emerald-400"
        />
      )}

      <m.div
        aria-hidden
        // `initial={false}`: stones already claimed when the board appears stay put.
        initial={false}
        animate={{
          // Out of its hollow and just over the edge of the owner's cards. It grows, as
          // a trophy, so the shift is what keeps it short of their values.
          y: claimedBy === 'up' ? '-43%' : claimedBy === 'down' ? '43%' : '0%',
          scale: claimedBy ? [1, 1.45, 1.15] : 1,
        }}
        // After the deciding card has landed and its combination has been shown.
        transition={{ duration: 0.5, ease: 'easeInOut', delay: claimedBy ? delay : 0 }}
        className="relative h-10 nine:max-md:h-9 md:h-12"
      >
        {/* Inside the box that moves, so it travels with the stone. */}
        {claimedBy && (
          <m.span
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: delay + 0.25 }}
            className="absolute -inset-3 md:-inset-4"
          >
            <span className="stone-aura-glow" />
            <span className="stone-aura-rays" />
          </m.span>
        )}
        <svg viewBox="0 0 56 64" focusable="false" className="relative h-full overflow-visible">
        <defs>
          <linearGradient id={`rock-${stoneId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#71717a" />
            <stop offset="0.5" stopColor="#52525b" />
            <stop offset="1" stopColor="#27272a" />
          </linearGradient>
        </defs>
        <path
          d={ROCKS[index % ROCKS.length]}
          fill={`url(#rock-${stoneId})`}
          strokeWidth="2"
          strokeLinejoin="round"
          className="stroke-zinc-950/70"
        />
        {/* Chipped facets: light on the upper left, shade on the lower right. */}
        <path d="M9 18 19 7l17-1-13 8Z" className="fill-white/15" />
        <path d="M50 37l-6 16-15 5 14-11Z" className="fill-black/25" />

        {/* Carved: a pale lower lip under a stroke that takes the owner's colour. */}
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-[color,filter] duration-500 group-data-[claimed=up]/marker:drop-shadow-[0_0_4px_var(--color-amber-400)] group-data-[claimed=down]/marker:drop-shadow-[0_0_4px_var(--color-emerald-400)]"
          style={{ transitionDelay: `${claimedBy ? delay : 0}s` }}
        >
          <path d={RUNES[index % RUNES.length]} transform="translate(22 10)" stroke="currentColor" strokeWidth="2" />
          <text
            x="28"
            y="43"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="26"
            fontWeight="700"
            fill="currentColor"
          >
            {stoneId}
          </text>
        </g>
        </svg>
      </m.div>

      {/* Beside the stone and not on it, so they stay put when it slides to its owner. */}
      {spells.map((spell) => (
        <m.span
          key={spell}
          data-spell={spell}
          title={`${SPECIAL_NAMES[spell]}: ${SPECIAL_EFFECTS[spell]}`}
          initial={{ scale: 3, opacity: 0, rotate: -120 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          className="absolute left-0 data-[spell=symmetry]:left-auto data-[spell=symmetry]:right-0 xl:left-6 xl:data-[spell=symmetry]:right-6 top-1/2 -mt-2 md:-mt-3 flex size-4 md:size-6 items-center justify-center rounded-full border border-fuchsia-400 bg-zinc-950 text-fuchsia-300 shadow-[0_0_8px_var(--color-fuchsia-500)]"
        >
          <span className="sr-only">{SPECIAL_NAMES[spell]}</span>
          <SpecialSymbol kind={spell} className="w-2.5 md:w-4" />
        </m.span>
      ))}
    </div>
  )
}
