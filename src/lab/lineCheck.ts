import { guide } from '../game/guide'
import type { Controls } from '../game/controls'
import { demoPose } from '../game/demo'
import { Run } from '../game/run'
import type { PlaceId } from '../look/places'
import type { Ride } from '../rider/board'
import { moves } from '../rider/moves'
import { layout, useMountain } from '../world/layout'
import { pathX } from '../world/terrain'
import { leadAt, SIZES, type Jump, type Rail } from '../world/park'

const NONE: Controls = { steer: 0, push: 0, jump: false, grab: false }
type Hands = (run: Run, i: number) => Partial<Controls>
/** Steers at a place that may move with the rider. */
const aim = (run: Run, x: number, ahead: number) => Math.max(-1, Math.min(1, (run.heading - Math.atan2(run.x - x, ahead)) * 4)) || 0.001

/** /lab?sheet=lines: rides every rail that leads somewhere, then tries every trick in the guide with its real buttons. */
export function lineCheck(app: HTMLElement) {
  const out: string[] = []
  for (const place of ['patagonia', 'norway'] as PlaceId[]) {
    useMountain(place)
    const links = layout.rails.filter((r) => r.link)
    const said: string[] = []
    const crossed = new Set<string>()
    for (let t = 0, z = 0; t < 400; t += 1 / 60) {
      const p = demoPose(t)
      if (p.z > z + 500) break
      z = p.z
      if (!p.air && !p.rail) for (const r of links) {
        const k = (r.z - z) / r.long
        if (leadAt(r, p.x, z) > 0.05 || (k > 0 && k < 1 && Math.abs(r.x + r.dx * k - p.x) < 0.7)) crossed.add(`${r.kind} ${Math.round(-r.z)}`)
      }
    }
    const all = [...layout.rails]
    /** Starts above one thing, rides it, then steers for the other. */
    const over = (first: Rail | Jump, then: Rail | Jump, want: string) => {
      const run = new Run({ x: first.x, z: first.z + 18 })
      run.speed = 17
      let near = ''
      for (let i = 0; i < 360; i++) {
        if (run.z < then.z && !near) near = `${(run.x - then.x).toFixed(1)} beside, ${(run.y - ('y0' in then ? then.y0 : run.y)).toFixed(1)} up, ${run.speed.toFixed(0)} m/s`
        for (const e of run.step(1 / 60, { ...NONE, steer: run.air || run.sliding ? 0 : run.z > first.z ? aim(run, first.x, 7) : aim(run, 'dx' in then ? then.x + then.dx * 0.35 : then.x, Math.max(6, run.z - then.z + ('dx' in then ? then.long * 0.35 : 0))) })) {
        if (e.kind === 'trick' && e.line.join('>').includes(want)) return 'ok'
        if (e.kind === 'fall') return `fell at ${Math.round(-run.z)}`
        }
      }
      return `no at ${Math.round(-first.z)}: ${near}`
    }
    const tell = (name: string, list: string[]) => said.push(`${name} ${list.filter((r) => r === 'ok').length} of ${list.length} (${list.filter((r) => r !== 'ok').join(', ') || '-'})`)
    const up = links.flatMap((r) => layout.ramps.filter((j) => Math.abs(r.z - r.long - j.z - 12) < 0.5 && Math.abs(r.x + r.dx - j.x) < 3).map((j) => [r, j] as const))
    tell('rail>ramp', up.map(([r, j]) => over(r, j, 'rail>ramp')))
    const next = links.flatMap((r) => all.filter((o) => o !== r && Math.abs(o.z - o.long - r.z - 9) < 0.5 && Math.abs(o.x + o.dx - r.x) < 3).map((o) => [o, r] as const))
    tell('rail>rail', next.map(([o, r]) => over(o, r, 'rail>rail')))
    const after = links.filter((r) => !up.some(([u]) => u === r) && !next.some(([, n]) => n === r)).flatMap((r) => layout.ramps.filter((j) => j.z > r.z && j.z < r.z + 45 && Math.abs(j.x - r.x) < 6).slice(0, 1).map((j) => [j, r] as const))
    tell('ramp>rail', after.map(([j, r]) => over(j, r, 'ramp>rail')))
    out.push(`${place}: ${all.length} rails, ${links.length} lead somewhere, ${layout.gates.length} gates. In the way of the ride behind the website: ${[...crossed].join(', ') || '-'}`, ...said.map((l) => '  ' + l))
  }
  // Norway is in use now, and has everything.
  const huge = layout.ramps.find((r) => r.size === 'huge' && !layout.rails.some((o) => Math.abs(o.z - r.z) < 75 && Math.abs(o.x - r.x) < 9))!
  const long = layout.rails.filter((r) => r.kind === 'rail' && !layout.rails.some((o) => o.z < r.z - r.long && o.z > r.z - r.long - 45 && Math.abs(o.x - r.x - r.dx) < 9)).sort((a, b) => b.long - a.long)[0]
  /** Off the biggest jump. Returns everything it was called. */
  const jump = (feet: Ride, hands: (t: number, late: boolean) => Partial<Controls>, r: Jump = huge) => {
    const run = new Run({ x: r.x, z: r.z + 12 }, feet)
    run.speed = 24
    let t = 0
    for (let i = 0; i < 900; i++) {
      const up = run.z < r.z - SIZES[r.size].long + 0.5
      if (up && run.air) t += 1 / 60
      const c = up ? (run.air ? hands(t, false) : {}) : { steer: aim(run, r.x, 14), push: 1 }
      for (const e of run.step(1 / 60, { ...NONE, ...c })) {
        if (e.kind === 'trick') return { ids: e.ids, text: `${e.name} ${e.points}` }
        if (e.kind === 'fall') return { ids: [], text: `fell after ${t.toFixed(1)} s` }
      }
    }
    return { ids: [], text: 'nothing' }
  }
  /** Along a long rail. on: buttons by seconds of sliding, and by seconds in the air after it. before: in the air towards it. */
  const slide = (feet: Ride, on: Hands, off: Hands = () => ({}), before?: Hands, r: Rail = long) => {
    const run = new Run({ x: r.x, z: r.z + (before ? 24 : 20) }, feet)
    run.speed = 17
    const [ids, names]: [string[], string[]] = [[], []]
    let [slid, flown] = [0, 0]
    for (let i = 0; i < 500; i++) {
      const c = run.sliding ? on(run, slid++) : slid ? (run.air ? off(run, flown++) : {}) : before ? before(run, i) : { steer: aim(run, r.x, 6) }
      for (const e of run.step(1 / 60, { ...NONE, ...c })) {
        if (e.kind === 'trick') { ids.push(...e.ids); names.push(e.name) }
        if (e.kind === 'fall') names.push(`(fell ${Math.round(r.z - r.long - run.z)} m after it)`)
      }
    }
    return { ids, text: names.join(' + ') || `nothing, slid ${slid}` }
  }
  out.push(`huge jump at ${Math.round(-huge.z)}, rails near its run up: ${layout.rails.filter((r) => r.z > huge.z - 5 && r.z < huge.z + 70 && Math.abs(r.x - huge.x) < 9).map((r) => `${r.kind} ${Math.round(-r.z)} to ${Math.round(-r.z + r.long)}, ${(r.x - huge.x).toFixed(1)} to ${(r.x + r.dx - huge.x).toFixed(1)} beside${r.link ? ' link' : ''}`).join('; ') || '-'}`)
  const spin = (steer: number, push = 0, until = 9, flipFor = 9): ((t: number) => Partial<Controls>) => (t) => ({ steer: t < until ? steer : 0, push: t < flipFor ? push : 0 })
  const tap = (i: number, at: number) => i >= at && i < at + 8
  const TESTS: Record<string, (feet: Ride) => { ids: string[]; text: string }> = {
    spin1080: (f) => jump(f, spin(1, 0, 2.15)),
    spin1440: (f) => jump(f, spin(-1, 0, 2.75)),
    under: (f) => jump(f, spin(-1, -1, 0.32, 0.85)),
    cork: (f) => jump(f, spin(1, -1, 1.7, 0.85)),
    tcork: (f) => jump(f, spin(-1, -1, 2.5, 2.5)),
    fifty: (f) => slide(f, () => ({})),
    slide: (f) => slide(f, (_, i) => ({ steer: tap(i, 10) ? -1 : 0 })),
    nosepress: (f) => slide(f, (_, i) => ({ push: i > 8 ? 1 : 0 })),
    tailpress: (f) => slide(f, (_, i) => ({ push: i > 8 ? -1 : 0 })),
    noseslide: (f) => slide(f, (_, i) => ({ steer: tap(i, 4) ? -1 : 0, push: i > 14 ? 1 : 0 })),
    tailslide: (f) => slide(f, (_, i) => ({ steer: tap(i, 4) ? -1 : 0, push: i > 14 ? -1 : 0 })),
    switchup: (f) => slide(f, (_, i) => ({ steer: tap(i, 4) ? -1 : tap(i, 40) || tap(i, 52) ? 1 : 0 })),
    on270: (f) => slide(f, () => ({}), undefined, (run, i) => ({ jump: i < 32, steer: run.air && i < 66 ? -1 : 0 })),
    off270: (f) => slide(f, (run, i) => ({ steer: tap(i, 4) ? -1 : 0, jump: i > 20 && run.z > long.z - long.long + 0.6 }), (_, i) => ({ steer: i < 34 ? -1 : 0 })),
    pretzel: (f) => slide(f, (run, i) => ({ jump: i > 10 && run.z > long.z - long.long + 0.6 }), (_, i) => ({ steer: i < 34 ? 1 : 0 }), (run, i) => ({ jump: i < 32, steer: run.air && i < 66 ? -1 : 0 })),
    butter: (f) => {
      const run = new Run({ x: pathX(-60), z: -60 }, f)
      const [ids, names]: [string[], string[]] = [[], []]
      for (let i = 0; i < 300; i++) for (const e of run.step(1 / 60, { ...NONE, jump: i > 20 && i < 65, push: i > 26 && i < 65 ? -1 : 0, steer: i > 28 && (i < 65 || run.air) && i < 80 ? -1 : 0 })) if (e.kind === 'trick') { ids.push(...e.ids); names.push(e.name) } else if (e.kind === 'fall') names.push('FELL')
      return { ids, text: names.join(' + ') || 'nothing' }
    },
  }
  for (const feet of ['board', 'skis'] as Ride[]) {
    const entries = guide(feet).flatMap((p) => p.entries)
    const missing: string[] = []
    for (const { id, name } of entries) {
      const m = moves.find(([one]) => one === id)?.[1]
      const test = TESTS[id] ?? (m && ((f: Ride) => {
        const [x, y] = { '': [0, 0], left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[m.way]
        return jump(f, (t) => (t > 0.1 && t < (m.tweak ? 1.6 : 0.6) ? { [m.key]: true, steer: x, push: y } : {}))
      }))
      if (!test) { missing.push(name); continue }
      const got = test(feet)
      out.push(`${feet} ${got.ids.includes(id) ? 'ok ' : 'NO '} ${name}: ${got.text}`)
    }
    out.push(`${feet}: ${entries.length} in the guide, not tried here: ${missing.join(', ')}`)
  }
  const note = document.createElement('pre')
  note.textContent = out.join('\n')
  app.append(note)
  document.title = 'done'
}
