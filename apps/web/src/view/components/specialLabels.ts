import type { SpecialKind } from '@shared/specialCards'

export const SPECIAL_NAMES: Record<SpecialKind, string> = {
  sapphire: 'Safira',
  pearl: 'Pearl',
  topaz: 'Topaz',
  nullify: 'Anulação Mística',
  symmetry: 'Simetria Mística',
  hermes: 'Hermes',
  odin: 'Odin',
  ares: 'Ares',
  loki: 'Loki',
  nyx: 'Nyx',
}

/** One sentence each: on a phone they get two short lines above the hand. */
export const SPECIAL_EFFECTS: Record<SpecialKind, string> = {
  sapphire: 'Vale qualquer cor e força. Uma sua na mesa por vez.',
  pearl: 'Força 7, na cor que for melhor.',
  topaz: 'Força 1, 2 ou 3, na cor que for melhor.',
  nullify: 'Na pedra, passa a valer só a soma das cartas.',
  symmetry: 'A pedra passa a pedir 4 cartas de cada lado.',
  hermes: 'Compre 3 cartas e devolva 2 da sua mão.',
  odin: 'Mova uma carta sua para outra pedra, ou a descarte.',
  ares: 'Descarte uma carta do oponente.',
  loki: 'Traga uma carta normal do oponente para o seu lado.',
  nyx: 'Vire as cartas do oponente por uma vez. Ele não reivindica.',
}

/** The part of each effect worth reading first. Always a piece of the sentence above. */
export const SPECIAL_KEYWORDS: Record<SpecialKind, string> = {
  sapphire: 'qualquer cor e força',
  pearl: 'Força 7',
  topaz: 'Força 1, 2 ou 3',
  nullify: 'só a soma',
  symmetry: '4 cartas de cada lado',
  hermes: 'Compre 3',
  odin: 'Mova uma carta sua',
  ares: 'Descarte uma carta',
  loki: 'Traga uma carta normal',
  nyx: 'Vire as cartas',
}

type Theme = { category: string; accent: string; panel: string }

const DIAMOND = 'Diamante'
const SPELL: Theme = {
  category: 'Feitiço',
  accent: 'text-fuchsia-300',
  panel: 'border-fuchsia-500/50 from-fuchsia-950/90 shadow-fuchsia-500/25',
}
const GOD: Theme = {
  category: 'Deus',
  accent: 'text-yellow-300',
  panel: 'border-yellow-500/50 from-yellow-950/90 shadow-yellow-500/20',
}

/** Colours of a card outside its face. Full class names, or Tailwind would not see them. */
export const SPECIAL_THEMES: Record<SpecialKind, Theme> = {
  sapphire: {
    category: DIAMOND,
    accent: 'text-sky-300',
    panel: 'border-sky-500/50 from-sky-950/90 shadow-sky-500/25',
  },
  pearl: {
    category: DIAMOND,
    accent: 'text-stone-100',
    panel: 'border-stone-300/50 from-stone-700/90 shadow-stone-200/15',
  },
  topaz: {
    category: DIAMOND,
    accent: 'text-orange-300',
    panel: 'border-orange-500/50 from-orange-950/90 shadow-orange-500/25',
  },
  nullify: SPELL,
  symmetry: SPELL,
  hermes: GOD,
  odin: GOD,
  ares: GOD,
  loki: GOD,
  nyx: GOD,
}

export const SPECIAL_GROUPS: Array<{ title: string; description: string; kinds: SpecialKind[] }> = [
  {
    title: 'Diamantes',
    description: 'Entram na pedra como uma carta. O jogo escolhe sozinho a melhor cor e força.',
    kinds: ['sapphire', 'pearl', 'topaz'],
  },
  {
    title: 'Feitiços',
    description: 'Mudam a regra de uma pedra sem dono, para os dois lados, até o fim.',
    kinds: ['nullify', 'symmetry'],
  },
  {
    title: 'Deuses',
    description: 'Agem uma vez, só em pedras sem dono, e vão para o descarte.',
    kinds: ['hermes', 'odin', 'ares', 'loki', 'nyx'],
  },
]
