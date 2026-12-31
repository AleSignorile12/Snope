import * as THREE from 'three'

/** The outline of a board or a ski, lying along x. */
export interface Shape {
  half: number
  waist: number
  /** Extra half-width at the ends. */
  flare: number
  /** Where the ends start to round and turn up, 0 to 1. */
  bend: number
  noseRise: number
  tailRise: number
  round: number
  /** How much wider the nose is than the tail, 0 to 1. */
  taper?: number
  /** How deep the tail is cut, 0 to 1, and how wide it stays there. */
  notch?: number
  square?: number
}

/** One layer between two heights. A ring keeps only the rim, for the steel edges. */
export interface Layer { from: number; to: number; ring?: boolean; inset?: number }

export function plank(s: Shape, { from, to, ring = false, inset = 1 }: Layer): THREE.BufferGeometry {
  const N = 26
  const pos: number[] = []
  const uv: number[] = []
  type Q = [i: number, side: number, top: boolean]
  const at = ([i, side, top]: Q): [number, number, number] => {
    const u = (i / N) * 2 - 1
    const end = Math.max(0, Math.abs(u) - s.bend) / (1 - s.bend)
    const half = (s.waist + s.flare * u * u) * (1 + u * (s.taper ?? 0)) * Math.sqrt(Math.max(u > 0 && s.square ? s.square ** 2 : 0.05, 1 - end ** 2.6)) * inset
    // An inset layer is shorter, so it takes its curve from where it really is.
    const long = u * (inset + 1) / 2
    const x = s.notch && !side ? Math.min(long, 1 - s.notch) : long
    const curl = Math.max(0, Math.abs(x) - s.bend) / (1 - s.bend)
    const rise = u > 0 ? s.noseRise : s.tailRise
    return [x * s.half, curl ** 1.8 * rise + (top ? to : from), side * half]
  }
  const quad = (...q: Q[]) =>
    [0, 1, 2, 0, 2, 3].forEach((k) => {
      const [i, side, top] = q[k]
      pos.push(...at(q[k]))
      // The top sheet's art is the upper half of the texture, the base's the lower.
      uv.push(0.5 + (i / N - 0.5) * 0.98, ((side + 1) / 2) * 0.46 + (top ? 0.02 : 0.52))
    })
  const strips = ring ? [[1, 0.8], [-0.8, -1]] : s.notch ? [[1, 0], [0, -1]] : [[1, -1]]
  for (let i = 0; i < N; i++) {
    // The middle of a cut tail stops earlier.
    for (const [a, b] of strips) {
      quad([i, a, true], [i + 1, a, true], [i + 1, b, true], [i, b, true])
      quad([i, b, false], [i + 1, b, false], [i + 1, a, false], [i, a, false])
      quad([i, a, false], [i + 1, a, false], [i + 1, a, true], [i, a, true])
      quad([i + 1, b, false], [i, b, false], [i, b, true], [i + 1, b, true])
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
