import { describe, expect, it } from 'vitest'
import { COLORS, type Card, type CardColor, type CardType, type Color } from '../game/cards'
import type { GameState } from '../game/game'
import { chooseBotAction, chooseBotColor } from './bot'

let counter = 0

function card(color: CardColor, type: CardType, value: number | null = null): Card {
  counter++
  return { id: `bot-test-${counter}`, color, type, value }
}

function number(color: Color, value: number): Card {
  return card(color, 'number', value)
}

function makeState(
  hand: Card[],
  options: {
    top?: Card
    currentColor?: Color
    pendingPenalty?: GameState['pendingPenalty']
  } = {},
): GameState {
  const top = options.top ?? number('red', 5)
  return {
    players: [
      { id: 'player-0', name: 'Du', hand },
      { id: 'player-1', name: 'Bot', hand: [number('blue', 1)] },
    ],
    drawPile: [number('green', 1)],
    discardPile: [top],
    currentColor: options.currentColor ?? 'red',
    currentPlayerIndex: 0,
    direction: 1,
    phase: 'playing',
    pendingPenalty: options.pendingPenalty ?? null,
    drawnCardId: null,
    winnerId: null,
    colorChooserId: null,
    pendingCallId: null,
  }
}

describe('easy bots', () => {
  it('play a legal card', () => {
    const legalA = number('red', 7)
    const legalB = card('red', 'skip')
    const state = makeState([number('blue', 9), legalA, legalB])
    const legalIds = new Set([legalA.id, legalB.id])

    const action = chooseBotAction(state, 'easy')
    expect(action.type).toBe('play')
    if (action.type === 'play') expect(legalIds.has(action.cardId)).toBe(true)
  })

  it('draw when nothing is playable', () => {
    const state = makeState([number('blue', 9)])
    expect(chooseBotAction(state, 'easy')).toEqual({ type: 'draw' })
  })

  it('stack a draw card when a penalty is open', () => {
    const stack = card('blue', 'draw-two')
    const state = makeState([number('red', 1), stack], {
      pendingPenalty: { type: 'draw-two', amount: 2 },
    })
    expect(chooseBotAction(state, 'easy')).toEqual({ type: 'play', cardId: stack.id })
  })

  it('pick any color', () => {
    const state = makeState([number('blue', 1)])
    expect(COLORS).toContain(chooseBotColor(state, 'easy'))
  })
})

describe('hard bots', () => {
  it('prefer draw cards over other options', () => {
    const drawTwo = card('red', 'draw-two')
    const state = makeState([number('red', 7), drawTwo, card('red', 'skip')])
    expect(chooseBotAction(state, 'hard')).toEqual({ type: 'play', cardId: drawTwo.id })
  })

  it('stack the smallest penalty first', () => {
    const drawTwo = card('blue', 'draw-two')
    const wildFour = card('wild', 'wild-draw-four')
    const state = makeState([number('red', 1), wildFour, drawTwo], {
      pendingPenalty: { type: 'draw-two', amount: 2 },
    })

    expect(chooseBotAction(state, 'hard')).toEqual({ type: 'play', cardId: drawTwo.id })
  })

  it('take the penalty when stacking is impossible', () => {
    const state = makeState([number('red', 1), card('blue', 'draw-two')], {
      pendingPenalty: { type: 'wild-draw-four', amount: 4 },
    })
    expect(chooseBotAction(state, 'hard')).toEqual({ type: 'take-penalty' })
  })

  it('choose the color it holds most often', () => {
    const state = makeState([
      number('blue', 1),
      number('blue', 2),
      number('red', 3),
      card('wild', 'wild'),
    ])
    expect(chooseBotColor(state, 'hard')).toBe('blue')
  })
})
