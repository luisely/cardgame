/**
 * Game logo: the strongest hand in the game (a run of one colour) drawn as a fanned
 * trio of cards.
 *
 * Authored as SVG rather than composed from `CardFace` so it is self-contained: it
 * carries no deck data, no fixed-pixel artwork, and scales to any size without the
 * board's card sizing rules leaking into it.
 *
 * Geometry: cards are 44x64 centred at (34,54), (64,46) and (94,54) and fanned by
 * -14/0/+14 degrees. A rotated rect spans (w·cos + h·sin) wide, so the outer cards
 * reach x≈4.9 and x≈123.1 and everything stays inside the 128x104 viewBox.
 */

/** The brand motif, also printed on the back of the cards. */
export const DIAMOND_PATH =
  'M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0Z'

/** Scale that fits the 24x24 diamond motif inside a card face. */
const DIAMOND_SCALE = 1.4
const DIAMOND_OFFSET = 12 * DIAMOND_SCALE

const CARD_WIDTH = 44
const CARD_HEIGHT = 64

type LogoCard = {
  value: number
  centerX: number
  centerY: number
  rotation: number
}

const CARDS: LogoCard[] = [
  { value: 3, centerX: 34, centerY: 54, rotation: -14 },
  { value: 4, centerX: 64, centerY: 46, rotation: 0 },
  { value: 5, centerX: 94, centerY: 54, rotation: 14 },
]

export function GameLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 104" className={className} aria-hidden focusable="false">
      {CARDS.map(({ value, centerX, centerY, rotation }) => (
        <g key={value} transform={`rotate(${rotation} ${centerX} ${centerY})`}>
          {/* Light frame + coloured face, mirroring how a card looks on the board. */}
          <rect
            x={centerX - CARD_WIDTH / 2}
            y={centerY - CARD_HEIGHT / 2}
            width={CARD_WIDTH}
            height={CARD_HEIGHT}
            rx="4"
            className="fill-zinc-200"
          />
          <rect
            x={centerX - CARD_WIDTH / 2 + 2}
            y={centerY - CARD_HEIGHT / 2 + 2}
            width={CARD_WIDTH - 4}
            height={CARD_HEIGHT - 4}
            rx="3"
            className="fill-red-700"
          />
          <g
            transform={`translate(${centerX - DIAMOND_OFFSET} ${centerY - DIAMOND_OFFSET}) scale(${DIAMOND_SCALE})`}
            className="fill-white/20"
          >
            <path d={DIAMOND_PATH} />
          </g>
          <text
            x={centerX}
            y={centerY}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="26"
            fontStyle="italic"
            className="fill-white"
          >
            {value}
          </text>
        </g>
      ))}
    </svg>
  )
}
