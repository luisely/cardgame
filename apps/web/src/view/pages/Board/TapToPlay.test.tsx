import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { STONE_COUNT } from '@shared/createStones'
import { Board } from './index'

vi.mock('react-confetti', () => ({ default: () => <div data-testid="confetti-particles" /> }))

afterEach(cleanup)

const cards = () => screen.getAllByTestId('card')
const stoneTargets = () => screen.queryAllByRole('button', { name: /Jogar carta/ })
/** Only the hand of the seat on turn is enabled, so this is that hand. */
const playableCards = () => cards().filter((card) => !(card as HTMLButtonElement).disabled)

/**
 * The hotseat board wires tap-to-play through the board context rather than through props,
 * so it needs its own coverage: dragging is unavailable on touch and this is the only way
 * to play there.
 */
describe('local board tap to play', () => {
  it('plays the armed card on the tapped stone and passes the turn', () => {
    render(<Board />)

    expect(screen.getByText('TOP TURN')).toBeTruthy()
    expect(stoneTargets()).toHaveLength(0)
    const cardCountBefore = cards().length

    fireEvent.click(playableCards()[0])

    // One target per stone, on the side of the seat on turn only — never both sides.
    expect(stoneTargets()).toHaveLength(STONE_COUNT)

    fireEvent.click(stoneTargets()[0])

    // The card moved to the stone and the seat drew a replacement, so one more card is on
    // screen; the turn passed, which also disarms whatever was selected.
    expect(cards().length).toBe(cardCountBefore + 1)
    expect(screen.getByText('BOTTOM TURN')).toBeTruthy()
    expect(stoneTargets()).toHaveLength(0)
  })

  it('disarms the card when it is tapped again', () => {
    render(<Board />)

    const card = playableCards()[0]
    fireEvent.click(card)
    expect(stoneTargets()).toHaveLength(STONE_COUNT)

    fireEvent.click(card)
    expect(stoneTargets()).toHaveLength(0)
  })
})
