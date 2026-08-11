import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { createStones } from '@shared/createStones'
import type { Card } from '@shared/card'
import type { PlayerView } from '@shared/protocol'
import { GameBoard } from './GameBoard'

vi.mock('react-confetti', () => ({ default: () => <div data-testid="confetti-particles" /> }))

afterEach(cleanup)

const hand: Card[] = [
  { id: 'red-7', cardValue: 7, color: 'red' },
  { id: 'blue-3', cardValue: 3, color: 'blue' },
]

function makeView(overrides: Partial<PlayerView> = {}): PlayerView {
  return {
    phase: 'playing',
    mySeat: 'bottom',
    turn: 'bottom',
    myHand: hand,
    opponentHandCount: 6,
    deckCount: 30,
    stones: createStones(),
    winner: '',
    opponentConnected: true,
    ...overrides,
  }
}

function renderBoard(view: PlayerView = makeView()) {
  const onPlace = vi.fn()
  const result = render(
    <DndProvider backend={HTML5Backend}>
      <GameBoard view={view} onPlace={onPlace} onRematch={vi.fn()} />
    </DndProvider>,
  )
  return { ...result, onPlace }
}

const handCard = (value: number) => screen.getByRole('button', { name: `Carta ${value}` })
const stoneTargets = () => screen.queryAllByRole('button', { name: /Jogar carta/ })

/**
 * Touch devices never fire HTML5 drag events, so tapping is the only way to play on a
 * phone. These tests cover the whole gesture: arm a card, then commit it to a stone.
 */
describe('GameBoard tap to play', () => {
  it('offers no stone target until a card is armed', () => {
    renderBoard()
    expect(stoneTargets()).toHaveLength(0)
  })

  it('arms a card and plays it on the tapped stone', () => {
    const { onPlace } = renderBoard()

    fireEvent.click(handCard(7))

    // One target per stone, all of them mine to play on while the stone has room.
    expect(stoneTargets()).toHaveLength(createStones().length)
    expect(handCard(7).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Jogar carta 7 na pedra 3' }))

    // Third stone, so index 2 — and the id of the armed card, not the one next to it.
    expect(onPlace).toHaveBeenCalledWith(2, 'red-7')
  })

  it('disarms the card when it is tapped again', () => {
    renderBoard()

    fireEvent.click(handCard(3))
    expect(stoneTargets()).not.toHaveLength(0)

    fireEvent.click(handCard(3))
    expect(stoneTargets()).toHaveLength(0)
    expect(handCard(3).getAttribute('aria-pressed')).toBe('false')
  })

  it('arms the newly tapped card instead of a second one', () => {
    const { onPlace } = renderBoard()

    fireEvent.click(handCard(7))
    fireEvent.click(handCard(3))

    expect(handCard(7).getAttribute('aria-pressed')).toBe('false')
    expect(handCard(3).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Jogar carta 3 na pedra 1' }))
    expect(onPlace).toHaveBeenCalledWith(0, 'blue-3')
  })

  it('cannot be armed out of turn', () => {
    renderBoard(makeView({ turn: 'top' }))

    fireEvent.click(handCard(7))

    expect(stoneTargets()).toHaveLength(0)
  })

  it('drops the armed card when the turn passes, so it cannot be played later', () => {
    const { rerender } = renderBoard()
    fireEvent.click(handCard(7))
    expect(stoneTargets()).not.toHaveLength(0)

    rerender(
      <DndProvider backend={HTML5Backend}>
        <GameBoard view={makeView({ turn: 'top' })} onPlace={vi.fn()} onRematch={vi.fn()} />
      </DndProvider>,
    )

    expect(stoneTargets()).toHaveLength(0)
  })

  it('offers no target on a stone whose side is already full', () => {
    const stones = createStones()
    stones[0].bottom.cards = [
      { id: 'green-1', cardValue: 1, color: 'green' },
      { id: 'green-2', cardValue: 2, color: 'green' },
      { id: 'green-3', cardValue: 3, color: 'green' },
    ]

    renderBoard(makeView({ stones }))
    fireEvent.click(handCard(7))

    expect(screen.queryByRole('button', { name: 'Jogar carta 7 na pedra 1' })).toBeNull()
    expect(stoneTargets()).toHaveLength(stones.length - 1)
  })

  it('offers no target once the match is over', () => {
    renderBoard(makeView({ phase: 'finished', winner: 'top' }))

    fireEvent.click(handCard(7))

    expect(stoneTargets()).toHaveLength(0)
  })
})
