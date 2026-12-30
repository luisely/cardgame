import { useEffect, useRef } from 'react'
import { AnimatePresence } from 'motion/react'
import type { Card } from '@shared/card'
import { findCombo } from '@shared/checkScore'
import { CARDS_PER_STONE_SIDE } from '@shared/createStones'
import { settleDelay } from '../motion/settleDelay'
import { ComboBadge, type SideResult } from './ComboBadge'
import { PLAYED_CARD_BOX, PlayedCard, type BoardSide } from './PlayedCard'
import { StoneMarker, type ClaimSide } from './StoneMarker'

type SideState = { cards: Card[]; points: number }

type StoneSideProps = {
  cards: Card[]
  isSameCombo: boolean
  side: BoardSide
  result: SideResult
  /** Whether the selected card would land here. */
  isTarget: boolean
  delay: number
}

function StoneSide({ cards, isSameCombo, side, result, isTarget, delay }: StoneSideProps) {
  const isBoardReady = useRef(false)
  useEffect(() => {
    isBoardReady.current = true
    return () => {
      isBoardReady.current = false
    }
  }, [])

  return (
    <div
      data-stone-side={side}
      data-target={isTarget}
      // The side's cards hug the centre marker: bottom-anchored on top, top-anchored on
      // bottom.
      className="flex flex-col items-center justify-end data-[stone-side=down]:justify-start data-[stone-side=down]:pt-1 h-full rounded-md transition duration-300 data-[target=true]:bg-emerald-500/10 data-[target=true]:outline-1 data-[target=true]:-outline-offset-1 data-[target=true]:outline-dashed data-[target=true]:outline-emerald-500/70 group-hover/stone:data-[target=true]:bg-emerald-500/25"
    >
      {/*
        Stacked on phones, side by side from md up. A column then only needs the width of
        a single card instead of three, which is what makes 7 stones fit on a 360px screen
        while letting the cards grow. Portrait has vertical room to spare, not horizontal.
        Fading the cards that lost, once the stone starts moving, leaves the winning ones as
        the only crisp hand. Their combination stays readable: it explains the result.
      */}
      <div
        data-lost={result === 'lost'}
        className="relative transition-opacity duration-500 data-[lost=true]:opacity-40"
        style={{ transitionDelay: `${result === 'lost' ? delay : 0}s` }}
      >
        {/* The empty slots give this box its size, so nothing shifts as cards arrive.
            Opaque, or their overlaps would show up as darker stripes. */}
        <div aria-hidden className="flex flex-col md:flex-row">
          {Array.from({ length: CARDS_PER_STONE_SIDE }, (_, index) => (
            <div key={index} className={`${PLAYED_CARD_BOX} rounded-md border border-white/7 bg-[#292b2e]`} />
          ))}
        </div>
        <div
          data-side={side}
          className="absolute inset-0 flex flex-col data-[side=up]:justify-end md:flex-row md:data-[side=up]:justify-start"
        >
          {cards.map((card) => (
            <PlayedCard key={card.id} card={card} side={side} isBoardReady={isBoardReady} />
          ))}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {cards.length === CARDS_PER_STONE_SIDE && (
          <ComboBadge key="combo" cards={cards} side={side} result={result} isSameCombo={isSameCombo} />
        )}
      </AnimatePresence>
    </div>
  )
}

type StoneColumnProps = {
  stoneId: string
  up: SideState
  down: SideState
  claimedBy: ClaimSide
  ownerLabel: string
  /** Side the selected card would land on, or null when it cannot be played here. */
  target: BoardSide | null
  /** Sides that would win the match by claiming this stone. */
  isDecisiveFor: Record<BoardSide, boolean>
  onPlay: () => void
  /** Side whose player may claim the stone right now, or null. */
  claimableBy: BoardSide | null
  onClaim: () => void
}

/** One stone with both of its sides, drawn by position: seats are up to the caller. */
export function StoneColumn({
  stoneId,
  up,
  down,
  claimedBy,
  ownerLabel,
  target,
  isDecisiveFor,
  onPlay,
  claimableBy,
  onClaim,
}: StoneColumnProps) {
  const delay = settleDelay(up.cards.length + down.cards.length)
  const isSameCombo =
    up.cards.length === CARDS_PER_STONE_SIDE &&
    down.cards.length === CARDS_PER_STONE_SIDE &&
    findCombo(up.cards) === findCombo(down.cards)

  const resultOf = (side: BoardSide): SideResult => {
    if (!claimedBy) return 'open'
    if (claimedBy !== side) return 'lost'
    return up.points === down.points ? 'wonTie' : 'won'
  }

  return (
    <div
      // Tall rows on phones because each side stacks its 3 cards; short rows from md up
      // where they sit side by side, growing again as the board widens.
      className="group/stone relative grid grid-cols-1 grid-rows-[172px_64px_172px] md:grid-rows-[86px_76px_86px] lg:grid-rows-[102px_76px_102px] xl:grid-rows-[128px_76px_128px] 2xl:grid-rows-[144px_76px_144px] min-[112.5rem]:grid-rows-[164px_76px_164px]"
    >
      <StoneSide
        cards={up.cards}
        isSameCombo={isSameCombo}
        side="up"
        result={resultOf('up')}
        isTarget={target === 'up'}
        delay={delay}
      />
      <StoneMarker stoneId={stoneId} claimedBy={claimedBy} ownerLabel={ownerLabel} isDecisiveFor={isDecisiveFor} delay={delay} />
      <StoneSide
        cards={down.cards}
        isSameCombo={isSameCombo}
        side="down"
        result={resultOf('down')}
        isTarget={target === 'down'}
        delay={delay}
      />

      {claimableBy && (
        // The stone itself is the button; the tag says so, on the side it would move to.
        <button
          type="button"
          onClick={onClaim}
          aria-label={`Reivindicar a pedra ${stoneId}`}
          data-side={claimableBy}
          className="group/claim absolute inset-x-0 top-1/2 h-16 md:h-19 -translate-y-1/2 z-10 flex items-end data-[side=up]:items-start justify-center rounded-md touch-manipulation focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <span className="rounded-full px-1.5 py-1 md:px-2.5 text-[10px] md:text-xs leading-none font-semibold tracking-tight whitespace-nowrap text-zinc-950 bg-emerald-400 group-data-[side=up]/claim:bg-amber-400 shadow-md shadow-black/50 animate-contentShow transition-transform group-hover/claim:scale-110">
            <span className="md:hidden">Pegar</span>
            <span className="hidden md:inline">Reivindicar</span>
          </span>
        </button>
      )}

      {target && (
        // Covers the whole column, not just the side that receives the card: on a phone a
        // column is barely wider than a fingertip, so the extra height matters.
        <button
          type="button"
          onClick={onPlay}
          aria-label={`Jogar a carta na pedra ${stoneId}`}
          className="absolute inset-0 z-10 rounded-md touch-manipulation focus-visible:outline-2 focus-visible:outline-emerald-400"
        />
      )}
    </div>
  )
}
