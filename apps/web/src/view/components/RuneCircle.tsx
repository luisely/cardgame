import { RUNES } from './runes'

/**
 * The carvings of the stones, twice around, in a 200x200 box. Turns slowly behind whatever it is
 * centred on.
 */
export function RuneCircle({ className = '' }: { className?: string }) {
  const carvings = [...RUNES, ...RUNES]
  return (
    <svg viewBox="0 0 200 200" aria-hidden focusable="false" className={`rune-circle ${className}`} fill="none" stroke="currentColor">
      <circle cx="100" cy="100" r="98" strokeWidth="0.8" />
      <circle cx="100" cy="100" r="80" strokeWidth="0.8" />
      <circle cx="100" cy="100" r="76" strokeWidth="1.5" strokeDasharray="0.5 5" strokeLinecap="round" />
      <g strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {carvings.map((carving, index) => (
          <path
            key={index}
            transform={`rotate(${(index * 360) / carvings.length} 100 100) translate(100 11) scale(0.7) translate(-6 -8)`}
            d={carving}
          />
        ))}
      </g>
    </svg>
  )
}
