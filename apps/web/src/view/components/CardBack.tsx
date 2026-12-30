import { twMerge } from 'tailwind-merge'
import { DIAMOND_PATH } from './GameLogo'

/** A face-down card. Decorative: whoever draws it states the count in words. */
export function CardBack({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={twMerge(
        'flex items-center justify-center rounded border border-zinc-500 bg-linear-to-br from-zinc-600 to-zinc-800 shadow-md shadow-black/40',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" focusable="false" className="w-3/5 fill-emerald-500/25 stroke-emerald-500/60">
        <path d={DIAMOND_PATH} />
      </svg>
    </span>
  )
}
