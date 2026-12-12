import type { Color } from '../game/cards'
import {
  chooseColor,
  createGame,
  currentPlayer,
  drawCard,
  endTurn,
  playCard,
  startNextRound,
  takePenalty,
  type GameState,
} from '../game/game'
import { chooseBotAction, chooseBotColor } from './placeholder-bot'
import { renderApp, renderSetup, statusText } from './templates'

const HUMAN_ID = 'player-0'
const DEFAULT_BOT_COUNT = 2
const BOT_DELAY_MS = 700

export function mountGame(root: HTMLElement): void {
  let botCount = DEFAULT_BOT_COUNT
  let screen: 'setup' | 'game' = 'setup'
  let state = createGame({ playerNames: playerNames(botCount) })
  let botTimer: number | null = null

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
        render()
      }
      return
    }
    if (setupAction === 'start-game') {
      startGame()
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
      case 'new-round':
        update(() => startNextRound(state))
        break
    }
  })

  function clearBotTimer(): void {
    if (botTimer !== null) {
      window.clearTimeout(botTimer)
      botTimer = null
    }
  }

  function startGame(): void {
    clearBotTimer()
    state = createGame({ playerNames: playerNames(botCount) })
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
      root.innerHTML = renderSetup(botCount)
      if (announcedStatus !== 'Spielvorbereitung') {
        announcedStatus = 'Spielvorbereitung'
        announcer.textContent = 'Spielvorbereitung: Wähle 1 bis 3 Bots.'
      }
      return
    }

    const topCardId = state.discardPile.at(-1)?.id ?? ''
    const animateDiscard = topCardId !== lastTopCardId
    lastTopCardId = topCardId
    root.innerHTML = renderApp(state, HUMAN_ID, animateDiscard)
    const status = statusText(state, HUMAN_ID)
    if (status !== announcedStatus) {
      announcedStatus = status
      announcer.textContent = status
    }
  }

  function scheduleBot(): void {
    if (botTimer !== null || state.phase === 'round-over') return

    if (state.phase === 'choose-color') {
      if (state.colorChooserId === HUMAN_ID) return
      botTimer = window.setTimeout(() => {
        botTimer = null
        update(() => chooseColor(state, chooseBotColor(state)))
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

    const action = chooseBotAction(state)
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

function playerNames(botCount: number): string[] {
  return ['Du', ...Array.from({ length: botCount }, (_, index) => `Bot ${index + 1}`)]
}
