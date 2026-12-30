import type { ComboKey } from '@shared/checkScore'

export const COMBO_LABELS: Record<ComboKey, string> = {
  runSameColor: 'Sequência da mesma cor',
  three: 'Trinca',
  run: 'Sequência',
  sameColor: 'Mesma cor',
  sum: 'Soma',
}

/** For the board, where a phone column fits about nine characters. */
export const COMBO_SHORT_LABELS: Record<ComboKey, string> = {
  ...COMBO_LABELS,
  runSameColor: 'Seq. cor',
}
