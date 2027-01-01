import type { DeckKind } from '@shared/protocol'
import { twMerge } from 'tailwind-merge'

/**
 * A face-down card. Decorative: whoever draws it states the count in words.
 *
 * The drawing is a picture and not markup, so that the dozens that can be in view cost one
 * each. It leaves out its finest lines by itself when drawn very small.
 */
export function CardBack({ deck = 'normal', className }: { deck?: DeckKind; className?: string }) {
  return (
    <span
      aria-hidden
      data-deck={deck}
      className={twMerge('card-back block rounded shadow-md shadow-black/50', className)}
    />
  )
}
