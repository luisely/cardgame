import type { PointerEvent } from 'react'

/** Degrees a card leans at its edges. */
const MAX_TILT = 26

/**
 * Leans a foil card towards the mouse and moves its light along. Writes to the element
 * directly: this runs on every mouse move, too often for React to render.
 *
 * Mouse only. On a touch screen the finger covers the card, and it would stay leaning.
 */
export function tiltFoil(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return
  const { style } = event.currentTarget
  const box = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - box.x) / box.width
  const y = (event.clientY - box.y) / box.height
  style.setProperty('--foil-x', `${Math.round(x * 100)}%`)
  style.setProperty('--foil-y', `${Math.round(y * 100)}%`)
  style.setProperty('--tilt-x', `${((0.5 - y) * MAX_TILT).toFixed(1)}deg`)
  style.setProperty('--tilt-y', `${((x - 0.5) * MAX_TILT).toFixed(1)}deg`)
}

/** Back to rest. */
export function resetFoil(event: PointerEvent<HTMLElement>) {
  for (const name of ['--foil-x', '--foil-y', '--tilt-x', '--tilt-y']) {
    event.currentTarget.style.removeProperty(name)
  }
}
