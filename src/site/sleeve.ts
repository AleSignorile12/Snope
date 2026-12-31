import { COVER, coverOf, paintCover } from '../cabin/covers'

/** How far the record sticks out of its cover, in game pixels. */
const OUT = 11
const R = 11
export const TURNS = 8

/** The record that plays, half out of its cover. turn: 0 to TURNS, where the light on it is. */
export function paintSleeve(canvas: HTMLCanvasElement, id: string, turn: number) {
  if (canvas.width !== COVER + OUT) [canvas.width, canvas.height] = [COVER + OUT, COVER]
  const g = canvas.getContext('2d')!
  g.clearRect(0, 0, canvas.width, canvas.height)
  const [cx, cy, a] = [COVER + OUT - R - 0.5, COVER / 2 - 0.5, (turn / TURNS) * Math.PI]
  for (let y = 0; y < COVER; y++) for (let x = COVER; x < COVER + OUT; x++) {
    const [dx, dy] = [x - cx, y - cy]
    const d = Math.hypot(dx, dy)
    if (d > R) continue
    // Two bands of light across the grooves, opposite each other.
    const lit = Math.abs(Math.sin(Math.atan2(dy, dx) - a)) < 0.3
    g.fillStyle = d < 4 ? coverOf(id).back : d > 10 ? '#0b0818' : lit ? '#8d86b8' : Math.round(d) % 3 ? '#352b57' : '#4a3f73'
    g.fillRect(x, y, 1, 1)
  }
  g.drawImage(paintCover(id), 0, 0)
}

/** 72 is 1:12. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
