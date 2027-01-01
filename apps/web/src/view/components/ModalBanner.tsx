import { DECK_COLORS } from '@shared/deck'
import type { SpecialKind } from '@shared/specialCards'
import { colorVariants } from './CardFace'
import { RuneCircle } from './RuneCircle'
import { SpecialSymbol } from './SpecialSymbol'

/** Behind the title of a modal: a symbol on each side and the six suits along the bottom. */
export function ModalBanner({ symbols: [left, right] }: { symbols: [SpecialKind, SpecialKind] }) {
  return (
    <div aria-hidden className="absolute inset-0 -z-1 bg-linear-to-r from-emerald-950 via-zinc-950 to-fuchsia-950">
      <div className="absolute inset-0 bg-radial from-emerald-500/20 to-transparent to-65%" />
      <RuneCircle className="w-44 md:w-56 opacity-30" />
      <SpecialSymbol kind={left} isMetal className="absolute left-2 md:left-6 top-1/2 w-12 md:w-14 -translate-y-1/2 text-yellow-400 opacity-45" />
      <SpecialSymbol kind={right} isMetal className="absolute right-14 md:right-18 top-1/2 w-10 md:w-12 -translate-y-1/2 text-yellow-400 opacity-45" />
      <div className="absolute inset-x-0 bottom-0 flex h-1">
        {DECK_COLORS.map((color) => (
          <span key={color} className={`flex-1 ${colorVariants[color]}`} />
        ))}
      </div>
    </div>
  )
}
