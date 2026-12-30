import { useEffect, useMemo, useState } from 'react'
import { FaCircleQuestion, FaHand } from 'react-icons/fa6'
import type { Card } from '@shared/card'
import type { PlayerView } from '@shared/protocol'
import type { Player } from '@shared/player'
import { findClaimableStones, otherPlayer } from '@shared/claimStone'
import { canAct, canPlaceCard, isOpenFor } from '@shared/turn'
import { findMatchPoints } from '@shared/winCondition'
import { CardsPlayer } from '../Board/components/CardsPlayer'
import { StoneColumn } from '../../components/StoneColumn'
import { DeckPile } from '../../components/DeckPile'
import { MatchPointNotice } from '../../components/MatchPointNotice'
import { OpponentHand } from '../../components/OpponentHand'
import { Scoreboard } from '../../components/Scoreboard'
import { useCardSelection } from '../../components/useCardSelection'
import { RulesModal } from '../../components/RulesModal'
import { MatchResult } from '../../components/MatchResult'
import { winReasonText } from '../../components/winReasonText'

const NO_CARDS: Card[] = []

function stoneLabel(winner: PlayerView['stones'][number]['winner'], me: Player): string {
  if (!winner) return ''
  return winner === me ? 'VOCÊ' : 'OPONENTE'
}

type Props = {
  view: PlayerView
  /** False while our own connection is down: the board stays visible but locked. */
  isOnline: boolean
  onPlace: (stoneIndex: number, cardId: string) => void
  onClaim: (stoneIndex: number) => void
  onRematch: () => void
}

/** Grace period before offering a rematch, so the result can land first. */
const REMATCH_DELAY_MS = 5000

/**
 * The board is always drawn from the current player's perspective: your seat is
 * rendered at the bottom and the opponent at the top, regardless of which seat
 * (top/bottom) you actually hold. Only presentation is mirrored — stone.top /
 * stone.bottom keep their authoritative seat meaning.
 */
export function GameBoard({ view, isOnline, onPlace, onClaim, onRematch }: Props) {
  const [isRulesOpen, setIsRulesOpen] = useState(false)
  const [canRematch, setCanRematch] = useState(false)
  const me = view.mySeat
  const opp = otherPlayer(me)
  const myTurn = view.phase === 'playing' && view.turn === me && !view.winner
  // Closed stones can leave me with nothing but claims to make.
  const canPlay = myTurn && isOnline && canPlaceCard(view.stones, me)
  const claimable = useMemo(
    () => (myTurn && isOnline ? findClaimableStones(view.stones, me) : []),
    [myTurn, isOnline, view.stones, me],
  )
  const { selectedCard, toggleCard, takeSelected } = useCardSelection(canPlay ? view.myHand : NO_CARDS)
  const myMatchPoints = findMatchPoints(view.stones, me)
  const oppMatchPoints = findMatchPoints(view.stones, opp)
  const iWon = view.winner === me

  const turnText = () => {
    if (view.winner) return iWon ? 'VOCÊ VENCEU' : 'VOCÊ PERDEU'
    // The turn does not alternate when a player has nothing left to do, so say why.
    if (!myTurn) return canAct(view.stones, me) ? 'VEZ DO OPONENTE' : 'VOCÊ PASSA A VEZ'
    if (selectedCard) return 'ESCOLHA A PEDRA'
    if (!canPlaceCard(view.stones, me)) return 'REIVINDIQUE A PEDRA'
    return canAct(view.stones, opp) ? 'SUA VEZ' : 'OPONENTE PASSOU'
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
      <div className="flex flex-col text-white w-full h-full max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-7xl 2xl:max-w-[1800px] 2xl:px-6">
        <div className="flex h-10 md:h-12 2xl:h-14 justify-between items-center px-2 gap-2">
          <span className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRulesOpen(true)}
              aria-label="Regras do jogo"
              className="hover:text-emerald-500 transition-colors"
            >
              <FaCircleQuestion className="h-5 w-5 2xl:h-7 2xl:w-7" />
            </button>

            {canRematch && (
              <button
                type="button"
                onClick={onRematch}
                disabled={!isOnline || !view.opponentConnected}
                title={view.opponentConnected ? undefined : 'Aguardando o oponente reconectar'}
                className="animate-slideDownAndFade text-xs md:text-sm 2xl:text-base font-medium px-2 py-1 rounded-md bg-emerald-700 transition-colors hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                Nova partida
              </button>
            )}
          </span>
          <div className="text-sm md:text-lg xl:text-xl 2xl:text-2xl text-orange-500 font-medium text-center leading-tight">
            {turnText()}
            <Scoreboard
              stones={view.stones}
              up={opp}
              down={me}
              names={me === 'top' ? { top: 'você', bottom: 'o oponente' } : { top: 'o oponente', bottom: 'você' }}
            />
          </div>
          <span className="shrink-0 flex items-center gap-2 2xl:gap-4 text-sm md:text-base xl:text-lg 2xl:text-xl">
            {/* Stands in for the opponent's hand where the screen is too short to draw it. */}
            <span
              className="hidden [@media(max-height:600px)]:flex items-center gap-1"
              title="Cartas na mão do oponente"
            >
              <FaHand aria-hidden className="h-3.5 w-3.5 md:h-4 md:w-4 2xl:h-5 2xl:w-5 text-zinc-400" />
              <span className="sr-only">Cartas na mão do oponente:</span>
              {view.opponentHandCount}
            </span>
            <DeckPile count={view.deckCount} />
          </span>
        </div>

        <div className="flex flex-col h-full">
          <div className="relative">
            <OpponentHand count={view.opponentHandCount} isTheirTurn={!view.winner && !myTurn} />
            {oppMatchPoints.length > 0 && <MatchPointNotice side="up" name="o oponente" />}
          </div>

          <div className="flex-1 flex flex-col justify-center px-1">
            <div
              className="grid gap-x-1"
              style={{ gridTemplateColumns: `repeat(${view.stones.length}, minmax(0, 1fr))` }}
            >
              {/* Drawn from my perspective: my seat is always the lower side. */}
              {view.stones.map((stone, index) => (
                <StoneColumn
                  key={stone.id}
                  stoneId={stone.id}
                  up={stone[opp]}
                  down={stone[me]}
                  claimedBy={stone.winner ? (stone.winner === me ? 'down' : 'up') : null}
                  ownerLabel={stoneLabel(stone.winner, me)}
                  target={selectedCard && isOpenFor(stone, me) ? 'down' : null}
                  claimableBy={claimable.includes(index) ? 'down' : null}
                  onClaim={() => onClaim(index)}
                  isDecisiveFor={{ up: oppMatchPoints.includes(index), down: myMatchPoints.includes(index) }}
                  onPlay={() => {
                    const card = takeSelected()
                    if (card) onPlace(index, card.id)
                  }}
                />
              ))}
            </div>
          </div>

          {/* my hand — visual bottom, selectable only on my turn */}
          <div className="relative">
            <CardsPlayer
              data={view.myHand}
              isDisabled={!canPlay}
              isTurn={myTurn}
              side="down"
              selectedId={selectedCard?.id}
              onSelect={toggleCard}
            />
            {myMatchPoints.length > 0 && <MatchPointNotice side="down" name="você" />}
          </div>
        </div>
      </div>

      <RulesModal open={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      <MatchResult
        message={view.winner ? (iWon ? 'VOCÊ VENCEU' : 'VOCÊ PERDEU') : ''}
        reason={view.winner ? winReasonText(view.stones, view.winner) : ''}
        tone={iWon ? 'emerald' : 'defeat'}
      />
    </div>
  )
}
