import { describe, it, expect, vi, afterEach } from 'vitest'
import { act } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { createStones } from '@shared/createStones'
import type { PlayerView } from '@shared/protocol'
import type { Player } from '@shared/player'
import type { GameActions } from '../../components/useTurn'
import { GameBoard } from './GameBoard'

afterEach(cleanup)

const REMATCH_DELAY_MS = 5000

function makeActions(overrides: Partial<GameActions> = {}): GameActions {
  return {
    placeCard: vi.fn(),
    claimStone: vi.fn(),
    playSpecial: vi.fn(),
    drawCard: vi.fn(),
    undoPlay: vi.fn(),
    returnCards: vi.fn(),
    pass: vi.fn(),
    ...overrides,
  }
}

function makeView(overrides: Partial<PlayerView> = {}): PlayerView {
  return {
    phase: 'playing',
    mode: 'classic',
    mySeat: 'bottom',
    turn: 'bottom',
    myHand: [],
    opponentHandCount: 6,
    deckCount: 30,
    stones: createStones(),
    winner: '',
    opponentConnected: true,
    clock: null,
    special: null,
    ...overrides,
  }
}

/** A finished match from the perspective of `seat`, won by `winner`. */
function finished(seat: Player, winner: Player, overrides: Partial<PlayerView> = {}) {
  return makeView({ phase: 'finished', mySeat: seat, winner, ...overrides })
}

function renderBoard(view: PlayerView, onRematch = vi.fn(), isOnline = true) {
  const result = render(
    <GameBoard view={view} isOnline={isOnline} actions={makeActions()} onRematch={onRematch} />,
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

      rerender(<GameBoard view={makeView()} isOnline actions={makeActions()} onRematch={vi.fn()} />)
      expect(rematchButton()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('GameBoard connection', () => {
  const hand = [{ id: '1red', cardValue: 1, color: 'red' as const }]
  const isLocked = () => screen.getByTestId('card').getAttribute('aria-disabled') === 'true'

  it('lets me play on my turn while online', () => {
    renderBoard(makeView({ myHand: hand }))
    expect(isLocked()).toBe(false)
  })

  it('locks my hand while disconnected, even on my turn', () => {
    renderBoard(makeView({ myHand: hand }), vi.fn(), false)
    expect(isLocked()).toBe(true)
  })

  it("does not pick a card on the opponent's turn", () => {
    renderBoard(makeView({ myHand: hand, turn: 'top' }))
    expect(isLocked()).toBe(true)
    fireEvent.click(screen.getByTestId('card'))
    expect(screen.getByTestId('card').getAttribute('aria-pressed')).toBe('false')
  })
})

describe('GameBoard playing a card', () => {
  const hand = [
    { id: '1red', cardValue: 1, color: 'red' as const },
    { id: '7blue', cardValue: 7, color: 'blue' as const },
  ]
  const cards = () => screen.getAllByTestId('card')
  const targets = () => screen.queryAllByRole('button', { name: /jogar a carta na pedra/i })

  function renderHand(overrides: Partial<PlayerView> = {}) {
    const onPlace = vi.fn()
    const board = (view: PlayerView) => <GameBoard view={view} isOnline actions={makeActions({ placeCard: onPlace })} onRematch={vi.fn()} />
    const { rerender } = render(board(makeView({ myHand: hand, ...overrides })))
    return { onPlace, update: (next: Partial<PlayerView>) => rerender(board(makeView({ myHand: hand, ...next }))) }
  }

  it('offers the stones only after a card is picked', () => {
    renderHand()
    expect(targets()).toHaveLength(0)
    fireEvent.click(cards()[0])
    expect(targets()).toHaveLength(7)
  })

  it('plays the picked card once, on the chosen stone', () => {
    const { onPlace } = renderHand()
    fireEvent.click(cards()[1])
    fireEvent.click(targets()[2])
    expect(onPlace.mock.calls).toEqual([[2, '7blue']])
    // The selection is spent, so a second tap cannot send the play again.
    expect(targets()).toHaveLength(0)
  })

  it('switches cards, and puts one back when tapped again', () => {
    renderHand()
    fireEvent.click(cards()[0])
    fireEvent.click(cards()[1])
    expect(cards().map((card) => card.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    fireEvent.click(cards()[1])
    expect(targets()).toHaveLength(0)
  })

  it('skips stones whose side of mine is full, whichever seat I hold', () => {
    const stones = createStones()
    stones[0].top.cards = [1, 2, 3].map((n) => ({ id: `${n}zinc`, cardValue: n, color: 'zinc' as const }))
    renderHand({ stones, mySeat: 'top', turn: 'top' })
    fireEvent.click(cards()[0])
    expect(targets()).toHaveLength(6)
  })

  it('drops the selection when the turn is lost', () => {
    const { update } = renderHand()
    fireEvent.click(cards()[0])
    update({ turn: 'top' })
    expect(targets()).toHaveLength(0)
  })
})

describe('GameBoard stone results', () => {
  const card = (cardValue: number, color: 'red' | 'blue' | 'green') => ({
    id: `${cardValue}${color}`,
    cardValue,
    color,
  })
  const three = { cards: [card(6, 'red'), card(6, 'blue'), card(6, 'green')], points: 418 }
  const sum = { cards: [card(1, 'red'), card(5, 'blue'), card(9, 'red')], points: 15 }

  function renderStone(overrides: Partial<PlayerView['stones'][number]>) {
    const stones = createStones()
    stones[0] = { ...stones[0], ...overrides }
    renderBoard(makeView({ stones }))
  }

  it('names the combination as soon as one side is complete', () => {
    renderStone({ bottom: three })
    expect(screen.getByTitle('Trinca').textContent).toBe('Trinca')
  })

  it('adds the card values only when both sides have the same combination', () => {
    const lower = { cards: [card(2, 'red'), card(2, 'blue'), card(2, 'green')], points: 406 }
    renderStone({ top: lower, bottom: three, winner: 'bottom' })
    expect(screen.getByTitle('Trinca soma 6')).not.toBeNull()
    expect(screen.getByTitle('Trinca soma 18')).not.toBeNull()
  })

  it('announces who owns a claimed stone', () => {
    renderStone({ top: sum, bottom: three, winner: 'bottom' })
    expect(screen.getByText('Pedra 1: VOCÊ')).not.toBeNull()
    expect(screen.getByText('Pedra 2')).not.toBeNull()
  })

  it('explains a tie on the winning side only', () => {
    renderStone({ top: { ...three }, bottom: three, winner: 'top', firstToComplete: 'top' })
    expect(screen.getAllByTitle(/completou primeiro/)).toHaveLength(1)
  })
})

describe('GameBoard claiming a stone', () => {
  const run = [7, 8, 9].map((n) => ({ id: `${n}red`, cardValue: n, color: 'red' as const }))
  const claimButtons = () => screen.queryAllByRole('button', { name: /reivindicar a pedra/i })

  function renderClaimable(overrides: Partial<PlayerView> = {}, isOnline = true) {
    const stones = createStones()
    stones[3] = { ...stones[3], bottom: { cards: run, points: 524 }, totalCardsStone: 3 }
    const onClaim = vi.fn()
    render(
      <GameBoard
        view={makeView({ stones, ...overrides })}
        isOnline={isOnline}
        actions={makeActions({ claimStone: onClaim })}
        onRematch={vi.fn()}
      />,
    )
    return onClaim
  }

  it('offers only the stones that can be claimed', () => {
    const onClaim = renderClaimable()
    expect(claimButtons()).toHaveLength(1)
    fireEvent.click(claimButtons()[0])
    expect(onClaim).toHaveBeenCalledWith(3)
  })

  it('offers nothing on the opponent\'s turn or while disconnected', () => {
    renderClaimable({ turn: 'top' })
    expect(claimButtons()).toHaveLength(0)
    cleanup()
    renderClaimable({}, false)
    expect(claimButtons()).toHaveLength(0)
  })

  it('never offers the opponent\'s side to me', () => {
    renderClaimable({ mySeat: 'top', turn: 'top' })
    expect(claimButtons()).toHaveLength(0)
  })
})

describe('GameBoard stones at risk', () => {
  const run = [7, 8, 9].map((n) => ({ id: `${n}red`, cardValue: n, color: 'red' as const }))
  const warnings = () => screen.queryAllByText(/adversário já pode reivindicar a pedra/i)

  function renderThreat(overrides: Partial<PlayerView> = {}) {
    const stones = createStones()
    stones[3] = { ...stones[3], top: { cards: run, points: 524 }, totalCardsStone: 3 }
    renderBoard(makeView({ stones, ...overrides }))
  }

  it('warns on my turn of what the opponent may claim next', () => {
    renderThreat()
    expect(warnings().map((warning) => warning.textContent)).toEqual(['O adversário já pode reivindicar a pedra 4'])
    expect(screen.queryByRole('button', { name: /reivindicar a pedra/i })).toBeNull()
  })

  it('says nothing while the opponent plays, nor about my own claims', () => {
    renderThreat({ turn: 'top' })
    expect(warnings()).toHaveLength(0)
    cleanup()
    renderThreat({ mySeat: 'top', turn: 'top' })
    expect(warnings()).toHaveLength(0)
  })
})

describe('GameBoard score', () => {
  const claimed = (winners: Record<number, Player>) =>
    createStones().map((stone, index) => ({ ...stone, winner: winners[index] ?? null }))

  it('reads the stones from my perspective, whichever seat I hold', () => {
    renderBoard(makeView({ mySeat: 'top', stones: claimed({ 0: 'top', 1: 'bottom', 3: 'top' }) }))
    expect(screen.getByText('Pedras: 2 para você, 1 para o oponente.')).not.toBeNull()
    expect(screen.queryByText(/falta 1/i)).toBeNull()
  })

  it('warns next to the hand of whoever is one stone away', () => {
    renderBoard(makeView({ stones: claimed({ 2: 'top', 3: 'top' }) }))
    expect(screen.getByText('Falta 1 pedra para o oponente')).not.toBeNull()
    expect(screen.queryByText('Falta 1 pedra para você')).toBeNull()
  })

  it('warns on both hands when both are one stone away', () => {
    renderBoard(makeView({ stones: claimed({ 0: 'top', 1: 'top', 3: 'bottom', 4: 'bottom' }) }))
    expect(screen.getByText('Falta 1 pedra para o oponente')).not.toBeNull()
    expect(screen.getByText('Falta 1 pedra para você')).not.toBeNull()
  })
})

describe('GameBoard end of match', () => {
  // The overlay has its own tests; here only the header, which stays after it is gone.
  it('tells each player their own result', () => {
    renderBoard(finished('bottom', 'bottom'))
    expect(screen.getByText(/VOCÊ VENCEU/)).not.toBeNull()
    cleanup()
    renderBoard(finished('bottom', 'top'))
    expect(screen.getByText(/VOCÊ PERDEU/)).not.toBeNull()
  })

  it('announces nothing mid-match', () => {
    renderBoard(makeView())
    expect(screen.queryByText(/VOCÊ VENCEU|VOCÊ PERDEU/)).toBeNull()
  })
})
