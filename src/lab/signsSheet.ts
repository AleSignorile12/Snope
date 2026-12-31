import { demoPose } from '../game/demo'
import type { TimeId } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { groundAt } from '../world/props'
import { signs } from '../world/signs'
import { Stage } from '../world/stage'
import { mountain, pathX, sideX } from '../world/terrain'

/** /lab?sheet=signs&place=alps&time=day: every signpost as you ride up to it, and a map: runs white, arrows red. */
export function signsSheet(app: HTMLElement, params: URLSearchParams) {
  const source = document.createElement('canvas')
  const stage = new Stage(source)
  stage.setPlace((params.get('place') ?? 'alps') as PlaceId)
  stage.setTime((params.get('time') ?? 'day') as TimeId)
  const [w, h, cols] = [480, 270, 5]
  stage.setSize(w, h, 2)
  const all = signs()
  const sheet = document.createElement('canvas')
  const top = 300
  ;[sheet.width, sheet.height] = [w * cols, top + h * Math.ceil(all.length / cols)]
  sheet.style.width = '100%'
  const g = sheet.getContext('2d')!
  g.fillStyle = '#28506e'
  g.fillRect(0, 0, sheet.width, top)
  const k = sheet.width / mountain.length
  const at = (x: number, z: number) => [-z * k, top / 2 + x * k * 1.4] as const
  g.fillStyle = '#fff'
  for (let z = 0; z > -mountain.length; z -= 3) for (const run of [null, ...mountain.runs]) {
    const x = run ? sideX(run, z) : pathX(z)
    if (x !== null) g.fillRect(...at(x, z), 3, 3)
  }
  g.lineWidth = 3
  all.forEach((s, i) => {
    const [px, py] = at(s.x, s.z)
    g.strokeStyle = '#ff5a48'
    for (const a of s.arrows) {
      g.beginPath()
      g.moveTo(px, py)
      g.lineTo(px + Math.cos(a.angle) * 26, py + Math.sin(a.angle) * 26)
      g.stroke()
    }
    g.fillStyle = '#ffd75e'
    g.fillRect(px - 4, py - 4, 8, 8)
    g.font = '18px sans-serif'
    g.fillText(String(i + 1), px - 6, py - 10)
    // A fork is seen from the main run, a way back from beside what was found.
    const [x, z] = s.arrows.length > 1 ? [pathX(s.z + 16), s.z + 16] : [s.x, s.z + 11]
    stage.render(i, { ...demoPose(0), x, z, y: groundAt(x, z), heading: 0, pitch: 0, carve: 0, crouch: 0, air: false, spin: 0, grab: 0, trailX: () => x })
    g.drawImage(source, (i % cols) * w, top + Math.floor(i / cols) * h, w, h)
    g.fillStyle = '#c00'
    g.fillText(`${i + 1}  ${Math.round(-s.z)} m`, (i % cols) * w + 8, top + Math.floor(i / cols) * h + 20)
  })
  app.append(sheet)
}
