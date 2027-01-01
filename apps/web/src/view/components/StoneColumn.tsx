import { useEffect, useRef } from 'react'
import { AnimatePresence } from 'motion/react'
import { FaTriangleExclamation } from 'react-icons/fa6'
import { bestHand, type Hand } from '@shared/bestHand'
import type { StoneCard } from '@shared/card'
import { CARDS_PER_STONE_SIDE, sideSize } from '@shared/createStones'
import { isFaceDown } from '@shared/faceDown'
import type { GameMode } from '@shared/mode'
import type { Player } from '@shared/player'
import type { Stone } from '@shared/stone'
import { settleDelay } from '../motion/settleDelay'
import { ComboBadge, type SideResult } from './ComboBadge'
import { PLAYED_CARD_BOX, PLAYED_CARD_BOX_OF_FOUR, PlayedCard, type BoardSide } from './PlayedCard'
import { StoneMarker } from './StoneMarker'

type StoneSideProps = {
  cards: StoneCard[]
  /** How many cards the side takes. */
  size: number
  /** Best reading of the side, null until it is complete. */
  hand: Hand | null
  isSameCombo: boolean
  side: BoardSide
  result: SideResult
  /** Whether the selected card would land here. */
  isTarget: boolean
  delay: number
  pickable: ReadonlySet<string>
  pickedId: string | null
  onPick: (cardId: string) => void
}

function StoneSide({
  cards,
  size,
  hand,
  isSameCombo,
  side,
  result,
  isTarget,
  delay,
  pickable,
  pickedId,
  onPick,
}: StoneSideProps) {
  const box = size > CARDS_PER_STONE_SIDE ? PLAYED_CARD_BOX_OF_FOUR : PLAYED_CARD_BOX
  const isColorRelevant = hand?.combo === 'runSameColor' || hand?.combo === 'sameColor'
  const isBoardReady = useRef(false)
  useEffect(() => {
    isBoardReady.current = true
    return () => {
      isBoardReady.current = false
    }
  }, [])

  // Read by the cards as they appear, before it is brought up to date: what comes after a card
  // that was face down is the same card, turned.
  const wasCovered = useRef(false)
  useEffect(() => {
    wasCovered.current = cards.some(isFaceDown)
  }, [cards])

  return (
    <div
      data-stone-side={side}
      data-target={isTarget}
      data-won={result === 'won' || result === 'wonTie'}
      style={{ transitionDelay: `${result === 'open' ? 0 : delay}s` }}
      // The side's cards hug the centre marker: bottom-anchored on top, top-anchored on
      // bottom.
      className="flex flex-col items-center justify-end data-[stone-side=down]:justify-start data-[stone-side=down]:pt-1 h-full rounded-md transition duration-300 data-[target=true]:bg-emerald-500/10 data-[target=true]:outline-1 data-[target=true]:-outline-offset-1 data-[target=true]:outline-dashed data-[target=true]:outline-emerald-500/70 group-hover/stone:data-[target=true]:bg-emerald-500/25 data-[won=true]:data-[stone-side=down]:bg-emerald-400/12 data-[won=true]:data-[stone-side=down]:ring-1 data-[won=true]:data-[stone-side=down]:ring-emerald-400/40 data-[won=true]:data-[stone-side=up]:bg-amber-400/12 data-[won=true]:data-[stone-side=up]:ring-1 data-[won=true]:data-[stone-side=up]:ring-amber-400/40"
    >
      {/*
        Stacked on phones, side by side from md up. A column then only needs the width of
        a single card instead of three, which is what makes the stones fit on a 360px screen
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
          {Array.from({ length: size }, (_, index) => (
            <div key={index} className={`${box} rounded-md border border-white/7 bg-[#292b2e]`} />
          ))}
        </div>
        <div
          data-side={side}
          className="absolute inset-0 flex flex-col data-[side=up]:justify-end md:flex-row md:data-[side=up]:justify-start"
        >
          {cards.map((card, index) => (
            <PlayedCard
              key={card.id}
              card={card}
              assumed={hand?.cards[index]}
              isColorRelevant={isColorRelevant}
              box={box}
              side={side}
              isBoardReady={isBoardReady}
              wasCovered={wasCovered}
              isPicked={card.id === pickedId}
              onPick={pickable.has(card.id) ? () => onPick(card.id) : undefined}
            />
          ))}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {hand && <ComboBadge key="combo" hand={hand} side={side} result={result} isSameCombo={isSameCombo} />}
      </AnimatePresence>
    </div>
  )
}

type StoneColumnProps = {
  stone: Stone
  mode: GameMode
  /** Seat drawn on each side: online mine is always the lower one. */
  up: Player
  down: Player
  ownerLabel: string
  /** Side the selected card would land on, `stone` for a spell, or null. */
  target: BoardSide | 'stone' | null
  /** Sides that would win the match by claiming this stone. */
  isDecisiveFor: Record<BoardSide, boolean>
  onPlay: () => void
  /** Side whose player may claim the stone right now, or null. */
  claimableBy: BoardSide | null
  onClaim: () => void
  /** Side that could claim the stone on the next turn, as a warning to the player on this one. */
  threatenedBy: BoardSide | null
  /** Cards a god can be pointed at now, and the one it was. */
  pickable: ReadonlySet<string>
  pickedId: string | null
  onPick: (cardId: string) => void
}

/** One stone with both of its sides, drawn by position: seats are up to the caller. */
export function StoneColumn({
  stone,
  mode,
  up,
  down,
  ownerLabel,
  target,
  isDecisiveFor,
  onPlay,
  claimableBy,
  onClaim,
  threatenedBy,
  pickable,
  pickedId,
  onPick,
}: StoneColumnProps) {
  const size = sideSize(stone)
  const delay = settleDelay(stone.totalCardsStone, mode)
  const claimedBy = stone.winner ? (stone.winner === up ? 'up' : 'down') : null

  // A side its player cannot see says nothing of what it holds.
  const handOf = (seat: Player) =>
    stone[seat].cards.length >= size && !stone[seat].cards.some(isFaceDown)
      ? bestHand({ cards: stone[seat].cards, isSumOnly: stone.spells.includes('nullify') })
      : null
  const hands = { up: handOf(up), down: handOf(down) }
  const isSameCombo = !!hands.up && hands.up.combo === hands.down?.combo

  const resultOf = (side: BoardSide): SideResult => {
    if (!claimedBy) return 'open'
    if (claimedBy !== side) return 'lost'
    // Only complete sides can tie: a claimed stone may leave the other one unfinished.
    return hands.up && hands.down && hands.up.points === hands.down.points ? 'wonTie' : 'won'
  }

  const renderSide = (side: BoardSide) => (
    <StoneSide
      cards={stone[side === 'up' ? up : down].cards}
      size={size}
      hand={hands[side]}
      isSameCombo={isSameCombo}
      side={side}
      result={resultOf(side)}
      isTarget={target === side}
      delay={delay}
      pickable={pickable}
      pickedId={pickedId}
      onPick={onPick}
    />
  )

  return (
    <div
      // Tall rows on phones because each side stacks its 3 cards; short rows from md up
      // where they sit side by side, growing again as the board widens.
      className="group/stone relative grid grid-cols-1 grid-rows-[var(--pile-row)_64px_var(--pile-row)] md:grid-rows-[86px_76px_86px] lg:grid-rows-[102px_76px_102px] xl:grid-rows-[128px_76px_128px] 2xl:grid-rows-[144px_76px_144px] min-[112.5rem]:grid-rows-[164px_76px_164px]"
    >
      {renderSide('up')}
      <StoneMarker
        stoneId={stone.id}
        claimedBy={claimedBy}
        ownerLabel={ownerLabel}
        isDecisiveFor={isDecisiveFor}
        spells={stone.spells}
        isTarget={target === 'stone'}
        delay={delay}
      />
      {renderSide('down')}

      {threatenedBy && (
        // Mirrors the claim tag, on the side the stone would go to. Outlined and not a button:
        // there is nothing to tap here.
        <span
          data-side={threatenedBy}
          title={`O adversário já pode reivindicar a pedra ${stone.id}`}
          className="group/threat pointer-events-none absolute inset-x-0 top-1/2 h-16 md:h-19 -translate-y-1/2 z-10 flex items-end data-[side=up]:items-start justify-center"
        >
          <span className="sr-only">{`O adversário já pode reivindicar a pedra ${stone.id}`}</span>
          <span
            aria-hidden
            className="flex items-center gap-1 rounded-full border border-emerald-400 bg-zinc-950/95 px-1.5 nine:max-md:px-1 py-0.5 md:px-2 md:py-1 text-[10px] nine:max-md:text-[9px] md:text-xs leading-none font-semibold tracking-tight whitespace-nowrap text-emerald-300 shadow-md shadow-black/50 group-data-[side=up]/threat:border-amber-400 group-data-[side=up]/threat:text-amber-300 animate-contentShow"
          >
            <FaTriangleExclamation className="hidden md:block size-2.5 motion-safe:animate-pulse" />
            <span className="md:hidden">Risco</span>
            <span className="hidden md:inline">Em risco</span>
          </span>
        </span>
      )}

      {claimableBy && (
        // The stone itself is the button; the tag says so, on the side it would move to.
        <button
          type="button"
          onClick={onClaim}
          aria-label={`Reivindicar a pedra ${stone.id}`}
          data-side={claimableBy}
          className="group/claim absolute inset-x-0 top-1/2 h-16 md:h-19 -translate-y-1/2 z-10 flex items-end data-[side=up]:items-start justify-center rounded-md touch-manipulation focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <span className="rounded-full px-1.5 nine:max-md:px-1 py-1 md:px-2.5 text-[10px] nine:max-md:text-[9px] md:text-xs leading-none font-semibold tracking-tight whitespace-nowrap text-zinc-950 bg-emerald-400 group-data-[side=up]/claim:bg-amber-400 shadow-md shadow-black/50 animate-contentShow transition-transform group-hover/claim:scale-110">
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
          aria-label={`Jogar a carta na pedra ${stone.id}`}
          className="absolute inset-0 z-10 rounded-md touch-manipulation focus-visible:outline-2 focus-visible:outline-emerald-400"
        />
      )}
    </div>
  )
}
