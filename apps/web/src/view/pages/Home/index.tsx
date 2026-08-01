import { useState } from 'react'
import { createRoomId, extractRoomId, goToRoom } from '../../../mp/room'

export function Home() {
  const [code, setCode] = useState('')

  const createRoom = () => goToRoom(createRoomId())

  const joinRoom = (event: React.FormEvent) => {
    event.preventDefault()
    const id = extractRoomId(code)
    if (id) goToRoom(id)
  }

  const playLocal = () => {
    const url = new URL(window.location.href)
    url.search = '?local=1'
    window.location.assign(url.toString())
  }

  return (
    <div className="min-h-screen bg-zinc-800 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md flex flex-col gap-6">
        <h1 className="text-3xl text-orange-500 font-semibold text-center">Card Game</h1>

        <button
          type="button"
          onClick={createRoom}
          className="w-full py-3 rounded-md bg-emerald-700 hover:bg-emerald-600 transition-colors text-lg font-medium"
        >
          Criar sala online
        </button>

        <form onSubmit={joinRoom} className="flex flex-col gap-2">
          <label className="text-sm text-zinc-300">Entrar com link ou código</label>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="cole o link ou o código da sala"
              className="flex-1 px-3 py-2 rounded-md bg-zinc-900 border border-zinc-600 focus:border-emerald-600 outline-hidden"
            />
            <button
              type="submit"
              disabled={!code.trim()}
              className="px-4 py-2 rounded-md bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Entrar
            </button>
          </div>
        </form>

        <button
          type="button"
          onClick={playLocal}
          className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors underline underline-offset-4"
        >
          Jogar local (mesmo dispositivo)
        </button>
      </div>
    </div>
  )
}
