import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest'
import { act } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { createStones } from '@shared/createStones'
import type { PlayerView } from '@shared/protocol'
import type { Player } from '@shared/player'
import { ConfettiComp } from '../../components/ConfettiComp'
import { GameBoard } from './GameBoard'

vi.mock('react-confetti', () => ({ default: () => <div data-testid="confetti-particles" /> }))

// The particles are lazy-loaded; resolve the chunk once so the tests can assert synchronously.
beforeAll(async () => {
  render(<ConfettiComp message="warm-up" />)
  await screen.findByTestId('confetti-particles')
  cleanup()
})

afterEach(cleanup)

const REMATCH_DELAY_MS = 5000

function makeView(overrides: Partial<PlayerView> = {}): PlayerView {
  return {
    phase: 'playing',
    mySeat: 'bottom',
    turn: 'bottom',
    myHand: [],
    opponentHandCount: 6,
    deckCount: 30,
    stones: createStones(),
    winner: '',
    opponentConnected: true,
    ...overrides,
  }
}

/** A finished match from the perspective of `seat`, won by `winner`. */
function finished(seat: Player, winner: Player, overrides: Partial<PlayerView> = {}) {
  return makeView({ phase: 'finished', mySeat: seat, winner, ...overrides })
}

function renderBoard(view: PlayerView, onRematch = vi.fn(), isOnline = true) {
  const result = render(
    <DndProvider backend={HTML5Backend}>
      <GameBoard view={view} isOnline={isOnline} onPlace={vi.fn()} onRematch={onRematch} />
    </DndProvider>,
  )
  return { ...result, onRematch }
}

const rematchButton = () => screen.queryByRole('button', { name: /nova partida/i })

describe('GameBoard rematch button', () => {
  it('is absent while the match is running', () => {
    vi.useFakeTimers()
    try {
      renderBoard(makeView())
      act(() => vi.advanceTimersByTime(60_000))
      expect(rematchButton()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('is withheld right after the match ends, then released', () => {
    vi.useFakeTimers()
    try {
      renderBoard(finished('bottom', 'bottom'))
      expect(rematchButton()).toBeNull()

      // One tick short of the delay it must still be hidden.
      act(() => vi.advanceTimersByTime(REMATCH_DELAY_MS - 1))
      expect(rematchButton()).toBeNull()

      act(() => vi.advanceTimersByTime(1))
      expect(rematchButton()).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('is released for the loser too', () => {
    vi.useFakeTimers()
    try {
      renderBoard(finished('bottom', 'top'))
      act(() => vi.advanceTimersByTime(REMATCH_DELAY_MS))
      expect(rematchButton()).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('calls onRematch when clicked', () => {
    vi.useFakeTimers()
    try {
      const { onRematch } = renderBoard(finished('bottom', 'bottom'))
      act(() => vi.advanceTimersByTime(REMATCH_DELAY_MS))
      act(() => {
        rematchButton()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      })
      expect(onRematch).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('is disabled while the opponent is away, so a match cannot start against nobody', () => {
    vi.useFakeTimers()
    try {
      renderBoard(finished('bottom', 'bottom', { opponentConnected: false }))
      act(() => vi.advanceTimersByTime(REMATCH_DELAY_MS))
      const button = rematchButton() as HTMLButtonElement
      expect(button).not.toBeNull()
      expect(button.disabled).toBe(true)
      expect(button.title).toMatch(/reconectar/i)
    } finally {
      vi.useRealTimers()
    }
  })

  it('hides again once a new match starts', () => {
    vi.useFakeTimers()
    try {
      const { rerender } = renderBoard(finished('bottom', 'bottom'))
      act(() => vi.advanceTimersByTime(REMATCH_DELAY_MS))
      expect(rematchButton()).not.toBeNull()

      rerender(
        <DndProvider backend={HTML5Backend}>
          <GameBoard view={makeView()} isOnline onPlace={vi.fn()} onRematch={vi.fn()} />
        </DndProvider>,
      )
      expect(rematchButton()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('GameBoard connection', () => {
  const hand = [{ id: '1red', cardValue: 1, color: 'red' as const }]
  const handCard = () => screen.getByTestId('card') as HTMLButtonElement

  it('lets me play on my turn while online', () => {
    renderBoard(makeView({ myHand: hand }))
    expect(handCard().disabled).toBe(false)
  })

  it('locks my hand while disconnected, even on my turn', () => {
    renderBoard(makeView({ myHand: hand }), vi.fn(), false)
    expect(handCard().disabled).toBe(true)
  })
})

describe('GameBoard end of match', () => {
  it('celebrates only for the winner', () => {
    renderBoard(finished('bottom', 'bottom'))
    // Announced twice on purpose: in the header status and in the overlay banner.
    expect(screen.getAllByText(/VOCÊ VENCEU/)).toHaveLength(2)
    expect(screen.queryByText(/VOCÊ PERDEU/)).toBeNull()
    expect(screen.queryByTestId('confetti-particles')).not.toBeNull()
  })

  it('announces the loss without particles', () => {
    renderBoard(finished('bottom', 'top'))
    expect(screen.getAllByText(/VOCÊ PERDEU/)).toHaveLength(2)
    expect(screen.queryByText(/VOCÊ VENCEU/)).toBeNull()
    expect(screen.queryByTestId('confetti-particles')).toBeNull()
  })

  it('shows neither banner nor particles mid-match', () => {
    renderBoard(makeView())
    expect(screen.queryByText(/VOCÊ VENCEU|VOCÊ PERDEU/)).toBeNull()
    expect(screen.queryByTestId('confetti-particles')).toBeNull()
  })
})
