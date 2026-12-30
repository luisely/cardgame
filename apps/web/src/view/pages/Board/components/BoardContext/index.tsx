import { produce } from 'immer'
import React, { createContext, useCallback, useMemo, useState } from 'react'
import { Card } from '@shared/card'
import { Player } from '@shared/player'
import { Stone } from '@shared/stone'
import { deck, HAND_SIZE, shuffle } from '@shared/deck'
import { reducer } from '@shared/stoneReducer'
import { isOpenFor, turnAfterClaiming, turnAfterPlacing } from '@shared/turn'
import { findWinner } from '@shared/winCondition'
import { useStone } from './useStone'

export type PlayerCards = {
  top: Card[]
  bottom: Card[]
}

export type RemoveCardFromPlayerProps = (player: Player) => (cardToBeRemoved: Card) => void

type Winner = Player | ''

type GameState = {
  deck: Card[]
  players: PlayerCards
}

interface BoardContextProps {
  deck: Card[]
  winner: Winner
  stones: Stone[]
  turnPlayer: Player
  playersCards: PlayerCards
  isRulesModalOpen: boolean
  openRulesModal(): void
  closeRulesModal(): void
  startNewGame(): void
  getNewCard(player: Player): void
  removeCardFromPlayer: RemoveCardFromPlayerProps
  canPlaceOn(stoneIndex: number, player: Player): boolean
  addCardToStone(stoneIndex: number, card: Card, player: Player): void
  handlePlaceCardOnStone(player: Player, stoneIndex: number, card: Card): void
  handleClaimStone(player: Player, stoneIndex: number): void
}

export const BoardContext = createContext({} as BoardContextProps)

const byCardValue = (a: Card, b: Card) => a.cardValue - b.cardValue

function dealGame(): GameState {
  const shuffled = shuffle(deck)
  return {
    players: {
      top: shuffled.slice(0, HAND_SIZE).sort(byCardValue),
      bottom: shuffled.slice(HAND_SIZE, HAND_SIZE * 2).sort(byCardValue),
    },
    deck: shuffled.slice(HAND_SIZE * 2),
  }
}

export function BoardProvider({ children }: { children: React.ReactNode }) {
  const { stones, addCardToStone, claimStone, resetStones } = useStone()
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false)
  const [turnPlayer, setTurnPlayer] = useState<Player>('top')
  const [game, setGame] = useState<GameState>(dealGame)

  const openRulesModal = useCallback(() => setIsRulesModalOpen(true), [])
  const closeRulesModal = useCallback(() => setIsRulesModalOpen(false), [])

  const getNewCard = useCallback((player: Player) => {
    setGame((prev) =>
      produce(prev, (draft) => {
        if (draft.deck.length < 1) return
        const pickedCard = draft.deck.shift()!
        draft.players[player].push(pickedCard)
        draft.players[player].sort(byCardValue)
      }),
    )
  }, [])

  const removeCardFromPlayer = useCallback<RemoveCardFromPlayerProps>(
    (player) => (cardToBeRemoved) => {
      setGame((prev) =>
        produce(prev, (draft) => {
          draft.players[player] = draft.players[player].filter((card) => card.id !== cardToBeRemoved.id)
        }),
      )
    },
    [],
  )

  // winner is fully derived from the stones, so we compute it instead of
  // storing it in state and syncing via an effect. Same rule the server enforces.
  const winner = useMemo<Winner>(() => findWinner(stones), [stones])

  const canPlaceOn = useCallback(
    (stoneIndex: number, player: Player) => {
      if (winner) return false
      if (turnPlayer !== player) return false
      return isOpenFor(stones[stoneIndex], player)
    },
    [stones, turnPlayer, winner],
  )

  const handlePlaceCardOnStone = useCallback(
    (player: Player, stoneIndex: number, card: Card) => {
      addCardToStone(stoneIndex, card, player)
      removeCardFromPlayer(player)(card)
      getNewCard(player)
      // Whose turn is next depends on the board this play leaves behind.
      const nextStones = reducer(stones, { type: 'ADD_CARD', payload: { stoneIndex, card, player } })
      setTurnPlayer(turnAfterPlacing(nextStones, player))
    },
    [stones, addCardToStone, removeCardFromPlayer, getNewCard],
  )

  /** Callers offer only valid claims, see findClaimableStones. It does not end the turn. */
  const handleClaimStone = useCallback(
    (player: Player, stoneIndex: number) => {
      claimStone(stoneIndex, player)
      const nextStones = reducer(stones, { type: 'CLAIM_STONE', payload: { stoneIndex, player } })
      setTurnPlayer(turnAfterClaiming(nextStones, player))
    },
    [stones, claimStone],
  )

  const startNewGame = useCallback(() => {
    setGame(dealGame())
    setTurnPlayer('top')
    resetStones()
  }, [resetStones])

  const value = useMemo<BoardContextProps>(
    () => ({
      deck: game.deck,
      playersCards: game.players,
      winner,
      stones,
      turnPlayer,
      isRulesModalOpen,
      openRulesModal,
      closeRulesModal,
      startNewGame,
      getNewCard,
      removeCardFromPlayer,
      canPlaceOn,
      addCardToStone,
      handlePlaceCardOnStone,
      handleClaimStone,
    }),
    [
      game,
      winner,
      stones,
      turnPlayer,
      isRulesModalOpen,
      openRulesModal,
      closeRulesModal,
      startNewGame,
      getNewCard,
      removeCardFromPlayer,
      canPlaceOn,
      addCardToStone,
      handlePlaceCardOnStone,
      handleClaimStone,
    ],
  )

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>
}
