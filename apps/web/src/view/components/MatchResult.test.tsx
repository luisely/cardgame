import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { act } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MatchResult, RESULT_DELAY_MS, RESULT_DURATION_MS } from './MatchResult'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const result = () => screen.queryByRole('status')
const burst = () => screen.queryByTestId('symbol-burst')

const win = <MatchResult message="VOCÊ VENCEU" reason="3 pedras vizinhas" tone="emerald" />

describe('MatchResult', () => {
  it('renders nothing without a result', () => {
    render(<MatchResult message="" reason="" tone="emerald" />)
    wait(RESULT_DELAY_MS)
    expect(result()).toBeNull()
  })

  it('waits for the deciding stone, then celebrates and says why', () => {
    render(win)
    expect(result()).toBeNull()
    wait(RESULT_DELAY_MS)
    expect(screen.getByText('VOCÊ VENCEU. 3 pedras vizinhas')).not.toBeNull()
    expect(burst()).not.toBeNull()
  })

  it('announces a defeat without celebrating it', () => {
    render(<MatchResult message="VOCÊ PERDEU" reason="4 pedras conquistadas" tone="defeat" />)
    wait(RESULT_DELAY_MS)
    expect(result()).not.toBeNull()
    expect(burst()).toBeNull()
  })

  it('goes away by itself', () => {
    render(win)
    wait(RESULT_DELAY_MS + RESULT_DURATION_MS)
    expect(result()).toBeNull()
  })

  it('goes away on a tap, without blocking what is underneath', () => {
    render(win)
    wait(RESULT_DELAY_MS)
    // It covers the board, so the rematch button below must stay clickable.
    expect(result()?.className).toContain('pointer-events-none')
    fireEvent.pointerDown(window)
    wait(0)
    expect(result()).toBeNull()
  })

  it('is cancelled by a new match', () => {
    const { rerender } = render(win)
    rerender(<MatchResult message="" reason="" tone="emerald" />)
    wait(RESULT_DELAY_MS)
    expect(result()).toBeNull()
  })
})
