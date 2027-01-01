import { otherPlayer } from '@shared/claimStone'
import type { Player } from '@shared/player'
import { findMatchPoints } from '@shared/winCondition'
import { useGameSounds } from '../../../../sound/useGameSounds'
import { MatchPointNotice } from '../../../components/MatchPointNotice'
import { StoneBoard } from '../../../components/StoneBoard'
import { TurnBar } from '../../../components/TurnBar'
import { useTurn, type Turn } from '../../../components/useTurn'
import { useBoard } from '../components/BoardContext/useBoard'
import { CardsPlayer } from '../components/CardsPlayer'
import { Header } from '../components/Header'

const NAMES: Record<Player, string> = { top: 'TOP', bottom: 'BOTTOM' }

export function Layout() {
  const { views, actions } = useBoard()
  const { turn: turnPlayer, mode } = views.top
  // As seen by whoever plays: with a single screen, what Nyx hides from them is hidden from both.
  const { stones, special } = views[turnPlayer]
  useGameSounds(views.top, true)
  // Hotseat: whoever is on turn acts; the other one may still read their special cards.
  const turns: Record<Player, Turn> = { top: useTurn(views.top, actions), bottom: useTurn(views.bottom, actions) }
  const turn = turns[turnPlayer]
  const waiting = otherPlayer(turnPlayer)
  const reader = turns[waiting].selectedSpecial ? waiting : turnPlayer

  const renderHand = (player: Player) => (
    <CardsPlayer
      data={views[player].myHand}
      turn={turns[player]}
      // There is a single strip to explain cards, so only one hand has a card picked.
      onTap={turns[otherPlayer(player)].clearSelection}
      side={player === 'top' ? 'up' : 'down'}
    />
  )

  return (
    <main className="flex flex-col items-center justify-center h-full table-surface two-hands">
      {/* Capped rather than fully fluid so ultrawide screens don't stretch the board into
          near-empty columns; px-6 keeps it off the edges at the 2xl breakpoint itself. */}
      <div className="relative flex flex-col text-white w-full h-full max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl 2xl:max-w-[1800px] 2xl:px-6">
        <Header turn={turn} />
        <div className="flex flex-col h-full">
          <div className="relative">
            {renderHand('top')}
            {findMatchPoints(stones, 'top').length > 0 && <MatchPointNotice side="up" name="TOP" />}
          </div>

          {/* Hotseat board: seats are absolute, so 'top' is drawn up and 'bottom' down. */}
          <div className="flex-1 flex flex-col justify-center px-1">
            <StoneBoard stones={stones} mode={mode} up="top" down="bottom" ownerNames={NAMES} turn={turn} veiled={special?.veiled} />
          </div>

          <div className="relative">
            <TurnBar view={views[reader]} turn={turns[reader]} opponentName={NAMES[otherPlayer(reader)]} />
            {renderHand('bottom')}
            {findMatchPoints(stones, 'bottom').length > 0 && <MatchPointNotice side="down" name="BOTTOM" />}
          </div>
        </div>
      </div>
    </main>
  )
}
