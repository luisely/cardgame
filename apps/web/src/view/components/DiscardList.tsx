import type { ReactNode } from 'react'
import type { AnyCard, Card } from '@shared/card'
import { DECK_COLORS } from '@shared/deck'
import { isNormal, isSpecial } from '@shared/specialCards'
import { COLOR_NAMES, colorVariants } from './CardFace'
import { CardSymbol } from './CardSymbol'
import { EffectText } from './EffectText'
import { AnyCardFace } from './SpecialCardFace'
import { SPECIAL_NAMES, SPECIAL_THEMES } from './specialLabels'
import { SpecialSymbol } from './SpecialSymbol'

const CARD_BOX = 'h-20 w-14 md:h-28 md:w-20 shrink-0'

const byColor = (a: Card, b: Card) =>
  DECK_COLORS.indexOf(a.color) - DECK_COLORS.indexOf(b.color) || a.cardValue - b.cardValue

/** The six suits, as a divider. */
function Suits() {
  return (
    <div aria-hidden className="flex items-center gap-2">
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-zinc-600" />
      {DECK_COLORS.map((color) => (
        <span
          key={color}
          className={`flex size-6 md:size-7 items-center justify-center rounded-full ring-1 ring-white/25 shadow-md shadow-black/50 ${colorVariants[color]}`}
        >
          <CardSymbol color={color} className="w-3.5 md:w-4" />
        </span>
      ))}
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-zinc-600" />
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-emerald-400">{title}</h3>
      {children}
    </section>
  )
}

/** The last card to leave, on its own, with what it does or why it still matters. */
function Latest({ card }: { card: AnyCard }) {
  const theme = isSpecial(card) ? SPECIAL_THEMES[card.special] : null
  return (
    <div
      className={`relative flex items-center gap-4 overflow-hidden rounded-xl border bg-linear-to-r to-zinc-950/60 p-3 md:p-4 ${theme?.panel ?? 'border-zinc-600 from-zinc-800'}`}
    >
      {isSpecial(card) ? (
        <SpecialSymbol kind={card.special} className={`absolute -right-4 top-1/2 w-32 -translate-y-1/2 opacity-10 ${theme?.accent}`} />
      ) : (
        <CardSymbol color={card.color} className="absolute -right-4 top-1/2 w-32 -translate-y-1/2 opacity-10" />
      )}
      <div className={`${CARD_BOX} -rotate-4`}>
        <AnyCardFace card={card} />
      </div>
      <div className="relative min-w-0 tracking-normal">
        <p className="text-[11px] md:text-xs uppercase tracking-widest text-zinc-400">Última descartada</p>
        <p className={`text-lg md:text-2xl font-bold leading-tight ${theme?.accent ?? 'text-white'}`}>
          {isSpecial(card) ? SPECIAL_NAMES[card.special] : `${card.cardValue} ${COLOR_NAMES[card.color]}`}
        </p>
        <p className="mt-1 text-xs md:text-sm leading-snug text-zinc-300">
          {isSpecial(card) ? <EffectText kind={card.special} /> : 'Saiu de uma pedra e ninguém mais pode jogá-la.'}
        </p>
      </div>
    </div>
  )
}

/** What is in the discard pile. `cards` has the latest at the end. */
export function DiscardList({ cards }: { cards: AnyCard[] }) {
  const latest = cards.at(-1)
  if (!latest) return null
  const earlier = cards.slice(0, -1)
  const specials = earlier.filter(isSpecial).toReversed()
  const normals = earlier.filter(isNormal).sort(byColor)

  return (
    <div className="mt-5 flex flex-col gap-5">
      <Latest card={latest} />

      {/* First, as they are the ones to keep in mind when claiming. */}
      {normals.length > 0 && (
        <Section title="Cartas normais">
          <ul className="flex flex-wrap gap-2">
            {normals.map((card) => (
              <li key={card.id} className={`${CARD_BOX} rounded-md shadow-md shadow-black/50`}>
                <AnyCardFace card={card} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {specials.length > 0 && (
        <Section title="Especiais usadas">
          <ul className="grid gap-2 sm:grid-cols-2">
            {specials.map((card) => (
              <li
                key={card.id}
                className={`flex items-center gap-3 rounded-lg border bg-linear-to-r to-zinc-950/40 p-2 tracking-normal ${SPECIAL_THEMES[card.special].panel}`}
              >
                <div className="h-14 w-10 shrink-0">
                  <AnyCardFace card={card} />
                </div>
                <p className="min-w-0 text-xs leading-snug text-white/70">
                  <b className={`block text-sm ${SPECIAL_THEMES[card.special].accent}`}>{SPECIAL_NAMES[card.special]}</b>
                  <EffectText kind={card.special} />
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Suits />
      <p className="text-center text-xs tracking-normal text-zinc-400">
        Estas cartas não voltam ao jogo. Ao reivindicar uma pedra, elas contam como já vistas.
      </p>
    </div>
  )
}
