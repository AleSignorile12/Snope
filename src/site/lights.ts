import type { TimeId } from '../look/palettes'
import type { Pose } from '../rider/pose'
import type { Stage } from '../world/stage'
import { glide } from './glide'
import { calm, slope } from './steps'

const box = document.getElementById('hours')!
const [under, over, curtain] = [...box.querySelectorAll('canvas')]
const pin = box.querySelector<HTMLElement>('.pin')!

/** The light section: the same live ride, while scrolling wipes one light away to show the next. */
export function hoursAt() {
  const room = box.offsetHeight - pin.offsetHeight
  const r = box.getBoundingClientRect()
  const p = room > 0 && !calm.matches ? Math.max(0, Math.min(1, (glide.y - scrollY - r.top) / room)) : 0
  const part = (a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)))
  const early = part(0.08, 0.42)
  const late = part(0.58, 0.92)
  const time: TimeId = early < 0.5 ? 'day' : late < 0.5 ? 'golden' : 'night'
  // Two lights are only needed while one is being wiped away.
  const [from, to, k]: [TimeId, TimeId, number] = late > 0 ? ['golden', 'night', late] : ['day', 'golden', early]
  return { p, time, from, to, k, seen: r.bottom > 0 && r.top < innerHeight, here: r.top < innerHeight / 2 && r.bottom > innerHeight / 2 }
}

const copy = (from: HTMLCanvasElement, to: HTMLCanvasElement) => {
  if (to.width !== from.width || to.height !== from.height) {
    to.width = from.width
    to.height = from.height
  }
  to.style.width = from.style.width
  to.style.height = from.style.height
  to.getContext('2d')!.drawImage(from, 0, 0)
}

/** Draws the section with the shared stage. The caller puts its own light back afterwards. */
export function drawHours(stage: Stage, canvas: HTMLCanvasElement, t: number, pose: Pose, base: TimeId) {
  const { from, to, k } = hoursAt()
  const wide = innerWidth >= 900
  stage.flight = null
  // The text sits beside the rider on wide and flat screens, below on upright ones.
  const flat = innerHeight <= 520
  stage.shift(flat ? -0.13 : wide ? (innerWidth < 1200 ? -0.18 : -0.1) : 0, flat || wide ? 0 : 0.17)
  const show = (time: TimeId, on: HTMLCanvasElement) => {
    stage.setTime(time)
    stage.render(t, pose)
    copy(canvas, on)
  }
  if (calm.matches) show(base, under)
  else {
    if (k > 0) show(to, under)
    if (k < 1) show(from, over)
  }
  over.style.visibility = !calm.matches && k < 1 ? 'visible' : 'hidden'
  over.style.clipPath = slope(k)
}

/** The same between any two lights, over the game's own picture: the old light lies on the sheet and is wiped away while everything keeps moving. */
export function drawTurn(stage: Stage, canvas: HTMLCanvasElement, sheet: HTMLCanvasElement, { from, to, k }: { from: TimeId; to: TimeId; k: number }, draw: () => void) {
  if (k > 0 && k < 1) {
    turns.set(sheet, (turns.get(sheet) ?? 0) + 1)
    stage.setTime(from)
    draw()
    copy(canvas, sheet)
    sheet.style.visibility = 'visible'
    sheet.style.clipPath = slope(k)
  }
  stage.setTime(k > 0 ? to : from)
  draw()
}
/** Holds the picture as it is, then wipes it away. Used when the landscape changes. */
export function wipeHours() {
  const { k } = hoursAt()
  // By day only the upper picture is kept up to date. The lower one may be old, or never drawn at all.
  copy(!calm.matches && k <= 0 ? over : under, curtain)
  const g = curtain.getContext('2d')!
  const { width: w, height: h } = curtain
  // The same stepped edge the section has right now.
  if (!calm.matches && k > 0 && k < 1)
    for (let i = 0, rows = 18; i < rows; i++) {
      const x = (Math.round(Math.max(0, Math.min(1, k * 1.4 - ((i + 1) / rows) * 0.4)) * 80) / 80) * w
      if (x < w) g.drawImage(over, x, (i * h) / rows, w - x, h / rows, x, (i * h) / rows, w - x, h / rows)
    }
  reveal(curtain)
}

const turns = new WeakMap<HTMLCanvasElement, number>()
/** Wipes a held picture away along the stepped slope. */
export function reveal(held: HTMLCanvasElement) {
  const turn = (turns.get(held) ?? 0) + 1
  turns.set(held, turn)
  held.style.clipPath = 'none'
  held.style.visibility = 'visible'
  // The first new picture can take a while. Counting starts after it, so the wipe never jumps.
  let from = 0
  let frames = 0
  const step = (now: number) => {
    if (turns.get(held) !== turn) return
    if (++frames <= 2) from = now
    const p = Math.min(1, (now - from) / 700)
    held.style.clipPath = slope(1 - (1 - p) ** 3)
    if (p < 1) requestAnimationFrame(step)
    else held.style.visibility = 'hidden'
  }
  requestAnimationFrame(step)
}

/** Snow slides over the live picture and stays, until reveal takes it away. For a cut between two pictures
    of the same thing: wiping one over the other would show it torn in half. */
export function cover(sheet: HTMLCanvasElement, snow: string, seconds: number) {
  const turn = (turns.get(sheet) ?? 0) + 1
  turns.set(sheet, turn)
  sheet.width = sheet.height = 1
  sheet.style.width = sheet.style.height = '100%'
  const g = sheet.getContext('2d')!
  g.fillStyle = snow
  g.fillRect(0, 0, 1, 1)
  sheet.style.clipPath = slope(0, 18, true)
  sheet.style.visibility = 'visible'
  const from = performance.now()
  const step = (now: number) => {
    if (turns.get(sheet) !== turn) return
    const p = Math.min(1, Math.max(0, now - from) / (seconds * 1000))
    sheet.style.clipPath = slope(p * p * (3 - 2 * p), 18, true)
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
