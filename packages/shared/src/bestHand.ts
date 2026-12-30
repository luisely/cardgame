import type { Card, CardColor, StoneCard } from './card'
import { bonusOf, type ComboKey } from './checkScore'
import { CARD_VALUES, DECK_COLORS } from './deck'
import { isNormal, type DiamondKind } from './specialCards'

const DIAMOND_VALUES: Record<DiamondKind, number[]> = {
  sapphire: CARD_VALUES,
  pearl: [7],
  topaz: [1, 2, 3],
}

const valuesOf = (card: StoneCard) => (isNormal(card) ? [card.cardValue] : DIAMOND_VALUES[card.special])
const highest = (card: StoneCard) => Math.max(...valuesOf(card))
const canBeColor = (card: StoneCard, color: CardColor) => !isNormal(card) || card.color === color
const descending = (a: number, b: number) => b - a

export type Hand = {
  points: number
  combo: ComboKey
  /** What each given card stands for, in the same order. Only a diamond differs from itself. */
  cards: Card[]
}

type Request = {
  cards: StoneCard[]
  /** How many more cards complete the side, taken from `pool`. */
  missing?: number
  pool?: Card[]
  /** Nullified stones count values only. */
  isSumOnly?: boolean
}

/** Gives each card a different value of the run. Null when they do not fit. */
function fitRun(cards: StoneCard[], run: number[]): number[] | null {
  if (cards.length === 0) return []
  const [first, ...rest] = cards
  // Highest first only for a stable result: any fit uses the same run.
  for (const value of valuesOf(first).slice().sort(descending)) {
    if (!run.includes(value)) continue
    const others = fitRun(
      rest,
      run.filter((v) => v !== value),
    )
    if (others) return [value, ...others]
  }
  return null
}

/**
 * The best a side can be worth, choosing colour and value of its diamonds and, for a side
 * still incomplete, the cards that would complete it. Null when the pool is too small.
 *
 * Looks for each combination from best to worst instead of trying every card: the bonuses
 * are further apart than any sum of values, so the first one found is the answer.
 */
export function bestHand({ cards, missing = 0, pool = [], isSumOnly = false }: Request): Hand | null {
  if (pool.length < missing) return null
  const size = cards.length + missing
  if (size === 0) return null

  /** `values` holds one value per given card, followed by those taken from the pool. */
  const hand = (combo: ComboKey, values: number[], color?: CardColor): Hand => {
    const assumed = cards.map<Card>((card, index) =>
      isNormal(card) ? card : { id: card.id, cardValue: values[index], color: color ?? DECK_COLORS[0] },
    )
    return { combo, cards: assumed, points: values.reduce((a, b) => a + b, 0) + bonusOf(combo) }
  }

  if (!isSumOnly) {
    const runs = CARD_VALUES.slice()
      .sort(descending)
      .filter((top) => top - size + 1 >= CARD_VALUES[0])
      .map((top) => Array.from({ length: size }, (_, index) => top - index))

    const findRun = (color?: CardColor): Hand | null => {
      if (color && !cards.every((card) => canBeColor(card, color))) return null
      const available = new Set(pool.filter((card) => !color || card.color === color).map((card) => card.cardValue))
      for (const run of runs) {
        // The cards may fit a run in several ways, each leaving other values to the pool.
        const fit = fitRunFrom(cards, run, available)
        if (fit) return hand(color ? 'runSameColor' : 'run', fit, color)
      }
      return null
    }

    const coloredRuns = DECK_COLORS.map((color) => findRun(color)).filter((found) => found !== null)
    if (coloredRuns.length > 0) return coloredRuns.reduce((a, b) => (b.points > a.points ? b : a))

    for (const value of CARD_VALUES.slice().sort(descending)) {
      const matches = pool.filter((card) => card.cardValue === value).length
      if (matches >= missing && cards.every((card) => valuesOf(card).includes(value))) {
        return hand('three', Array<number>(size).fill(value))
      }
    }

    const run = findRun()
    if (run) return run

    const sameColor = DECK_COLORS.flatMap((color) => {
      const fromPool = pool.filter((card) => card.color === color).map((card) => card.cardValue)
      if (fromPool.length < missing || !cards.every((card) => canBeColor(card, color))) return []
      return [hand('sameColor', [...cards.map(highest), ...fromPool.sort(descending).slice(0, missing)], color)]
    })
    if (sameColor.length > 0) return sameColor.reduce((a, b) => (b.points > a.points ? b : a))
  }

  const fromPool = pool.map((card) => card.cardValue).sort(descending)
  return hand('sum', [...cards.map(highest), ...fromPool.slice(0, missing)])
}

/** Fits the cards into the run so that the pool can supply every value left over. */
function fitRunFrom(cards: StoneCard[], run: number[], available: Set<number>): number[] | null {
  const missing = run.length - cards.length
  if (missing === 0) return fitRun(cards, run)
  const choose = (left: number[], count: number, taken: number[]): number[] | null => {
    if (count === 0) {
      const fit = fitRun(
        cards,
        run.filter((value) => !taken.includes(value)),
      )
      return fit && [...fit, ...taken]
    }
    for (const [index, value] of left.entries()) {
      const found = choose(left.slice(index + 1), count - 1, [...taken, value])
      if (found) return found
    }
    return null
  }
  return choose(
    run.filter((value) => available.has(value)),
    missing,
    [],
  )
}
