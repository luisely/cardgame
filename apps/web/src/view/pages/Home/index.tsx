import { LONG_STONE_COUNT, STONE_COUNT, type StoneCount } from '@shared/createStones'
import { ADJACENT_STONES_TO_WIN, stonesToWin } from '@shared/winCondition'
import type { GameMode } from '@shared/mode'
import { useState } from 'react'
import { FaCircleQuestion } from 'react-icons/fa6'
import { createRoomId, extractRoomId, goToLocal, goToRoom } from '../../../mp/room'
import { DIAMOND_PATH, GameLogo } from '../../components/GameLogo'
import { LENGTH_LABELS, MODE_LABELS } from '../../components/modeLabels'
import { RulesModal } from '../../components/RulesModal'

/** Room codes are hex ids, but hand-typed room names are accepted too. */
const ROOM_CODE = /^[a-zA-Z0-9_-]{4,}$/

const MODES: GameMode[] = ['classic', 'special']
const LENGTHS: StoneCount[] = [STONE_COUNT, LONG_STONE_COUNT]

type ChoiceProps<T extends string | number> = {
  legend: string
  name: string
  options: T[]
  labels: Record<T, string>
  value: T
  onChange: (value: T) => void
}

/** Two options side by side, one of them always chosen. */
function Choice<T extends string | number>({ legend, name, options, labels, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-zinc-300">{legend}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-950/60 p-1">
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center justify-center rounded-md px-2 py-2 text-center text-xs md:text-sm leading-tight text-zinc-400 transition-colors hover:text-white has-checked:bg-zinc-700 has-checked:text-emerald-300 has-focus-visible:outline-2 has-focus-visible:outline-emerald-400"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {labels[option]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Home() {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [isRulesOpen, setIsRulesOpen] = useState(false)

  const [mode, setMode] = useState<GameMode>('classic')
  const [stoneCount, setStoneCount] = useState<StoneCount>(STONE_COUNT)

  const createRoom = () => goToRoom(createRoomId(), { mode, stoneCount })

  const joinRoom = (event: React.FormEvent) => {
    event.preventDefault()
    const id = extractRoomId(code)
    if (!ROOM_CODE.test(id)) {
      setError('Não reconheci esse código. Cole o link completo do convite ou só o código da sala.')
      return
    }
    setError('')
    goToRoom(id)
  }

  const playLocal = () => goToLocal({ mode, stoneCount })

  return (
    <div className="min-h-dvh bg-zinc-800 text-white flex items-center justify-center p-4 md:p-6">
      <main className="w-full max-w-md flex flex-col items-center gap-7 animate-contentShow">
        <GameLogo className="[--logo-card:min(4.75rem,21vw)] md:[--logo-card:5.75rem]" />

        <header className="text-center">
          <h1 className="logo-title text-5xl md:text-6xl font-bold tracking-wide">Card Game</h1>
          <div aria-hidden className="my-3 flex items-center gap-2">
            <span className="h-0.5 flex-1 bg-linear-to-r from-transparent to-emerald-500" />
            <svg viewBox="0 0 24 24" className="size-4 fill-emerald-500 stroke-emerald-200 stroke-2">
              <path d={DIAMOND_PATH} />
            </svg>
            <span className="h-0.5 flex-1 bg-linear-to-l from-transparent to-emerald-500" />
          </div>
          <p className="text-sm md:text-base text-zinc-400">
            Conquiste <b className="text-emerald-400">{stonesToWin(stoneCount)} pedras</b> ou{' '}
            <b className="text-emerald-400">{ADJACENT_STONES_TO_WIN} vizinhas</b> para ganhar.
          </p>
        </header>

        <section className="w-full flex flex-col gap-5 rounded-xl border border-zinc-700 bg-linear-to-b from-zinc-900 to-zinc-800/40 p-5 md:p-6 shadow-2xl">
          <Choice legend="Modo, online ou local" name="mode" options={MODES} labels={MODE_LABELS} value={mode} onChange={setMode} />
          <Choice
            legend="Duração"
            name="stones"
            options={LENGTHS}
            labels={LENGTH_LABELS}
            value={stoneCount}
            onChange={setStoneCount}
          />

          <button
            type="button"
            onClick={createRoom}
            className="w-full py-3 rounded-md bg-emerald-700 text-lg font-medium tracking-wide transition-all duration-300 hover:bg-emerald-600 hover:tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Criar sala online
          </button>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span className="h-px flex-1 bg-zinc-700" />
            ou entre em uma sala
            <span className="h-px flex-1 bg-zinc-700" />
          </div>

          <form onSubmit={joinRoom} className="flex flex-col gap-2" noValidate>
            <label htmlFor="room-code" className="text-sm text-zinc-300">
              Link do convite ou código
            </label>
            <div className="flex gap-2">
              <input
                id="room-code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value)
                  if (error) setError('')
                }}
                placeholder="cole aqui"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby={error ? 'room-code-error' : undefined}
                className="flex-1 min-w-0 px-3 py-2 rounded-md bg-zinc-950/60 border border-zinc-600 text-sm tracking-wider transition-colors outline-hidden placeholder:text-zinc-600 focus:border-emerald-600 aria-invalid:border-red-600"
              />
              <button
                type="submit"
                disabled={!code.trim()}
                className="px-4 py-2 rounded-md bg-zinc-700 transition-colors hover:bg-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                Entrar
              </button>
            </div>
            {error && (
              <p id="room-code-error" role="alert" className="text-xs text-red-400">
                {error}
              </p>
            )}
          </form>
        </section>

        <footer className="flex items-center gap-4 text-sm text-zinc-400">
          <button
            type="button"
            onClick={playLocal}
            className="transition-colors hover:text-zinc-200 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Jogar local
          </button>
          <span aria-hidden className="text-zinc-600">
            ·
          </span>
          <button
            type="button"
            onClick={() => setIsRulesOpen(true)}
            className="flex items-center gap-1.5 transition-colors hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <FaCircleQuestion className="h-4 w-4" />
            Como jogar
          </button>
        </footer>
      </main>

      <RulesModal open={isRulesOpen} onClose={() => setIsRulesOpen(false)} stoneCount={stoneCount} />
    </div>
  )
}
