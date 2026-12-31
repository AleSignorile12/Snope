import { paletteFor, type PlaceId } from '../look/places'
import type { TimeId } from '../look/palettes'
import { layout } from '../world/layout'
import { EDGE, height, mountain, onLake, pathX, sideX } from '../world/terrain'

/** Metres to one map pixel. */
const M = 10
const LAND = new Map<string, HTMLCanvasElement>()

/** The mountain from above, summit on the left. Drawn once per place and light. */
function land(place: PlaceId, time: TimeId) {
  const key = place + time
  const known = LAND.get(key)
  if (known) return known
  const c = document.createElement('canvas')
  c.width = mountain.length / M
  c.height = (EDGE * 2) / M
  const g = c.getContext('2d')!
  const s = paletteFor(place, time).surfaces
  const dot = (x: number, z: number, colour: string, size = 1) => {
    g.fillStyle = colour
    g.fillRect(Math.round(-z / M - size / 2), Math.round((x + EDGE) / M - size / 2), size, size)
  }
  for (let px = 0; px < c.width; px++)
    for (let py = 0; py < c.height; py++) {
      const [x, z] = [py * M - EDGE, -px * M]
      // Banks that face away from the light are shaded, like on the slope.
      g.fillStyle = onLake(x, z) ? s.ice[0] : height(x + 16, z) - height(x - 16, z) > 7 ? s.snow[0] : s.snow[1]
      g.fillRect(px, py, 1, 1)
    }
  layout.trees.forEach((list) => list.forEach((m, i) => i % 2 || dot(m.elements[12], m.elements[14], s.foliage[1])))
  for (let z = 0; z > -mountain.length + 100; z -= M / 2) {
    dot(pathX(z), z, s.cap[1], 3)
    for (const run of mountain.runs) {
      const x = sideX(run, z)
      if (x !== null) dot(x, z, s.cap[1], 2)
    }
  }
  layout.towers.forEach((t) => dot(t.x, t.z, s.bark[0]))
  layout.houses.forEach((h) => dot(h.x, h.z, s.wood[1], 2))
  LAND.set(key, c)
  return c
}

/** Draws the map with what has been found, what hasn't, and where you are. */
export function drawMap(canvas: HTMLCanvasElement, place: PlaceId, time: TimeId, found: string[], you: { x: number; z: number }) {
  const base = land(place, time)
  canvas.width = base.width
  canvas.height = base.height
  const g = canvas.getContext('2d')!
  g.drawImage(base, 0, 0)
  const mark = (x: number, z: number, size: number, fill: string) => {
    const [px, py] = [Math.round(-z / M), Math.round((x + EDGE) / M)]
    g.fillStyle = '#1c1530'
    g.fillRect(px - size - 1, py - size - 1, size * 2 + 3, size * 2 + 3)
    g.fillStyle = fill
    g.fillRect(px - size, py - size, size * 2 + 1, size * 2 + 1)
  }
  for (const f of layout.finds) mark(f.x, f.z, 1, found.includes(f.name) ? '#f0b23c' : '#fff4df')
  // Off the map, the mark waits at the edge nearest to you.
  mark(Math.max(-EDGE + 30, Math.min(EDGE - 30, you.x)), Math.max(-mountain.length + 30, Math.min(-20, you.z)), 2, '#e0483e')
}
