import { FaChevronDown, FaChevronUp } from 'react-icons/fa6'

/** Which visual side of the board owns the stone, or null while it is unclaimed. */
export type ClaimSide = 'up' | 'down' | null

type StoneMarkerProps = {
  claimedBy: ClaimSide
  label: string
}

/**
 * The strip between the two sides of a stone.
 *
 * Ownership is shown by direction rather than by colour, because the online board is
 * drawn from the viewer's perspective while the local board is not — a chevron reads
 * the same in both, whereas "your colour" only means something online.
 */
export function StoneMarker({ claimedBy, label }: StoneMarkerProps) {
  return (
    <div
      data-claimed={!!claimedBy}
      className="stones flex items-center justify-center gap-1 data-[claimed=true]:text-emerald-400"
    >
      {claimedBy === 'up' && <FaChevronUp aria-hidden className="h-2.5 w-2.5 2xl:h-3 2xl:w-3 shrink-0" />}
      <span className="tracking-tight md:tracking-normal italic text-xs md:text-sm 2xl:text-base">{label}</span>
      {claimedBy === 'down' && <FaChevronDown aria-hidden className="h-2.5 w-2.5 2xl:h-3 2xl:w-3 shrink-0" />}
    </div>
  )
}
