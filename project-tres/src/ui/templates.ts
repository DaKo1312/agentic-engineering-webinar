import { COLORS, type Card, type CardColor, type CardType, type Color } from '../game/cards'
import {
  canDraw,
  currentPlayer,
  findPlayer,
  playableCards,
  topCard,
  type GameState,
} from '../game/game'
import type { Difficulty } from './bot'

export const COLOR_LABELS: Record<Color, string> = {
  red: 'Rot',
  yellow: 'Gelb',
  green: 'Grün',
  blue: 'Blau',
}

const COLOR_ORDER: Record<CardColor, number> = {
  red: 0,
  yellow: 1,
  green: 2,
  blue: 3,
  wild: 4,
}

const TYPE_ORDER: Record<CardType, number> = {
  number: 0,
  skip: 1,
  reverse: 2,
  'draw-two': 3,
  wild: 4,
  'wild-draw-four': 5,
}

export function sortHand(cards: readonly Card[]): Card[] {
  return [...cards].sort((a, b) => {
    return (
      COLOR_ORDER[a.color] - COLOR_ORDER[b.color] ||
      TYPE_ORDER[a.type] - TYPE_ORDER[b.type] ||
      (a.value ?? 0) - (b.value ?? 0)
    )
  })
}

export function cardGlyph(card: Card): string {
  switch (card.type) {
    case 'number':
      return String(card.value)
    case 'skip':
      return '⊘'
    case 'reverse':
      return '↺'
    case 'draw-two':
      return '+2'
    case 'wild':
      return 'Wild'
    case 'wild-draw-four':
      return '+4'
  }
}

export function cardAriaLabel(card: Card): string {
  const colorName = card.color === 'wild' ? '' : `${COLOR_LABELS[card.color]} `
  switch (card.type) {
    case 'number':
      return `${colorName}${card.value}`
    case 'skip':
      return `${colorName}Aussetzen`
    case 'reverse':
      return `${colorName}Richtungswechsel`
    case 'draw-two':
      return `${colorName}Zwei ziehen`
    case 'wild':
      return 'Farbwahl'
    case 'wild-draw-four':
      return 'Farbwahl, vier ziehen'
  }
}

interface CardRenderOptions {
  interactive?: boolean
  playable?: boolean
  disabled?: boolean
  style?: string
}

export function renderCard(card: Card, options: CardRenderOptions = {}): string {
  const { interactive = false, playable = false, disabled = false, style = '' } = options
  const classes = ['card', `card--${card.color}`, `card--${card.type}`]
  if (playable) classes.push('is-playable')
  const styleAttribute = style ? ` style="${style}"` : ''

  if (!interactive) {
    return `<div class="${classes.join(' ')}"${styleAttribute} aria-hidden="true">${cardInner(card)}</div>`
  }

  return `<button type="button" class="${classes.join(' ')}"${styleAttribute} data-card-id="${card.id}" aria-label="${
    escapeHtml(cardAriaLabel(card))
  }"${disabled ? ' disabled' : ''}>${cardInner(card)}</button>`
}

function cardInner(card: Card): string {
  const wheel = '<span class="card__wheel"></span>'
  const corner = card.type === 'wild' ? '✦' : cardGlyph(card)
  let center = `<span class="card__glyph">${cardGlyph(card)}</span>`
  if (card.type === 'wild') center = wheel
  if (card.type === 'wild-draw-four') center = `${wheel}<span class="card__badge">+4</span>`

  return `
    <span class="card__corner" aria-hidden="true">${corner}</span>
    <span class="card__emblem" aria-hidden="true">${center}</span>
    <span class="card__corner card__corner--end" aria-hidden="true">${corner}</span>
  `
}

/** Decorative cards above the setup form. */
function renderSetupFan(): string {
  const cards: Card[] = [
    { id: 'fan-1', color: 'red', type: 'number', value: 7 },
    { id: 'fan-2', color: 'yellow', type: 'skip', value: null },
    { id: 'fan-3', color: 'wild', type: 'wild', value: null },
    { id: 'fan-4', color: 'green', type: 'reverse', value: null },
    { id: 'fan-5', color: 'blue', type: 'draw-two', value: null },
  ]
  return `<div class="setup__fan">${cards
    .map((card, index) =>
      renderCard(card, {
        style: `--rot:${(index - 2) * 9}deg;--drop:${(index - 2) ** 2 * 5}px;animation-delay:-${index * 0.6}s`,
      }),
    )
    .join('')}</div>`
}

/** Position of a card within the fanned hand. */
function fanStyle(index: number, count: number): string {
  const offset = index - (count - 1) / 2
  const angle = Math.min(4, 30 / count)
  const curve = Math.min(2.2, 90 / count ** 2)
  return `--rot:${(offset * angle).toFixed(2)}deg;--drop:${(offset ** 2 * curve).toFixed(1)}px`
}

export function renderSetup(
  botCount: number,
  playerName: string,
  difficulty: Difficulty,
): string {
  return `
    <div class="setup">
      ${renderTopbar(false)}
      <main class="setup__panel">
        ${renderSetupFan()}
        <h1 class="setup__title">Wie viele Gegner?</h1>
        <p class="setup__hint">Wähle deinen Namen und 1 bis 3 Bots. Du beginnst die Runde.</p>
        <label class="setup__field">
          <span class="setup__field-label">Dein Name</span>
          <input
            class="name-input"
            data-name-input
            type="text"
            maxlength="16"
            value="${escapeHtml(playerName)}"
            placeholder="Du"
            autocomplete="off"
          />
        </label>
        <div class="bot-choices" role="radiogroup" aria-label="Anzahl der Bots">
          ${[1, 2, 3]
            .map(
              (count) => `
                <button
                  type="button"
                  class="bot-choice${count === botCount ? ' is-selected' : ''}"
                  data-action="set-bots"
                  data-count="${count}"
                  role="radio"
                  aria-checked="${count === botCount}"
                >
                  <span class="bot-choice__count">${count}</span>
                  <span class="bot-choice__label">${count === 1 ? 'Bot' : 'Bots'}</span>
                </button>
              `,
            )
            .join('')}
        </div>
        <div class="setup__field">
          <span class="setup__field-label">Schwierigkeit</span>
          <div class="difficulty" role="radiogroup" aria-label="Schwierigkeit">
            ${difficultyOption(
              'easy',
              'Leicht',
              'Bots spielen locker drauflos.',
              difficulty === 'easy',
            )}
            ${difficultyOption(
              'hard',
              'Schwer',
              'Bots nutzen Sonderkarten gezielt.',
              difficulty === 'hard',
            )}
          </div>
        </div>
        <button type="button" class="btn btn--primary setup__start" data-action="start-game">
          Spiel starten
        </button>
      </main>
    </div>
  `
}

export function renderApp(
  state: GameState,
  humanId: string,
  confirmRestart = false,
  notice = '',
): string {
  const human = findPlayer(state, humanId)
  const humanTurn = state.phase !== 'round-over' && currentPlayer(state).id === humanId
  const playableIds = new Set(
    humanTurn ? playableCards(state).map((card) => card.id) : [],
  )
  const hand = human ? sortHand(human.hand) : []

  return `
    <div class="table" data-color="${state.phase === 'choose-color' ? 'wild' : state.currentColor}">
      ${renderTopbar(true)}
      ${renderPlayfield(state, humanId, notice)}
      <section class="hand-area" aria-label="Deine Hand">
        <h2 class="sr-only">Deine Hand</h2>
        <div class="hand" style="--n:${Math.max(hand.length, 2)};--overlap:${hand.length > 14 ? -0.62 : hand.length > 9 ? -0.46 : -0.26}">
          ${hand
            .map((card, index) =>
              renderCard(card, {
                interactive: true,
                playable: playableIds.has(card.id),
                disabled: !playableIds.has(card.id),
                style: fanStyle(index, hand.length),
              }),
            )
            .join('')}
        </div>
        <p class="hand-label">Deine Hand · ${hand.length} Karten</p>
      </section>
      ${renderOverlays(state, humanId, confirmRestart)}
    </div>
  `
}

function difficultyOption(
  value: Difficulty,
  name: string,
  hint: string,
  selected: boolean,
): string {
  return `
    <button
      type="button"
      class="difficulty__option${selected ? ' is-selected' : ''}"
      data-action="set-difficulty"
      data-difficulty="${value}"
      role="radio"
      aria-checked="${selected}"
    >
      <span class="difficulty__name">${name}</span>
      <span class="difficulty__hint">${hint}</span>
    </button>
  `
}

function renderTopbar(showRestart: boolean): string {
  return `
    <header class="topbar">
      <div class="brand">
        <span class="brand__mark" aria-hidden="true">t</span>
        <h1>tres</h1>
      </div>
      <div class="topbar__right">
        <p class="topbar__tagline">Kartenfarben-Duell</p>
        ${
          showRestart
            ? '<button type="button" class="btn btn--small" data-action="request-restart">Neustart</button>'
            : ''
        }
      </div>
    </header>
  `
}

type Seat = 'left' | 'top' | 'right'

/**
 * Seats around the human player at the bottom: one opponent sits opposite,
 * two sit left and right, three fill left, opposite and right.
 */
function opponentSeats(count: number): Seat[] {
  if (count === 1) return ['top']
  if (count === 2) return ['left', 'right']
  return ['left', 'top', 'right']
}

function renderPlayfield(
  state: GameState,
  humanId: string,
  notice: string,
): string {
  const opponents = state.players.filter((player) => player.id !== humanId).slice(0, 3)
  const seats = opponentSeats(opponents.length)

  return `
    <section class="playfield" aria-label="Spieltisch">
      ${seats
        .map((seat, index) => {
          const opponent = opponents[index]
          return opponent
            ? `<div class="seat seat--${seat}">${renderOpponent(opponent, state)}</div>`
            : ''
        })
        .join('')}
      <div class="table-center">
        <div class="center-stage">
          <div class="direction${state.direction === -1 ? ' direction--reverse' : ''}" aria-hidden="true"></div>
          ${renderPiles(state)}
        </div>
        <p class="status">${escapeHtml(statusText(state, humanId, notice))}</p>
        ${renderActions(state, humanId)}
      </div>
    </section>
  `
}

function renderOpponent(player: GameState['players'][number], state: GameState): string {
  const active = state.phase !== 'round-over' && currentPlayer(state).id === player.id
  const shown = Math.min(player.hand.length, 8)
  const backs = Array.from(
    { length: shown },
    (_, index) =>
      `<span class="card-back" style="transform:rotate(${(index - (shown - 1) / 2) * 6}deg)"></span>`,
  ).join('')

  return `
    <article class="opponent${active ? ' is-active' : ''}" data-player-id="${player.id}" data-cards="${player.hand.length}">
      <div class="opponent__head">
        <span class="opponent__avatar" aria-hidden="true">${escapeHtml(player.name.charAt(0))}</span>
        <span class="opponent__name">${escapeHtml(player.name)}</span>
        <span class="opponent__count">${player.hand.length}<span class="sr-only"> Karten</span></span>
      </div>
      <div class="opponent__backs" aria-hidden="true">${backs}</div>
    </article>
  `
}

/** Stable, slightly crooked angle per card, so the pile looks thrown. */
function tilt(card: Card): number {
  let hash = 0
  for (const char of card.id) hash = (hash * 31 + char.charCodeAt(0)) % 997
  return (hash % 25) - 12
}

function renderPiles(state: GameState): string {
  const top = topCard(state)
  const choosingColor = state.phase === 'choose-color'
  const stack = state.discardPile
    .slice(-4)
    .map((card) => renderCard(card, { style: `--tilt:${tilt(card)}deg` }))
    .join('')
  return `
    <div class="piles">
      <div class="pile">
        <div class="card-back card-back--pile">
          <span class="card-back__count">${state.drawPile.length}</span>
        </div>
        <span class="pile__label">Stapel</span>
      </div>
      <div class="pile">
        <div class="discard" data-top="${top.id}">${stack}</div>
        <span class="pile__label">Ablage</span>
      </div>
      <div class="pile">
        <span class="color-chip color-chip--${choosingColor ? 'wild' : state.currentColor}">
          <span>${choosingColor ? 'Offen' : COLOR_LABELS[state.currentColor]}</span>
        </span>
        <span class="pile__label">Farbe</span>
      </div>
    </div>
  `
}

export function statusText(state: GameState, humanId: string, notice = ''): string {
  const text = turnText(state, humanId)
  if (state.phase === 'playing' && state.pendingCallId === humanId) {
    return 'Nur noch eine Karte: Rufe „Tres!“'
  }
  return notice ? `${notice} ${text}` : text
}

function turnText(state: GameState, humanId: string): string {
  if (state.phase === 'round-over') {
    const winner = state.winnerId ? findPlayer(state, state.winnerId) : undefined
    return winner ? `${winner.name} hat die Runde gewonnen!` : 'Runde beendet.'
  }

  const player = currentPlayer(state)

  if (state.phase === 'choose-color') {
    return player.id === humanId
      ? 'Wähle eine Farbe für deine Wild-Karte.'
      : `${player.name} wählt eine Farbe …`
  }

  if (player.id !== humanId) {
    return `${player.name} ist dran …`
  }

  if (state.pendingPenalty) {
    return `Offene Strafe: ${state.pendingPenalty.amount} Karten — stapeln oder aufnehmen.`
  }

  if (state.drawnCardId) {
    return 'Die gezogene Karte passt — lege sie oder beende den Zug.'
  }

  if (playableCards(state).length === 0) {
    return 'Keine passende Karte — ziehe eine Karte.'
  }

  return 'Du bist dran.'
}

function renderActions(state: GameState, humanId: string): string {
  // The container is always rendered so the table does not jump when
  // buttons appear or disappear.
  const buttons = state.phase === 'playing' ? actionButtons(state, humanId) : ''
  return buttons
    ? `<div class="actions">${buttons}</div>`
    : '<div class="actions" aria-hidden="true"></div>'
}

function actionButtons(state: GameState, humanId: string): string {
  const call =
    state.pendingCallId === humanId
      ? '<button type="button" class="btn btn--call" data-action="call-tres">Tres!</button>'
      : ''
  if (currentPlayer(state).id !== humanId) return call

  if (state.pendingPenalty) {
    return `
      ${call}
      <button type="button" class="btn btn--primary" data-action="take-penalty">
        Strafe aufnehmen (${state.pendingPenalty.amount} Karten)
      </button>
    `
  }

  const drawDisabled = !canDraw(state)
  const endTurn = state.drawnCardId
    ? '<button type="button" class="btn" data-action="end-turn">Zug beenden</button>'
    : ''

  return `
    ${call}
    <button type="button" class="btn" data-action="draw"${drawDisabled ? ' disabled' : ''}>
      Karte ziehen
    </button>
    ${endTurn}
  `
}

function renderOverlays(
  state: GameState,
  humanId: string,
  confirmRestart: boolean,
): string {
  if (confirmRestart) {
    return `
      <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="restart-title">
        <div class="dialog">
          <h2 id="restart-title">Partie neu starten?</h2>
          <p class="dialog__text">Der aktuelle Fortschritt dieser Runde geht verloren.</p>
          <div class="dialog__actions">
            <button type="button" class="btn" data-action="cancel-restart">Abbrechen</button>
            <button type="button" class="btn btn--primary" data-action="confirm-restart">Neustart</button>
          </div>
        </div>
      </div>
    `
  }

  if (state.phase === 'choose-color' && state.colorChooserId === humanId) {
    return `
      <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="color-title">
        <div class="dialog">
          <h2 id="color-title">Farbe wählen</h2>
          <div class="color-choices">
            ${COLORS.map(
              (color) => `
                <button type="button" class="color-choice color-choice--${color}" data-action="choose-color" data-color="${color}">
                  <span>${COLOR_LABELS[color]}</span>
                </button>
              `,
            ).join('')}
          </div>
        </div>
      </div>
    `
  }

  if (state.phase === 'round-over') {
    const winner = state.winnerId ? findPlayer(state, state.winnerId) : undefined
    return `
      <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="winner-title">
        <div class="dialog">
          <h2 id="winner-title">Runde beendet</h2>
          <p class="winner">${escapeHtml(winner?.name ?? 'Niemand')} gewinnt!</p>
          <div class="dialog__actions">
            <button type="button" class="btn btn--primary" data-action="new-round">Neue Runde</button>
            <button type="button" class="btn" data-action="change-setup">Setup ändern</button>
          </div>
        </div>
      </div>
    `
  }

  return ''
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
