import { createDeck, shuffle, type Card, type Color } from './cards'
import { canStackPenalty, isWild, matchesCard, penaltyValue, type PenaltyType } from './rules'

export interface Player {
  id: string
  name: string
  hand: Card[]
}

export type Phase = 'playing' | 'choose-color' | 'round-over'

export interface PendingPenalty {
  type: PenaltyType
  amount: number
}

export interface GameState {
  players: Player[]
  drawPile: Card[]
  discardPile: Card[]
  currentColor: Color
  currentPlayerIndex: number
  direction: 1 | -1
  phase: Phase
  pendingPenalty: PendingPenalty | null
  /** Card the current player drew this turn and may still play. */
  drawnCardId: string | null
  winnerId: string | null
  /** Player awaiting the color choice after playing a wild card. */
  colorChooserId: string | null
  /** Player who is down to one card and has not called "Tres!" yet. */
  pendingCallId: string | null
}

export interface CreateGameOptions {
  playerNames: string[]
  startingHandSize?: number
  random?: () => number
}

const DEFAULT_HAND_SIZE = 7
const CALL_PENALTY = 2

export function createGame(options: CreateGameOptions): GameState {
  const random = options.random ?? Math.random
  const handSize = options.startingHandSize ?? DEFAULT_HAND_SIZE
  const deck = shuffle(createDeck(), random)

  const players: Player[] = options.playerNames.map((name, index) => ({
    id: `player-${index}`,
    name,
    hand: [],
  }))

  const requiredCards = players.length * handSize
  if (requiredCards > deck.length - 1) {
    throw new Error(
      `Cannot deal ${handSize} cards to ${players.length} players from the deck`,
    )
  }

  for (let round = 0; round < handSize; round++) {
    for (const player of players) {
      const card = deck.pop()
      if (!card) throw new Error('Deck ran out while dealing')
      player.hand.push(card)
    }
  }

  // The starting card is always a number card. Specials that would have
  // been flipped are effectively ignored: the first number card in the
  // shuffled pile becomes the starter, the rest stays in random order.
  const startingIndex = deck.findIndex((card) => card.type === 'number')
  if (startingIndex === -1) {
    throw new Error('Not enough number cards left to start the round')
  }
  const [startingCard] = deck.splice(startingIndex, 1)

  return {
    players,
    drawPile: deck,
    discardPile: [startingCard],
    currentColor: startingCard.color as Color,
    currentPlayerIndex: 0,
    direction: 1,
    phase: 'playing',
    pendingPenalty: null,
    drawnCardId: null,
    winnerId: null,
    colorChooserId: null,
    pendingCallId: null,
  }
}

export function topCard(state: GameState): Card {
  const top = state.discardPile[state.discardPile.length - 1]
  if (!top) throw new Error('Discard pile is empty')
  return top
}

export function currentPlayer(state: GameState): Player {
  const player = state.players[state.currentPlayerIndex]
  if (!player) throw new Error('Current player index is out of range')
  return player
}

export function findPlayer(state: GameState, playerId: string): Player | undefined {
  return state.players.find((player) => player.id === playerId)
}

export function isCardLegal(state: GameState, card: Card): boolean {
  if (state.pendingPenalty) {
    return canStackPenalty(card, state.pendingPenalty.type)
  }
  return matchesCard(card, topCard(state), state.currentColor)
}

/**
 * Cards the current player may legally play right now. After drawing, only
 * the drawn card is allowed, even if other cards would also match.
 */
export function playableCards(state: GameState): Card[] {
  if (state.phase !== 'playing') return []
  const player = currentPlayer(state)
  const candidates = state.drawnCardId
    ? player.hand.filter((card) => card.id === state.drawnCardId)
    : player.hand
  return candidates.filter((card) => isCardLegal(state, card))
}

export function canDraw(state: GameState): boolean {
  return (
    state.phase === 'playing' &&
    state.pendingPenalty === null &&
    state.drawnCardId === null &&
    playableCards(state).length === 0
  )
}

export function playCard(state: GameState, cardId: string): GameState {
  assert(state.phase === 'playing', 'Cards can only be played while the round is running')
  const player = currentPlayer(state)
  const card = player.hand.find((candidate) => candidate.id === cardId)
  assert(card !== undefined, `Card ${cardId} is not in the current player's hand`)
  assert(isCardLegal(state, card), `Card ${cardId} is not legal`)
  if (state.drawnCardId !== null) {
    assert(cardId === state.drawnCardId, 'Only the card drawn this turn may be played')
  }

  const next = clone(state)
  const nextPlayer = next.players[next.currentPlayerIndex]
  const handIndex = nextPlayer.hand.findIndex((candidate) => candidate.id === cardId)
  const played = nextPlayer.hand.splice(handIndex, 1)[0]
  next.discardPile.push(played)
  next.drawnCardId = null

  if (nextPlayer.hand.length === 0) {
    next.phase = 'round-over'
    next.winnerId = nextPlayer.id
    next.pendingPenalty = null
    next.colorChooserId = null
    next.pendingCallId = null
    return next
  }

  if (nextPlayer.hand.length === 1) next.pendingCallId = nextPlayer.id

  if (isWild(played)) {
    // The chosen color decides matching; the card effect runs afterwards.
    next.phase = 'choose-color'
    next.colorChooserId = nextPlayer.id
    return next
  }

  next.currentColor = played.color as Color
  applyCardEffect(next, played)
  return next
}

export function chooseColor(state: GameState, color: Color): GameState {
  assert(state.phase === 'choose-color', 'No color choice is pending')
  const next = clone(state)
  next.currentColor = color
  next.phase = 'playing'
  next.colorChooserId = null
  applyCardEffect(next, topCard(next))
  return next
}

/**
 * Draws exactly one card. Only allowed when the player has no playable
 * card. A drawn card that matches may be played immediately; otherwise
 * the turn ends automatically.
 */
export function drawCard(state: GameState, random: () => number = Math.random): GameState {
  assert(state.phase === 'playing', 'Cannot draw right now')
  assert(state.pendingPenalty === null, 'Resolve the open penalty first')
  assert(state.drawnCardId === null, 'Already drew a card this turn')
  assert(playableCards(state).length === 0, 'Cannot draw while a card is playable')

  const next = clone(state)
  const player = next.players[next.currentPlayerIndex]
  const drawn = drawOne(next, random)

  if (!drawn) {
    advance(next, 1)
    return next
  }

  player.hand.push(drawn)
  if (isCardLegal(next, drawn)) {
    next.drawnCardId = drawn.id
  } else {
    advance(next, 1)
  }
  return next
}

/** Ends a turn after a drawn card was playable but not played. */
export function endTurn(state: GameState): GameState {
  assert(state.phase === 'playing', 'Cannot end the turn right now')
  assert(state.drawnCardId !== null, 'There is no drawn card waiting to be played')
  const next = clone(state)
  next.drawnCardId = null
  advance(next, 1)
  return next
}

/** Takes the open penalty, then the player sets out. */
export function takePenalty(state: GameState, random: () => number = Math.random): GameState {
  assert(state.phase === 'playing', 'Cannot take a penalty right now')
  assert(state.pendingPenalty !== null, 'There is no open penalty')

  const next = clone(state)
  const player = next.players[next.currentPlayerIndex]
  const amount = next.pendingPenalty?.amount ?? 0

  for (let i = 0; i < amount; i++) {
    const card = drawOne(next, random)
    if (!card) break
    player.hand.push(card)
  }

  next.pendingPenalty = null
  // A penalty changes the hand size, so an open call lapses.
  if (next.pendingCallId === player.id) next.pendingCallId = null
  advance(next, 1)
  return next
}

/** Calls "Tres!" for the player who is down to one card. */
export function callTres(state: GameState): GameState {
  if (state.pendingCallId === null) return state
  const next = clone(state)
  next.pendingCallId = null
  return next
}

/**
 * Closes the call window when the next turn begins. A player who did not
 * call in time draws two penalty cards.
 */
export function closeCallWindow(
  state: GameState,
  random: () => number = Math.random,
): GameState {
  if (state.pendingCallId === null) return state

  const next = clone(state)
  const player = next.players.find((candidate) => candidate.id === next.pendingCallId)
  next.pendingCallId = null
  if (!player) return next

  for (let i = 0; i < CALL_PENALTY; i++) {
    const card = drawOne(next, random)
    if (!card) break
    player.hand.push(card)
  }
  return next
}

/** Starts a fresh round with the same players. */
export function startNextRound(state: GameState, random: () => number = Math.random): GameState {
  return createGame({
    playerNames: state.players.map((player) => player.name),
    random,
  })
}

function applyCardEffect(state: GameState, card: Card): void {
  switch (card.type) {
    case 'skip':
      advance(state, 2)
      break
    case 'reverse':
      state.direction = state.direction === 1 ? -1 : 1
      // With two players reverse behaves like skip: the same player continues.
      advance(state, state.players.length === 2 ? 2 : 1)
      break
    case 'draw-two':
    case 'wild-draw-four': {
      const amount = (state.pendingPenalty?.amount ?? 0) + penaltyValue(card)
      state.pendingPenalty = { type: card.type, amount }
      advance(state, 1)
      break
    }
    default:
      advance(state, 1)
  }
  state.drawnCardId = null
}

function advance(state: GameState, steps: number): void {
  const count = state.players.length
  state.currentPlayerIndex =
    (((state.currentPlayerIndex + state.direction * steps) % count) + count) % count
}

function drawOne(state: GameState, random: () => number): Card | null {
  if (state.drawPile.length === 0) {
    reshuffleDiscardPile(state, random)
  }
  return state.drawPile.pop() ?? null
}

function reshuffleDiscardPile(state: GameState, random: () => number): void {
  if (state.discardPile.length <= 1) return
  const top = state.discardPile.pop()
  if (!top) return
  state.drawPile = shuffle(state.discardPile, random)
  state.discardPile = [top]
}

function clone(state: GameState): GameState {
  return structuredClone(state)
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
