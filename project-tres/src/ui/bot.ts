import { COLORS, type Card, type Color } from '../game/cards'
import { canStackPenalty, penaltyValue } from '../game/rules'
import { currentPlayer, playableCards, type GameState } from '../game/game'

export type Difficulty = 'easy' | 'hard'

export type BotAction =
  | { type: 'play'; cardId: string }
  | { type: 'draw' }
  | { type: 'take-penalty' }

/**
 * Easy bots play a random legal card and pick a random color. Hard bots
 * prefer special cards, stack the smallest penalty and keep the color
 * they hold most often.
 */
export function chooseBotAction(
  state: GameState,
  difficulty: Difficulty = 'easy',
): BotAction {
  const player = currentPlayer(state)

  if (state.pendingPenalty) {
    const stackable = player.hand.filter((card) =>
      canStackPenalty(card, state.pendingPenalty!.type),
    )
    if (stackable.length === 0) return { type: 'take-penalty' }

    if (difficulty === 'easy') {
      return { type: 'play', cardId: pickRandom(stackable).id }
    }

    const cheapest = [...stackable].sort(
      (a, b) => penaltyValue(a) - penaltyValue(b),
    )[0]
    return { type: 'play', cardId: cheapest.id }
  }

  const playable = playableCards(state)
  if (playable.length === 0) return { type: 'draw' }

  if (difficulty === 'easy') {
    return { type: 'play', cardId: pickRandom(playable).id }
  }

  const best = [...playable].sort(
    (a, b) =>
      scoreCard(b, state) - scoreCard(a, state) ||
      (a.value ?? 0) - (b.value ?? 0),
  )[0]
  return { type: 'play', cardId: best.id }
}

export function chooseBotColor(
  state: GameState,
  difficulty: Difficulty = 'easy',
): Color {
  if (difficulty === 'easy') {
    return pickRandom([...COLORS])
  }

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

function scoreCard(card: Card, state: GameState): number {
  switch (card.type) {
    case 'draw-two':
      return 60
    case 'wild-draw-four':
      return 55
    case 'skip':
      return 50
    case 'reverse':
      return 45
    case 'number':
      return card.color === state.currentColor ? 40 : 30
    case 'wild':
      return 20
  }
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}
