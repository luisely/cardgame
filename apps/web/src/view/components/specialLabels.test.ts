import { describe, it, expect } from 'vitest'
import { SPECIAL_DECK } from '@shared/specialCards'
import { SPECIAL_EFFECTS, SPECIAL_GROUPS, SPECIAL_KEYWORDS } from './specialLabels'

const kinds = [...new Set(SPECIAL_DECK.map((card) => card.special))]

describe('special card texts', () => {
  // EffectText splits the sentence on the keyword, so any other count would garble it.
  it.each(kinds)('%s has its keyword in the effect exactly once', (kind) => {
    expect(SPECIAL_EFFECTS[kind].split(SPECIAL_KEYWORDS[kind])).toHaveLength(2)
  })

  it('explains every card in the rules', () => {
    expect(SPECIAL_GROUPS.flatMap((group) => group.kinds).sort()).toEqual([...kinds].sort())
  })
})
