import * as m from 'motion/react-m'
import type { BoardSide } from './PlayedCard'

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
}

/**
 * The stone being fought over. Once claimed it slides to its owner's side and its
 * carving lights up. Position alone tells the owner, so the colour is only a second cue:
 * green for the lower side (always the viewer online), amber for the upper one.
 */
export function StoneMarker({ stoneId, claimedBy, ownerLabel, isDecisiveFor }: StoneMarkerProps) {
  const index = Number(stoneId) - 1
  const decisiveFor =
    isDecisiveFor.up && isDecisiveFor.down ? 'both' : isDecisiveFor.up ? 'up' : isDecisiveFor.down ? 'down' : null

  return (
    <div
      data-claimed={claimedBy ?? 'none'}
      className="group/marker relative flex items-center justify-center text-zinc-300 data-[claimed=up]:text-amber-400 data-[claimed=down]:text-emerald-400"
    >
      <span className="sr-only">{claimedBy ? `Pedra ${stoneId}: ${ownerLabel}` : `Pedra ${stoneId}`}</span>

      {/* The hollow it leaves behind, which makes the shift readable at a glance. */}
      <span
        aria-hidden
        className="absolute h-7 w-9 md:h-8 md:w-11 rounded-[50%] bg-black/30 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]"
      />

      {/* Match point: the ring takes the colour of whoever is one stone away. */}
      {decisiveFor && (
        <span
          aria-hidden
          data-for={decisiveFor}
          className="absolute h-11 w-11 md:h-14 md:w-14 rounded-full border-2 border-zinc-200 bg-current/10 shadow-[0_0_12px_currentColor] motion-safe:animate-matchPoint data-[for=up]:border-amber-400 data-[for=up]:text-amber-400 data-[for=down]:border-emerald-400 data-[for=down]:text-emerald-400"
        />
      )}

      <m.svg
        viewBox="0 0 56 64"
        aria-hidden
        focusable="false"
        // `initial={false}`: stones already claimed when the board appears stay put.
        initial={false}
        animate={{
          y: claimedBy === 'up' ? '-30%' : claimedBy === 'down' ? '30%' : '0%',
          scale: claimedBy ? [1, 1.25, 1] : 1,
        }}
        // After the deciding card has landed and its combination has been shown.
        transition={{ duration: 0.5, ease: 'easeInOut', delay: claimedBy ? CLAIM_DELAY_S : 0 }}
        className="relative h-10 md:h-12 overflow-visible"
      >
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
          className="transition-[color,filter] duration-500 group-data-[claimed=up]/marker:delay-900 group-data-[claimed=down]/marker:delay-900 group-data-[claimed=up]/marker:drop-shadow-[0_0_4px_var(--color-amber-400)] group-data-[claimed=down]/marker:drop-shadow-[0_0_4px_var(--color-emerald-400)]"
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
      </m.svg>
    </div>
  )
}

/** Seconds between the deciding play and the stone moving. Matches `delay-900` above. */
const CLAIM_DELAY_S = 0.9
