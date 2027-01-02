import { useState } from 'react'
import type { StoneCount } from '@shared/createStones'
import type { GameMode } from '@shared/mode'
import { LENGTH_LABELS, MODE_LABELS, timeLabel } from '../../components/modeLabels'
import { roomUrl } from '../../../mp/room'

type WaitingScreenProps = { roomId: string; mode: GameMode; stoneCount: StoneCount; isTimed: boolean }

export function WaitingScreen({ roomId, mode, stoneCount, isTimed }: WaitingScreenProps) {
  const [copied, setCopied] = useState(false)
  const link = roomUrl(roomId)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="min-h-dvh bg-zinc-800 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-lg flex flex-col gap-4 text-center">
        <h1 className="text-2xl text-orange-500 font-semibold">Aguardando oponente…</h1>
        <p className="text-sm text-zinc-400">
          Modo: <b className="text-emerald-400">{MODE_LABELS[mode]}</b>
          <br />
          Partida: <b className="text-emerald-400">{LENGTH_LABELS[stoneCount]}</b>
          <br />
          Tempo: <b className="text-emerald-400">{timeLabel(mode, isTimed)}</b>
        </p>
        <p className="text-zinc-300">Compartilhe este link para o seu adversário entrar:</p>
        <div className="flex gap-2">
          <input
            readOnly
            aria-label="Link de convite da sala"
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
        <p className="text-xs text-zinc-400">O jogo começa automaticamente quando os dois estiverem na sala.</p>
      </div>
    </main>
  )
}
