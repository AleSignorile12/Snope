import type { Ride } from '../rider/board'
import { moves } from '../rider/moves'
import type { Pose } from '../rider/pose'
import { actPose, Preview } from '../rider/preview'
import { riderUniforms } from '../rider/paint'

/** /lab?sheet=tricks: the stance from four sides, then every grab and style move, for board and skis. */
export function trickSheet(app: HTMLElement) {
  riderUniforms.uLight.value.set(-0.5, 0.7, 0.5).normalize()
  riderUniforms.uLightTint.value.set('#fff6d8')
  riderUniforms.uShadeTint.value.set('#3a3566')
  const [w, h, cols, size] = [150, 130, 9, 2]
  const source = document.createElement('canvas')
  const view = new Preview(source, w, h)
  const all = document.createElement('canvas')
  const shots: [Ride, string, Pose, number][] = []
  const base = actPose({}, 3.3)
  const rides: Ride[] = ['board', 'skis']
  for (const ride of rides) {
    const add = (name: string, pose: Partial<Pose>, around = 0) => shots.push([ride, name, { ...base, crouch: 0, ...pose }, around])
    add('behind', {})
    add('right side', {}, 1.57)
    add('in front', {}, 3.14)
    add('turn left', { carve: -1 })
    add('turn right', { carve: 1 })
    add('tuck', { crouch: 0.6 })
    add('brake', { brake: 1 })
    add('switch', { spin: Math.PI })
    add('sitting', { sit: 1 })
    for (const [id, m] of moves) {
      if (m.ride !== ride) continue
      const root = m.tweak ? moves.find(([, o]) => o.held === id)![0] : id
      add(m.name, { move: root, tweak: m.tweak ? 1 : 0, grab: 1, air: true, y: 0.8 }, ride === 'board' ? 1.1 : 0.6)
    }
    while (shots.length % cols) add('', {})
  }
  all.width = w * size * cols
  all.height = h * size * (shots.length / cols)
  all.style.cssText = 'width:100%;image-rendering:pixelated'
  const g = all.getContext('2d')!
  g.imageSmoothingEnabled = false
  shots.forEach(([ride, name, pose, around], i) => {
    view.wear({ ride, board: 'gates' })
    view.draw(1, pose, around)
    const [x, y] = [(i % cols) * w * size, Math.floor(i / cols) * h * size]
    g.drawImage(source, x, y, w * size, h * size)
    g.fillStyle = '#1c1533'
    g.font = '700 22px sans-serif'
    g.fillText(name, x + 8, y + 24)
  })
  app.append(all)
}
