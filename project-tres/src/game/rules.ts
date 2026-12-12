import type { Card, Color } from './cards'

export type PenaltyType = 'draw-two' | 'wild-draw-four'

/** Number of penalty cards a draw card forces. */
export function penaltyValue(card: Card): number {
  if (card.type === 'draw-two') return 2
  if (card.type === 'wild-draw-four') return 4
  return 0
}

export function isWild(card: Card): boolean {
  return card.color === 'wild'
}

/**
 * A card may be played when it has the current color, matches the top
 * card's number or symbol, or is a wild card. Wild cards are always legal.
 */
export function matchesCard(card: Card, topCard: Card, currentColor: Color): boolean {
  if (isWild(card)) return true
  if (card.color === currentColor) return true
  if (card.type !== 'number' && card.type === topCard.type) return true
  if (card.type === 'number' && topCard.type === 'number' && card.value === topCard.value) {
    return true
  }
  return false
}

/**
 * When a penalty is open, only draw cards with an equal or higher value
 * may be stacked. Draw-two on wild-draw-four is therefore illegal.
 */
export function canStackPenalty(card: Card, openPenalty: PenaltyType): boolean {
  const minimum = openPenalty === 'draw-two' ? 2 : 4
  return penaltyValue(card) >= minimum
}
