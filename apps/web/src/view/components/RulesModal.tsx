import { memo } from 'react'
import type { Card } from '@shared/card'
import { COMBO_EXAMPLES, type ComboKey } from '@shared/comboExamples'
import { STONE_COUNT, CARDS_PER_STONE_SIDE } from '@shared/createStones'
import { STONES_TO_WIN, ADJACENT_STONES_TO_WIN } from '@shared/winCondition'
import { Modal } from './Modal'
import { CardFace } from './CardFace'

type RulesModalProps = {
  open: boolean
  onClose: () => void
}

const COMBO_LABELS: Record<ComboKey, string> = {
  runSameColor: 'Sequência da mesma cor',
  three: 'Trinca',
  run: 'Sequência',
  sameColor: 'Mesma cor',
  sum: 'Soma',
}

function ComboExample({ cards }: { cards: Card[] }) {
  return (
    <div aria-hidden className="flex gap-1 shrink-0">
      {cards.map((card) => (
        <div key={card.id} className="w-9 h-12 md:w-10 md:h-14 rounded">
          <CardFace card={card} valueClassName="text-base md:text-lg" />
        </div>
      ))}
    </div>
  )
}

/** The seven stones, with a winning run of adjacent ones highlighted. */
function AdjacencyExample() {
  return (
    <div aria-hidden className="flex gap-1 justify-center">
      {Array.from({ length: STONE_COUNT }, (_, index) => {
        const claimed = index >= 2 && index < 2 + ADJACENT_STONES_TO_WIN
        return <span key={index} className={`h-2.5 w-7 rounded-full ${claimed ? 'bg-emerald-500' : 'bg-zinc-700'}`} />
      })}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-400">{children}</h3>
}

/** Presentational: shared by the local (hotseat) board, the online room and the home screen. */
export const RulesModal = memo(function RulesModal({ open, onClose }: RulesModalProps) {
  return (
    <Modal open={open} title="Como jogar" onClose={onClose} className="xl:max-w-5xl">
      {/* One column by default; rules on the left and combinations on the right once there is
          room. Two columns start at xl so the wider panel still clears the viewport edges.
          The first two sections are grouped so the stacked order is kept. */}
      <div className="mt-5 text-base tracking-normal flex flex-col gap-6 xl:grid xl:grid-cols-2 xl:gap-8 xl:items-start">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <SectionTitle>Objetivo</SectionTitle>
            <p className="text-white/80">
              Ganha quem conquistar <b className="text-white">{STONES_TO_WIN} pedras</b>, ou{' '}
              <b className="text-white">{ADJACENT_STONES_TO_WIN} pedras vizinhas</b>.
            </p>
            <AdjacencyExample />
            <p className="text-xs text-zinc-500 text-center">
              {ADJACENT_STONES_TO_WIN} vizinhas entre as {STONE_COUNT} pedras já encerram a partida
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <SectionTitle>Como conquistar uma pedra</SectionTitle>
            <p className="text-white/80">
              Cada lado da pedra recebe até <b className="text-white">{CARDS_PER_STONE_SIDE} cartas</b>. Quando os dois
              lados estão completos, leva a pedra quem fez mais pontos.
            </p>
            <p className="text-white/80">
              Empate nos pontos? A pedra vai para <b className="text-white">quem completou primeiro</b>.
            </p>
          </section>
        </div>

        <section className="flex flex-col gap-3">
          <SectionTitle>Combinações, da melhor para a pior</SectionTitle>
          <ol className="flex flex-col gap-2">
            {COMBO_EXAMPLES.map((combo, index) => (
              <li
                key={combo.key}
                className="flex items-center gap-3 rounded-md border border-zinc-800 bg-zinc-950/40 p-2"
              >
                <span className="w-5 shrink-0 text-center text-sm text-zinc-500">{index + 1}</span>
                <ComboExample cards={combo.cards} />
                <span className="flex-1 min-w-0 text-sm md:text-base text-white/90">{COMBO_LABELS[combo.key]}</span>
                <span className={`shrink-0 text-sm font-medium ${combo.bonus ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  {combo.bonus ? `+${combo.bonus}` : 'sem bônus'}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-xs text-zinc-500">
            O bônus da combinação soma com o valor das cartas. Sem combinação, vale só a soma.
          </p>
        </section>
      </div>
    </Modal>
  )
})
