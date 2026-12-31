import * as THREE from 'three'
import type { Act } from './preview'
import { NO_TRACK, type Pose } from './pose'

/** Rails and ramps for the trick guide: they slide past under a rider who stays where they are. */
export type On = 'snow' | 'ramp' | 'rail' | 'air'
/** From this second on, what is under the board. */
export type Leg = [from: number, on: On]
const [RAIL, LIP, SPEED, PULL] = [0.5, 0.75, 8, 9.8]
/** One rail; and the ways to go from one thing to the next. */
export const LEGS = {
  rail: [[0, 'snow'], [0.5, 'air'], [0.95, 'rail'], [2.2, 'air'], [2.62, 'snow']],
  ramprail: [[0, 'snow'], [0.35, 'ramp'], [0.62, 'air'], [1.2, 'rail'], [2.2, 'air'], [2.62, 'snow']],
  railrail: [[0, 'snow'], [0.3, 'air'], [0.65, 'rail'], [1.35, 'air'], [1.75, 'rail'], [2.45, 'air'], [2.8, 'snow']],
  railramp: [[0, 'snow'], [0.3, 'air'], [0.65, 'rail'], [1.4, 'air'], [1.62, 'snow'], [1.78, 'ramp'], [2.05, 'air'], [2.85, 'snow']],
  line: [[0, 'snow'], [0.15, 'ramp'], [0.4, 'air'], [0.9, 'rail'], [1.5, 'air'], [1.7, 'snow'], [1.82, 'ramp'], [2.08, 'air'], [2.85, 'snow']],
} satisfies Record<string, Leg[]>
export type LineId = keyof typeof LEGS

const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)
const starts = (on: On) => (on === 'rail' ? RAIL : 0)
const ends = (on: On) => (on === 'rail' ? RAIL : on === 'ramp' ? LIP : 0)

/** The rider going over them at a time t. Turns are in half turns: getting on, on the rail, getting off. */
export function linePose({ line = 'rail', turns = [0, 0, 0], press = 0, half = 0, switch: sw }: Act, t: number): Pose {
  const legs: Leg[] = LEGS[line]
  const i = legs.reduce((at, [from], n) => (t >= from ? n : at), 0)
  const [from, on] = legs[i]
  const to = legs[i + 1]?.[0] ?? 3.4
  const k = part((t - from) / (to - from))
  const [before, after] = [ends(legs[i - 1]?.[1] ?? 'snow'), starts(legs[i + 1]?.[1] ?? 'snow')]
  const y = on === 'rail' ? RAIL : on === 'ramp' ? LIP * k * k : on === 'snow' ? 0 : before + (after - before) * k + ((PULL * (to - from) ** 2) / 2) * k * (1 - k)
  const rails = legs.flatMap(([a, what], n) => (what === 'rail' ? [[a, legs[n + 1][0]]] : []))
  const [first, last] = [rails[0], rails[rails.length - 1]]
  const ease = (a: number, b: number) => smooth(part((t - a) / (b - a)))
  const start = sw ? 1 : 0
  // Whatever is left over at the end turns back while nobody is looking.
  const total = start + turns[0] + turns[1] + turns[2] + half
  const spin = start + turns[0] * ease(first[0] - 0.36, first[0]) + turns[1] * ease(first[0] + 0.5, first[0] + 0.8) + turns[2] * ease(last[1] - 0.08, last[1] + 0.36) + half * ease(2.1, 2.7) + (Math.round(total / 2) * 2 - total) * ease(2.95, 3.3)
  const leaving = legs.findIndex(([, what]) => what !== 'snow')
  const crouch = Math.max(smooth(part(t / legs[leaving][0])) * (i < leaving ? 0.8 : 0), on === 'ramp' ? 0.6 : 0)
  const touch = i > leaving && on !== 'air' ? part(1 - (t - from) / 0.4) : 0
  return {
    x: 0, y, z: 0, speed: 14, heading: 0, pitch: on === 'ramp' ? 0.45 * k : 0, carve: 0, brake: 0, sit: 0, grab: 0, flip: 0,
    crouch, land: touch * (on === 'snow' ? 0.9 : 0.35), lift: on === 'air' ? part(k * 5) * part((1 - k) * 5) : on === 'rail' ? 0.4 : 0,
    press: on === 'rail' ? press * part((t - first[0] - 0.2) / 0.15) * part((last[1] - 0.12 - t) / 0.12) : 0,
    spin: spin * Math.PI, air: on === 'air', rail: on === 'rail', trailX: () => NO_TRACK,
  }
}

const wedge = (long: number) => {
  const shape = new THREE.Shape([new THREE.Vector2(0, 0), ...[0.25, 0.5, 0.75, 1].map((k) => new THREE.Vector2(k * long, LIP * k * k)), new THREE.Vector2(long, 0)])
  return new THREE.ExtrudeGeometry(shape, { depth: 1.8, bevelEnabled: false }).translate(0, 0, -0.9).rotateY(Math.PI / 2)
}

/** The things themselves. material: two flat tones, lit and shaded. */
export class Setpiece {
  readonly root = new THREE.Group()
  private made: LineId | null = null
  constructor(private paint: (lit: string, shaded: string) => THREE.Material) {}

  show(line: LineId | null, t: number) {
    if (line !== this.made) this.build(line)
    this.root.position.z = t * SPEED
  }

  private build(line: LineId | null) {
    this.made = line
    for (const m of this.root.children as THREE.Mesh[]) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
    }
    this.root.clear()
    if (!line) return
    const add = (g: THREE.BufferGeometry, lit: string, shaded: string, z: number) => {
      const m = new THREE.Mesh(g, this.paint(lit, shaded))
      m.position.z = z
      this.root.add(m)
    }
    const legs: Leg[] = LEGS[line]
    legs.forEach(([from, on], i) => {
      const to = legs[i + 1]?.[0] ?? 3.4
      const long = (to - from) * SPEED
      const mid = -((from + to) / 2) * SPEED
      if (on === 'ramp') add(wedge(long), '#dbe9f4', '#9db7d6', -from * SPEED)
      if (on !== 'rail') return
      add(new THREE.BoxGeometry(0.16, 0.1, long).translate(0, RAIL - 0.09, 0), '#f0b23c', '#a86a1c', mid)
      for (const s of [-0.38, 0.38]) add(new THREE.BoxGeometry(0.1, RAIL - 0.12, 0.1).translate(0, (RAIL - 0.12) / 2, s * long), '#5a5f8f', '#2f2a55', mid)
    })
  }
}
