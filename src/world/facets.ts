import * as THREE from 'three'

type P = [number, number, number]

/** Collects loose triangles, each belonging to one colour ramp. */
export class Facets {
  private pos: number[] = []
  private nor: number[] = []
  private ramp: number[] = []

  tri(a: P, b: P, c: P, ramp: number, normals?: [P, P, P]) {
    const n = new THREE.Vector3()
      .subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a))
      .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)))
      .normalize()
    const flat: P = [n.x, n.y, n.z]
    ;[a, b, c].forEach((p, i) => {
      this.pos.push(...p)
      this.nor.push(...(normals ? normals[i] : flat))
      this.ramp.push(ramp)
    })
  }

  /** A drooping skirt of branches with a jagged hem. */
  skirt(y: number, h: number, r: number, teeth: number, ramp: number, bite: number, turn: number, cx = 0, cz = 0) {
    const apex: P = [cx, y + h, cz]
    const n = teeth * 2
    const at = (i: number): [P, P] => {
      const a = (i / n) * Math.PI * 2 + turn
      const out = i % 2 === 0
      const rr = out ? r : r * (1 - bite)
      const yy = out ? y : y + h * bite * 0.55
      const len = Math.hypot(1, r / h)
      return [
        [cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr],
        [Math.cos(a) / len, r / h / len, Math.sin(a) / len],
      ]
    }
    for (let i = 0; i < n; i++) {
      const [p, pn] = at(i)
      const [q, qn] = at(i + 1)
      const mid: P = [(pn[0] + qn[0]) / 2, (pn[1] + qn[1]) / 2, (pn[2] + qn[2]) / 2]
      this.tri(apex, q, p, ramp, [mid, qn, pn])
    }
  }

  post(y0: number, y1: number, r0: number, r1: number, ramp: number, x0 = 0, x1 = 0) {
    const s = 5
    for (let i = 0; i < s; i++) {
      const a = (i / s) * Math.PI * 2
      const b = ((i + 1) / s) * Math.PI * 2
      const p: P = [x0 + Math.cos(a) * r0, y0, Math.sin(a) * r0]
      const q: P = [x0 + Math.cos(b) * r0, y0, Math.sin(b) * r0]
      const t: P = [x1 + Math.cos(a) * r1, y1, Math.sin(a) * r1]
      const u: P = [x1 + Math.cos(b) * r1, y1, Math.sin(b) * r1]
      this.tri(p, t, q, ramp)
      this.tri(q, t, u, ramp)
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('ramp', new THREE.Float32BufferAttribute(this.ramp, 1))
    return g
  }
}
