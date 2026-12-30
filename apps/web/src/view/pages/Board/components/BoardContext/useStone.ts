import { useCallback, useReducer } from 'react'
import { reducer } from '@shared/stoneReducer'
import { createStones } from '@shared/createStones'
import { Card } from '@shared/card'
import { Player } from '@shared/player'

export function useStone() {
  const [stones, dispatch] = useReducer(reducer, undefined, createStones)

  const addCardToStone = useCallback((stoneIndex: number, card: Card, player: Player) => {
    dispatch({ type: 'ADD_CARD', payload: { stoneIndex, card, player } })
  }, [])

  const claimStone = useCallback((stoneIndex: number, player: Player) => {
    dispatch({ type: 'CLAIM_STONE', payload: { stoneIndex, player } })
  }, [])

  const resetStones = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  return {
    stones,
    addCardToStone,
    claimStone,
    resetStones,
  }
}
