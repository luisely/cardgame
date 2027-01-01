import type { AnyCard, Card } from '@shared/card'
import { isDiamondKind, isNormal, isSpellKind, type SpecialKind } from '@shared/specialCards'
import { twMerge } from 'tailwind-merge'
import { CardFace, COLOR_NAMES, colorVariants } from './CardFace'
import { SPECIAL_NAMES } from './specialLabels'
import { SpecialSymbol } from './SpecialSymbol'

const SPELL = 'from-fuchsia-800 to-zinc-950 text-fuchsia-200'
const GOD = 'from-stone-700 to-zinc-950 text-yellow-300'

/** Darker and framed, so no special card can be mistaken for one of the six colours. */
export const SPECIAL_LOOKS: Record<SpecialKind, string> = {
  sapphire: 'from-sky-500 to-blue-950 text-sky-100',
  pearl: 'from-rose-300 to-slate-700 text-white',
  topaz: 'from-amber-400 to-orange-950 text-amber-50',
  nullify: SPELL,
  symmetry: SPELL,
  hermes: GOD,
  odin: GOD,
  ares: GOD,
  loki: GOD,
  nyx: GOD,
}

/** Each category has its own foil, drawn in index.css. */
function foilOf(kind: SpecialKind): string {
  if (isDiamondKind(kind)) return 'foil-diamond'
  return isSpellKind(kind) ? 'foil-spell' : 'foil-god'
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
        '@container relative h-[calc(100%-4px)] m-[2px] rounded overflow-hidden flex items-center justify-center bg-linear-to-br isolate',
        SPECIAL_LOOKS[kind],
        `foil-face ${foilOf(kind)}`,
        className,
      )}
    >
      <span className="sr-only">{`${name}${reading ?? ''}`}</span>
      {/* Under everything printed on the card, so the shine never costs legibility. */}
      <span aria-hidden className="foil rounded">
        <span className="foil-shade" />
        <span className="foil-etch" />
        <span className="foil-glitter" />
        <span className="foil-glare" />
        <span className="foil-sheen" />
        <span className="foil-groove" />
        <span className="foil-frame" />
      </span>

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

      <SpecialSymbol kind={kind} isMetal className="foil-symbol relative w-[58cqw]" />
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
