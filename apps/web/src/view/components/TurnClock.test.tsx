import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ClockView } from '@shared/protocol'
import { play } from '../../sound/player'
import { TurnClock } from './TurnClock'

vi.mock('../../sound/player', () => ({ play: vi.fn() }))

const clock = (remaining: number): ClockView => ({
  limit: 60,
  remaining,
  missed: { top: 0, bottom: 0 },
  timedOut: null,
  forfeitedBy: null,
})
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const label = () => screen.getByRole('timer').getAttribute('aria-label')

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(play).mockClear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('TurnClock', () => {
  it('counts down, and stops at zero', () => {
    render(<TurnClock clock={clock(60_000)} isMyTurn />)
    expect(label()).toBe('60 segundos para você jogar')
    wait(18_000)
    expect(label()).toBe('42 segundos para você jogar')
    wait(60_000)
    expect(label()).toBe('0 segundos para você jogar')
  })

  it('is set right by the server', () => {
    const { rerender } = render(<TurnClock clock={clock(10_000)} isMyTurn />)
    wait(5000)
    rerender(<TurnClock clock={clock(60_000)} isMyTurn={false} />)
    expect(label()).toBe('60 segundos para o oponente jogar')
  })

  it('ticks once for each of my last five seconds, and never for the opponent', () => {
    const { unmount } = render(<TurnClock clock={clock(8000)} isMyTurn />)
    for (let i = 0; i < 40; i++) wait(250)
    expect(play).toHaveBeenCalledTimes(5)
    unmount()
    render(<TurnClock clock={clock(8000)} isMyTurn={false} />)
    for (let i = 0; i < 40; i++) wait(250)
    expect(play).toHaveBeenCalledTimes(5)
  })
})
