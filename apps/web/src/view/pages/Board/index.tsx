import { ConfettiComp } from '../../components/ConfettiComp'
import { BoardProvider } from './components/BoardContext'
import { useBoard } from './components/BoardContext/useBoard'
import { RulesModal } from '../../components/RulesModal'
import { BoardMotion } from '../../motion/BoardMotion'
import { Layout } from './layout'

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
    <BoardProvider>
      <BoardMotion>
        <Layout />
      </BoardMotion>
      <BoardOverlays />
    </BoardProvider>
  )
}
