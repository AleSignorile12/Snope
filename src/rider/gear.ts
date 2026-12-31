import * as THREE from 'three'
import { boardTexture, type BoardId, type Ride } from './board'
import type { Suit } from './tailor/tailor'
import { paint } from './paint'
import type { Print } from './pose'
import { plank } from './plank'
import { PLAIN, shapeOf, type Shapes } from './shapes'

/** What the rider stands on: the board and the pair of skis, one of them showing. */
export class Gear {
  readonly board = new THREE.Group()
  readonly skis = new THREE.Group()
  readonly ski = [new THREE.Group(), new THREE.Group()]
  /** Longer or shorter than the plain one: grabs reach for where the ends really are. */
  reach: Record<Ride, number> = { board: 1, skis: 1 }
  private paint = paint('#ffffff', boardTexture('gates'))
  readonly deck: THREE.Mesh
  readonly blades: THREE.Mesh[]
  readonly boots: THREE.Mesh
  readonly bindings: THREE.Mesh[]
  private shapes: Partial<Shapes> = {}

  constructor(cloth: THREE.Material) {
    const mesh = (m: THREE.Material) => new THREE.Mesh(new THREE.BufferGeometry(), m)
    this.deck = mesh(this.paint)
    this.deck.position.y = 0.08
    this.boots = mesh(cloth)
    this.board.add(this.deck, this.boots)
    this.blades = this.ski.map(() => mesh(this.paint))
    this.bindings = this.ski.map(() => mesh(cloth))
    this.ski.forEach((one, i) => {
      const blade = this.blades[i]
      blade.position.set(0, 0.06, 0.06)
      blade.scale.set(1.4, 1, 0.8)
      blade.rotation.y = Math.PI / 2
      one.add(blade, this.bindings[i])
      this.skis.add(one)
    })
    this.shape(PLAIN)
  }

  graphic(id: BoardId) {
    this.paint.uniforms.uGraphic.value = boardTexture(id)
  }

  shape(next: Shapes) {
    if (next.board !== this.shapes.board) {
      const s = shapeOf('board', next.board)
      this.deck.geometry.dispose()
      this.deck.geometry = plank(s, { from: -0.022, to: 0.022 })
      this.reach.board = s.half / shapeOf('board', PLAIN.board).half
    }
    if (next.skis !== this.shapes.skis) {
      const s = shapeOf('skis', next.skis)
      this.blades[0].geometry.dispose()
      this.blades.forEach((b, i) => (b.geometry = i ? this.blades[0].geometry : plank(s, { from: -0.018, to: 0.018 })))
      this.reach.skis = s.half / shapeOf('skis', PLAIN.skis).half
    }
    this.shapes = { ...next }
  }

  boot({ boardBoots, skiBoots }: Suit) {
    this.boots.geometry = boardBoots
    this.bindings.forEach((b) => (b.geometry = skiBoots))
  }

  /** Where the board or skis are over the ground. Straight after a move, so it works out the place itself. */
  prints(ride: Ride): Print[] {
    const s = shapeOf(ride, this.shapes[ride] as never)
    return (ride === 'skis' ? this.ski : [this.board]).map((g) => {
      g.updateWorldMatrix(true, false)
      const e = g.matrixWorld.elements
      // The board lies along its x, a ski along its z, and the soles are a little above their middles.
      const [a, up] = ride === 'skis' ? [8, 0.042] : [0, 0.058]
      const flat = Math.hypot(e[a], e[a + 2]) || 1
      const long = ride === 'skis' ? 1.4 : 1
      return { x: e[12] + e[4] * up, y: e[13] + e[5] * up, z: e[14] + e[6] * up, dx: e[a] / flat, dz: e[a + 2] / flat, half: s.half * 0.86 * long * flat, wide: (s.waist + s.flare * 0.5) * (ride === 'skis' ? 0.8 : 1) }
    })
  }

  /** The part of the sole that lies on the snow, before the ends turn up: half its length and width, its height, and where its middle is. */
  sole(ride: Ride) {
    const s = shapeOf(ride, this.shapes[ride] as never)
    const skis = ride === 'skis'
    const flat = Math.max(0.45, s.bend) * s.half
    return { long: flat * (skis ? 1.4 : 1), wide: (s.waist + s.flare * 0.4) * (skis ? 0.8 : 1), sole: skis ? 0.042 : 0.058, mid: skis ? 0.06 : 0 }
  }

  show(ride: Ride) {
    this.board.visible = ride === 'board'
    this.skis.visible = ride === 'skis'
  }
}
