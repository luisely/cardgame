import React, { createContext, useCallback, useMemo, useState } from 'react'
import { GameEngine } from '@shared/gameEngine'
import type { Player } from '@shared/player'
import type { PlayerView } from '@shared/protocol'
import type { MatchSettings } from '../../../../../mp/room'
import type { GameActions } from '../../../../components/useTurn'

type Views = Record<Player, PlayerView>

interface BoardContextProps {
  /** The match as each player sees it. Both hands are open on this screen. */
  views: Views
  /** Whatever is done here is done by the player whose turn it is. */
  actions: GameActions
  startNewGame(): void
  isRulesModalOpen: boolean
  openRulesModal(): void
  closeRulesModal(): void
}

export const BoardContext = createContext({} as BoardContextProps)

/** The engine wants an id per player; with both at the same screen, the seat will do. */
function createLocalGame({ mode, stoneCount }: MatchSettings) {
  const engine = new GameEngine()
  engine.join('top', mode, stoneCount)
  engine.join('bottom')
  return engine
}

const viewsOf = (engine: GameEngine): Views => ({ top: engine.viewFor('top'), bottom: engine.viewFor('bottom') })

/** Runs the same engine as the server, in the browser: the rules of a turn live only there. */
export function BoardProvider({ children, ...settings }: MatchSettings & { children: React.ReactNode }) {
  const [engine] = useState(() => createLocalGame(settings))
  const [views, setViews] = useState(() => viewsOf(engine))
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false)

  const openRulesModal = useCallback(() => setIsRulesModalOpen(true), [])
  const closeRulesModal = useCallback(() => setIsRulesModalOpen(false), [])

  const { actions, startNewGame } = useMemo(() => {
    const act = (action: () => void) => {
      action()
      setViews(viewsOf(engine))
    }
    const actions: GameActions = {
      placeCard: (stoneIndex, cardId) => act(() => engine.placeCard(engine.turn, stoneIndex, cardId)),
      claimStone: (stoneIndex) => act(() => engine.claimStone(engine.turn, stoneIndex)),
      playSpecial: (cardId, move) => act(() => engine.playSpecial(engine.turn, cardId, move)),
      drawCard: (deck) => act(() => engine.drawCard(engine.turn, deck)),
      undoPlay: () => act(() => engine.undoPlay(engine.turn)),
      returnCards: (cardIds) => act(() => engine.returnCards(engine.turn, cardIds)),
      pass: () => act(() => engine.pass(engine.turn)),
    }
    return { actions, startNewGame: () => act(() => engine.rematch('top')) }
  }, [engine])

  const value = useMemo<BoardContextProps>(
    () => ({ views, actions, startNewGame, isRulesModalOpen, openRulesModal, closeRulesModal }),
    [views, actions, startNewGame, isRulesModalOpen, openRulesModal, closeRulesModal],
  )

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>
}
