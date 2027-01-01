import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { STONE_COUNT } from '@shared/createStones'
import type { GameMode } from '@shared/mode'
import type { Player } from '@shared/player'
import type { Stone } from '@shared/stone'
import { findMatchPoints } from '@shared/winCondition'
import type { BoardSide } from './PlayedCard'
import { StoneColumn } from './StoneColumn'
import type { Turn } from './useTurn'

type StoneBoardProps = {
  stones: Stone[]
  mode: GameMode
  up: Player
  down: Player
  /** How to call the owner of a stone. */
  ownerNames: Record<Player, string>
  turn: Turn
  /** Whose cards Nyx has turned face down, if anyone's. */
  veiled?: Player | null
}

/** The row of stones, shared by both boards. */
export function StoneBoard({ stones, mode, up, down, ownerNames, turn, veiled = null }: StoneBoardProps) {
  const matchPoints = { up: findMatchPoints(stones, up), down: findMatchPoints(stones, down) }
  const mySide: BoardSide = turn.seat === up ? 'up' : 'down'

  return (
    <div className={`relative grid gap-x-1 ${stones.length > STONE_COUNT ? 'nine' : ''}`} style={{ gridTemplateColumns: `repeat(${stones.length}, minmax(0, 1fr))` }}>
      {stones.map((stone, index) => {
        const target = turn.targetOf(index)
        return (
          <StoneColumn
            key={stone.id}
            stone={stone}
            mode={mode}
            up={up}
            down={down}
            ownerLabel={stone.winner ? ownerNames[stone.winner] : ''}
            target={target === 'side' ? mySide : target}
            isDecisiveFor={{ up: matchPoints.up.includes(index), down: matchPoints.down.includes(index) }}
            onPlay={() => turn.playOn(index)}
            claimableBy={turn.claimable.includes(index) ? mySide : null}
            threatenedBy={turn.threatened.includes(index) ? (mySide === 'up' ? 'down' : 'up') : null}
            onClaim={() => turn.claim(index)}
            pickable={turn.pickable}
            pickedId={turn.aimedId}
            onPick={turn.pick}
          />
        )
      })}
      <AnimatePresence>
        {veiled && (
          // Seen by both: for the one who played Nyx the cards stay face up, only in the dark.
          <m.div
            key="night"
            aria-hidden
            data-side={veiled === up ? 'up' : 'down'}
            className="night"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
