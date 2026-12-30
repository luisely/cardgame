import type { Player } from '@shared/player'
import type { Stone } from '@shared/stone'
import { findMatchPoints } from '@shared/winCondition'
import { settleDelay } from '../motion/settleDelay'

type ScoreboardProps = {
  stones: Stone[]
  /** Seat drawn on the upper and on the lower side of the board. */
  up: Player
  down: Player
  /** How to call each of them in "falta 1 para…". */
  names: Record<Player, string>
}

function matchPointText(up: string | null, down: string | null) {
  if (up && down) return 'Falta 1 para os dois'
  if (up || down) return `Falta 1 para ${up ?? down}`
  return null
}

/**
 * Who holds each stone at a glance. On short screens it also warns that a single stone can
 * end the match, standing in for the notice next to the hand (see MatchPointNotice).
 */
export function Scoreboard({ stones, up, down, names }: ScoreboardProps) {
  const upIsClose = findMatchPoints(stones, up).length > 0
  const downIsClose = findMatchPoints(stones, down).length > 0
  const warning = matchPointText(upIsClose ? names[up] : null, downIsClose ? names[down] : null)
  const countOf = (player: Player) => stones.filter((stone) => stone.winner === player).length

  return (
    <div className="flex items-center justify-center gap-2 h-3 md:h-4 leading-none whitespace-nowrap">
      <span className="sr-only">
        {`Pedras: ${countOf(down)} para ${names[down]}, ${countOf(up)} para ${names[up]}.`}
      </span>
      <span aria-hidden className="flex gap-1">
        {stones.map((stone) => (
          <span
            key={stone.id}
            data-owner={stone.winner === up ? 'up' : stone.winner === down ? 'down' : 'none'}
            className="size-1.5 md:size-2 rounded-full bg-zinc-600 transition-colors duration-500 data-[owner=up]:bg-amber-400 data-[owner=down]:bg-emerald-400"
            style={{ transitionDelay: `${stone.winner ? settleDelay(stone.totalCardsStone) : 0}s` }}
          />
        ))}
      </span>
      <span
        role="status"
        data-for={upIsClose && downIsClose ? 'both' : upIsClose ? 'up' : 'down'}
        className="hidden [@media(max-height:720px)]:not-empty:inline text-[10px] md:text-xs font-medium tracking-tight text-zinc-100 data-[for=up]:text-amber-400 data-[for=down]:text-emerald-400"
      >
        {warning}
      </span>
    </div>
  )
}
