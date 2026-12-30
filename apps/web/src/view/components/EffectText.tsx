import type { SpecialKind } from '@shared/specialCards'
import { SPECIAL_EFFECTS, SPECIAL_KEYWORDS, SPECIAL_THEMES } from './specialLabels'

/** What a special card does, with the words that matter in the colour of the card. */
export function EffectText({ kind }: { kind: SpecialKind }) {
  const keyword = SPECIAL_KEYWORDS[kind]
  const [before, after] = SPECIAL_EFFECTS[kind].split(keyword)
  return (
    <>
      {before}
      <b className={`font-semibold ${SPECIAL_THEMES[kind].accent}`}>{keyword}</b>
      {after}
    </>
  )
}
