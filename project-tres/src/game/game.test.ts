import { describe, expect, it } from 'vitest'
import {
  createDeck,
  shuffle,
  type Card,
  type CardColor,
  type CardType,
  type Color,
} from './cards'
import { canStackPenalty, matchesCard, penaltyValue } from './rules'
import {
  callTres,
  canDraw,
  chooseColor,
  closeCallWindow,
  createGame,
  drawCard,
  endTurn,
  playableCards,
  playCard,
  startNextRound,
  takePenalty,
  topCard,
  type GameState,
} from './game'

let cardCounter = 0

function card(color: CardColor, type: CardType, value: number | null = null): Card {
  cardCounter++
  return { id: `test-${cardCounter}`, color, type, value }
}

function number(color: Color, value: number): Card {
  return card(color, 'number', value)
}

function pile(count: number, color: Color = 'blue'): Card[] {
  return Array.from({ length: count }, (_, index) => number(color, (index % 9) + 1))
}

interface StateOptions {
  hands: Card[][]
  top?: Card
  currentColor?: Color
  drawPile?: Card[]
  currentPlayerIndex?: number
  direction?: 1 | -1
  pendingPenalty?: GameState['pendingPenalty']
  drawnCardId?: string | null
}

function makeState(options: StateOptions): GameState {
  const top = options.top ?? number('red', 5)
  return {
    players: options.hands.map((hand, index) => ({
      id: `player-${index}`,
      name: `P${index}`,
      hand,
    })),
    drawPile: options.drawPile ?? [],
    discardPile: [top],
    currentColor: options.currentColor ?? ('color' in top && top.color !== 'wild' ? top.color : 'red'),
    currentPlayerIndex: options.currentPlayerIndex ?? 0,
    direction: options.direction ?? 1,
    phase: 'playing',
    pendingPenalty: options.pendingPenalty ?? null,
    drawnCardId: options.drawnCardId ?? null,
    winnerId: null,
    colorChooserId: null,
    pendingCallId: null,
  }
}

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('deck', () => {
  it('contains 108 unique cards with the expected composition', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(108)
    expect(new Set(deck.map((entry) => entry.id)).size).toBe(108)

    for (const color of ['red', 'yellow', 'green', 'blue'] as const) {
      const byColor = deck.filter((entry) => entry.color === color)
      expect(byColor).toHaveLength(25)
      expect(byColor.filter((entry) => entry.type === 'number')).toHaveLength(19)
      expect(byColor.filter((entry) => entry.type === 'skip')).toHaveLength(2)
      expect(byColor.filter((entry) => entry.type === 'reverse')).toHaveLength(2)
      expect(byColor.filter((entry) => entry.type === 'draw-two')).toHaveLength(2)
    }

    expect(deck.filter((entry) => entry.type === 'wild')).toHaveLength(4)
    expect(deck.filter((entry) => entry.type === 'wild-draw-four')).toHaveLength(4)
  })

  it('shuffles a copy without touching the input', () => {
    const input = createDeck()
    const copy = [...input]
    const result = shuffle(input, mulberry32(7))
    expect(input).toEqual(copy)
    expect(result).toHaveLength(108)
  })

  it('stays intact when an injected random source returns exactly 1', () => {
    const result = shuffle(createDeck(), () => 1)
    expect(result.filter(Boolean)).toHaveLength(108)
    expect(new Set(result.map((entry) => entry.id)).size).toBe(108)
  })
})

describe('createGame', () => {
  it('deals seven cards per player and starts with a number card', () => {
    const game = createGame({
      playerNames: ['Du', 'Bot 1', 'Bot 2'],
      random: mulberry32(1),
    })

    expect(game.players.map((player) => player.hand.length)).toEqual([7, 7, 7])
    expect(topCard(game).type).toBe('number')
    expect(game.currentColor).toBe(topCard(game).color)
    expect(game.currentPlayerIndex).toBe(0)
    expect(game.direction).toBe(1)
    expect(game.drawPile).toHaveLength(108 - 21 - 1)
  })

  it('never leaves a special card as the starting card', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const game = createGame({ playerNames: ['A', 'B'], random: mulberry32(seed) })
      expect(topCard(game).type).toBe('number')
    }
  })

  it('rejects deals that need more cards than the deck holds', () => {
    expect(() =>
      createGame({ playerNames: ['A', 'B'], startingHandSize: 60, random: mulberry32(1) }),
    ).toThrow()
  })
})

describe('matching rules', () => {
  const top = number('red', 5)

  it('matches by color, number, symbol or wild', () => {
    expect(matchesCard(number('red', 9), top, 'red')).toBe(true)
    expect(matchesCard(number('blue', 5), top, 'red')).toBe(true)
    expect(matchesCard(number('blue', 9), top, 'red')).toBe(false)
    expect(matchesCard(card('blue', 'skip'), card('red', 'skip'), 'red')).toBe(true)
    expect(matchesCard(card('blue', 'skip'), top, 'red')).toBe(false)
    expect(matchesCard(card('wild', 'wild'), top, 'red')).toBe(true)
    expect(matchesCard(card('wild', 'wild-draw-four'), top, 'red')).toBe(true)
  })

  it('uses the current color after a wild card', () => {
    const wildTop = card('wild', 'wild')
    expect(matchesCard(number('green', 1), wildTop, 'green')).toBe(true)
    expect(matchesCard(number('blue', 1), wildTop, 'green')).toBe(false)
    expect(matchesCard(card('green', 'skip'), wildTop, 'green')).toBe(true)
  })

  it('computes penalty values', () => {
    expect(penaltyValue(card('red', 'draw-two'))).toBe(2)
    expect(penaltyValue(card('wild', 'wild-draw-four'))).toBe(4)
    expect(penaltyValue(number('red', 5))).toBe(0)
  })

  it('allows only equal or higher penalty stacking', () => {
    expect(canStackPenalty(card('blue', 'draw-two'), 'draw-two')).toBe(true)
    expect(canStackPenalty(card('wild', 'wild-draw-four'), 'draw-two')).toBe(true)
    expect(canStackPenalty(card('blue', 'draw-two'), 'wild-draw-four')).toBe(false)
    expect(canStackPenalty(card('wild', 'wild-draw-four'), 'wild-draw-four')).toBe(true)
    expect(canStackPenalty(number('red', 9), 'draw-two')).toBe(false)
  })
})

describe('playing cards', () => {
  it('moves a played card to the discard pile and advances the turn', () => {
    const playable = number('red', 7)
    const state = makeState({
      hands: [[playable, number('blue', 1)], [number('green', 2)], [number('yellow', 3)]],
    })

    const next = playCard(state, playable.id)

    expect(next.discardPile.at(-1)?.id).toBe(playable.id)
    expect(next.players[0].hand).toHaveLength(1)
    expect(next.currentPlayerIndex).toBe(1)
    expect(next.currentColor).toBe('red')
  })

  it('rejects illegal cards and cards that are not in hand', () => {
    const illegal = number('blue', 9)
    const state = makeState({ hands: [[illegal], [number('green', 2)]] })

    expect(() => playCard(state, illegal.id)).toThrow()
    expect(() => playCard(state, 'missing')).toThrow()
  })

  it('skips the next player', () => {
    const skip = card('red', 'skip')
    const state = makeState({
      hands: [[skip, number('red', 1)], [number('green', 2)], [number('yellow', 3)]],
    })

    expect(playCard(state, skip.id).currentPlayerIndex).toBe(2)
  })

  it('reverses the direction and behaves like skip with two players', () => {
    const reverse = card('red', 'reverse')
    const threePlayers = makeState({
      hands: [
        [reverse, number('red', 1)],
        [number('green', 2)],
        [number('yellow', 3)],
      ],
    })
    const reversed = playCard(threePlayers, reverse.id)
    expect(reversed.direction).toBe(-1)
    expect(reversed.currentPlayerIndex).toBe(2)

    const twoPlayers = makeState({
      hands: [[card('red', 'reverse'), number('red', 1)], [number('green', 2)]],
    })
    const sameAgain = playCard(twoPlayers, twoPlayers.players[0].hand[0].id)
    expect(sameAgain.direction).toBe(-1)
    expect(sameAgain.currentPlayerIndex).toBe(0)
  })

  it('opens a draw-two penalty for the next player', () => {
    const drawTwo = card('red', 'draw-two')
    const state = makeState({
      hands: [[drawTwo, number('red', 1)], [number('green', 2)], [number('yellow', 3)]],
    })

    const next = playCard(state, drawTwo.id)
    expect(next.pendingPenalty).toEqual({ type: 'draw-two', amount: 2 })
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('lets the victim stack and adds the penalties', () => {
    const topDrawTwo = card('red', 'draw-two')
    const stack = card('blue', 'draw-two')
    const state = makeState({
      hands: [[number('red', 1)], [stack, number('green', 2)], [number('yellow', 3)]],
      top: topDrawTwo,
      currentPlayerIndex: 1,
      pendingPenalty: { type: 'draw-two', amount: 2 },
    })

    const next = playCard(state, stack.id)
    expect(next.pendingPenalty).toEqual({ type: 'draw-two', amount: 4 })
    expect(next.currentPlayerIndex).toBe(2)
    expect(next.discardPile.at(-1)?.id).toBe(stack.id)
  })

  it('forbids stacking draw-two on wild-draw-four', () => {
    const state = makeState({
      hands: [[number('red', 1)], [card('blue', 'draw-two')], [number('yellow', 3)]],
      top: card('wild', 'wild-draw-four'),
      currentColor: 'green',
      currentPlayerIndex: 1,
      pendingPenalty: { type: 'wild-draw-four', amount: 4 },
    })

    expect(() => playCard(state, state.players[1].hand[0].id)).toThrow()
  })
})

describe('wild cards', () => {
  it('asks for a color and then continues play', () => {
    const wild = card('wild', 'wild')
    const state = makeState({
      hands: [[wild, number('red', 1)], [number('green', 2)], [number('yellow', 3)]],
    })

    const afterPlay = playCard(state, wild.id)
    expect(afterPlay.phase).toBe('choose-color')
    expect(afterPlay.colorChooserId).toBe('player-0')

    const afterColor = chooseColor(afterPlay, 'green')
    expect(afterColor.phase).toBe('playing')
    expect(afterColor.currentColor).toBe('green')
    expect(afterColor.currentPlayerIndex).toBe(1)
    expect(afterColor.colorChooserId).toBeNull()
  })

  it('opens a four-card penalty after the color was chosen', () => {
    const wdf = card('wild', 'wild-draw-four')
    const state = makeState({
      hands: [[wdf, number('red', 1)], [number('green', 2)], [number('yellow', 3)]],
    })

    const afterPlay = playCard(state, wdf.id)
    expect(afterPlay.phase).toBe('choose-color')

    const afterColor = chooseColor(afterPlay, 'blue')
    expect(afterColor.pendingPenalty).toEqual({ type: 'wild-draw-four', amount: 4 })
    expect(afterColor.currentPlayerIndex).toBe(1)
    expect(afterColor.currentColor).toBe('blue')
  })

  it('allows stacking wild-draw-four on an open penalty', () => {
    const wdf = card('wild', 'wild-draw-four')
    const state = makeState({
      hands: [[number('red', 1)], [wdf, number('green', 2)], [number('yellow', 3)]],
      top: card('red', 'draw-two'),
      currentPlayerIndex: 1,
      pendingPenalty: { type: 'draw-two', amount: 2 },
    })

    const afterPlay = playCard(state, wdf.id)
    const afterColor = chooseColor(afterPlay, 'green')
    expect(afterColor.pendingPenalty).toEqual({ type: 'wild-draw-four', amount: 6 })
    expect(afterColor.currentPlayerIndex).toBe(2)
  })

  it('rejects a color choice when none is pending', () => {
    const state = makeState({ hands: [[number('red', 1)], [number('green', 2)]] })
    expect(() => chooseColor(state, 'blue')).toThrow()
  })
})

describe('drawing', () => {
  it('forbids drawing while a card is playable', () => {
    const state = makeState({
      hands: [[number('red', 7)], [number('green', 2)]],
      drawPile: pile(3),
    })
    expect(canDraw(state)).toBe(false)
    expect(() => drawCard(state)).toThrow()
  })

  it('lets a matching drawn card be played immediately, then ends the turn', () => {
    const matching = number('green', 5) // matches red 5 by number
    const state = makeState({
      hands: [[number('yellow', 1)], [number('green', 2)]],
      drawPile: [number('blue', 3), matching],
    })

    const next = drawCard(state)
    expect(next.players[0].hand).toHaveLength(2)
    expect(next.drawnCardId).toBe(matching.id)
    expect(playableCards(next).map((entry) => entry.id)).toEqual([matching.id])
    expect(canDraw(next)).toBe(false)

    const ended = endTurn(next)
    expect(ended.currentPlayerIndex).toBe(1)
    expect(ended.drawnCardId).toBeNull()
  })

  it('ends the turn automatically when the drawn card does not match', () => {
    const state = makeState({
      hands: [[number('yellow', 1)], [number('green', 2)]],
      drawPile: [number('blue', 3), number('blue', 9)],
    })

    const next = drawCard(state)
    expect(next.players[0].hand).toHaveLength(2)
    expect(next.drawnCardId).toBeNull()
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('ends the turn normally when no card can be drawn', () => {
    const state = makeState({
      hands: [[number('yellow', 1)], [number('green', 2)]],
      drawPile: [],
    })

    const next = drawCard(state)
    expect(next.currentPlayerIndex).toBe(1)
    expect(next.drawPile).toHaveLength(0)
  })

  it('rejects drawing twice in one turn', () => {
    const matching = number('green', 5)
    const state = makeState({
      hands: [[number('yellow', 1)], [number('green', 2)]],
      drawPile: [matching],
    })
    const next = drawCard(state)
    expect(() => drawCard(next)).toThrow()
  })

  it('rejects ending a turn without a drawn card', () => {
    const state = makeState({ hands: [[number('red', 7)], [number('green', 2)]] })
    expect(() => endTurn(state)).toThrow()
  })
})

describe('penalties', () => {
  it('draws the full penalty and sets the victim out', () => {
    const state = makeState({
      hands: [[number('red', 1)], [number('green', 2)], [number('yellow', 3)]],
      top: card('red', 'draw-two'),
      pendingPenalty: { type: 'draw-two', amount: 2 },
      drawPile: pile(5),
    })

    // Current player is player-0 in this fixture; make them the victim.
    const victimState = { ...state, currentPlayerIndex: 1 }
    const next = takePenalty(victimState)

    expect(next.players[1].hand).toHaveLength(3)
    expect(next.pendingPenalty).toBeNull()
    expect(next.currentPlayerIndex).toBe(2)
  })

  it('reshuffles the discard pile when the draw pile is empty', () => {
    const state = makeState({
      hands: [[number('red', 1)], [number('green', 2)], [number('yellow', 3)]],
      top: card('red', 'draw-two'),
      pendingPenalty: { type: 'draw-two', amount: 2 },
      drawPile: [],
    })
    state.discardPile = [topCard(state), number('green', 1), number('blue', 2)]
    state.currentPlayerIndex = 1

    const next = takePenalty(state, mulberry32(3))

    expect(next.players[1].hand).toHaveLength(3)
    expect(next.discardPile).toHaveLength(1)
    expect(next.drawPile).toHaveLength(0)
  })

  it('draws only as many cards as exist', () => {
    const state = makeState({
      hands: [[number('red', 1)], [number('green', 2)]],
      top: card('red', 'draw-two'),
      pendingPenalty: { type: 'draw-two', amount: 2 },
      drawPile: [],
    })
    state.currentPlayerIndex = 1

    const next = takePenalty(state)
    expect(next.players[1].hand).toHaveLength(1)
    expect(next.pendingPenalty).toBeNull()
    expect(next.currentPlayerIndex).toBe(0)
  })

  it('rejects taking a penalty when none is open', () => {
    const state = makeState({ hands: [[number('red', 1)], [number('green', 2)]] })
    expect(() => takePenalty(state)).toThrow()
  })
})

describe('round end', () => {
  it('declares the player with an empty hand the winner', () => {
    const last = number('red', 7)
    const state = makeState({
      hands: [[last], [number('green', 2)], [number('yellow', 3)]],
    })

    const next = playCard(state, last.id)
    expect(next.phase).toBe('round-over')
    expect(next.winnerId).toBe('player-0')
    expect(next.players[0].hand).toHaveLength(0)
  })

  it('lets a final penalty card win and clears the penalty', () => {
    const last = card('red', 'draw-two')
    const state = makeState({
      hands: [[last], [number('green', 2)], [number('yellow', 3)]],
    })

    const next = playCard(state, last.id)
    expect(next.phase).toBe('round-over')
    expect(next.winnerId).toBe('player-0')
    expect(next.pendingPenalty).toBeNull()
  })

  it('starts a fresh round with the same players', () => {
    const last = number('red', 7)
    const state = makeState({
      hands: [[last], [number('green', 2)], [number('yellow', 3)]],
    })
    const finished = playCard(state, last.id)

    const fresh = startNextRound(finished, mulberry32(11))
    expect(fresh.phase).toBe('playing')
    expect(fresh.winnerId).toBeNull()
    expect(fresh.currentPlayerIndex).toBe(0)
    expect(fresh.players.map((player) => player.hand.length)).toEqual([7, 7, 7])
    expect(fresh.players.map((player) => player.name)).toEqual(['P0', 'P1', 'P2'])
  })

  it('rejects plays after the round is over', () => {
    const last = number('red', 7)
    const state = makeState({
      hands: [[last], [number('green', 2)], [number('yellow', 3)]],
    })
    const finished = playCard(state, last.id)
    expect(() => playCard(finished, last.id)).toThrow()
    expect(() => drawCard(finished)).toThrow()
  })
})

describe('"Tres!" call', () => {
  function downToOne(): GameState {
    const played = number('red', 7)
    const state = makeState({
      hands: [[played, number('blue', 1)], [number('green', 2), number('green', 3)]],
      drawPile: pile(4),
    })
    return playCard(state, played.id)
  }

  it('opens the call window after the second to last card', () => {
    expect(downToOne().pendingCallId).toBe('player-0')
  })

  it('closes the window without penalty after a call', () => {
    const next = closeCallWindow(callTres(downToOne()))
    expect(next.pendingCallId).toBeNull()
    expect(next.players[0].hand).toHaveLength(1)
  })

  it('gives two penalty cards when the call is missing', () => {
    const next = closeCallWindow(downToOne())
    expect(next.pendingCallId).toBeNull()
    expect(next.players[0].hand).toHaveLength(3)
    expect(next.currentPlayerIndex).toBe(1)
  })

  it('stays open while the color of a wild card is chosen', () => {
    const wild = card('wild', 'wild')
    const state = makeState({
      hands: [[wild, number('blue', 1)], [number('green', 2)]],
    })
    const next = chooseColor(playCard(state, wild.id), 'blue')
    expect(next.pendingCallId).toBe('player-0')
  })

  it('is not needed after the last card', () => {
    const last = number('red', 7)
    const state = makeState({ hands: [[last], [number('green', 2)]] })
    const next = playCard(state, last.id)
    expect(next.pendingCallId).toBeNull()
    expect(next.winnerId).toBe('player-0')
  })
})
