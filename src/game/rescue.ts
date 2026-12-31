/** Mountain rescue, for riders nobody can find any more: where the helicopter is. Metres and seconds; knows nothing about drawing. */
export interface HeliShown {
  x: number; y: number; z: number
  /** Which way the nose points (0 down the mountain), nose down, and leaning to its right. */
  yaw: number; nose: number; bank: number
  /** How far the rotor has turned. */
  spin: number
  /** The lines under it: 0 wound up, 1 all the way out. */
  out: number
  /** How far whoever hangs there swings back. */
  swing: number
  /** Strength of the wind it makes on the snow, and that snow's height. */
  wash: number; ground: number
}
/** Where it picks you up: metres to the right of you, and ahead. */
export const PICKUP = { aside: 0, ahead: 10 }
/** Where it waits for you to make up your mind, from the pickup. */
const WAIT = { x: -0.9, y: 3.1, z: -3 }
/** From the hook under its belly to its skids, and to the feet of whoever hangs there. */
export const [HOOK, LINE] = [0.32, 3.1]
/** From the feet to where the line is clipped on: you, and a pet. */
export const CLIP = { you: 1.32, pet: 0.42 }
/** Pets hang on both sides of you, a little higher or lower. */
export const PALS = [{ x: 1.15, y: 0.35 }, { x: -1.15, y: -0.1 }]
/** Seconds after you clip on that it starts to climb. */
const TAUT = 0.55

const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** over: metres it waits higher, where the slope drops away and you would hide it. */
interface Spot { x: number; y: number; z: number; over: number }
const hover = (t: number) => ({ x: Math.sin(t * 0.9) * 0.16, y: Math.sin(t * 1.5) * 0.14 })

/** Over the trees, round, and to a stop in front of you. t: seconds since you stopped, at: the pickup. */
export function coming(t: number, at: Spot): HeliShown {
  const k = 1 - (1 - part((t - 0.15) / 2.5)) ** 3
  const h = hover(t)
  const go = 1 - k
  // The nose follows the way it flies. Only when it hangs still does it turn, so you see who is flying.
  const way = Math.PI + Math.atan(30 * (0.3 - 1.3 * k) / 46)
  return {
    x: at.x + WAIT.x + 30 * go * (0.35 + 0.65 * k) + h.x, y: at.y + WAIT.y + at.over + 13 * go + h.y, z: at.z + WAIT.z - 46 * go,
    yaw: mix(way, 2.3, smooth(part((t - 1.5) / 1.2))), nose: 0.18 * go - 0.16 * Math.sin(k * Math.PI) * k, bank: -0.4 * go * k * 2 + h.x * 0.3,
    spin: t * 17, out: 0, swing: 0, wash: smooth(part((t - 1.5) / 0.8)), ground: at.y,
  }
}

/** Over to the pickup, the line down, and up with everybody on it. t: since you said yes, on: when you clip on. */
export function lifting(t: number, on: number, at: Spot): HeliShown {
  const k = smooth(part(t / (on - 0.35)))
  const h = hover(t)
  const s = t - on
  const up = Math.max(0, s - TAUT)
  // Your weight comes on: it sinks a little first.
  const sag = 0.35 * Math.sin(Math.PI * part(s / 0.6))
  return {
    x: at.x + WAIT.x * (1 - k) + h.x * (1 - k), y: at.y + mix(WAIT.y + at.over, LINE + 0.3, k) - sag + 1.5 * up * up, z: at.z + WAIT.z * (1 - k),
    yaw: mix(2.3 - 0.25 * k, Math.PI, smooth(part(up / 1.3))), nose: 0.05 * Math.sin(k * Math.PI), bank: 0.1 * Math.sin(k * Math.PI),
    spin: t * 17, out: smooth(part((t - 0.15) / 0.75)), swing: s > 0 ? 0.16 * Math.sin(s * 3.4) * Math.exp(-s * 0.7) : 0, wash: 1 - part(up / 1), ground: at.y,
  }
}

/** Home, seen from behind. s: seconds since the picture turned. ground: the snow at a place up the mountain. */
export function flying(s: number, at: Spot, ground: (z: number) => number): HeliShown {
  const h = hover(s)
  const far = 6 * s + 1.1 * s * s
  const z = at.z + far
  let snow = 0
  for (let i = 0; i < 6; i++) snow += ground(z - 4 + i * 6) / 6
  return {
    x: at.x + h.x * 3, y: snow + 11 + 6 * smooth(part(s / 4)) + h.y * 2, z,
    // Nose first, straight up the mountain, and dipped: seen from behind that opens the rotor and lifts the tail.
    yaw: Math.PI + 0.04 * Math.sin(s * 0.8), nose: 0.14 + 0.12 * part(s / 2), bank: 0.06 * Math.sin(s * 0.9),
    spin: s * 17, out: 1, swing: 0.13 + 0.07 * Math.sin(s * 2.1), wash: 0, ground: snow,
  }
}

/** The feet of somebody on a line: x to the side, y higher than you. */
export function hanging(h: HeliShown, x = 0, y = 0) {
  const long = LINE - y
  // Back is the way it came from: down the mountain on the way home.
  return { x: h.x + x, y: h.y + HOOK - Math.cos(h.swing) * long, z: h.z - Math.sin(h.swing) * long }
}
