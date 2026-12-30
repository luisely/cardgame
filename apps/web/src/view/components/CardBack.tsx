import type { DeckKind } from '@shared/protocol'
import { twMerge } from 'tailwind-merge'
import { DIAMOND_PATH } from './GameLogo'

/** A face-down card. Decorative: whoever draws it states the count in words. */
export function CardBack({ deck = 'normal', className }: { deck?: DeckKind; className?: string }) {
  return (
    <span
      aria-hidden
      data-deck={deck}
      className={twMerge(
        'group/back flex items-center justify-center rounded border border-zinc-500 bg-linear-to-br from-zinc-600 to-zinc-800 shadow-md shadow-black/40',
        'data-[deck=special]:border-yellow-500/70 data-[deck=special]:from-fuchsia-900 data-[deck=special]:to-zinc-950',
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        focusable="false"
        className="w-3/5 fill-emerald-500/25 stroke-emerald-500/60 group-data-[deck=special]/back:fill-yellow-400/30 group-data-[deck=special]/back:stroke-yellow-400/80"
      >
        <path d={DIAMOND_PATH} />
      </svg>
    </span>
  )
}
