import * as THREE from 'three'
import { CLIP, HOOK, LINE, PALS, type HeliShown } from '../game/rescue'
import { RAMP } from '../look/palettes'
import { both, NO } from '../mascot/drawn'
import { ball, box as cube, cloth, dye, Piece, SLOTS, tube, type Dyes } from '../rider/cloth'
import { box } from './buildings'
import { Facets } from './facets'
import { closeMaterial } from './materials'

type P = [number, number, number]
/** The hull from nose to tail, in slices: how far back, how high, half as wide and half as high. */
const HULL = [[-2.3, 0.98, 0.3, 0.2], [-2, 1.04, 0.76, 0.54], [-1.4, 1.3, 1.1, 0.94], [-0.4, 1.42, 1.2, 1.1], [0.75, 1.45, 1.13, 1.06], [1.5, 1.66, 0.7, 0.72], [2.05, 1.84, 0.32, 0.36], [4.6, 2.06, 0.17, 0.19]]
const SIDES = 12
const TOP = 2.92

/** The nose is at minus z, the skids stand on y = 0. */
function hull() {
  const f = new Facets()
  const at = (n: number, i: number): P => {
    const [z, y, w, h] = HULL[n]
    const a = (i / SIDES) * Math.PI * 2
    const soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.82
    return [w * soft(Math.cos(a)), y + h * soft(Math.sin(a)), z]
  }
  for (let n = 0; n < HULL.length - 1; n++) for (let i = 0; i < SIDES; i++) {
    const up = Math.sin(((i + 0.5) / SIDES) * Math.PI * 2)
    // Open where the glass would be: all of the windscreen, and the doors in front, under a roof.
    if ((n === 1 && up > 0) || (n === 2 && up > 0 && up < 0.9)) continue
    // White below, and round the tail.
    const kind = up < -0.6 && n < 6 ? RAMP.cap : RAMP.flagRed
    const [a, b, c, d] = [at(n, i), at(n, i + 1), at(n + 1, i + 1), at(n + 1, i)]
    f.tri(a, b, c, kind)
    f.tri(a, c, d, kind)
  }
  // The wall behind the pilot, and a floor so you don't look into the belly.
  const [, wy] = HULL[3]
  for (let i = 0; i < SIDES; i++) f.tri([0, wy, -0.42], at(3, i + 1), at(3, i), RAMP.bark)
  const deck = 1.12
  f.tri([-0.74, deck, -2], [-1.12, deck, -0.42], [1.12, deck, -0.42], RAMP.bark)
  f.tri([-0.74, deck, -2], [1.12, deck, -0.42], [0.74, deck, -2], RAMP.bark)
  // A frame round the windscreen.
  const post = (a: P, b: P, r = 0.045) => {
    for (const [u, v] of [[[r, 0, 0], [0, 0, r]], [[0, 0, r], [-r, 0, 0]], [[-r, 0, 0], [0, 0, -r]], [[0, 0, -r], [r, 0, 0]]] as P[][]) {
      const [p, q, s, t] = [a.map((n, i) => n + u[i]), a.map((n, i) => n + v[i]), b.map((n, i) => n + v[i]), b.map((n, i) => n + u[i])] as P[]
      f.tri(p, s, q, RAMP.cap)
      f.tri(p, t, s, RAMP.cap)
    }
  }
  for (const s of [-1, 1]) {
    post([s * 0.72, 1.1, -1.98], [s * 0.6, 2.2, -1.4])
    // Skids, turned up in front, on four legs.
    box(f, [s * 1.02, 0.06, 0], [0.13, 0.12, 3], RAMP.bark)
    post([s * 1.02, 0.06, -1.48], [s * 1.02, 0.34, -1.86], 0.075)
    for (const z of [-0.85, 0.85]) box(f, [s * 0.94, 0.32, z], [0.1, 0.5, 0.12], RAMP.bark)
    // The door: white, with a paw on it.
    box(f, [s * 1.12, 1.45, 0.17], [0.14, 1.02, 0.94], RAMP.cap)
    box(f, [s * 1.18, 1.28, 0.17], [0.1, 0.32, 0.42], RAMP.flagRed)
    for (const [y, z] of [[1.56, -0.1], [1.72, 0.17], [1.56, 0.44]]) box(f, [s * 1.18, y, z], [0.1, 0.2, 0.17], RAMP.flagRed)
    // Fins on the tail.
    box(f, [s * 0.5, 2.02, 3.9], [0.8, 0.07, 0.42], RAMP.flagRed)
    box(f, [s * 0.9, 2.02, 3.9], [0.07, 0.42, 0.5], RAMP.cap)
  }
  // Two white rings on the boom.
  for (const z of [2.7, 3.05]) box(f, [0, 1.93, z], [0.62, 0.64, 0.17], RAMP.cap)
  box(f, [0, 2.55, 4.62], [0.12, 1.15, 0.5], RAMP.flagRed)
  box(f, [0, 3.06, 4.7], [0.14, 0.24, 0.5], RAMP.cap)
  // The engine, its exhaust, the mast, the winch, and the lamp under the nose.
  box(f, [0, 2.5, 0.45], [0.92, 0.36, 1.7], RAMP.flagRed)
  box(f, [0, 2.5, 1.36], [0.5, 0.24, 0.3], RAMP.bark)
  box(f, [0, 2.75, 0.1], [0.22, 0.4, 0.22], RAMP.bark)
  box(f, [0, HOOK + 0.02, 0], [0.42, 0.2, 0.42], RAMP.bark)
  box(f, [0, 0.55, -1.9], [0.38, 0.26, 0.26], RAMP.bark)
  box(f, [0, 0.52, -2.04], [0.28, 0.2, 0.08], RAMP.lamp)
  return f.build()
}
/** Turns about y. long: metres from the middle to a tip. */
function rotor(long: number, wide: number, blades: number) {
  const f = new Facets()
  box(f, [0, 0, 0], [wide * 1.8, 0.16, wide * 1.8], RAMP.bark)
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const one = (from: number, to: number, kind: number) => {
      const p = (r: number, w: number): P => [c * r - s * w, 0.05, s * r + c * w]
      const [a1, b1, c1, d1] = [p(from, -wide / 2), p(from, wide / 2), p(to, wide / 2), p(to, -wide / 2)]
      f.tri(a1, b1, c1, kind); f.tri(a1, c1, d1, kind); f.tri(a1, c1, b1, kind); f.tri(a1, d1, c1, kind)
    }
    one(0, long * 0.86, RAMP.bark)
    one(long * 0.86, long, RAMP.window)
  }
  return f.build()
}
/** One metre of line, down from the origin. */
function line() {
  const f = new Facets()
  box(f, [0, -0.5, 0], [0.055, 1, 0.055], RAMP.bark)
  return f.build()
}
function clip() {
  const f = new Facets()
  box(f, [0, 0.06, 0], [0.2, 0.2, 0.14], RAMP.window)
  return f.build()
}

const DYES = { ...Object.fromEntries(SLOTS.map((s) => [s, '#ffffff'])), extra: '#fff3e2', jacket: '#c9783a', jacket2: '#7a4129', metal: '#f0b23c', pack: '#e0483e', dark: '#1f1625', boots: '#ee8795' } as Dyes
/** A Saint Bernard with a pilot's headset. Looks towards minus z. */
function pilot() {
  const p = new Piece(1)
  // Only as much of him as shows above the floor: shoulders, a white chest and a red collar.
  p.add(ball, 'jacket', [0, -0.13, 0.04], [0.24, 0.09, 0.15], NO, 0).add(ball, 'extra', [0, -0.12, -0.06], [0.14, 0.09, 0.1], NO, 1)
  p.add(tube(0.15, 0.17, 0.05, 12), 'pack', [0, -0.12, 0], [1, 1, 0.95], NO, 5)
  // The head. Few big shapes: he is about twenty pixels tall. A white face, two brown patches with the eyes in them.
  p.add(ball, 'extra', [0, 0.02, 0], [0.18, 0.17, 0.16], NO, 2)
  p.add(ball, 'extra', [0, -0.06, -0.13], [0.115, 0.085, 0.11], NO, 2)
  both((s) => {
    p.add(ball, 'jacket', [s * 0.105, 0.055, -0.045], [0.09, 0.115, 0.125], NO, 3)
    p.add(ball, 'dark', [s * 0.085, 0.05, -0.16], [0.03, 0.036, 0.025], NO, 3)
    p.add(ball, 'jacket2', [s * 0.2, -0.05, 0], [0.055, 0.135, 0.085], [0, 0, s * 0.25], 4)
    p.add(tube(0.075, 0.075, 0.07, 10), 'metal', [s * 0.195, 0.075, 0], [1, 1, 1], [0, 0, Math.PI / 2], 6)
  })
  p.add(ball, 'dark', [0, -0.025, -0.235], [0.05, 0.036, 0.03], NO, 2)
  p.add(ball, 'boots', [0, -0.14, -0.185], [0.035, 0.05, 0.025], NO, 4)
  // The band of the headset over the top.
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI
    p.add(cube, 'metal', [Math.cos(a) * 0.195, 0.08 + Math.sin(a) * 0.135, 0], [0.05, 0.075, 0.05], [0, 0, a], 6)
  }
  return p
}

/** The ones who come when nobody knows where you are. Made when they are needed. */
export class Helicopter {
  readonly root = new THREE.Group()
  private body = new THREE.Group()
  private top = new THREE.Mesh(rotor(3.3, 0.24, 4), closeMaterial)
  private back = new THREE.Mesh(rotor(0.62, 0.12, 3), closeMaterial)
  private head: THREE.Mesh
  private lines = [0, 1, 2].map(() => new THREE.Mesh(line(), closeMaterial))
  private clips = [0, 1, 2].map(() => new THREE.Mesh(clip(), closeMaterial))

  constructor() {
    const material = cloth()
    dye(material, DYES, {})
    this.head = new THREE.Mesh(pilot().cut(), material)
    this.head.position.set(0, 1.76, -1.12)
    this.head.scale.setScalar(2.9)
    this.top.position.set(0, TOP, 0.1)
    this.back.position.set(0.16, 2.5, 4.62)
    this.back.rotation.z = Math.PI / 2
    this.body.rotation.order = 'YXZ'
    this.body.add(new THREE.Mesh(hull(), closeMaterial), this.top, this.back, this.head)
    this.root.add(this.body, ...this.lines, ...this.clips)
    this.root.traverse((o) => o.layers.enable(2))
    // 1: the rider's big pixels and outline.
    this.head.layers.set(1)
  }

  /** pets: how many of them hang there too. looks: seconds, for the pilot. */
  show(h: HeliShown, pets: number) {
    this.body.position.set(h.x, h.y, h.z)
    this.body.rotation.set(-h.nose, h.yaw, -h.bank)
    this.top.rotation.y = h.spin
    this.back.rotation.x = h.spin * 1.3
    // Looks out of the side at you, as far as his neck goes, and ahead now and then.
    const you = Math.max(-0.95, Math.min(0.95, Math.PI - h.yaw))
    this.head.rotation.set(-0.12 + Math.sin(h.spin * 0.05) * 0.06, you * (0.85 + Math.sin(h.spin * 0.09) * 0.15), Math.sin(h.spin * 0.07) * 0.07)
    this.lines.forEach((m, i) => {
      const it = i ? PALS[i - 1] : { x: 0, y: 0 }
      const shown = i <= pets && h.out > 0.02
      m.visible = this.clips[i].visible = shown
      if (!shown) return
      const from = new THREE.Vector3(h.x, h.y + HOOK, h.z)
      const long = LINE - it.y - (i ? CLIP.pet : CLIP.you)
      const to = new THREE.Vector3(h.x + it.x * h.out, h.y + HOOK - Math.cos(h.swing) * long * h.out, h.z - Math.sin(h.swing) * long * h.out)
      m.position.copy(from)
      m.scale.set(1, from.distanceTo(to), 1)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize())
      this.clips[i].position.copy(to)
    })
  }
}
