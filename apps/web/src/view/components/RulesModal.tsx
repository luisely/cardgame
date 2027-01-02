import type { Card } from '@shared/card'
import { COMBO_EXAMPLES } from '@shared/comboExamples'
import { CARDS_PER_STONE_SIDE, STONE_COUNT } from '@shared/createStones'
import { CARD_VALUES, deck, DECK_COLORS, HAND_SIZE } from '@shared/deck'
import { MAX_MISSED_TURNS, SPECIAL_HAND_SIZE, TURN_SECONDS } from '@shared/mode'
import { SPECIAL_DECK } from '@shared/specialCards'
import { ADJACENT_STONES_TO_WIN, stonesToWin } from '@shared/winCondition'
import { memo, type ReactNode } from 'react'
import { CardBack } from './CardBack'
import { CardFace } from './CardFace'
import { EffectText } from './EffectText'
import { SpecialCardFace } from './SpecialCardFace'
import { SpecialSymbol } from './SpecialSymbol'
import { SPECIAL_GROUPS, SPECIAL_NAMES, SPECIAL_THEMES } from './specialLabels'
import { COMBO_LABELS, comboNames } from './comboLabels'
import { Modal } from './Modal'

type RulesModalProps = {
  open: boolean
  onClose: () => void
  /** How many stones this match is played for. */
  stoneCount?: number
}

/** Every figure comes from the shared rules, so the panel cannot drift from the game. */
const factsOf = (stoneCount: number): Array<{ value: string; label: string }> => [
  { value: String(deck.length), label: 'cartas no baralho' },
  { value: String(DECK_COLORS.length), label: 'cores diferentes' },
  { value: `${CARD_VALUES[0]}–${CARD_VALUES[CARD_VALUES.length - 1]}`, label: 'valores por cor' },
  { value: String(HAND_SIZE), label: 'cartas na mão' },
  { value: String(stoneCount), label: 'pedras em disputa' },
  { value: String(CARDS_PER_STONE_SIDE), label: 'cartas por lado' },
]

function ComboExample({ cards }: { cards: Card[] }) {
  return (
    <div aria-hidden className="flex gap-1 shrink-0">
      {cards.map((card) => (
        <div key={card.id} className="w-9 h-12 md:w-10 md:h-14 rounded">
          <CardFace card={card} />
        </div>
      ))}
    </div>
  )
}

/** The row of stones, with a winning run of adjacent ones highlighted. */
function AdjacencyExample({ stoneCount }: { stoneCount: number }) {
  return (
    <div aria-hidden className="flex gap-1 justify-center">
      {Array.from({ length: stoneCount }, (_, index) => {
        const claimed = index >= 2 && index < 2 + ADJACENT_STONES_TO_WIN
        return <span key={index} className={`h-2.5 w-7 rounded-full ${claimed ? 'bg-emerald-500' : 'bg-zinc-700'}`} />
      })}
    </div>
  )
}

/** A stone of the table with its carving, to stand for what is being fought over. */
function StoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2.5 16 2l5 5 1 8-3 5.5-7 1.5-7-1.5L2 14l1-8Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M10 6.5v11M10 11l4-3.5M10 14.5l4-3.5" />
    </svg>
  )
}

/** A hand of cards, the middle one raised. */
function HandIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <rect x="3" y="7" width="8" height="12" rx="1.3" transform="rotate(-18 7 13)" fill="currentColor" fillOpacity="0.2" />
      <rect x="13" y="7" width="8" height="12" rx="1.3" transform="rotate(18 17 13)" fill="currentColor" fillOpacity="0.2" />
      <rect x="8" y="3.5" width="8" height="12" rx="1.3" fill="#064e3b" />
      <path d="M12 7l2 2.5-2 2.5-2-2.5Z" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Opens a topic, with a symbol of the game set in a medallion. */
function SectionTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2.5 text-base md:text-lg leading-tight font-bold text-emerald-300">
      <span
        aria-hidden
        className="flex size-8 md:size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-emerald-700 to-emerald-950 text-emerald-200 ring-1 ring-inset ring-emerald-400/50 [&>svg]:w-4.5 md:[&>svg]:w-5"
      >
        {icon}
      </span>
      {children}
      <span aria-hidden className="h-px min-w-4 flex-1 bg-linear-to-r from-emerald-500/60 to-transparent" />
    </h3>
  )
}

/** Presentational: shared by the local (hotseat) board, the online room and the home screen. */
export const RulesModal = memo(function RulesModal({ open, onClose, stoneCount = STONE_COUNT }: RulesModalProps) {
  return (
    <Modal
      open={open}
      title="Como jogar"
      subtitle="Regras e cartas"
      symbols={['odin', 'hermes']}
      onClose={onClose}
      className="xl:max-w-5xl"
    >
      {/* One column by default; rules on the left, combinations and deck on the right once there is
          room. Two columns start at xl so the wider panel still clears the viewport edges.
          The rules are grouped so the stacked order is kept. */}
      <div className="mt-5 text-base tracking-normal flex flex-col gap-6 xl:grid xl:grid-cols-2 xl:gap-8 xl:items-start">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <SectionTitle icon={<StoneIcon />}>Objetivo</SectionTitle>
            <p className="text-white/80">
              Ganha quem conquistar <b className="text-white">{stonesToWin(stoneCount)} pedras</b>, ou{' '}
              <b className="text-white">{ADJACENT_STONES_TO_WIN} pedras vizinhas</b>.
            </p>
            <AdjacencyExample stoneCount={stoneCount} />
            <p className="text-xs text-zinc-500 text-center">
              {ADJACENT_STONES_TO_WIN} vizinhas entre as {stoneCount} pedras já encerram a partida
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <SectionTitle icon={<HandIcon />}>Na sua vez</SectionTitle>
            <p className="text-white/80">
              Escolha uma <b className="text-white">carta da mão</b> e depois a <b className="text-white">pedra</b> onde
              quer jogá-la. Tocar na carta de novo cancela a escolha.
            </p>
            {/* New players read the combinations as the only legal plays. */}
            <p className="rounded-md border-l-4 border-emerald-500 bg-emerald-500/10 px-3 py-2 text-white/80">
              <b className="text-emerald-300">Qualquer carta pode ir em qualquer pedra</b> com espaço do seu lado. Não é
              obrigatório formar trinca, sequência ou outra combinação: elas só deixam o seu lado mais forte.
            </p>
            <p className="text-white/80">
              Em partidas online com <b className="text-white">tempo</b>, cada vez dura {TURN_SECONDS.classic} segundos, ou{' '}
              {TURN_SECONDS.special} com cartas especiais. Se acabar, o jogo joga por você. Quem deixar acabar{' '}
              {MAX_MISSED_TURNS} vezes seguidas perde a partida.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <SectionTitle icon={<SpecialSymbol kind="ares" />}>Como conquistar uma pedra</SectionTitle>
            <p className="text-white/80">
              Cada lado da pedra recebe até <b className="text-white">{CARDS_PER_STONE_SIDE} cartas</b>. Quando os dois
              lados estão completos, leva a pedra quem tem a melhor combinação.
            </p>
            <p className="text-white/80">
              Mesma combinação? Decide a <b className="text-white">soma das cartas</b>. Se a soma também empatar, a pedra
              vai para <b className="text-white">quem completou primeiro</b>.
            </p>
            <p className="text-white/80">
              Completou o seu lado e as cartas da mesa provam que o oponente não vence mais? Você pode{' '}
              <b className="text-white">reivindicar a pedra</b> na sua vez, antes de jogar a carta. Ela fica fechada, e
              quem não tiver onde jogar passa a vez.
            </p>
            <p className="text-white/80">
              O aviso <b className="text-white">em risco</b> marca, na sua vez, as pedras que o oponente já pode
              reivindicar.
            </p>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <SectionTitle icon={<SpecialSymbol kind="sapphire" />}>Combinações, da melhor para a pior</SectionTitle>
            <ol className="flex flex-col gap-2">
              {COMBO_EXAMPLES.map((combo, index) => (
                <li
                  key={combo.key}
                  className="flex items-center gap-3 rounded-md border border-zinc-800 bg-zinc-950/40 p-2"
                >
                  <span className="w-5 shrink-0 text-center text-sm text-zinc-500">{index + 1}</span>
                  <ComboExample cards={combo.cards} />
                  <span className="flex-1 min-w-0 text-sm md:text-base text-white/90">
                    {COMBO_LABELS[combo.key]}
                    {combo.key === 'sum' && (
                      <span className="block text-xs text-zinc-400">Quaisquer cartas, sem combinação</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-zinc-500">
              Uma combinação melhor sempre vence, por mais altas que sejam as cartas do outro lado. Sem
              combinação, o lado também vale: conta a soma das cartas.
            </p>
          </section>

          <section className="flex flex-col gap-3">
            <SectionTitle icon={<CardBack className="h-5.5 w-4 md:h-6 md:w-4.25" />}>O baralho</SectionTitle>
            <dl className="grid grid-cols-2 gap-2">
              {factsOf(stoneCount).map((fact) => (
                // Term before description keeps the list valid; column-reverse puts the
                // number on top without reading the label twice to a screen reader.
                <div
                  key={fact.label}
                  className="flex flex-col-reverse rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2"
                >
                  <dt className="text-xs text-zinc-400">{fact.label}</dt>
                  <dd className="text-xl font-semibold text-emerald-400">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-zinc-500">
              Cada carta é única: uma cor nunca repete um valor, então uma trinca é sempre de cores diferentes.
            </p>
          </section>
        </div>

        <section className="flex flex-col gap-3 xl:col-span-2">
          <SectionTitle icon={<SpecialSymbol kind="nyx" />}>Modo com cartas especiais</SectionTitle>
          <ul className="list-disc pl-5 flex flex-col gap-1.5 text-white/80 marker:text-emerald-500">
            <li>
              São <b className="text-white">{SPECIAL_HAND_SIZE} cartas na mão</b> e um segundo baralho, com{' '}
              {SPECIAL_DECK.length} cartas especiais. Depois de jogar, você escolhe de qual comprar.
            </li>
            <li>
              Mudou de ideia? Antes de comprar, você pode <b className="text-white">voltar a carta</b> para a mão e jogar
              outra. Só Hermes não volta, porque já compra cartas.
            </li>
            <li>
              Você só pode estar <b className="text-white">uma carta especial à frente</b> do oponente.
            </li>
            <li>
              A pedra completa <b className="text-white">não se resolve sozinha</b>: quem está ganhando a reivindica no
              início da sua vez. Até lá, o outro lado ainda pode reagir.
            </li>
            <li>
              Com a <b className="text-white">{SPECIAL_NAMES.symmetry}</b>, a combinação precisa usar as{' '}
              {CARDS_PER_STONE_SIDE + 1} cartas do lado. A trinca vira{' '}
              <b className="text-white">{comboNames('three', CARDS_PER_STONE_SIDE + 1).full.toLowerCase()}</b>, e a sequência
              pede {CARDS_PER_STONE_SIDE + 1} números seguidos. A ordem de força não muda.
            </li>
            <li>
              Sem carta normal para jogar? Você pode <b className="text-white">passar a vez</b>. Se os dois passarem
              seguidos, as pedras abertas são decididas como estão.
            </li>
          </ul>
          <div className="grid gap-4 xl:grid-cols-3">
            {SPECIAL_GROUPS.map((group) => (
              <div key={group.title} className="flex flex-col gap-2">
                <h4 className="text-sm font-semibold">{group.title}</h4>
                <p className="text-xs text-zinc-400">{group.description}</p>
                <ul className="flex flex-col gap-2">
                  {group.kinds.map((kind) => {
                    const copies = SPECIAL_DECK.filter((card) => card.special === kind).length
                    return (
                      <li
                        key={kind}
                        className={`flex items-center gap-3 rounded-md border bg-linear-to-r to-zinc-950/40 p-2 ${SPECIAL_THEMES[kind].panel}`}
                      >
                        <div aria-hidden className="w-9 h-12 md:w-10 md:h-14 shrink-0">
                          <SpecialCardFace kind={kind} />
                        </div>
                        <p className="min-w-0 text-sm leading-snug text-white/70">
                          <b className={`block ${SPECIAL_THEMES[kind].accent}`}>
                            {SPECIAL_NAMES[kind]}
                            {copies > 1 && ` (${copies})`}
                          </b>
                          <EffectText kind={kind} />
                        </p>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  )
})
