import { useCallback, useRef, useState } from 'react'
import type { AnyCard } from '@shared/card'
import { rememberOrigin } from '../motion/cardOrigin'

/**
 * The first half of a play: which card of the hand is picked. Shared by both boards.
 *
 * @param hand cards that can be picked right now; empty while the player cannot act.
 */
export function useCardSelection(hand: AnyCard[]) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const elementRef = useRef<HTMLElement | null>(null)

  // Derived, so a card that left the hand or a lost turn can never stay selected.
  const selectedCard = hand.find((card) => card.id === selectedId) ?? null

  /** Picks a card, or puts it back when it was already picked. */
  const toggleCard = useCallback((card: AnyCard, element: HTMLElement) => {
    elementRef.current = element
    setSelectedId((current) => (current === card.id ? null : card.id))
  }, [])

  const clearSelection = useCallback(() => setSelectedId(null), [])

  /** Ends the selection because the card is being played, and returns that card. */
  const takeSelected = () => {
    if (!selectedCard) return null
    // Measured now and not when picked: the card has lifted since, or the page scrolled.
    if (elementRef.current) {
      const { x, y, width, height } = elementRef.current.getBoundingClientRect()
      rememberOrigin(selectedCard.id, { x, y, width, height })
    }
    setSelectedId(null)
    return selectedCard
  }

  return { selectedCard, toggleCard, takeSelected, clearSelection }
}
