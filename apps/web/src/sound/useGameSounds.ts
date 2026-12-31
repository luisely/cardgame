import { useEffect, useRef } from 'react'
import type { PlayerView } from '@shared/protocol'
import { cuesBetween } from './cues'
import { play } from './player'

/** Gives sound to a match, from the changes in what is seen of it. */
export function useGameSounds(view: PlayerView, isHotseat = false) {
  const previous = useRef<PlayerView | null>(null)

  useEffect(() => {
    play(cuesBetween(previous.current, view, isHotseat))
    previous.current = view
  }, [view, isHotseat])
}
