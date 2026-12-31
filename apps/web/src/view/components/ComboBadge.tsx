import * as m from 'motion/react-m'
import type { Hand } from '@shared/bestHand'
import { COMBO_LABELS, COMBO_SHORT_LABELS, COMBO_TINY_LABELS } from './comboLabels'
import type { BoardSide } from './PlayedCard'

export type SideResult = 'open' | 'won' | 'wonTie' | 'lost'

type ComboBadgeProps = {
  hand: Hand
  side: BoardSide
  result: SideResult
  /** Whether the other side has the same combination, so the card values decide. */
  isSameCombo: boolean
}

/**
 * What a complete side holds. This is what explains who takes the stone, so it shows only
 * what decides it: the bonus behind each combination is an internal ranking, not a score.
 */
export function ComboBadge({ hand, side, result, isSameCombo }: ComboBadgeProps) {
  const { combo, cards } = hand
  const wonTie = result === 'wonTie'
  const sum = cards.reduce((total, card) => total + card.cardValue, 0)
  // Without a combination the label already reads "Soma".
  const detail = combo === 'sum' ? `${sum}` : isSameCombo ? `soma ${sum}` : ''

  return (
    <m.div
      data-side={side}
      data-won={result === 'won' || wonTie}
      title={`${COMBO_LABELS[combo]}${detail && ` ${detail}`}${wonTie ? ' (empate: completou primeiro)' : ''}`}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      // Once the card that completed the side has landed.
      transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.45 }}
      // Always on the outer end of the cards, so the stone stays next to them.
      className="relative flex flex-col md:flex-row nine:md:max-lg:flex-col md:gap-1.5 nine:md:max-lg:gap-0 items-center py-0.5 leading-none whitespace-nowrap tracking-tighter md:tracking-tight text-zinc-400 data-[side=up]:order-first data-[side=up]:data-[won=true]:text-amber-400 data-[side=down]:data-[won=true]:text-emerald-400"
    >
      <span className="text-[9px] md:text-[10px] xl:text-xs">
        {COMBO_TINY_LABELS[combo] === COMBO_SHORT_LABELS[combo] ? (
          COMBO_SHORT_LABELS[combo]
        ) : (
          <>
            <span className="nine:max-md:hidden">{COMBO_SHORT_LABELS[combo]}</span>
            <span aria-hidden className="hidden nine:max-md:inline">
              {COMBO_TINY_LABELS[combo]}
            </span>
          </>
        )}
      </span>
      {detail && (
        <span className="text-[9px] md:text-[10px] xl:text-xs font-bold">
          {detail}
          {wonTie && <span className="font-normal"> 1º</span>}
        </span>
      )}
    </m.div>
  )
}
