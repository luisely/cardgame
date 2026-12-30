import { MatchResult } from '../../components/MatchResult'
import { winReasonText } from '../../components/winReasonText'
import { BoardProvider } from './components/BoardContext'
import { useBoard } from './components/BoardContext/useBoard'
import { RulesModal } from '../../components/RulesModal'
import { BoardMotion } from '../../motion/BoardMotion'
import { Layout } from './layout'

/** Connects the local board context to the presentational overlays. */
function BoardOverlays() {
  const { stones, winner, isRulesModalOpen, closeRulesModal } = useBoard()

  return (
    <>
      <RulesModal open={isRulesModalOpen} onClose={closeRulesModal} />
      {/* Whoever wins is in front of this screen, so it always celebrates, in their colour. */}
      <MatchResult
        message={winner ? `${winner.toUpperCase()} WIN` : ''}
        reason={winner ? winReasonText(stones, winner) : ''}
        tone={winner === 'top' ? 'amber' : 'emerald'}
      />
    </>
  )
}

export function Board() {
  return (
    <BoardProvider>
      <BoardMotion>
        <Layout />
        <BoardOverlays />
      </BoardMotion>
    </BoardProvider>
  )
}
