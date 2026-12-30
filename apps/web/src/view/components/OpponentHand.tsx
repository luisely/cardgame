import { opponentHandAnchor } from '../motion/anchors'
import { CardBack } from './CardBack'

/** Degrees between neighbouring cards of the fan. */
const FAN_STEP = 4

type OpponentHandProps = {
  count: number
  /** How many of them are special, which their backs give away. */
  specialCount?: number
  isTheirTurn: boolean
}

/** The opponent's cards, face down: the client only ever knows how many there are. */
export function OpponentHand({ count, specialCount = 0, isTheirTurn }: OpponentHandProps) {
  const edge = (count - 1) / 2

  return (
    <div
      data-turn={isTheirTurn}
      // Hidden on short phones, where the board needs the height; the header has the count.
      className="hand hand-up flex items-start justify-center h-11 md:h-20 w-full [@media(max-height:600px)]:hidden"
    >
      <span className="sr-only">
        {`Cartas na mão do oponente: ${count}${specialCount ? `, ${specialCount} especiais` : ''}`}
      </span>
      <span ref={opponentHandAnchor} className="flex pt-1.5">
        {Array.from({ length: count }, (_, index) => {
          const fromCenter = index - edge
          return (
            <span
              key={index}
              className="not-first:-ml-2 md:not-first:-ml-3"
              // Fanned open towards the opponent, who sits above. The middle hangs lower, rather
              // than the ends rising, to stay clear of the score.
              style={{ rotate: `${fromCenter * -FAN_STEP}deg`, translate: `0 ${edge * edge - fromCenter * fromCenter}px` }}
            >
              <CardBack deck={index < count - specialCount ? 'normal' : 'special'} className="h-10 w-7 md:h-17 md:w-12" />
            </span>
          )
        })}
      </span>
    </div>
  )
}
