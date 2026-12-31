import type { ReactNode } from 'react'
import { FaArrowLeft, FaXmark } from 'react-icons/fa6'
import type { DeckKind, PlayerView } from '@shared/protocol'
import { CardBack } from './CardBack'
import { EffectText } from './EffectText'
import { HelpPanel } from './HelpPanel'
import { SPECIAL_NAMES, SPECIAL_THEMES } from './specialLabels'
import type { Turn } from './useTurn'

type TurnBarProps = {
  view: PlayerView
  turn: Turn
  /** How to call the other player, as in "O oponente jogou Ares". */
  opponentName: string
}

const DECK_LABELS: Record<DeckKind, string> = { normal: 'Normal', special: 'Especial' }

function DeckButton({ deck, count, onDraw }: { deck: DeckKind; count: number; onDraw: () => void }) {
  return (
    <button
      type="button"
      onClick={onDraw}
      disabled={count === 0}
      aria-label={`Comprar carta ${DECK_LABELS[deck].toLowerCase()}`}
      className="flex items-center gap-2 rounded-lg border border-emerald-500/60 bg-zinc-950/70 py-1 pl-1.5 pr-3 text-left touch-manipulation transition-colors enabled:hover:bg-emerald-900/60 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      <CardBack deck={deck} className="h-10 w-7 md:h-12 md:w-8.5" />
      <span className="leading-tight">
        <span className="block text-xs md:text-sm font-semibold">{DECK_LABELS[deck]}</span>
        <span className="block text-[11px] md:text-xs text-zinc-400">
          {count} {count === 1 ? 'carta' : 'cartas'}
        </span>
      </span>
    </button>
  )
}

function BarButton({ onClick, isPrimary, children }: { onClick: (() => void) | null; isPrimary?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick ?? undefined}
      disabled={!onClick}
      data-primary={!!isPrimary}
      className="shrink-0 rounded-md bg-zinc-700 px-2.5 py-2 text-xs md:text-sm font-medium leading-none touch-manipulation transition-colors enabled:hover:bg-zinc-600 data-[primary=true]:bg-emerald-700 data-[primary=true]:enabled:hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
    >
      {children}
    </button>
  )
}

/**
 * The strip between the stones and the hand in the special mode: explains the selected card,
 * offers the decks to draw from and tells what the other player just did. Always there and
 * always the same height, so nothing moves under the player's finger.
 */
export function TurnBar({ view, turn, opponentName }: TurnBarProps) {
  const special = view.special
  if (!special) return null

  const { selectedSpecial, draw } = turn
  const isJustReading = !turn.isMyTurn && !view.winner

  const content = () => {
    if (turn.returnsNeeded > 0) {
      const returned = turn.returningSpecial?.special
      return (
        <HelpPanel
          key="returns"
          kind="hermes"
          title={turn.prompt ?? ''}
          aside={
            <span className="flex gap-1">
              <span className="sr-only">{`${turn.selectedIds.length} de ${turn.returnsNeeded} escolhidas.`}</span>
              {Array.from({ length: turn.returnsNeeded }, (_, index) => (
                <span
                  key={index}
                  aria-hidden
                  data-chosen={index < turn.selectedIds.length}
                  className="h-3.5 w-2.5 rounded-xs border border-yellow-300/60 transition-colors data-[chosen=true]:bg-yellow-300"
                />
              ))}
            </span>
          }
          actions={
            <BarButton onClick={turn.confirmReturn} isPrimary>
              Devolver
            </BarButton>
          }
        >
          {returned ? (
            <>
              {SPECIAL_NAMES[returned]}: <EffectText kind={returned} />
            </>
          ) : (
            'Vão para o fundo do baralho.'
          )}
        </HelpPanel>
      )
    }
    // Before everything else: a card can be read on the other player's turn, while a deck is
    // to be chosen and even after the end. Closing it brings back whatever was here.
    if (selectedSpecial) {
      const kind = selectedSpecial.special
      return (
        <HelpPanel
          key={selectedSpecial.id}
          kind={kind}
          title={SPECIAL_NAMES[kind]}
          tag={turn.blocked || isJustReading ? undefined : SPECIAL_THEMES[kind].category}
          aside={
            isJustReading && (
              <span className="shrink-0 rounded-full bg-white/10 px-1.5 md:px-2 py-0.5 md:py-1 text-[10px] md:text-xs leading-none font-medium text-zinc-300">
                Só na sua vez
              </span>
            )
          }
          step={turn.prompt}
          blocked={turn.blocked}
          actions={
            <>
              {turn.playUntargeted && (
                <BarButton onClick={turn.playUntargeted} isPrimary>
                  {turn.aimedId ? 'Descartar' : 'Usar'}
                </BarButton>
              )}
              <button
                type="button"
                onClick={turn.cancel}
                aria-label={turn.aimedId ? 'Voltar' : 'Cancelar'}
                title={turn.aimedId ? 'Voltar' : 'Cancelar'}
                className="shrink-0 flex size-8 items-center justify-center rounded-full bg-white/10 text-white/80 touch-manipulation transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                {turn.aimedId ? <FaArrowLeft aria-hidden /> : <FaXmark aria-hidden />}
              </button>
            </>
          }
        >
          {/* Once the card is picked the effect is known, and two buttons leave less room. */}
          {turn.aimedId ? (
            turn.playUntargeted ? 'Leve a carta a uma pedra ou descarte.' : 'Leve a carta a uma pedra.'
          ) : (
            <EffectText kind={kind} />
          )}
        </HelpPanel>
      )
    }

    if (view.winner) return null
    if (draw) {
      return (
        <div className="flex flex-1 items-center justify-center gap-2 md:gap-4">
          <DeckButton deck="normal" count={view.deckCount} onDraw={() => draw('normal')} />
          <DeckButton deck="special" count={special.deckCount} onDraw={() => draw('special')} />
        </div>
      )
    }

    const passButton = turn.pass && <BarButton onClick={turn.pass}>Passar</BarButton>
    const last = special.lastSpecial?.seat !== view.mySeat ? special.lastSpecial : null
    if (last) {
      return (
        <HelpPanel
          key={`news-${last.kind}`}
          kind={last.kind}
          title={`${opponentName} jogou ${SPECIAL_NAMES[last.kind]}`}
          actions={passButton}
        >
          <EffectText kind={last.kind} />
        </HelpPanel>
      )
    }
    if (turn.pass) {
      return (
        <HelpPanel key="pass" title="Sem carta normal para jogar" actions={passButton}>
          Use uma especial ou passe a vez.
        </HelpPanel>
      )
    }
    if (!turn.isMyTurn && turn.step !== 'play') {
      return <p className="text-xs md:text-sm text-zinc-400 motion-safe:animate-pulse">{`${opponentName} está comprando…`}</p>
    }
    return null
  }

  return (
    <div className="relative z-10 flex h-14 md:h-16 w-full items-center justify-center px-1.5 md:mx-auto md:max-w-3xl">
      {content()}
    </div>
  )
}
