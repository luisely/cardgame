import type { ReactNode } from 'react'
import type { SpecialView } from '@shared/protocol'
import { DeckPile } from './DeckPile'
import { DiscardPile } from './DiscardPile'
import type { BoardSide } from './PlayedCard'

type TurnCornerProps = {
  deckCount: number
  /** Null in the classic mode, which has a single deck and no discard. */
  special: SpecialView | null
  /** Whose turn it is or, once it is over, how the match ended. */
  headline: string
  /** What is expected now. Takes the headline's place where only one line fits. */
  detail: string | null
  /** Said under the headline when there is no detail, where both lines fit. */
  fallback: string
  /** Where the player it speaks of sits: it takes the colour of that side. */
  side: BoardSide
  /** Anything else to count next to the decks. */
  children?: ReactNode
}

/**
 * The corner of the table with the decks, the discard and, under them, whose turn it is. Part of the
 * header on small screens; where there is room beside the hand it grows and hangs from the
 * corner. Every text fits the minimum width, so nothing moves as the text changes.
 */
export function TurnCorner({
  deckCount,
  special,
  headline,
  detail,
  fallback,
  side,
  children,
}: TurnCornerProps) {
  return (
    <div
      data-side={side}
      className="group/corner flex h-full min-w-36 md:min-w-48 shrink-0 flex-col items-center justify-center gap-0.5 tall:gap-1 rounded-b-lg border border-t-0 border-zinc-700 bg-zinc-950/50 px-1 pt-1 transition-colors duration-500 data-[side=down]:border-emerald-500/50 data-[side=up]:border-amber-500/50 roomy:absolute roomy:right-2 2xl:roomy:right-6 roomy:top-2 roomy:z-10 roomy:h-auto roomy:w-64 roomy:gap-3 roomy:rounded-xl roomy:border-t roomy:py-3 roomy:px-2"
    >
      <div className="flex items-center justify-center gap-1.5 md:gap-3 text-xs md:text-sm roomy:text-lg leading-none">
        {children}
        <DeckPile count={deckCount} caption={special ? 'Normal' : 'Baralho'} />
        {special && (
          <>
            <DeckPile deck="special" count={special.deckCount} caption="Especial" />
            <DiscardPile cards={special.discard} />
          </>
        )}
      </div>

      <div
        aria-live="polite"
        data-detailed={!!detail}
        className="group/text text-center leading-none tracking-tight whitespace-nowrap"
      >
        <p className="text-[11px] md:text-sm roomy:text-lg leading-none font-bold group-data-[detailed=true]/text:hidden tall:group-data-[detailed=true]/text:block roomy:group-data-[detailed=true]/text:block group-data-[side=down]/corner:text-emerald-400 group-data-[side=up]/corner:text-amber-400">
          {headline}
        </p>
        <p
          data-detailed={!!detail}
          className="text-[11px] md:text-xs roomy:text-sm leading-none font-medium text-zinc-100 data-[detailed=false]:hidden tall:mt-1 roomy:mt-1.5 tall:data-[detailed=false]:block roomy:data-[detailed=false]:block tall:data-[detailed=false]:text-zinc-400 roomy:data-[detailed=false]:text-zinc-400"
        >
          {detail ?? fallback}
        </p>
      </div>
    </div>
  )
}
