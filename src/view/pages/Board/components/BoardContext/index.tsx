import { produce } from 'immer'
import _ from 'lodash'
import React, { createContext, useCallback, useMemo, useState } from 'react'
import { Card } from '../../../../../app/entities/Card'
import { Player } from '../../../../../app/entities/Player'
import { Stone } from '../../../../../app/entities/Stone'
import { deck } from '../../../../../utils/deck'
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
  changeTurnPlayer(): void
  openRulesModal(): void
  closeRulesModal(): void
  startNewGame(): void
  getNewCard(player: Player): void
  removeCardFromPlayer: RemoveCardFromPlayerProps
  isAllowDrop(stoneIndex: number, player: Player): boolean
  addCardToStone(stoneIndex: number, card: Card, player: Player): void
  handlePlaceCardOnStone(player: Player, stoneIndex: number, card: Card): void
}

export const BoardContext = createContext({} as BoardContextProps)

const byCardValue = (a: Card, b: Card) => a.cardValue - b.cardValue

function dealGame(): GameState {
  const shuffled = _.shuffle(deck)
  return {
    players: {
      top: shuffled.slice(0, 6).sort(byCardValue),
      bottom: shuffled.slice(6, 12).sort(byCardValue),
    },
    deck: shuffled.slice(12),
  }
}

export function BoardProvider({ children }: { children: React.ReactNode }) {
  const { stones, addCardToStone, resetStones } = useStone()
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false)
  const [turnPlayer, setTurnPlayer] = useState<Player>('top')
  const [game, setGame] = useState<GameState>(dealGame)

  const openRulesModal = useCallback(() => setIsRulesModalOpen(true), [])
  const closeRulesModal = useCallback(() => setIsRulesModalOpen(false), [])

  const changeTurnPlayer = useCallback(() => {
    setTurnPlayer((prev) => (prev === 'top' ? 'bottom' : 'top'))
  }, [])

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
  // storing it in state and syncing via an effect.
  const winner = useMemo<Winner>(() => {
    const counts = stones.reduce(
      (acc, stone) => {
        if (stone.winner === 'top') acc.top += 1
        else if (stone.winner === 'bottom') acc.bottom += 1
        return acc
      },
      { top: 0, bottom: 0 },
    )

    if (counts.top >= 3) return 'top'
    if (counts.bottom >= 3) return 'bottom'
    return ''
  }, [stones])

  const isAllowDrop = useCallback(
    (stoneIndex: number, player: Player) => {
      if (winner) return false
      if (turnPlayer !== player) return false
      if (stones[stoneIndex][player].cards.length === 3) return false
      return true
    },
    [stones, turnPlayer, winner],
  )

  const handlePlaceCardOnStone = useCallback(
    (player: Player, stoneIndex: number, card: Card) => {
      addCardToStone(stoneIndex, card, player)
      removeCardFromPlayer(player)(card)
      getNewCard(player)
      changeTurnPlayer()
    },
    [addCardToStone, removeCardFromPlayer, getNewCard, changeTurnPlayer],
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
      changeTurnPlayer,
      openRulesModal,
      closeRulesModal,
      startNewGame,
      getNewCard,
      removeCardFromPlayer,
      isAllowDrop,
      addCardToStone,
      handlePlaceCardOnStone,
    }),
    [
      game,
      winner,
      stones,
      turnPlayer,
      isRulesModalOpen,
      changeTurnPlayer,
      openRulesModal,
      closeRulesModal,
      startNewGame,
      getNewCard,
      removeCardFromPlayer,
      isAllowDrop,
      addCardToStone,
      handlePlaceCardOnStone,
    ],
  )

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>
}
