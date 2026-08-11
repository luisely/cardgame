import { useCallback, useEffect, useState } from 'react'
import type { Card } from '@shared/card'

/**
 * Tap-to-play: the touch counterpart of dragging a card.
 *
 * Tap a card in your hand to arm it, then tap a side of a stone to commit it. This is not
 * a convenience — HTML5 drag events never fire on touch devices, so without it the board
 * can be read on a phone but not played.
 *
 * `resetKey` drops the armed card whenever it changes (the turn passing, the match ending,
 * a new game), so a selection can never survive into a state where playing it is illegal.
 */
export function useCardSelection(resetKey: unknown) {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null)

  useEffect(() => {
    setSelectedCard(null)
  }, [resetKey])

  /** Tapping the armed card again disarms it, so a tap is never a dead end. */
  const toggleCard = useCallback((card: Card) => {
    setSelectedCard((current) => (current?.id === card.id ? null : card))
  }, [])

  const clearSelection = useCallback(() => setSelectedCard(null), [])

  return { selectedCard, toggleCard, clearSelection }
}
