import { glide } from './glide'
import { calm } from './steps'

/** Where the window sits in gondola.svg (128 x 150), as brand/lift.mjs draws it. */
const HOLE = { x: 28, y: 46, w: 72, h: 54, W: 128, H: 150 }

const $ = (id: string) => document.getElementById(id)!
const lift = $('top')
const pin = lift.querySelector<HTMLElement>('.liftpin')!
const car = lift.querySelector<HTMLElement>('.car')!

// One small picture, a dot for a dot. As an SVG the browser drew it afresh, larger than the screen, at every step.
const drawn = new Image()
drawn.onload = () => $('cabin').querySelector('canvas')!.getContext('2d')!.drawImage(drawn, 0, 0, HOLE.W, HOLE.H)
drawn.src = new URL('../../brand/gondola.svg', import.meta.url).href

/** Lets the page pull back from the game until it is the window of a lift cabin. Returns how far out it is. */
export function pullOut(): number {
  // Fixed heights, not the window's: on a phone that one changes while the address bar slides away.
  const room = lift.offsetHeight - pin.offsetHeight
  const out = room > 0 && !calm.matches ? Math.max(0, Math.min(1, glide.y / room)) : 0
  const W = document.documentElement.clientWidth
  const H = car.offsetHeight
  // The picture is cropped to the window's shape while it shrinks. More goes from the top, to keep the rider in.
  const shape = HOLE.w / HOLE.h
  const cutX = W / H > shape ? (W - H * shape) / 2 : 0
  const cutY = W / H > shape ? 0 : H - W / shape
  const [w, h] = [W - 2 * cutX * out, H - cutY * out]
  const [left, top] = [cutX * out, cutY * 0.62 * out]

  const tall = W < 900 && H > 520
  // Final size and place of the whole cabin on the page.
  const cabinH = Math.min((tall ? 0.56 : 0.84) * H, ((tall ? 0.8 : 0.42) * W * HOLE.H) / HOLE.W)
  const scale = 1 - out * (1 - (cabinH * HOLE.h) / HOLE.H / (H - cutY))
  const midY = (H - cutY) / 2 + cutY * 0.62 - H / 2
  const goX = tall ? 0 : -0.24 * W
  const goY = (tall ? 0.07 * H + cabinH / 2 : 0.5 * H) - H / 2 - midY * scale

  const set = (k: string, v: string) => lift.style.setProperty(k, v)
  set('--out', out.toFixed(4))
  set('--scale', scale.toFixed(4))
  set('--go', `${(goX * out).toFixed(1)}px, ${(goY * out).toFixed(1)}px`)
  set('--crop', `${top.toFixed(1)}px ${left.toFixed(1)}px ${(H - top - h).toFixed(1)}px`)
  const cabin = $('cabin').style
  // Only stretched, never laid out again: scrolling stays light.
  cabin.transform = `translate(${left - (w * HOLE.x) / HOLE.w}px, ${top - (h * HOLE.y) / HOLE.h}px) scale(${w / HOLE.w}, ${h / HOLE.h})`
  cabin.visibility = out > 0.004 ? 'visible' : 'hidden'
  return out
}
