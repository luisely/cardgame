import { useRef, useState } from 'react'
import { roomUrl } from '../../../mp/room'

export function WaitingScreen({ roomId }: { roomId: string }) {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const link = roomUrl(roomId)

  const copy = async () => {
    // `navigator.clipboard` only exists in a secure context, so it is absent over a LAN
    // address — precisely when this button matters, since that is the link you send to a
    // phone. Falling back to selecting the text keeps a manual copy one keystroke away.
    try {
      if (!navigator.clipboard) throw new Error('sem clipboard')
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setCopyFailed(false)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
      setCopyFailed(true)
      inputRef.current?.select()
    }
  }

  return (
    <div className="min-h-[100dvh] bg-zinc-800 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-lg flex flex-col gap-4 text-center">
        <h1 className="text-2xl text-orange-500 font-semibold">Aguardando oponente…</h1>
        <p className="text-zinc-300">Compartilhe este link para o seu adversário entrar:</p>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            readOnly
            value={link}
            className="flex-1 px-3 py-2 rounded-md bg-zinc-900 border border-zinc-600 text-sm outline-hidden"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            onClick={copy}
            className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-600 transition-colors"
          >
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
        </div>
        {copyFailed && (
          <p role="status" className="text-xs text-amber-400">
            Link selecionado — copie com Ctrl+C (o navegador só libera a área de transferência em
            HTTPS ou localhost).
          </p>
        )}
        <p className="text-xs text-zinc-500">O jogo começa automaticamente quando os dois estiverem na sala.</p>
      </div>
    </div>
  )
}
