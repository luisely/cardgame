import { twMerge } from 'tailwind-merge'
import { Card, CardColor } from '@shared/card'

import { CardSymbol } from './CardSymbol'

// Neighbouring hues differ in lightness too: orange next to red, and grey next to both the
// board and the faded cards of a lost side.
export const colorVariants: Record<CardColor, string> = {
  blue: 'bg-blue-700 text-white',
  yellow: 'bg-violet-700 text-white',
  green: 'bg-green-700 text-white',
  orange: 'bg-amber-500 text-zinc-950',
  red: 'bg-red-700 text-white',
  zinc: 'bg-slate-400 text-zinc-950',
}

/** The engraving behind each suit, drawn in index.css. */
const FOILS: Record<CardColor, string> = {
  blue: 'foil-water',
  yellow: 'foil-night',
  green: 'foil-leaf',
  orange: 'foil-sun',
  red: 'foil-fire',
  zinc: 'foil-rock',
}

/** Named after what is on screen: the `yellow` suit is drawn violet. */
export const COLOR_NAMES: Record<CardColor, string> = {
  blue: 'azul',
  yellow: 'violeta',
  green: 'verde',
  orange: 'laranja',
  red: 'vermelho',
  zinc: 'cinza',
}

type CardFaceProps = {
  card: Card
  /** Extra classes for the coloured panel. It fills its parent. */
  className?: string
}

/**
 * The face of a card, with no interaction attached. Shared by the selectable
 * {@link CardButton} on the board and by decorative uses outside the game, which
 * are not played.
 *
 * Everything on it is sized in `cqw`, so it scales with whatever box it is given.
 */
export function CardFace({ card, className }: CardFaceProps) {
  return (
    <div
      className={twMerge(
        '@container relative h-[calc(100%-4px)] m-[2px] rounded overflow-hidden flex items-center justify-center',
        'bg-linear-to-br from-white/15 via-transparent to-black/20 isolate',
        colorVariants[card.color],
        `foil-face ${FOILS[card.color]}`,
        className,
      )}
    >
      <span className="sr-only">{`${card.cardValue} ${COLOR_NAMES[card.color]}`}</span>

      {/* Plainer than a special card: its own colour only, no glitter and nothing that loops. */}
      <span aria-hidden className="foil rounded">
        <span className="foil-shade" />
        <span className="foil-etch" />
        <span className="foil-light" />
        <span className="foil-groove" />
        <span className="foil-frame" />
      </span>

      <span aria-hidden className="absolute left-[7cqw] top-[7cqw] flex flex-col items-center gap-[2cqw]">
        <span className="text-[24cqw] leading-none font-semibold">{card.cardValue}</span>
        <CardSymbol color={card.color} className="w-[20cqw]" />
      </span>

      <CardSymbol color={card.color} className="absolute w-[84cqw] opacity-20" />
      <span aria-hidden className="foil-value relative italic leading-none text-[54cqw]">
        {card.cardValue}
      </span>
    </div>
  )
}
