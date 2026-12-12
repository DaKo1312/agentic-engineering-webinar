import { COLORS, type Color } from '../game/cards'
import { canStackPenalty } from '../game/rules'
import { currentPlayer, playableCards, type GameState } from '../game/game'

export type BotAction =
  | { type: 'play'; cardId: string }
  | { type: 'draw' }
  | { type: 'take-penalty' }

/**
 * Deliberately simple stand-in for the real bot heuristic (Epic 2):
 * play the first legal card, otherwise draw or take the penalty.
 */
export function chooseBotAction(state: GameState): BotAction {
  const player = currentPlayer(state)

  if (state.pendingPenalty) {
    const stackable = player.hand.find((card) =>
      canStackPenalty(card, state.pendingPenalty!.type),
    )
    return stackable ? { type: 'play', cardId: stackable.id } : { type: 'take-penalty' }
  }

  const playable = playableCards(state)
  if (playable.length > 0) {
    return { type: 'play', cardId: playable[0].id }
  }

  return { type: 'draw' }
}

export function chooseBotColor(state: GameState): Color {
  const counts = new Map<Color, number>(COLORS.map((color) => [color, 0]))
  for (const card of currentPlayer(state).hand) {
    if (card.color !== 'wild') {
      counts.set(card.color, (counts.get(card.color) ?? 0) + 1)
    }
  }

  let best: Color = COLORS[0]
  for (const color of COLORS) {
    if ((counts.get(color) ?? 0) > (counts.get(best) ?? 0)) {
      best = color
    }
  }
  return best
}
