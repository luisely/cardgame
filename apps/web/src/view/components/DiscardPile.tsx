import { useState } from 'react'
import { FaRegTrashCan } from 'react-icons/fa6'
import type { AnyCard } from '@shared/card'
import { PILE_BOX, PileCaption } from './DeckPile'
import { Modal } from './Modal'
import { AnyCardFace } from './SpecialCardFace'

/** The discard pile, latest card on top. Tapping it shows them all, to either player at any time. */
export function DiscardPile({ cards }: { cards: AnyCard[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const latest = cards.at(-1)

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={!latest}
        title="Descarte"
        aria-label={`Ver o descarte: ${cards.length} ${cards.length === 1 ? 'carta' : 'cartas'}`}
        // The pile is smaller than a fingertip on phones, so the button reaches past it.
        className="group/discard relative flex flex-col items-center gap-2 touch-manipulation before:absolute before:-inset-x-1 before:-inset-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        <span className="flex items-center gap-1.5 roomy:gap-2">
          <span className={`${PILE_BOX} flex items-center justify-center`}>
            {latest ? (
              <span className="absolute inset-0 transition-transform group-hover/discard:scale-110">
                <AnyCardFace card={latest} />
              </span>
            ) : (
              <FaRegTrashCan aria-hidden className="w-2.5 roomy:w-4 text-zinc-600" />
            )}
          </span>
          {cards.length}
        </span>
        <PileCaption>Descarte</PileCaption>
      </button>

      <Modal open={isOpen} title="Descarte" onClose={() => setIsOpen(false)}>
        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {cards.toReversed().map((card) => (
            <li key={card.id} className="h-20 w-14 md:h-28 md:w-20">
              <AnyCardFace card={card} />
            </li>
          ))}
        </ul>
      </Modal>
    </>
  )
}
