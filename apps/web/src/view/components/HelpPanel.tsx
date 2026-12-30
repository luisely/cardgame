import type { ReactNode } from 'react'
import * as m from 'motion/react-m'
import { FaLock } from 'react-icons/fa6'
import type { SpecialKind } from '@shared/specialCards'
import { twMerge } from 'tailwind-merge'
import type { BlockedReason } from './useTurn'
import { SPECIAL_LOOKS } from './SpecialCardFace'
import { SPECIAL_THEMES } from './specialLabels'
import { SpecialSymbol } from './SpecialSymbol'

type HelpPanelProps = {
  /** Card it speaks of, which lends it symbol and colours. */
  kind?: SpecialKind
  title: string
  tag?: string
  /** Anything else for the title line. */
  aside?: ReactNode
  /** What to do next. Only where there is room: the corner of the table says it too. */
  step?: string | null
  /** Why the card cannot be played now: greys it out, with a lock. The effect stays readable. */
  blocked?: BlockedReason | null
  actions?: ReactNode
  children: ReactNode
}

/** Explains a special card above the hand. Give it a `key` per card, so each one makes its entrance. */
export function HelpPanel({ kind, title, tag, aside, step, blocked = null, actions, children }: HelpPanelProps) {
  const isBlocked = blocked !== null
  const theme = kind && SPECIAL_THEMES[kind]

  return (
    <m.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      data-blocked={isBlocked}
      className={twMerge(
        'relative flex h-[calc(100%-4px)] w-full md:w-auto md:min-w-lg items-center gap-2 md:gap-3 overflow-hidden rounded-xl border px-1.5 md:px-2.5 shadow-lg',
        'bg-linear-to-r from-zinc-800/90 to-zinc-950/90 border-zinc-600 data-[blocked=true]:border-zinc-600 data-[blocked=true]:shadow-none',
        theme?.panel,
      )}
    >
      {kind && (
        <>
          {/* The symbol again, large and faint, bleeding off the edge. */}
          <SpecialSymbol
            kind={kind}
            className={`pointer-events-none absolute -right-3 top-1/2 w-24 -translate-y-1/2 opacity-10 ${theme?.accent}`}
          />
          <m.span
            aria-hidden
            initial={{ scale: 0, rotate: -140 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.08 }}
            data-blocked={isBlocked}
            className={`relative flex size-9 md:size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br ring-1 ring-current/50 shadow-md shadow-black/50 data-[blocked=true]:grayscale ${SPECIAL_LOOKS[kind]}`}
          >
            <SpecialSymbol kind={kind} className="w-5 md:w-6" />
            {isBlocked && (
              <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-zinc-950 text-amber-400">
                <FaLock className="size-2" />
              </span>
            )}
          </m.span>
        </>
      )}

      <div aria-live="polite" className="relative min-w-0 flex-1">
        <p className="flex items-center gap-1.5 md:gap-2 leading-none">
          <b className={`truncate text-[13px] md:text-base leading-tight ${isBlocked ? 'text-zinc-300' : (theme?.accent ?? 'text-white')}`}>
            {title}
          </b>
          {tag && (
            <span className="shrink-0 rounded-full border border-current/30 px-1.5 py-0.5 text-[9px] md:text-[10px] leading-none uppercase tracking-wider text-zinc-300">
              {tag}
            </span>
          )}
          {blocked && (
            <span className="shrink-0 rounded-full bg-amber-400/15 px-1.5 md:px-2 py-0.5 md:py-1 text-[10px] md:text-xs leading-none font-medium text-amber-300">
              <span className="md:hidden">{blocked.short}</span>
              <span className="hidden md:inline">{blocked.full}</span>
            </span>
          )}
          {aside}
          {step && (
            <span className="hidden md:inline shrink-0 rounded-full bg-emerald-500/20 px-2 py-1 text-xs leading-none font-medium text-emerald-300">
              {step}
            </span>
          )}
        </p>
        <div
          className="mt-0.5 text-[11px] md:text-sm leading-[1.15] tracking-tight text-zinc-200"
        >
          {children}
        </div>
      </div>

      {actions && <div className="relative flex shrink-0 items-center gap-1.5">{actions}</div>}
    </m.div>
  )
}
