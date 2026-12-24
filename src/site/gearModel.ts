import * as THREE from 'three'
import { boardTexture, type BoardId, type Ride } from '../rider/board'
import { plank, type Shape } from '../rider/plank'
import { shapeOf } from '../rider/shapes'

/** The parts, from top to bottom. */
export const PARTS = ['bindings', 'top', 'core', 'edges', 'base'] as const
type Part = (typeof PARTS)[number]
/** How far each part travels when the board comes apart. */
const TRAVEL: Record<Part, number> = { bindings: 0.5, top: 0.27, core: 0.03, edges: -0.2, base: -0.42 }

const VERT = /* glsl */ `
uniform vec2 uRes;
uniform float uRim;
out vec2 vUv2;
out vec3 vN;
void main() {
  vUv2 = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // The outline is four copies, each moved one whole pixel and tucked just behind.
  if (uRim > 0.5) {
    vec2 step1 = gl_InstanceID == 0 ? vec2(1, 0) : gl_InstanceID == 1 ? vec2(-1, 0) : gl_InstanceID == 2 ? vec2(0, 1) : vec2(0, -1);
    gl_Position.xy += step1 * 2.0 / uRes * gl_Position.w;
    gl_Position.z += 0.004 * gl_Position.w;
  }
}`
const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform sampler2D uMap;
uniform float uMapped, uRim;
in vec2 vUv2;
in vec3 vN;
out vec4 outColor;
void main() {
  if (uRim > 0.5) { outColor = vec4(0.11, 0.082, 0.2, 1.0); return; }
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float l = dot(n, normalize(vec3(-0.35, 0.8, 0.75)));
  vec3 c = uMapped > 0.5 ? texture(uMap, vUv2).rgb : uColor;
  outColor = vec4(c * (l > 0.55 ? 1.0 : l > 0.1 ? 0.8 : 0.58), 1.0);
}`

/** Pale ash and darker strips running the length of the core. */
function wood() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 32
  const g = c.getContext('2d')!
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 64; x++) {
      const strip = Math.floor(y / 2) % 3
      g.fillStyle = (x + strip * 23) % 31 === 0 ? '#8a5a34' : ['#e3b77c', '#cf9a5c', '#dba968'][strip]
      g.fillRect(x, y, 1, 1)
    }
  const t = new THREE.CanvasTexture(c)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.flipY = false
  return t
}

export class GearModel {
  readonly root = new THREE.Group()
  readonly res = { value: new THREE.Vector2(1, 1) }
  private groups: Record<Ride, { root: THREE.Group; parts: Record<Part, THREE.Group> }>
  private art: THREE.ShaderMaterial[] = []
  private wood = wood()

  constructor(design: BoardId) {
    this.groups = { board: this.build(shapeOf('board', 'classic'), [0]), skis: this.build(shapeOf('skis', 'classic'), [-0.105, 0.105]) }
    this.root.add(this.groups.board.root, this.groups.skis.root)
    this.design(design)
  }

  private material(color: string, map: THREE.Texture | null = null) {
    return new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color) }, uMap: { value: map }, uMapped: { value: map ? 1 : 0 }, uRim: { value: 0 }, uRes: this.res },
    })
  }

  private build(shape: Shape, lanes: number[]) {
    const root = new THREE.Group()
    const parts = Object.fromEntries(PARTS.map((p) => [p, new THREE.Group()])) as Record<Part, THREE.Group>
    const identity = new THREE.Matrix4()
    const add = (part: Part, g: THREE.BufferGeometry, color: string, at: [number, number, number], map: THREE.Texture | null = null) => {
      const m = this.material(color, map)
      const mesh = new THREE.Mesh(g, m)
      const rim = m.clone()
      Object.assign(rim.uniforms, { uRes: this.res, uRim: { value: 1 } })
      const edge = new THREE.InstancedMesh(g, rim, 4)
      for (let i = 0; i < 4; i++) edge.setMatrixAt(i, identity)
      for (const o of [mesh, edge]) {
        o.position.set(...at)
        o.frustumCulled = false
        parts[part].add(o)
      }
      return m
    }
    const board = lanes.length === 1
    for (const z of lanes) {
      this.art.push(add('top', plank(shape, { from: 0.011, to: 0.024 }), '#fff', [0, 0, z], this.wood))
      add('core', plank(shape, { from: -0.01, to: 0.011, inset: 0.94 }), '#fff', [0, 0, z], this.wood)
      add('edges', plank(shape, { from: -0.018, to: -0.008, ring: true }), '#c9d5e6', [0, 0, z])
      this.art.push(add('base', plank(shape, { from: -0.028, to: -0.018 }), '#fff', [0, 0, z], this.wood))
      const block = (color: string, at: [number, number, number], s: [number, number, number]) => add('bindings', new THREE.BoxGeometry(...s), color, [at[0], at[1], at[2] + z])
      if (board)
        for (const x of [-0.27, 0.27]) {
          block('#3a2b45', [x, 0.04, 0], [0.16, 0.03, 0.24])
          block('#3a2b45', [x, 0.15, 0.115], [0.14, 0.2, 0.025])
          block('#e0483e', [x, 0.12, -0.01], [0.05, 0.03, 0.2])
        }
      else {
        block('#3a2b45', [0.13, 0.055, 0], [0.09, 0.06, 0.075])
        block('#e0483e', [0.13, 0.095, 0], [0.04, 0.02, 0.06])
        block('#3a2b45', [-0.17, 0.065, 0], [0.11, 0.08, 0.075])
        block('#c9d5e6', [-0.02, 0.032, 0], [0.2, 0.014, 0.05])
      }
    }
    PARTS.forEach((p) => root.add(parts[p]))
    return { root, parts }
  }

  design(id: BoardId) {
    this.art.forEach((m) => (m.uniforms.uMap.value = boardTexture(id)))
  }

  show(ride: Ride) {
    this.groups.board.root.visible = ride === 'board'
    this.groups.skis.root.visible = ride === 'skis'
  }

  /** 0 is one piece, 1 is fully apart. The outer parts leave first and come back last. */
  spread(k: number) {
    for (const { parts } of Object.values(this.groups))
      for (const p of PARTS) {
        const late = Math.abs(TRAVEL[p]) < 0.3 ? 0.18 : 0
        const own = Math.max(0, Math.min(1, (k - late) / (1 - late)))
        parts[p].position.y = TRAVEL[p] * own * own * (3 - 2 * own)
      }
  }

  /** A point on a part, for its label. */
  anchor(ride: Ride, part: Part, out: THREE.Vector3) {
    return this.groups[ride].parts[part].localToWorld(part === 'bindings' ? out.set(0.38, 0.1, 0) : out.set(ride === 'skis' ? 0.93 : 0.85, 0.13, ride === 'skis' ? 0.105 : 0))
  }
}
