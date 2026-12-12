/**
 * Table animations. The screen is re-rendered as a whole, so the positions
 * are measured before rendering and the new nodes are animated from there.
 */

export interface Layout {
  hand: Map<string, DOMRect>
  seats: Map<string, { rect: DOMRect; count: number }>
  topCardId: string
}

const EASE = 'cubic-bezier(0.2, 0.9, 0.25, 1)'
const FLIGHT_MS = 420

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function captureLayout(root: HTMLElement): Layout {
  const hand = new Map<string, DOMRect>()
  root.querySelectorAll<HTMLElement>('.hand [data-card-id]').forEach((card) => {
    hand.set(card.dataset.cardId!, card.getBoundingClientRect())
  })

  const seats: Layout['seats'] = new Map()
  root.querySelectorAll<HTMLElement>('[data-player-id]').forEach((seat) => {
    seats.set(seat.dataset.playerId!, {
      rect: seat.getBoundingClientRect(),
      count: Number(seat.dataset.cards),
    })
  })

  return {
    hand,
    seats,
    topCardId: root.querySelector<HTMLElement>('[data-top]')?.dataset.top ?? '',
  }
}

/** Offset that places `element` where `from` was. */
function travel(element: Element, from: DOMRect): Keyframe {
  const to = element.getBoundingClientRect()
  const x = from.left + from.width / 2 - (to.left + to.width / 2)
  const y = from.top + from.height / 2 - (to.top + to.height / 2)
  return { translate: `${x}px ${y}px` }
}

export function playEffects(root: HTMLElement, before: Layout, deal: boolean): void {
  if (reducedMotion()) return

  const drawPile = root.querySelector('.card-back--pile')?.getBoundingClientRect()
  const top = root.querySelector<HTMLElement>('[data-top]')

  // The played card travels from the hand or the opponent's seat to the pile.
  if (!deal && top && before.topCardId && top.dataset.top !== before.topCardId) {
    const fromHand = before.hand.get(top.dataset.top!)
    const playedBy = [...root.querySelectorAll<HTMLElement>('[data-player-id]')]
      .map((seat) => ({ old: before.seats.get(seat.dataset.playerId!), seat }))
      .find(({ old, seat }) => old && Number(seat.dataset.cards) < old.count)
    const source = fromHand ?? playedBy?.old?.rect
    const card = top.querySelector<HTMLElement>('.card:last-child')
    if (source && card) {
      card.animate(
        [
          { ...travel(card, source), scale: fromHand ? '1.1' : '0.4', rotate: '-200deg' },
          { scale: '1.16', offset: 0.8 },
          { translate: '0px 0px', scale: '1' },
        ],
        { duration: FLIGHT_MS, easing: EASE },
      )
    }
  }

  // Cards in hand slide to their new place; new ones fly in from the deck.
  let incoming = 0
  root.querySelectorAll<HTMLElement>('.hand [data-card-id]').forEach((card) => {
    const old = before.hand.get(card.dataset.cardId!)
    if (old && !deal) {
      card.animate([travel(card, old), { translate: '0px 0px' }], {
        duration: 260,
        easing: EASE,
      })
      return
    }
    if (!drawPile) return
    const delay = incoming++ * 90
    fly(drawPile, card.getBoundingClientRect(), delay)
    // Stay hidden until the flying copy has arrived.
    card.animate([{ opacity: 0 }, { opacity: 0 }], { duration: delay + FLIGHT_MS })
  })

  root.querySelectorAll<HTMLElement>('[data-player-id]').forEach((seat) => {
    const old = before.seats.get(seat.dataset.playerId!)
    const gained = Number(seat.dataset.cards) - (deal || !old ? 0 : old.count)
    if (!drawPile || gained <= 0) return
    for (let i = 0; i < Math.min(gained, 7); i++) {
      fly(drawPile, seat.getBoundingClientRect(), i * 90, 0.45)
    }
  })
}

/** A face-down card flying from one rectangle to another. */
function fly(from: DOMRect, to: DOMRect, delay: number, endScale = 1): void {
  const flyer = document.createElement('div')
  flyer.className = 'card-back flyer'
  flyer.setAttribute('aria-hidden', 'true')
  Object.assign(flyer.style, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
  })
  document.body.append(flyer)

  const x = to.left + to.width / 2 - (from.left + from.width / 2)
  const y = to.top + to.height / 2 - (from.top + from.height / 2)
  const animation = flyer.animate(
    [
      { translate: '0px 0px', rotate: '0deg', scale: '1' },
      { translate: `${x}px ${y}px`, rotate: '360deg', scale: String(endScale) },
    ],
    { duration: FLIGHT_MS, delay, easing: EASE, fill: 'forwards' },
  )
  animation.onfinish = () => flyer.remove()
}

export function celebrate(): void {
  if (reducedMotion()) return
  const colors = ['#ff4d67', '#ffc62e', '#22c983', '#3d8bff', '#b18cff']
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement('span')
    piece.className = 'confetti'
    piece.setAttribute('aria-hidden', 'true')
    piece.style.left = `${Math.random() * 100}vw`
    piece.style.background = colors[i % colors.length]
    document.body.append(piece)
    const animation = piece.animate(
      [
        { translate: '0px 0px', rotate: '0deg' },
        {
          translate: `${(Math.random() - 0.5) * 240}px ${window.innerHeight + 40}px`,
          rotate: `${Math.random() * 900}deg`,
        },
      ],
      {
        duration: 1800 + Math.random() * 1600,
        delay: Math.random() * 500,
        easing: 'cubic-bezier(0.3, 0.2, 0.7, 1)',
        fill: 'backwards',
      },
    )
    animation.onfinish = () => piece.remove()
  }
}

/** Playable cards lean towards the pointer. */
export function attachTilt(root: HTMLElement): void {
  root.addEventListener('pointermove', (event) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>('.hand .is-playable')
    if (!card) return
    const rect = card.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    card.style.setProperty('--ry', `${x * 24}deg`)
    card.style.setProperty('--rx', `${y * -18}deg`)
  })
}
