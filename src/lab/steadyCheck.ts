import * as THREE from 'three'
import { demoPose } from '../game/demo'
import { Run } from '../game/run'
import type { Ride } from '../rider/board'
import type { Pose } from '../rider/pose'
import { Rider } from '../rider/rider'
import { useMountain } from '../world/layout'
import { groundAt } from '../world/props'
import { ACTS } from './acts'
import { FROM, poseAt, SPEED, takesOf } from './poses'

type V = THREE.Vector3
interface Worst { size: number; where: string }
/** What can go wrong, and the worst case seen of each. */
const KINDS = ['ski under the snow', 'ski above the snow', 'pole under the snow', 'hand under the snow', 'knee under the snow', 'leg too long', 'sudden jump: hand', 'sudden jump: ski', 'sudden jump: hip', 'sudden jump: pole'] as const
type Kind = (typeof KINDS)[number]

/** Follows one rider frame by frame and remembers the worst of everything. */
class Watch {
  worst = new Map<Kind, Worst>()
  /** The worst of each kind in every separate moment, for &all=1. */
  all: (Worst & { kind: Kind; t: number })[] = []
  count = new Map<Kind, number>()
  frames = 0
  private past: Record<string, V>[] = []
  constructor(readonly rider: Rider, readonly name: string) {}

  private note(kind: Kind, size: number, limit: number, where: string, t: number) {
    if (size > limit) {
      const same = [...this.all].reverse().find((w) => w.kind === kind && t - w.t < 0.5 && t >= w.t)
      if (!same) this.all.push({ kind, size, where, t })
      else if (size > same.size) Object.assign(same, { size, where })
    }
    if (size > (this.worst.get(kind)?.size ?? 0)) this.worst.set(kind, { size, where })
    if (size > limit) this.count.set(kind, (this.count.get(kind) ?? 0) + 1)
  }

  look(t: number, pose: Pose, name: string) {
    const r = this.rider
    r.update(t, pose)
    r.root.updateMatrixWorld(true)
    this.frames++
    const [body, lean, gear, poles] = [r['body'], r['lean'], r['gear'], r['worn'].poles]
    const at = (p: V, o: THREE.Object3D) => p.clone().applyMatrix4(o.matrixWorld)
    const does = (['carve', 'brake', 'crouch', 'grab', 'sit', 'lift', 'land', 'curl', 'fall', 'tumble'] as const).filter((k) => Math.abs(pose[k] ?? 0) > 0.05).map((k) => `${k} ${(pose[k] ?? 0).toFixed(1)}`).join(' ')
    const where = `${name} ${t.toFixed(2)} s ${does}${pose.air ? ' air' : ''}${pose.rail ? ' rail' : ''}`
    const deep = (p: V) => (pose.rail ? pose.y : groundAt(p.x, p.z)) - p.y
    const lying = (pose.fall ?? 0) > 0 || ((pose.tumble ?? 0) > 0 && (pose.tumble ?? 0) < 1)
    const skis = r.ride === 'skis'
    const ends: V[] = []
    ;(skis ? gear.ski : [gear.board]).forEach((g) => {
      const { long, wide, sole, mid } = gear.sole(r.ride)
      const pts = [-1, 0, 1].flatMap((a) => [-1, 1].map((b) => at(skis ? new THREE.Vector3(b * wide, sole, mid + a * long) : new THREE.Vector3(a * long, sole, b * wide), g)))
      ends.push(pts[0], pts[5])
      if (lying || pose.rail) return
      const d = pts.map(deep)
      // The top of the ski, not its sole: that is what disappears.
      this.note('ski under the snow', Math.max(...d), 0.07, where, t)
      if (!pose.air && !pose.sit) this.note('ski above the snow', -Math.max(...d), 0.04, where, t)
    })
    const hands = r['hands'].map((h) => at(h, body))
    const knees = r['knees'].map((h) => at(h, lean))
    const hips = r['hips'].map((h) => at(h, lean))
    const feet = r['feet'].map((h) => at(h, lean))
    const tips = poles.map((p) => at(new THREE.Vector3(0, -0.5, 0), p))
    if (!lying && !pose.air && !pose.rail) {
      hands.forEach((p) => this.note('hand under the snow', deep(p), 0.02, where, t))
      knees.forEach((p) => this.note('knee under the snow', deep(p), 0, where, t))
      if (skis) tips.forEach((p, i) => this.note('pole under the snow', deep(p) * (1 - Math.abs(hands[i].clone().sub(p).normalize().y) ** 4), 0.08, where, t))
    }
    hips.forEach((h, i) => this.note('leg too long', h.distanceTo(feet[i]) / r['reach'] - 1, 0.02, where, t))
    // How much a part changes its mind from one frame to the next, against the rider: 0 is steady motion.
    const from = r.root.position
    const now: Record<string, V> = {}
    hands.forEach((p, i) => (now[`hand${i}`] = p.sub(from)))
    ends.forEach((p, i) => (now[`ski${i}`] = p.clone().sub(from)))
    if (skis) tips.forEach((p, i) => (now[`pole${i}`] = p.sub(from)))
    now.hip = hips[0].clone().sub(from)
    const w = (window as any).DUMP as [string, number, number][] | undefined
    if (w?.some(([n, f, u]) => (this.name + name).includes(n) && t >= f && t <= u)) ((window as any).OUT ??= []).push(`${this.name}|${where}| y${pose.y.toFixed(2)} g${groundAt(pose.x, pose.z).toFixed(2)} p${pose.pitch.toFixed(2)} b${(pose.bank ?? 0).toFixed(2)} spin${pose.spin.toFixed(2)} flip${pose.flip.toFixed(2)}| ` + Object.entries(now).map(([k, p]) => `${k} ${p.toArray().map((n) => n.toFixed(2))}`).join('  '))
    const [a, b] = this.past
    if (a && b) for (const [k, p] of Object.entries(now)) {
      const jump = p.clone().addScaledVector(b[k], -2).add(a[k]).length()
      this.note(`sudden jump: ${k.replace(/\d/, '')}` as Kind, jump, k === 'hip' ? 0.05 : 0.12, where, t)
    }
    this.past = [...this.past, now].slice(-2)
  }

  cut() { this.past = [] }

  list(most: number) {
    return this.all.sort((a, b) => b.size - a.size).slice(0, most).map((w) => `    ${w.kind.padEnd(22)} ${(w.size * 100).toFixed(0).padStart(4)}  ${w.where}`).join('\n')
  }

  text() {
    return `${this.name}, ${this.frames} frames\n` + KINDS.filter((k) => this.worst.has(k)).map((k) => {
      const { size, where } = this.worst.get(k)!
      return `  ${k.padEnd(22)} ${(size * 100).toFixed(1).padStart(6)} ${k === 'leg too long' ? '%' : 'cm'}  in ${String(this.count.get(k) ?? 0).padStart(5)} frames   ${where}`
    }).join('\n')
  }
}

/** /lab?sheet=steady: plays every move, the ride behind the website and a long made-up ride, and measures what looks like a glitch. */
export function steadyCheck(app: HTMLElement, params: URLSearchParams) {
  // The same ride every time.
  let dealt = 11
  Math.random = () => (dealt = (dealt * 16807) % 2147483647) / 2147483647
  const say = (w: Watch) => lines.push(w.text() + (params.has('all') ? '\n' + w.list(Number(params.get('all'))) : ''))
  const lines: string[] = []
  for (const ride of (params.get('ride') ? [params.get('ride')] : ['skis', 'board']) as Ride[]) {
    const fresh = (name: string) => { const r = new Rider(); r.wear({ ride }); return new Watch(r, `${ride}: ${name}`) }
    useMountain('alps')
    const moves = fresh('every move')
    ACTS.forEach((act, n) => {
      for (let take = 0; take < takesOf(n, ride); take++) {
        moves.cut()
        let z = FROM
        for (let i = 0; i < 60 * (act.loop ?? 1); i++) {
          // Between two of the steps a fall is worked out in, never on the edge of one.
          const ask = act.ask((i + 0.3) / 60)
          z -= (SPEED * (ask.go ?? 1)) / 60
          moves.look(100 * (n * 10 + take) + i / 60, poseAt(z, ask, take, ride), `${act.name} ${take + 1}`)
        }
      }
    })
    say(moves)
    for (const place of ['japan', 'norway'] as const) {
      useMountain(place)
      const demo = fresh(`behind the website, ${place}`)
      let z = 0
      for (let i = 0; i < 60 * 200; i++) {
        const pose = demoPose(i / 60)
        // Back at the start of the loop.
        if (pose.z > z + 9) demo.cut()
        z = pose.z
        demo.look(i / 60, pose, '')
      }
      say(demo)
      const played = fresh(`played, ${place}`)
      const run = new Run(undefined, ride)
      let seed = 7
      const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      let [steer, push, jump, grab] = [0, 0, false, false]
      for (let i = 0; i < 60 * 240; i++) {
        if (i % 40 === 0) {
          steer = Math.round(dice() * 2 - 1)
          push = dice() < 0.12 ? -1 : dice() < 0.4 ? 1 : 0
          jump = dice() < 0.4
          grab = dice() < 0.5
        }
        // Now and then nothing is touched for a while, so the rider sits down.
        const idle = i % 3600 > 2500
        run.step(1 / 60, idle ? { steer: 0, push: 0, jump: false, grab: false } : { steer, push, jump: jump && i % 40 < 25, grab })
        played.look(i / 60, run.pose(), '')
      }
      say(played)
    }
  }
  const note = document.createElement('pre')
  note.textContent = lines.join('\n\n')
  app.append(note)
  document.title = 'done'
}
