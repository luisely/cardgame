import type { DeckKind } from '@shared/protocol'
import { deckAnchor, specialDeckAnchor } from '../motion/anchors'
import { CardBack } from './CardBack'

const PILE_CARDS = 3

const TITLES: Record<DeckKind, string> = { normal: 'Cartas no baralho', special: 'Cartas no baralho especial' }

/** Box of every pile in the corner of the table, the discard included. */
export const PILE_BOX = 'relative block h-6 w-4.5 roomy:h-14 roomy:w-10 rounded border border-dashed border-zinc-600'

/** Name under a pile, where there is room for it. */
export function PileCaption({ children }: { children: string }) {
  return (
    <span aria-hidden className="hidden roomy:block text-[11px] leading-none font-normal text-zinc-400">
      {children}
    </span>
  )
}

type DeckPileProps = {
  count: number
  deck?: DeckKind
  caption: string
}

/** A deck in the corner of the table. Drawn cards fly out of it. */
export function DeckPile({ count, deck = 'normal', caption }: DeckPileProps) {
  return (
    <span className="flex flex-col items-center gap-2" title={TITLES[deck]}>
      <span className="flex items-center gap-1.5 roomy:gap-2">
        <span ref={deck === 'special' ? specialDeckAnchor : deckAnchor} className={PILE_BOX}>
          {/* The pile thins out as it runs low, and leaves its outline behind. */}
          {Array.from({ length: Math.min(count, PILE_CARDS) }, (_, index) => (
            <span key={index} className="absolute inset-0" style={{ translate: `${index * 2}px ${index * -1.5}px` }}>
              <CardBack deck={deck} className="h-full w-full" />
            </span>
          ))}
        </span>
        <span className="sr-only">{TITLES[deck]}:</span>
        {count}
      </span>
      <PileCaption>{caption}</PileCaption>
    </span>
  )
}
