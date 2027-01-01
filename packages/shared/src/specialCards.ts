import type { AnyCard, Card } from './card'
import type { Player } from './player'
import type { Stone } from './stone'
import { isOpenFor } from './turn'

/** Diamonds stand for normal cards and are played on a side of a stone, like them. */
export type DiamondKind = 'sapphire' | 'pearl' | 'topaz'
/** Spells change the rules of the stone they are cast on. */
export type SpellKind = 'nullify' | 'symmetry'
/** Gods take effect once and go to the discard pile. */
export type GodKind = 'hermes' | 'odin' | 'ares' | 'loki' | 'nyx'
export type SpecialKind = DiamondKind | SpellKind | GodKind

export type SpecialCard = { id: string; special: SpecialKind }
export type DiamondCard = { id: string; special: DiamondKind }

const DIAMONDS: readonly SpecialKind[] = ['sapphire', 'pearl', 'topaz']
const SPELLS: readonly SpecialKind[] = ['nullify', 'symmetry']

export const isSpecial = (card: AnyCard): card is SpecialCard => 'special' in card
export const isNormal = (card: AnyCard): card is Card => !('special' in card)
export const isDiamondKind = (kind: SpecialKind): kind is DiamondKind => DIAMONDS.includes(kind)
export const isSpellKind = (kind: SpecialKind): kind is SpellKind => SPELLS.includes(kind)
export const isDiamond = (card: AnyCard): card is DiamondCard => isSpecial(card) && isDiamondKind(card.special)

/** Two sapphires, one of everything else. */
export const SPECIAL_DECK: SpecialCard[] = [
  { id: 'sapphire-1', special: 'sapphire' },
  { id: 'sapphire-2', special: 'sapphire' },
  { id: 'pearl', special: 'pearl' },
  { id: 'topaz', special: 'topaz' },
  { id: 'nullify', special: 'nullify' },
  { id: 'symmetry', special: 'symmetry' },
  { id: 'hermes', special: 'hermes' },
  { id: 'odin', special: 'odin' },
  { id: 'ares', special: 'ares' },
  { id: 'loki', special: 'loki' },
  { id: 'nyx', special: 'nyx' },
]

/**
 * What a special card is aimed at. Diamonds and spells: the stone. Odin, Ares and Loki: a
 * card on a stone, and where it goes (nowhere means discarded). Hermes and Nyx: nothing.
 */
export type SpecialMove = { stoneIndex?: number; cardId?: string; toStoneIndex?: number }

/** The public facts that decide what a special card can do. */
export type SpecialContext = {
  stones: Stone[]
  player: Player
  specialsPlayed: Record<Player, number>
  /** Who has a sapphire on the table, and so cannot play another: see {@link findSapphires}. */
  hasSapphire: Record<Player, boolean>
  /** Cards left in both decks together. */
  drawable: number
}

const opponentOf = (player: Player): Player => (player === 'top' ? 'bottom' : 'top')

/** A player may never be more than one special card ahead of the opponent. */
export function isWithinSpecialLimit({ specialsPlayed, player }: SpecialContext): boolean {
  return specialsPlayed[player] <= specialsPlayed[opponentOf(player)]
}

/**
 * Who has a sapphire on the table, claimed stones included. Each player may have one at a time,
 * so losing it, to Ares or to their own Odin, makes room for the other.
 */
export function findSapphires(stones: Stone[]): Record<Player, boolean> {
  const has = (player: Player) =>
    stones.some((stone) => stone[player].cards.some((card) => isSpecial(card) && card.special === 'sapphire'))
  return { top: has('top'), bottom: has('bottom') }
}

/**
 * Every legal way to play a special card now. The server accepts nothing else and the
 * interface lights up nothing else, so the two cannot disagree.
 */
export function listSpecialMoves(kind: SpecialKind, context: SpecialContext): SpecialMove[] {
  if (!isWithinSpecialLimit(context)) return []

  const { stones, player, hasSapphire, drawable } = context
  const indexes = stones.map((_, index) => index)
  const unclaimed = indexes.filter((index) => !stones[index].winner)
  const openForMe = indexes.filter((index) => isOpenFor(stones[index], player))
  const cardsOf = (owner: Player) =>
    unclaimed.flatMap((stoneIndex) => stones[stoneIndex][owner].cards.map((card) => ({ stoneIndex, card })))

  switch (kind) {
    case 'sapphire':
      return hasSapphire[player] ? [] : openForMe.map((stoneIndex) => ({ stoneIndex }))
    case 'pearl':
    case 'topaz':
      return openForMe.map((stoneIndex) => ({ stoneIndex }))
    case 'nullify':
    case 'symmetry':
      return unclaimed.filter((index) => !stones[index].spells.includes(kind)).map((stoneIndex) => ({ stoneIndex }))
    case 'hermes':
      return drawable > 0 ? [{}] : []
    case 'nyx':
      return cardsOf(opponentOf(player)).length > 0 ? [{}] : []
    case 'odin':
      return cardsOf(player).flatMap(({ stoneIndex, card }) => [
        { stoneIndex, cardId: card.id },
        ...openForMe
          .filter((index) => index !== stoneIndex)
          .map((toStoneIndex) => ({ stoneIndex, cardId: card.id, toStoneIndex })),
      ])
    case 'ares':
      return cardsOf(opponentOf(player)).map(({ stoneIndex, card }) => ({ stoneIndex, cardId: card.id }))
    case 'loki':
      return cardsOf(opponentOf(player))
        .filter(({ card }) => isNormal(card))
        .flatMap(({ stoneIndex, card }) =>
          openForMe.map((toStoneIndex) => ({ stoneIndex, cardId: card.id, toStoneIndex })),
        )
  }
}

export const isSameMove = (a: SpecialMove, b: SpecialMove) =>
  a.stoneIndex === b.stoneIndex && a.cardId === b.cardId && a.toStoneIndex === b.toStoneIndex
