import { Fragment, useEffect, useState } from 'react'
import { FaCircleQuestion, FaHand, FaLayerGroup } from 'react-icons/fa6'
import type { PlayerView } from '@shared/protocol'
import type { Player } from '@shared/player'
import { CARDS_PER_STONE_SIDE } from '@shared/createStones'
import { CardsPlayer } from '../Board/components/CardsPlayer'
import { DropCards } from '../Board/components/CenterBoard/components/DropCards'
import { StoneMarker } from '../../components/StoneMarker'
import { RulesModal } from '../../components/RulesModal'
import { ConfettiComp } from '../../components/ConfettiComp'

const other = (seat: Player): Player => (seat === 'top' ? 'bottom' : 'top')

function stoneLabel(winner: PlayerView['stones'][number]['winner'], me: Player): string {
  if (!winner) return ''
  return winner === me ? 'VOCÊ' : 'OPONENTE'
}

type Props = {
  view: PlayerView
  /** False while our own connection is down: the board stays visible but locked. */
  isOnline: boolean
  onPlace: (stoneIndex: number, cardId: string) => void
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
export function GameBoard({ view, isOnline, onPlace, onRematch }: Props) {
  const [isRulesOpen, setIsRulesOpen] = useState(false)
  const [canRematch, setCanRematch] = useState(false)
  const me = view.mySeat
  const opp = other(me)
  const myTurn = view.phase === 'playing' && view.turn === me && !view.winner
  const canPlay = myTurn && isOnline
  const iWon = view.winner === me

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
    <div className="flex flex-col items-center justify-center h-full bg-zinc-800">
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
          <span className="text-sm md:text-lg xl:text-xl 2xl:text-2xl text-orange-500 font-medium text-center">
            {view.winner
              ? `${view.winner === me ? 'VOCÊ VENCEU' : 'VOCÊ PERDEU'}`
              : myTurn
                ? 'SUA VEZ'
                : 'VEZ DO OPONENTE'}
          </span>
          {/* Icons rather than words: the opponent's hand no longer occupies a row, so its
              count lives here next to the deck and both must fit a phone header. */}
          <span className="shrink-0 flex items-center gap-2 2xl:gap-4 text-sm md:text-base xl:text-lg 2xl:text-xl">
            <span className="flex items-center gap-1 2xl:gap-2" title="Cartas na mão do oponente">
              <FaHand aria-hidden className="h-3.5 w-3.5 md:h-4 md:w-4 2xl:h-5 2xl:w-5 text-zinc-400" />
              <span className="sr-only">Cartas na mão do oponente:</span>
              {view.opponentHandCount}
            </span>
            <span className="flex items-center gap-1 2xl:gap-2" title="Cartas no baralho">
              <FaLayerGroup aria-hidden className="h-3.5 w-3.5 md:h-4 md:w-4 2xl:h-5 2xl:w-5 text-zinc-400" />
              <span className="sr-only">Cartas no baralho:</span>
              {view.deckCount}
            </span>
          </span>
        </div>

        <div className="flex flex-col h-full">
          <div className="flex-1 flex flex-col justify-center px-1">
            <div
              // Tall rows on phones because each side stacks its 3 cards; short rows from md
              // up where they sit side by side, growing again as the board widens.
              className="grid grid-rows-[176px_32px_176px] md:grid-rows-[74px_32px_74px] xl:grid-rows-[84px_32px_84px] 2xl:grid-rows-[96px_32px_96px] min-[1800px]:grid-rows-[104px_32px_104px] grid-flow-col gap-x-1"
              style={{ gridTemplateColumns: `repeat(${view.stones.length}, minmax(0, 1fr))` }}
            >
              {view.stones.map((stone, index) => (
                <Fragment key={stone.id}>
                  {/* opponent side — visual top, face-up placed cards, not droppable by me */}
                  <DropCards
                    player={opp}
                    cards={stone[opp].cards}
                    onDrop={() => {}}
                    isAllowDrop={() => false}
                    hasLostStone={stone.winner === me}
                  />

                  {/* Drawn from my perspective: my seat is always the lower side. */}
                  <StoneMarker
                    claimedBy={stone.winner ? (stone.winner === me ? 'down' : 'up') : null}
                    label={stone.winner ? stoneLabel(stone.winner, me) : 'PEDRA ' + stone.id}
                  />

                  {/* my side — visual bottom, droppable on my turn */}
                  <DropCards
                    player={me}
                    cards={stone[me].cards}
                    onDrop={(item) => onPlace(index, item.card.id)}
                    isAllowDrop={() => canPlay && stone[me].cards.length < CARDS_PER_STONE_SIDE}
                    hasLostStone={stone.winner === opp}
                  />
                </Fragment>
              ))}
            </div>
          </div>

          {/* my hand — visual bottom, draggable only on my turn */}
          <div className="flex items-center justify-center gap-1 h-24 md:h-32 w-full">
            <CardsPlayer data={view.myHand} isDisabled={!canPlay} player={me} />
          </div>
        </div>
      </div>

      <RulesModal open={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      <ConfettiComp message={view.winner ? (iWon ? 'VOCÊ VENCEU' : 'VOCÊ PERDEU') : ''} celebrate={iWon} />
    </div>
  )
}
