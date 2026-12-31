import { lazy, Suspense } from 'react'
import { settingsFromUrl } from './mp/room'
import { Home } from './view/pages/Home'

// Loaded on demand so the home screen does not ship the animations or the socket client.
const Board = lazy(() => import('./view/pages/Board').then((m) => ({ default: m.Board })))
const Room = lazy(() => import('./view/pages/Room').then((m) => ({ default: m.Room })))

function Loading() {
  return <main className="h-full flex items-center justify-center text-lg text-white">Carregando…</main>
}

export function App() {
  const params = new URLSearchParams(window.location.search)
  const room = params.get('room')

  if (room) {
    return (
      <Suspense fallback={<Loading />}>
        <Room roomId={room} />
      </Suspense>
    )
  }
  if (params.get('local') !== null) {
    return (
      <Suspense fallback={<Loading />}>
        <Board {...settingsFromUrl()} />
      </Suspense>
    )
  }
  return <Home />
}
