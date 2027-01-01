import type { ComboKey } from '@shared/checkScore'
import { CARDS_PER_STONE_SIDE } from '@shared/createStones'

export const COMBO_LABELS: Record<ComboKey, string> = {
  runSameColor: 'Sequência da mesma cor',
  three: 'Trinca',
  run: 'Sequência',
  sameColor: 'Mesma cor',
  sum: 'Soma',
}

/** For the board, where a phone column fits about nine characters. */
const COMBO_SHORT_LABELS: Record<ComboKey, string> = {
  ...COMBO_LABELS,
  runSameColor: 'Seq. cor',
}

/** For a phone with nine columns, about seven characters each. */
const COMBO_TINY_LABELS: Record<ComboKey, string> = {
  ...COMBO_SHORT_LABELS,
  run: 'Seq.',
  sameColor: 'Cor',
}

/** Under symmetry a side has four cards, and all of them make the combination. */
const FOUR_OF_A_KIND = 'Quadra'

/** What to call a combination made of this many cards, in each of its lengths. */
export function comboNames(combo: ComboKey, cardCount: number) {
  if (combo === 'three' && cardCount > CARDS_PER_STONE_SIDE) {
    return { full: FOUR_OF_A_KIND, short: FOUR_OF_A_KIND, tiny: FOUR_OF_A_KIND }
  }
  return { full: COMBO_LABELS[combo], short: COMBO_SHORT_LABELS[combo], tiny: COMBO_TINY_LABELS[combo] }
}
