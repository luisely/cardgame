import type { Card, StoneCard } from './card'
import type { Player } from './player'
import type { Stone } from './stone'

const PREFIX = 'face-down-'

/**
 * Stands for a card its owner cannot see, while Nyx covers their side. A blank card instead of
 * a type of its own: to the rules of where a card fits it is as good as any, and whatever
 * depends on what the cards are worth has to ask {@link isFaceDown} first.
 */
const faceDownCard = (index: number): Card => ({ id: `${PREFIX}${index}`, cardValue: 0, color: 'zinc' })

export const isFaceDown = (card: { id: string }) => card.id.startsWith(PREFIX)

/** The stones as seen by a player whose cards in `hidden` are face down. */
export function hideCards(stones: Stone[], player: Player, hidden: string[]): Stone[] {
  return stones.map((stone) => {
    const side = stone[player]
    const covered = side.cards.filter((card) => hidden.includes(card.id))
    if (covered.length === 0) return stone
    // Covered ones first: left in their place among the others, they would tell their value.
    const cards: StoneCard[] = [
      ...covered.map((card) => faceDownCard(hidden.indexOf(card.id))),
      ...side.cards.filter((card) => !hidden.includes(card.id)),
    ]
    return { ...stone, [player]: { cards, points: 0 } }
  })
}

/** The card behind an id seen on the table. Those face up are themselves. */
export const revealId = (id: string, hidden: string[]) =>
  isFaceDown({ id }) ? hidden[Number(id.slice(PREFIX.length))] : id
