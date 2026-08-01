import * as Dialog from '@radix-ui/react-dialog'
import { Cross2Icon } from '@radix-ui/react-icons'
import { twMerge } from 'tailwind-merge'

type ModalProps = {
  open: boolean
  children: React.ReactNode
  title: string
  onClose?: () => void
  /** Extra classes for the dialog panel, e.g. a wider `max-w-*` for roomy content. */
  className?: string
}

export function Modal({ open, title, onClose, className, children }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="w-screen h-screen bg-black/80 fixed inset-0 z-50 data-[state=open]:animate-overlayShow" />
        <Dialog.Content
          className={twMerge(
            'text-white p-6 md:p-8 border border-emerald-700 bg-zinc-900 rounded-xl w-full max-w-2xl fixed-center z-50 text-xl tracking-wide flex flex-col max-h-[90dvh] data-[state=open]:animate-contentShow',
            className,
          )}
        >
          <button
            className="absolute right-6 top-6 text-zinc-400 hover:text-zinc-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            onClick={onClose}
          >
            <Cross2Icon className="w-6 h-6" aria-label="Fechar" />
          </button>
          <Dialog.Title className="shrink-0 text-3xl md:text-4xl leading-tight font-semibold text-orange-500 text-center after:content-[''] after:w-full after:h-1 after:block after:my-2 after:bg-linear-to-r after:from-zinc-900 after:via-green-500 after:to-zinc-900 after:m-auto">
            {title}
          </Dialog.Title>
          {/* Only the body scrolls, so the title and the close button stay reachable. The
              bar itself is hidden; scrolling by wheel, touch and keyboard still works. */}
          <div className="overflow-y-auto no-scrollbar">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
