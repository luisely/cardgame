import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import type { AnyCard } from '@shared/card'
import { createStones } from '@shared/createStones'
import { hideCards } from '@shared/faceDown'
import type { PlayerView, SpecialView } from '@shared/protocol'
import { SPECIAL_DECK, type SpecialKind } from '@shared/specialCards'
import { reducer } from '@shared/stoneReducer'
import type { GameActions } from '../../components/useTurn'
import { GameBoard } from './GameBoard'

afterEach(cleanup)

const special = (kind: SpecialKind) => SPECIAL_DECK.find((card) => card.special === kind)!
const red = (cardValue: number) => ({ id: `${cardValue}red`, cardValue, color: 'red' as const })
const blue = (cardValue: number) => ({ id: `${cardValue}blue`, cardValue, color: 'blue' as const })

/** Mine is bottom: 8 and 9 red on stone 1. The opponent has 5 blue on stone 2. */
function stonesInPlay() {
  let stones = createStones()
  const add = (stoneIndex: number, player: 'top' | 'bottom', card: ReturnType<typeof red> | ReturnType<typeof blue>) => {
    stones = reducer(stones, { type: 'ADD_CARD', payload: { stoneIndex, player, card, isManual: true } })
  }
  add(0, 'bottom', red(8))
  add(0, 'bottom', red(9))
  add(1, 'top', blue(5))
  return stones
}

function setUp(hand: AnyCard[], state: Partial<SpecialView> = {}, overrides: Partial<PlayerView> = {}) {
  const actions = {
    placeCard: vi.fn(),
    claimStone: vi.fn(),
    playSpecial: vi.fn(),
    drawCard: vi.fn(),
    undoPlay: vi.fn(),
    returnCards: vi.fn(),
    pass: vi.fn(),
  } satisfies GameActions
  const view: PlayerView = {
    phase: 'playing',
    mode: 'special',
    mySeat: 'bottom',
    turn: 'bottom',
    myHand: hand,
    opponentHandCount: 7,
    deckCount: 30,
    stones: stonesInPlay(),
    winner: '',
    opponentConnected: true,
    clock: null,
    special: {
      step: 'play',
      pending: { draws: 0, returns: 0 },
      deckCount: 6,
      opponentSpecialCount: 2,
      discard: [],
      specialsPlayed: { top: 0, bottom: 0 },
      sapphirePlayed: { top: false, bottom: false },
      passedBy: null,
      lastSpecial: null,
      canUndo: false,
      veiled: null,
      ...state,
    },
    ...overrides,
  }
  render(<GameBoard view={view} isOnline actions={actions} onRematch={vi.fn()} />)
  return actions
}

const tapHand = (index: number) => fireEvent.click(screen.getAllByTestId('card')[index])
const button = (name: RegExp) => screen.queryByRole('button', { name })
const tap = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const targets = () => screen.queryAllByRole('button', { name: /na pedra/i })

describe('special cards on the board', () => {
  it('lays a diamond on a stone', () => {
    const { playSpecial } = setUp([red(1), special('pearl')])
    tapHand(1)
    fireEvent.click(targets()[0])
    expect(playSpecial).toHaveBeenCalledWith('pearl', { stoneIndex: 0 })
  })

  it('walks Odin through the card and where it goes', () => {
    const { playSpecial } = setUp([red(1), special('odin')])
    tapHand(1)
    expect(targets()).toHaveLength(0)
    expect(button(/escolher 5 azul/i)).toBeNull()
    tap(/escolher 9 vermelho/i)
    expect(targets()).toHaveLength(6)
    fireEvent.click(targets()[0])
    expect(playSpecial).toHaveBeenCalledWith('odin', { stoneIndex: 0, cardId: '9red', toStoneIndex: 1 })
  })

  it('lets Odin discard instead, or choose again', () => {
    const { playSpecial } = setUp([red(1), special('odin')])
    tapHand(1)
    tap(/escolher 9 vermelho/i)
    tap(/voltar/i)
    tap(/escolher 8 vermelho/i)
    tap(/descartar/i)
    expect(playSpecial.mock.calls).toEqual([['odin', { stoneIndex: 0, cardId: '8red' }]])
  })

  it('starts Odin over after another card was picked', () => {
    setUp([red(1), special('odin')])
    tapHand(1)
    tap(/escolher 9 vermelho/i)
    tapHand(0)
    tapHand(1)
    expect(button(/voltar/i)).toBeNull()
    expect(targets()).toHaveLength(0)
    expect(button(/escolher 9 vermelho/i)).not.toBeNull()
  })

  it('plays Ares with a tap on the card, and forgets it when cancelled', () => {
    const { playSpecial } = setUp([red(1), special('ares')])
    tapHand(1)
    tap(/cancelar/i)
    expect(button(/escolher 5 azul/i)).toBeNull()
    tapHand(1)
    tap(/escolher 5 azul/i)
    expect(playSpecial.mock.calls).toEqual([['ares', { stoneIndex: 1, cardId: '5blue' }]])
  })

  it('uses Hermes without a target', () => {
    const { playSpecial } = setUp([red(1), special('hermes')])
    tapHand(1)
    tap(/^usar$/i)
    expect(playSpecial).toHaveBeenCalledWith('hermes', {})
  })

  it('uses Nyx without a target', () => {
    const { playSpecial } = setUp([red(1), special('nyx')])
    tapHand(1)
    tap(/^usar$/i)
    expect(playSpecial).toHaveBeenCalledWith('nyx', {})
  })

  it('plays in the dark under Nyx: no faces, no claims, and Odin points blindly', () => {
    let stones = stonesInPlay()
    stones = reducer(stones, {
      type: 'ADD_CARD',
      payload: { stoneIndex: 0, player: 'bottom', card: red(7), isManual: true },
    })
    const hidden = ['7red', '8red', '9red']
    // The same stone is there to be claimed by daylight.
    setUp([red(1)], {}, { stones })
    expect(button(/reivindicar/i)).not.toBeNull()
    cleanup()

    const { playSpecial } = setUp(
      [red(1), special('odin')],
      { veiled: 'bottom', lastSpecial: { seat: 'top', kind: 'nyx' } },
      { stones: hideCards(stones, 'bottom', hidden) },
    )
    expect(screen.getAllByText('Carta virada')).toHaveLength(3)
    expect(button(/reivindicar/i)).toBeNull()
    expect(screen.queryByTitle(/sequência|soma/i)).toBeNull()
    expect(screen.getByText(/jogue de memória/i)).not.toBeNull()
    tapHand(1)
    fireEvent.click(screen.getAllByRole('button', { name: /escolher carta virada/i })[0])
    fireEvent.click(targets()[0])
    expect(playSpecial).toHaveBeenCalledWith('odin', { stoneIndex: 0, cardId: 'face-down-0', toStoneIndex: 1 })
  })

  it('says why a special card cannot be played', () => {
    setUp([red(1), special('pearl')], { specialsPlayed: { top: 0, bottom: 1 } })
    tapHand(1)
    expect(targets()).toHaveLength(0)
    expect(screen.getByText(/uma especial a mais/i)).not.toBeNull()
    // Next to the effect, not in its place.
    expect(screen.getByText('Força 7')).not.toBeNull()
  })
})

describe('reading special cards', () => {
  const effect = () => screen.queryByText('Descarte uma carta')

  it.each([
    ["on the opponent's turn", {}, { turn: 'top' as const }],
    ['while a deck is to be chosen', { step: 'draw' as const }, {}],
    ['after the end', {}, { phase: 'finished' as const, winner: 'top' as const }],
  ])('works %s, without playing anything', (_, state, overrides) => {
    const { playSpecial } = setUp([red(1), special('ares')], state, overrides)
    expect(screen.getAllByTestId('card')[0].getAttribute('aria-disabled')).toBe('true')
    tapHand(1)
    expect(effect()).not.toBeNull()
    expect(button(/escolher|na pedra|^usar$/i)).toBeNull()
    tap(/cancelar/i)
    expect(effect()).toBeNull()
    expect(playSpecial).not.toHaveBeenCalled()
  })

  it('says that a card opened early has to wait for the turn', () => {
    setUp([red(1), special('odin')], {}, { turn: 'top' })
    tapHand(1)
    expect(screen.queryByText('Só na sua vez')).not.toBeNull()
    cleanup()
    setUp([red(1), special('odin')])
    tapHand(1)
    expect(screen.queryByText('Só na sua vez')).toBeNull()
  })

  it('gives the decks back once closed', () => {
    setUp([red(1), special('ares')], { step: 'draw' })
    tapHand(1)
    expect(button(/comprar carta normal/i)).toBeNull()
    tapHand(1)
    expect(button(/comprar carta normal/i)).not.toBeNull()
  })

  it('explains a card chosen to go back to the deck', () => {
    setUp([red(1), special('ares')], { step: 'hermesReturn', pending: { draws: 0, returns: 1 } })
    tapHand(1)
    expect(effect()).not.toBeNull()
  })
})

describe('steps of the special turn', () => {
  it('offers both decks, once, with the hand locked', () => {
    const { drawCard } = setUp([red(1)], { step: 'draw' })
    expect(screen.getByTestId('card').getAttribute('aria-disabled')).toBe('true')
    tap(/comprar carta especial/i)
    expect(drawCard.mock.calls).toEqual([['special']])
    expect(button(/comprar carta/i)).toBeNull()
  })

  it('explains what the decks are for', () => {
    setUp([red(1)], { step: 'draw', canUndo: true })
    expect(screen.getByText(/escolha de qual baralho comprar 1 carta/i)).not.toBeNull()
    expect(screen.getByText(/encerra a vez.*volte a carta/i)).not.toBeNull()
    cleanup()
    setUp([red(1)], { step: 'draw', deckCount: 0 })
    expect(screen.getByText(/compre 1 carta do baralho que resta/i)).not.toBeNull()
    cleanup()
    setUp([red(1)], { step: 'hermesDraw', pending: { draws: 3, returns: 2 } })
    expect(screen.getByText(/comprar 3 cartas/i)).not.toBeNull()
    expect(screen.queryByText(/encerra a vez/i)).toBeNull()
  })

  it('takes the play back instead of drawing, once, and only while it can', () => {
    const { undoPlay } = setUp([red(1)], { step: 'draw', canUndo: true })
    tap(/voltar a carta/i)
    expect(undoPlay).toHaveBeenCalledTimes(1)
    expect(button(/voltar a carta|comprar carta/i)).toBeNull()
    cleanup()
    setUp([red(1)], { step: 'draw' })
    expect(button(/voltar a carta/i)).toBeNull()
    cleanup()
    setUp([red(1)], { step: 'draw', canUndo: true }, { turn: 'top' })
    expect(button(/voltar a carta/i)).toBeNull()
  })

  it('returns exactly the number of cards Hermes asks for', () => {
    const { returnCards } = setUp([red(1), red(2), special('ares')], {
      step: 'hermesReturn',
      pending: { draws: 0, returns: 2 },
    })
    expect((screen.getByRole('button', { name: 'Devolver' }) as HTMLButtonElement).disabled).toBe(true)
    tapHand(0)
    tapHand(1)
    tapHand(2)
    tap(/^devolver$/i)
    expect(returnCards).toHaveBeenCalledWith(['2red', 'ares'])
  })

  it('offers to pass only without a normal card to play', () => {
    setUp([red(1), special('ares')])
    expect(button(/passar/i)).toBeNull()
    cleanup()
    const { pass } = setUp([special('ares')])
    tap(/passar/i)
    expect(pass).toHaveBeenCalledTimes(1)
  })

  it('tells what the opponent played', () => {
    setUp([red(1)], { lastSpecial: { seat: 'top', kind: 'loki' } })
    expect(screen.getByText('O oponente jogou Loki')).not.toBeNull()
  })

  it('opens the discard with the latest card first and the normal ones by suit', () => {
    setUp([red(1)], { discard: [blue(3), special('ares'), red(9), blue(1), special('odin')] })
    tap(/ver o descarte: 5 cartas/i)
    const dialog = screen.getByRole('dialog', { name: 'Descarte' })
    expect(dialog.textContent).toMatch(/5 cartas fora do jogo.*Última descartada.*Odin.*Cartas normais.*Ares/)
    const faces = [...dialog.querySelectorAll('li .sr-only')].map((face) => face.textContent)
    expect(faces.at(-1)).toBe('Ares')
    expect(faces.indexOf('1 azul') + 1).toBe(faces.indexOf('3 azul'))
  })

  it('keeps the classic board free of all this', () => {
    setUp([red(1)], {}, { mode: 'classic', special: null })
    expect(button(/descarte/i)).toBeNull()
  })
})

describe('a stone under symmetry', () => {
  const sevens = (...colors: Array<'red' | 'blue' | 'green' | 'zinc'>) => {
    let stones = reducer(createStones(), { type: 'CAST_SPELL', payload: { stoneIndex: 0, spell: 'symmetry' } })
    for (const color of colors) {
      const card = { id: `7${color}`, cardValue: 7, color }
      stones = reducer(stones, { type: 'ADD_CARD', payload: { stoneIndex: 0, player: 'bottom', card, isManual: true } })
    }
    return stones
  }

  it('calls four of a kind by its name, and three of them nothing yet', () => {
    setUp([red(1)], {}, { stones: sevens('red', 'blue', 'green', 'zinc') })
    expect(screen.getByTitle('Quadra')).not.toBeNull()
    cleanup()
    setUp([red(1)], {}, { stones: sevens('red', 'blue', 'green') })
    expect(screen.queryByTitle(/quadra|trinca/i)).toBeNull()
  })
})

describe('diamonds on a complete side', () => {
  it('show what they stand for', () => {
    const stones = reducer(stonesInPlay(), {
      type: 'ADD_CARD',
      payload: { stoneIndex: 0, player: 'bottom', card: { id: 'pearl', special: 'pearl' }, isManual: true },
    })
    setUp([red(1)], {}, { stones })
    expect(screen.getByText('Pearl, vale 7 vermelho')).not.toBeNull()
    expect(screen.getByTitle('Sequência da mesma cor')).not.toBeNull()
  })
})
