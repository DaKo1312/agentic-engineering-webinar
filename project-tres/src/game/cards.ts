export const COLORS = ['red', 'yellow', 'green', 'blue'] as const
export type Color = (typeof COLORS)[number]

export type CardType =
  | 'number'
  | 'skip'
  | 'reverse'
  | 'draw-two'
  | 'wild'
  | 'wild-draw-four'

export type CardColor = Color | 'wild'

export interface Card {
  readonly id: string
  readonly color: CardColor
  readonly type: CardType
  readonly value: number | null
}

const PENALTY_TYPES = ['skip', 'reverse', 'draw-two'] as const

/**
 * Builds the standard 108-card set: per color one 0, two of each 1–9,
 * two skip, two reverse and two draw-two, plus four wild and four
 * wild-draw-four. Ids are unique so cards can be referenced by id.
 */
export function createDeck(): Card[] {
  const deck: Card[] = []

  for (const color of COLORS) {
    deck.push(makeCard(`${color}-number-0`, color, 'number', 0))

    for (let value = 1; value <= 9; value++) {
      deck.push(makeCard(`${color}-number-${value}-a`, color, 'number', value))
      deck.push(makeCard(`${color}-number-${value}-b`, color, 'number', value))
    }

    for (const type of PENALTY_TYPES) {
      deck.push(makeCard(`${color}-${type}-a`, color, type, null))
      deck.push(makeCard(`${color}-${type}-b`, color, type, null))
    }
  }

  for (let index = 0; index < 4; index++) {
    deck.push(makeCard(`wild-${index}`, 'wild', 'wild', null))
    deck.push(makeCard(`wild-draw-four-${index}`, 'wild', 'wild-draw-four', null))
  }

  return deck
}

function makeCard(
  id: string,
  color: CardColor,
  type: CardType,
  value: number | null,
): Card {
  return { id, color, type, value }
}

/** Fisher–Yates shuffle on a copy, injectable for deterministic tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    // Clamp in case an injected random source returns exactly 1.
    const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))))
    const swap = result[i]
    result[i] = result[j]
    result[j] = swap
  }
  return result
}
