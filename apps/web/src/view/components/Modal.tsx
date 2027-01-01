import * as Dialog from '@radix-ui/react-dialog'
import { Cross2Icon } from '@radix-ui/react-icons'
import type { SpecialKind } from '@shared/specialCards'
import { twMerge } from 'tailwind-merge'
import { ModalBanner } from './ModalBanner'

type ModalProps = {
  open: boolean
  children: React.ReactNode
  title: string
  onClose?: () => void
  /** Extra classes for the dialog panel, e.g. a wider `max-w-*` for roomy content. */
  className?: string
  /** A line under the title. */
  subtitle: string
  /** Drawn on either side of the title. */
  symbols: [SpecialKind, SpecialKind]
}

export function Modal({ open, title, onClose, className, subtitle, symbols, children }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay bg-black/80 fixed inset-0 z-50" />
        <Dialog.Content
          className={twMerge(
            'modal-panel text-white p-6 md:p-8 border border-emerald-700 bg-zinc-900 rounded-xl w-full max-w-2xl fixed-center z-50 text-xl tracking-wide flex flex-col max-h-[90dvh]',
            className,
          )}
        >
          <button
            className="absolute z-10 right-3 top-3.5 rounded-full bg-zinc-950/70 p-1.5 text-zinc-200 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            onClick={onClose}
          >
            <Cross2Icon className="w-6 h-6" aria-label="Fechar" />
          </button>
          <header className="relative isolate -mx-6 -mt-6 md:-mx-8 md:-mt-8 flex shrink-0 flex-col items-center overflow-hidden rounded-t-xl border-b border-emerald-500/40 px-14 pt-2 pb-3 md:pt-2.5 md:pb-3.5 text-center">
            <ModalBanner symbols={symbols} />
            <Dialog.Title className="logo-title logo-title-emerald text-2xl md:text-3xl leading-tight font-bold tracking-wide">{title}</Dialog.Title>
            <p className="text-[11px] md:text-xs leading-tight text-zinc-300">{subtitle}</p>
          </header>
          {/* Only the body scrolls, so the title and the close button stay reachable. The
              bar itself is hidden; scrolling by wheel, touch and keyboard still works. */}
          <div className="overflow-y-auto no-scrollbar">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
