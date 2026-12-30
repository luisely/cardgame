import type { AnyCard, Card } from '@shared/card'
import { isNormal, type SpecialKind } from '@shared/specialCards'
import { twMerge } from 'tailwind-merge'
import { CardFace, COLOR_NAMES, colorVariants } from './CardFace'
import { SPECIAL_NAMES } from './specialLabels'
import { SpecialSymbol } from './SpecialSymbol'

const SPELL = 'from-fuchsia-800 to-zinc-950 text-fuchsia-200'
const GOD = 'from-stone-700 to-zinc-950 text-yellow-300'

/** Darker and framed, so no special card can be mistaken for one of the six colours. */
export const SPECIAL_LOOKS: Record<SpecialKind, string> = {
  sapphire: 'from-sky-500 to-blue-950 text-sky-100',
  pearl: 'from-white to-stone-400 text-stone-700',
  topaz: 'from-yellow-200 to-orange-700 text-orange-950',
  nullify: SPELL,
  symmetry: SPELL,
  hermes: GOD,
  odin: GOD,
  ares: GOD,
  loki: GOD,
}

type SpecialCardFaceProps = {
  kind: SpecialKind
  /** What a diamond ended up standing for, once its side is complete. */
  assumed?: Card
  /** Whether the colour it took matters to the combination. */
  isColorRelevant?: boolean
  className?: string
}

/** The face of a special card. Sized in `cqw` like {@link CardFace}, whose box it shares. */
export function SpecialCardFace({ kind, assumed, isColorRelevant = false, className }: SpecialCardFaceProps) {
  const name = SPECIAL_NAMES[kind]
  const reading = assumed && `, vale ${assumed.cardValue}${isColorRelevant ? ` ${COLOR_NAMES[assumed.color]}` : ''}`

  return (
    <div
      className={twMerge(
        '@container relative h-[96%] m-[2px] rounded overflow-hidden flex items-center justify-center bg-linear-to-br',
        SPECIAL_LOOKS[kind],
        className,
      )}
    >
      <span className="sr-only">{`${name}${reading ?? ''}`}</span>
      <span aria-hidden className="absolute inset-[4cqw] rounded-sm border border-current opacity-40" />

      {/* The corner is all that shows of a covered card, so the value it took goes there. */}
      {assumed ? (
        <span
          aria-hidden
          className={twMerge(
            'absolute left-[4cqw] top-[4cqw] flex size-[36cqw] items-center justify-center rounded-sm text-[28cqw] leading-none font-bold',
            isColorRelevant ? colorVariants[assumed.color] : 'bg-zinc-950 text-white',
          )}
        >
          {assumed.cardValue}
        </span>
      ) : (
        <SpecialSymbol kind={kind} className="absolute left-[9cqw] top-[9cqw] w-[22cqw]" />
      )}

      <SpecialSymbol kind={kind} className="relative w-[56cqw] drop-shadow-md" />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-[8cqw] hidden md:block text-center text-[13cqw] leading-none font-semibold tracking-tighter"
      >
        {name.split(' ')[0]}
      </span>
    </div>
  )
}

/** The face of whatever card this is. */
export function AnyCardFace({ card, ...reading }: { card: AnyCard } & Pick<SpecialCardFaceProps, 'assumed' | 'isColorRelevant'>) {
  return isNormal(card) ? <CardFace card={card} /> : <SpecialCardFace kind={card.special} {...reading} />
}
