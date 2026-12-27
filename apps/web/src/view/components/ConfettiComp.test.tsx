import { describe, it, expect, vi, afterEach, beforeAll } from 'vitest'
import { act } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import { ConfettiComp } from './ConfettiComp'

// The real react-confetti paints to a canvas, which jsdom does not implement. Standing in
// for it keeps the test on our own decision: whether the particles are rendered at all.
vi.mock('react-confetti', () => ({
  default: () => <div data-testid="confetti-particles" />,
}))

// The particles are lazy-loaded; resolve the chunk once so the tests can assert synchronously.
beforeAll(async () => {
  render(<ConfettiComp message="warm-up" />)
  await screen.findByTestId('confetti-particles')
  cleanup()
})

afterEach(cleanup)

const particles = () => screen.queryByTestId('confetti-particles')

describe('ConfettiComp', () => {
  it('renders nothing without a result', () => {
    const { container } = render(<ConfettiComp message="" />)
    expect(container.innerHTML).toBe('')
  })

  it('throws particles for the winner and marks the banner', () => {
    render(<ConfettiComp message="VOCÊ VENCEU" celebrate />)
    expect(screen.getByText(/VOCÊ VENCEU/)).toBeTruthy()
    expect(particles()).not.toBeNull()
    expect(screen.getByText(/🎉/)).toBeTruthy()
  })

  it('announces the loss without celebrating it', () => {
    render(<ConfettiComp message="VOCÊ PERDEU" celebrate={false} />)
    expect(screen.getByText(/VOCÊ PERDEU/)).toBeTruthy()
    expect(particles()).toBeNull()
    expect(screen.queryByText(/🎉/)).toBeNull()
  })

  it('celebrates by default, for the hotseat board where someone present always wins', () => {
    render(<ConfettiComp message="TOP WIN" />)
    expect(particles()).not.toBeNull()
  })

  it('hides itself after the confetti duration', () => {
    vi.useFakeTimers()
    try {
      render(<ConfettiComp message="VOCÊ VENCEU" celebrate />)
      expect(particles()).not.toBeNull()
      // act() so React processes the state update the timer schedules.
      act(() => vi.advanceTimersByTime(20_000))
      expect(particles()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not block clicks while it is on screen', () => {
    const { container } = render(<ConfettiComp message="VOCÊ VENCEU" celebrate />)
    // The overlay covers the board, so the rematch button underneath must stay clickable.
    expect(container.firstElementChild?.className).toContain('pointer-events-none')
  })
})
