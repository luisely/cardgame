import { FaVolumeHigh, FaVolumeXmark } from 'react-icons/fa6'
import { setMuted, useMuted } from '../../sound/muted'

/** Turns the sounds on and off. The choice is kept for the next matches. */
export function MuteButton() {
  const muted = useMuted()
  const Icon = muted ? FaVolumeXmark : FaVolumeHigh

  return (
    <button
      type="button"
      onClick={() => setMuted(!muted)}
      aria-label="Som"
      aria-pressed={!muted}
      title={muted ? 'Ligar o som' : 'Desligar o som'}
      className="text-zinc-300 aria-[pressed=false]:text-zinc-500 hover:text-emerald-500 transition-colors"
    >
      <Icon aria-hidden className="h-5 w-5 2xl:h-7 2xl:w-7" />
    </button>
  )
}
