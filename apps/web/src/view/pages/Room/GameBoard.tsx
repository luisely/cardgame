import { useEffect, useState } from 'react'
import { FaCircleQuestion, FaHand } from 'react-icons/fa6'
import type { PlayerView } from '@shared/protocol'
import type { Player } from '@shared/player'
import { otherPlayer } from '@shared/claimStone'
import { canAct, canPlaceCard } from '@shared/turn'
import { findMatchPoints } from '@shared/winCondition'
import { CardsPlayer } from '../Board/components/CardsPlayer'
import { StoneBoard } from '../../components/StoneBoard'
import { TurnBar } from '../../components/TurnBar'
import { useTurn, type GameActions } from '../../components/useTurn'
import { TurnClock } from '../../components/TurnClock'
import { TurnCorner } from '../../components/TurnCorner'
import { useGameSounds } from '../../../sound/useGameSounds'
import { MuteButton } from '../../components/MuteButton'
import { MatchPointNotice } from '../../components/MatchPointNotice'
import { OpponentHand } from '../../components/OpponentHand'
import { Scoreboard } from '../../components/Scoreboard'
import { RulesModal } from '../../components/RulesModal'
import { MatchResult } from '../../components/MatchResult'
import { winReasonText } from '../../components/winReasonText'

type Props = {
  view: PlayerView
  /** False while our own connection is down: the board stays visible but locked. */
  isOnline: boolean
  actions: GameActions
  onRematch: () => void
}

/** How the match ended, which the stones alone do not tell when the time decided it. */
const winReason = (view: PlayerView, winner: Player) =>
  view.clock?.forfeitedBy ? 'Tempo esgotado' : winReasonText(view.stones, winner)

/** Grace period before offering a rematch, so the result can land first. */
const REMATCH_DELAY_MS = 5000

/**
 * The board is always drawn from the current player's perspective: your seat is
 * rendered at the bottom and the opponent at the top, regardless of which seat
 * (top/bottom) you actually hold. Only presentation is mirrored — stone.top /
 * stone.bottom keep their authoritative seat meaning.
 */
export function GameBoard({ view, isOnline, actions, onRematch }: Props) {
  const [isRulesOpen, setIsRulesOpen] = useState(false)
  const [canRematch, setCanRematch] = useState(false)
  const me = view.mySeat
  const opp = otherPlayer(me)
  const turn = useTurn(view, actions, !isOnline)
  const myMatchPoints = findMatchPoints(view.stones, me)
  const oppMatchPoints = findMatchPoints(view.stones, opp)
  const iWon = view.winner === me
  useGameSounds(view)

  /** What to do now or, as turns do not alternate when a player has to pass, why it is so. */
  const turnDetail = () => {
    if (view.winner) return null
    if (turn.prompt) return turn.prompt
    if (view.special) {
      if (view.special.passedBy === null) return null
      if (turn.isMyTurn) return view.special.passedBy === opp ? 'O oponente passou' : null
      return view.special.passedBy === me ? 'Você passou a vez' : null
    }
    if (!turn.isMyTurn) return canAct(view.stones, me) ? null : 'Você passa a vez'
    if (!canPlaceCard(view.stones, me)) return 'Reivindique a pedra'
    return canAct(view.stones, opp) ? null : 'O oponente passou'
  }

  const headline = () => {
    if (view.winner) return iWon ? 'VOCÊ VENCEU' : 'VOCÊ PERDEU'
    return turn.isMyTurn ? 'SUA VEZ' : 'VEZ DO OPONENTE'
  }
  const fallback = () => {
    if (view.winner) return winReason(view, view.winner)
    return turn.isMyTurn ? 'Escolha uma carta' : 'Aguarde a jogada'
  }

  // Offer the rematch only after the result has had a moment to sink in. Keyed on the
  // winner so a new match hides the button again.
  useEffect(() => {
    if (!view.winner) {
      setCanRematch(false)
      return
    }
    const timeoutId = window.setTimeout(() => setCanRematch(true), REMATCH_DELAY_MS)
    return () => window.clearTimeout(timeoutId)
  }, [view.winner])

  return (
    <div className="flex flex-col items-center justify-center h-full table-surface">
      {/* Capped rather than fully fluid so ultrawide screens don't stretch the board into
          near-empty columns; px-6 keeps it off the edges at the 2xl breakpoint itself. */}
      <div className="relative flex flex-col text-white w-full h-full max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl 2xl:max-w-[1800px] 2xl:px-6">
        <div className="flex h-11 tall:h-17 roomy:h-12 justify-between items-center pl-2 gap-1.5 md:gap-2">
          <span className="flex-1 flex items-center gap-1.5 md:gap-2">
            <button
              type="button"
              onClick={() => setIsRulesOpen(true)}
              aria-label="Regras do jogo"
              className="hover:text-emerald-500 transition-colors"
            >
              <FaCircleQuestion className="h-5 w-5 2xl:h-7 2xl:w-7" />
            </button>

            <MuteButton />

            {canRematch && (
              <button
                type="button"
                onClick={onRematch}
                aria-label="Nova partida"
                disabled={!isOnline || !view.opponentConnected}
                title={view.opponentConnected ? undefined : 'Aguardando o oponente reconectar'}
                className="animate-slideDownAndFade whitespace-nowrap text-xs md:text-sm 2xl:text-base font-medium px-1.5 md:px-2 py-1 rounded-md bg-emerald-700 transition-colors hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                {/* The narrowest phones have no room for the longer name. */}
                <span className="max-[24rem]:hidden">Nova partida</span>
                <span aria-hidden className="hidden max-[24rem]:inline">
                  Revanche
                </span>
              </button>
            )}
          </span>
          <div className="flex flex-col items-center justify-center gap-1 tall:gap-2 roomy:gap-1.5">
            <Scoreboard
              stones={view.stones}
              mode={view.mode}
              up={opp}
              down={me}
              names={me === 'top' ? { top: 'você', bottom: 'o oponente' } : { top: 'o oponente', bottom: 'você' }}
            />
            {view.clock && !view.winner && <TurnClock clock={view.clock} isMyTurn={turn.isMyTurn} />}
          </div>

          <div className="flex-1 flex h-full justify-end">
            <TurnCorner
              deckCount={view.deckCount}
              special={view.special}
              headline={headline()}
              detail={turnDetail()}
              fallback={fallback()}
              side={(view.winner ? iWon : turn.isMyTurn) ? 'down' : 'up'}
            >
              {/* Stands in for the opponent's hand where the screen is too short to draw it. */}
              <span
                className="hidden [@media(max-height:600px)]:flex items-center gap-1"
                title="Cartas na mão do oponente"
              >
                <FaHand aria-hidden className="h-3.5 w-3.5 text-zinc-400" />
                <span className="sr-only">Cartas na mão do oponente:</span>
                {view.opponentHandCount}
              </span>
            </TurnCorner>
          </div>
        </div>

        <div className="flex flex-col h-full">
          <div className="relative">
            <OpponentHand
              count={view.opponentHandCount}
              specialCount={view.special?.opponentSpecialCount}
              isTheirTurn={!view.winner && !turn.isMyTurn}
            />
            {oppMatchPoints.length > 0 && <MatchPointNotice side="up" name="o oponente" />}
          </div>

          <div className="flex-1 flex flex-col justify-center px-1">
            {/* Drawn from my perspective: my seat is always the lower side. */}
            <StoneBoard
              stones={view.stones}
              mode={view.mode}
              up={opp}
              down={me}
              ownerNames={me === 'top' ? { top: 'VOCÊ', bottom: 'OPONENTE' } : { top: 'OPONENTE', bottom: 'VOCÊ' }}
              turn={turn}
              veiled={view.special?.veiled}
            />
          </div>

          {/* my hand — visual bottom, selectable only on my turn */}
          <div className="relative">
            <TurnBar view={view} turn={turn} opponentName="O oponente" />
            <CardsPlayer data={view.myHand} turn={turn} side="down" />
            {myMatchPoints.length > 0 && <MatchPointNotice side="down" name="você" />}
          </div>
        </div>
      </div>

      <RulesModal open={isRulesOpen} onClose={() => setIsRulesOpen(false)} stoneCount={view.stones.length} />
      <MatchResult
        message={view.winner ? (iWon ? 'VOCÊ VENCEU' : 'VOCÊ PERDEU') : ''}
        reason={view.winner ? winReason(view, view.winner) : ''}
        tone={iWon ? 'emerald' : 'defeat'}
      />
    </div>
  )
}
