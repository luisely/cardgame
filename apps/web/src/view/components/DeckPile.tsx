import { deckAnchor } from '../motion/anchors'
import { CardBack } from './CardBack'

const PILE_CARDS = 3

/** The deck, small enough for the header. Drawn cards fly out of it. */
export function DeckPile({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-2" title="Cartas no baralho">
      <span
        ref={deckAnchor}
        className="relative block h-7 w-5 md:h-9 md:w-6.5 rounded border border-dashed border-zinc-600"
      >
        {/* The pile thins out as it runs low, and leaves its outline behind. */}
        {Array.from({ length: Math.min(count, PILE_CARDS) }, (_, index) => (
          <span key={index} className="absolute inset-0" style={{ translate: `${index * 2}px ${index * -1.5}px` }}>
            <CardBack className="h-full w-full" />
          </span>
        ))}
      </span>
      <span className="sr-only">Cartas no baralho:</span>
      {count}
    </span>
  )
}
