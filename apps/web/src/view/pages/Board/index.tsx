import { ConfettiComp } from '../../components/ConfettiComp'
import { BoardProvider } from './components/BoardContext'
import { useBoard } from './components/BoardContext/useBoard'
import { RulesModal } from '../../components/RulesModal'
import { Layout } from './layout'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'

/** Connects the local board context to the presentational overlays. */
function BoardOverlays() {
  const { winner, isRulesModalOpen, closeRulesModal } = useBoard()

  return (
    <>
      <RulesModal open={isRulesModalOpen} onClose={closeRulesModal} />
      <ConfettiComp message={winner ? `${winner.toUpperCase()} WIN` : ''} />
    </>
  )
}

export function Board() {
  return (
    <DndProvider backend={HTML5Backend}>
      <BoardProvider>
        <Layout />
        <BoardOverlays />
      </BoardProvider>
    </DndProvider>
  )
}
