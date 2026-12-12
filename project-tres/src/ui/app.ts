import type { Color } from '../game/cards'
import {
  chooseColor,
  createGame,
  currentPlayer,
  drawCard,
  endTurn,
  playCard,
  takePenalty,
  type GameState,
} from '../game/game'
import { chooseBotAction, chooseBotColor, type Difficulty } from './bot'
import { renderApp, renderSetup, statusText } from './templates'

const HUMAN_ID = 'player-0'
const DEFAULT_BOT_COUNT = 2
const BOT_DELAY_MS = 700
const DEFAULT_PLAYER_NAME = 'Du'
const BOT_NAMES = [
  'Mira',
  'Jonas',
  'Lena',
  'Finn',
  'Aylin',
  'Noah',
  'Clara',
  'Emil',
  'Mia',
  'Oskar',
  'Zoe',
  'Levi',
]

export function mountGame(root: HTMLElement): void {
  let botCount = DEFAULT_BOT_COUNT
  let playerName = DEFAULT_PLAYER_NAME
  let difficulty: Difficulty = 'easy'
  let screen: 'setup' | 'game' = 'setup'
  let state = createGame({ playerNames: [playerName, ...randomBotNames(botCount, playerName)] })
  let botTimer: number | null = null
  let confirmRestart = false

  // Persistent live region: the visible status is re-rendered on every
  // state change, but screen readers only announce text updates that
  // happen inside a node that stays in the document.
  const announcer = document.createElement('p')
  announcer.className = 'sr-only'
  announcer.setAttribute('aria-live', 'polite')
  announcer.setAttribute('aria-atomic', 'true')
  document.body.append(announcer)
  let announcedStatus = ''

  root.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-action], [data-card-id]',
    )
    if (!target) return

    const setupAction = target.dataset.action
    if (setupAction === 'set-bots') {
      const count = Number(target.dataset.count)
      if (count >= 1 && count <= 3) {
        botCount = count
        // Update the selection in place instead of re-rendering the screen.
        root.querySelectorAll<HTMLElement>('.bot-choice').forEach((choice) => {
          const selected = choice.dataset.count === String(count)
          choice.classList.toggle('is-selected', selected)
          choice.setAttribute('aria-checked', String(selected))
        })
      }
      return
    }
    if (setupAction === 'set-difficulty') {
      const value = target.dataset.difficulty
      if (value === 'easy' || value === 'hard') {
        difficulty = value
        root.querySelectorAll<HTMLElement>('.difficulty__option').forEach((option) => {
          const selected = option.dataset.difficulty === value
          option.classList.toggle('is-selected', selected)
          option.setAttribute('aria-checked', String(selected))
        })
      }
      return
    }
    if (setupAction === 'start-game') {
      const input = root.querySelector<HTMLInputElement>('[data-name-input]')
      const typedName = (input?.value ?? playerName).trim().slice(0, 16)
      playerName = typedName || DEFAULT_PLAYER_NAME
      startRound()
      return
    }
    if (setupAction === 'change-setup') {
      clearBotTimer()
      screen = 'setup'
      render()
      return
    }

    if (screen !== 'game') return

    const cardId = target.dataset.cardId
    if (cardId) {
      if (target instanceof HTMLButtonElement && target.disabled) return
      update(() => playCard(state, cardId))
      return
    }

    switch (target.dataset.action) {
      case 'new-round':
        startRound()
        break
      case 'request-restart':
        confirmRestart = true
        clearBotTimer()
        render()
        break
      case 'cancel-restart':
        confirmRestart = false
        render()
        scheduleBot()
        break
      case 'confirm-restart':
        confirmRestart = false
        startRound()
        break
      case 'draw':
        update(() => drawCard(state))
        break
      case 'end-turn':
        update(() => endTurn(state))
        break
      case 'take-penalty':
        update(() => takePenalty(state))
        break
      case 'choose-color': {
        const color = target.dataset.color as Color | undefined
        if (color) update(() => chooseColor(state, color))
        break
      }
    }
  })

  root.addEventListener('input', (event) => {
    const target = event.target as HTMLInputElement
    if (target.matches('[data-name-input]')) {
      playerName = target.value
    }
  })

  function clearBotTimer(): void {
    if (botTimer !== null) {
      window.clearTimeout(botTimer)
      botTimer = null
    }
  }

  function startRound(): void {
    clearBotTimer()
    confirmRestart = false
    state = createGame({ playerNames: [playerName, ...randomBotNames(botCount, playerName)] })
    lastTopCardId = state.discardPile.at(-1)?.id ?? ''
    announcedStatus = ''
    screen = 'game'
    render()
    scheduleBot()
  }

  function update(nextState: () => GameState): void {
    clearBotTimer()
    try {
      state = nextState()
    } catch (error) {
      console.error(error)
      return
    }
    render()
    scheduleBot()
  }

  let lastTopCardId = state.discardPile.at(-1)?.id ?? ''

  function render(): void {
    if (screen === 'setup') {
      root.innerHTML = renderSetup(
        botCount,
        playerName === DEFAULT_PLAYER_NAME ? '' : playerName,
        difficulty,
      )
      if (announcedStatus !== 'Spielvorbereitung') {
        announcedStatus = 'Spielvorbereitung'
        announcer.textContent = 'Spielvorbereitung: Wähle 1 bis 3 Bots.'
      }
      return
    }

    const topCardId = state.discardPile.at(-1)?.id ?? ''
    const animateDiscard = topCardId !== lastTopCardId
    lastTopCardId = topCardId
    root.innerHTML = renderApp(state, HUMAN_ID, animateDiscard, confirmRestart)
    const status = confirmRestart ? 'Neustart bestätigen?' : statusText(state, HUMAN_ID)
    if (status !== announcedStatus) {
      announcedStatus = status
      announcer.textContent = status
    }
  }

  function scheduleBot(): void {
    if (confirmRestart || botTimer !== null || state.phase === 'round-over') return

    if (state.phase === 'choose-color') {
      if (state.colorChooserId === HUMAN_ID) return
      botTimer = window.setTimeout(() => {
        botTimer = null
        update(() => chooseColor(state, chooseBotColor(state, difficulty)))
      }, BOT_DELAY_MS)
      return
    }

    if (currentPlayer(state).id === HUMAN_ID) return

    botTimer = window.setTimeout(() => {
      botTimer = null
      botStep()
    }, BOT_DELAY_MS)
  }

  function botStep(): void {
    if (state.phase !== 'playing' || currentPlayer(state).id === HUMAN_ID) {
      render()
      scheduleBot()
      return
    }

    const action = chooseBotAction(state, difficulty)
    if (action.type === 'play') {
      update(() => playCard(state, action.cardId))
    } else if (action.type === 'draw') {
      update(() => drawCard(state))
    } else {
      update(() => takePenalty(state))
    }
  }

  render()
}

function randomBotNames(count: number, playerName: string): string[] {
  const pool = BOT_NAMES.filter(
    (name) => name.toLowerCase() !== playerName.trim().toLowerCase(),
  )
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = pool[i]
    pool[i] = pool[j]
    pool[j] = swap
  }
  return pool.slice(0, count)
}
