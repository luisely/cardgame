import { Board } from './view/pages/Board'
import { Room } from './view/pages/Room'
import { Home } from './view/pages/Home'

export function App() {
  const params = new URLSearchParams(window.location.search)
  const room = params.get('room')

  if (room) {
    return <Room roomId={room} />
  }
  if (params.get('local') !== null) {
    return <Board />
  }
  return <Home />
}
