import type { Color } from '../game/cards'
import {
  callTres,
  chooseColor,
  closeCallWindow,
  createGame,
  currentPlayer,
  drawCard,
  endTurn,
  playCard,
  takePenalty,
  type GameState,
} from '../game/game'
import { chooseBotAction, chooseBotColor, type Difficulty } from './bot'
import { attachTilt, captureLayout, celebrate, playEffects } from './effects'
import { renderApp, renderSetup, statusText } from './templates'

const HUMAN_ID = 'player-0'
const DEFAULT_BOT_COUNT = 2
const BOT_DELAY_MS = 700
/** Extra time the human gets to call "Tres!" before play goes on. */
const CALL_WINDOW_MS = 2500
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
  let notice = ''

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
      takeTurn(() => playCard(state, cardId))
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
        takeTurn(() => drawCard(state))
        break
      case 'end-turn':
        takeTurn(() => endTurn(state))
        break
      case 'take-penalty':
        takeTurn(() => takePenalty(state))
        break
      case 'call-tres':
        update(() => callTres(state), 'Du rufst „Tres!“')
        break
      case 'choose-color': {
        const color = target.dataset.color as Color | undefined
        if (color) update(() => chooseColor(state, color))
        break
      }
    }
  })

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && confirmRestart) {
      confirmRestart = false
      render()
      scheduleBot()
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
    notice = ''
    state = createGame({ playerNames: [playerName, ...randomBotNames(botCount, playerName)] })
    dealPending = true
    announcedStatus = ''
    screen = 'game'
    render()
    scheduleBot()
  }

  /** A turn action by the human, which also closes an open call window. */
  function takeTurn(action: () => GameState): void {
    if (state.pendingCallId === null) {
      update(action)
      return
    }
    const forgot = forgottenCallNotice()
    state = closeCallWindow(state)
    // The penalty cards can make the action illegal (drawing, for example).
    update(action, forgot)
  }

  function forgottenCallNotice(): string {
    return '„Tres!“ vergessen: 2 Strafkarten.'
  }

  function update(nextState: () => GameState, message = ''): void {
    clearBotTimer()
    notice = message
    try {
      state = nextState()
    } catch (error) {
      console.error(error)
    }
    render()
    scheduleBot()
  }

  let dealPending = false
  let shownPhase = state.phase
  let shownDialog = ''
  attachTilt(root)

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

    const layout = captureLayout(root)
    const focused = focusSelector()
    root.innerHTML = renderApp(state, HUMAN_ID, confirmRestart, notice)
    restoreFocus(focused)
    const overlay = root.querySelector('.overlay')
    const dialog = overlay?.querySelector('h2')?.textContent ?? ''
    if (dialog !== shownDialog) overlay?.classList.add('is-new')
    shownDialog = dialog
    playEffects(root, layout, dealPending)
    dealPending = false
    if (state.phase === 'round-over' && shownPhase !== 'round-over') celebrate()
    shownPhase = state.phase
    const status = confirmRestart
      ? 'Neustart bestätigen?'
      : statusText(state, HUMAN_ID, notice)
    if (status !== announcedStatus) {
      announcedStatus = status
      announcer.textContent = status
    }
  }

  /** Remembers the focused control, because rendering replaces every node. */
  function focusSelector(): string {
    const element = document.activeElement
    if (!(element instanceof HTMLElement) || !root.contains(element)) return ''
    const { cardId, action, color } = element.dataset
    if (cardId) return `[data-card-id="${cardId}"]`
    if (!action) return ''
    return color ? `[data-color="${color}"]` : `[data-action="${action}"]`
  }

  function restoreFocus(previous: string): void {
    const dialog = root.querySelector<HTMLElement>('.overlay')
    // Everything behind an open dialog is not reachable.
    root
      .querySelectorAll<HTMLElement>('.table > :not(.overlay)')
      .forEach((element) => (element.inert = dialog !== null))

    const scope = dialog ?? root
    const target =
      scope.querySelector<HTMLElement>('[data-action="call-tres"]') ??
      (previous ? scope.querySelector<HTMLElement>(previous) : null) ??
      dialog?.querySelector<HTMLElement>('button')
    target?.focus({ preventScroll: true })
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

    if (state.pendingCallId === HUMAN_ID) {
      botTimer = window.setTimeout(() => {
        botTimer = null
        const forgot = forgottenCallNotice()
        update(() => closeCallWindow(state), forgot)
      }, CALL_WINDOW_MS)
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
      // Bots always call correctly, right when they play the card.
      const next = playCard(state, action.cardId)
      const called = next.pendingCallId !== null
      const message = called ? `${currentPlayer(state).name} ruft „Tres!“` : ''
      update(() => callTres(next), message)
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
