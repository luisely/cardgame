import * as m from 'motion/react-m'
import { FaArrowRotateLeft } from 'react-icons/fa6'
import type { DeckKind } from '@shared/protocol'
import { CardBack } from './CardBack'
import { DIAMOND_PATH } from './GameLogo'

type DrawButtonsProps = {
  counts: Record<DeckKind, number>
  onDraw: (deck: DeckKind) => void
  /** Takes the card just played back; null when it can no longer be. */
  onUndo: (() => void) | null
}

const DECK_LABELS: Record<DeckKind, string> = { normal: 'Normal', special: 'Especial' }

/** Back to front. On hover the pile opens like a fan, as if a card were about to be taken. */
const PILE = [
  '-rotate-8 -translate-x-1 group-enabled/key:group-hover/key:-rotate-18 group-enabled/key:group-hover/key:-translate-x-2',
  '-rotate-1 group-enabled/key:group-hover/key:-rotate-3 group-enabled/key:group-hover/key:-translate-y-0.5',
  'rotate-7 translate-x-1 group-enabled/key:group-hover/key:rotate-11 group-enabled/key:group-hover/key:translate-x-1.5',
]

function DeckButton({ deck, count, onDraw }: { deck: DeckKind; count: number; onDraw: () => void }) {
  return (
    <button
      type="button"
      onClick={onDraw}
      disabled={count === 0}
      data-deck={deck}
      aria-label={`Comprar carta ${DECK_LABELS[deck].toLowerCase()}`}
      className="key group/key flex h-12 md:h-14 items-center gap-3 max-[22rem]:gap-2 md:gap-5 px-3 max-[22rem]:px-2 md:pl-4 md:pr-5 text-left"
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <svg viewBox="0 0 24 24" className="absolute -right-3 top-1/2 w-18 md:w-22 -translate-y-1/2 fill-(--key-ink) opacity-10">
          <path d={DIAMOND_PATH} />
        </svg>
      </span>
      <span aria-hidden className="relative h-9 w-6.5 md:h-11 md:w-8 shrink-0">
        {/* Thins out with the deck, like the one in the corner of the table. */}
        {PILE.slice(0, count).map((pose) => (
          <CardBack
            key={pose}
            deck={deck}
            className={`absolute inset-0 origin-bottom motion-safe:transition-transform motion-safe:duration-200 ${pose}`}
          />
        ))}
        {count === 0 && <span className="absolute inset-0 rounded border border-dashed border-zinc-500" />}
      </span>
      <span className="relative whitespace-nowrap">
        <span className="block text-[13px]/none md:text-base/none font-bold text-white text-shadow-sm">{DECK_LABELS[deck]}</span>
        <span className="mt-1.5 md:mt-2 block text-[11px]/none md:text-xs/none text-(--key-ink)">
          {count === 0 ? 'Vazio' : `${count} ${count === 1 ? 'carta' : 'cartas'}`}
        </span>
      </span>
    </button>
  )
}

/** What follows a play in the special mode: a card from either deck or, before that, a change of mind. */
export function DrawButtons({ counts, onDraw, onUndo }: DrawButtonsProps) {
  return (
    <m.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className="flex flex-1 items-center justify-center gap-2 md:gap-3"
    >
      <DeckButton deck="normal" count={counts.normal} onDraw={() => onDraw('normal')} />
      <DeckButton deck="special" count={counts.special} onDraw={() => onDraw('special')} />
      {onUndo && (
        <button
          type="button"
          onClick={onUndo}
          aria-label="Voltar a carta para a mão"
          title="Voltar a carta para a mão"
          className="key group/key ml-1 max-[22rem]:ml-0 md:ml-3 flex h-12 md:h-14 w-15 md:w-18 flex-col items-center justify-center gap-1 md:gap-1.5"
        >
          <FaArrowRotateLeft
            aria-hidden
            className="size-4 md:size-5 text-(--key-ink) motion-safe:transition-transform motion-safe:duration-300 group-hover/key:-rotate-90"
          />
          <span className="text-[11px] md:text-xs leading-none font-semibold text-white">Voltar</span>
        </button>
      )}
    </m.div>
  )
}
