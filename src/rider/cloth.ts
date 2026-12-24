import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { riderUniforms } from './paint'

/** What a surface is made of, each with its own colour, so clothes change colour without new models. A name ending in 2 is the
    second colour of the one before it. The number sets surfaces apart for the inner outlines: 0 to 11, different within one piece. */
const EDGES = {
  jacket: 0, jacket2: 1, trousers: 2, trousers2: 3, boots: 4, boots2: 5, gloves: 6, gloves2: 7, head: 8, head2: 9, eyes: 7, eyes2: 10,
  pack: 3, pack2: 5, extra: 11, extra2: 10, hair: 6, hair2: 0, skin: 0, metal: 9, white: 5, dark: 4,
} as const
export type Slot = keyof typeof EDGES
export const SLOTS = Object.keys(EDGES) as Slot[]
export type Dyes = Record<Slot, string>
/** How the second colour runs through the first. Sizes are in metres. */
export const WEAVES = ['plain', 'stripes', 'seam', 'dots', 'yoke', 'zigzag', 'patches', 'halves', 'stars', 'flowers', 'lens'] as const
export type Weave = (typeof WEAVES)[number]

const VERT = /* glsl */ `
in float slot;
in float part;
in float edge;
out vec3 vN;
out vec3 vView;
flat out int vSlot;
flat out float vId;
out vec3 vAt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = cameraPosition - w.xyz;
  vSlot = int(slot + 0.5);
  // Neighbouring parts need different ids: that is where the inner outlines go.
  vId = (1.0 + edge + part * 12.0) * 3.0 / 255.0;
  // Sleeves and legs are stretched to length; the pattern on them isn't.
  vAt = position * vec3(1.0, length(modelMatrix[1].xyz), 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

// Three flat tones per material, plus a thin lit edge.
const FRAG = /* glsl */ `
precision highp float;
in vec3 vN;
in vec3 vView;
flat in int vSlot;
flat in float vId;
in vec3 vAt;
out vec4 outColor;
uniform vec3 uLight, uLightTint, uShadeTint;
uniform vec3 uDyes[${SLOTS.length}];
uniform int uWeaves[${SLOTS.length}];
uniform float uGain;
bool second(int weave, vec3 p) {
  if (weave == 1) return fract(p.y / 0.13) < 0.42;
  if (weave == 2) return abs(p.z) < 0.055;
  if (weave == 3) return length(fract(p.xy / 0.12) - 0.5) < 0.3;
  if (weave == 5) return fract((p.y + abs(fract(p.x / 0.17) - 0.5) * 0.13) / 0.16) < 0.45;
  if (weave == 6) return sin(p.x * 19.0 + 1.0) * sin(p.y * 17.0 + 2.0) + sin((p.x + p.y) * 11.0 + p.z * 14.0) * 0.6 > 0.42;
  if (weave == 7) return p.x > 0.0;
  if (weave == 8) { vec2 q = abs(fract(p.xy / 0.17) - 0.5); return q.x * q.y < 0.008 && q.x + q.y < 0.42; }
  if (weave == 9) {
    vec2 c = p.xy / 0.18;
    c.x += mod(floor(c.y), 2.0) * 0.5;
    vec2 q = fract(c) - 0.5;
    float d = length(q);
    return d > 0.08 && d < 0.27 + 0.13 * cos(5.0 * atan(q.y, q.x));
  }
  return weave == 4 && p.y > 0.25;
}
void main() {
  vec3 n = normalize(vN);
  vec3 paint = uDyes[vSlot];
  if (second(uWeaves[vSlot], vAt)) paint = uDyes[vSlot + 1];
  float l = dot(n, uLight) * 0.6 + n.y * 0.25 + 0.38;
  l += pow(1.0 - max(dot(n, normalize(vView)), 0.0), 2.5) * smoothstep(0.0, 0.5, dot(n, uLight)) * 0.7;
  vec3 c = paint;
  // Thin wool lets the light through, so its shade stays warm. 
  if (l < 0.32) c = vSlot == ${SLOTS.indexOf('extra')} ? mix(paint * 0.84, uShadeTint, 0.1) : mix(paint * 0.62, uShadeTint, 0.32);
  else if (l > 0.9) c = mix(min(paint * 1.12, 1.0), uLightTint, 0.36);
  // Skin is one flat colour. Hair shines in its own colour.
  if (vSlot == ${SLOTS.indexOf('skin')}) c = l < 0.0 ? paint * vec3(0.95, 0.84, 0.8) : paint;
  if (vSlot == ${SLOTS.indexOf('hair')}) c = l < 0.32 ? mix(paint * 0.68, uShadeTint, 0.12) : l > 0.92 ? min(paint * 1.25 + 0.03, 1.0) : paint;
  if (uWeaves[vSlot] == 10) {
    // Glass has no shade: the sky runs across it in slanted bands, with one bright glint.
    float k = vAt.x * 0.9 + vAt.y;
    c = k < -0.05 ? mix(paint, vec3(0.75, 0.12, 0.1), 0.34) : k < 0.045 ? paint : mix(paint, vec3(1.0, 0.87, 0.35), 0.62);
    if (abs(k - 0.085) < 0.013 || abs(k - 0.118) < 0.007) c = vec3(1.0, 0.98, 0.93);
  }
  outColor = vec4(c * uGain, vId);
}`

export const cloth = () =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...riderUniforms, uDyes: { value: SLOTS.map(() => new THREE.Color()) }, uWeaves: { value: SLOTS.map(() => 0) } },
    vertexShader: VERT, fragmentShader: FRAG, blending: THREE.NoBlending,
  })

/** Colours everything made of this cloth. */
export function dye(m: THREE.ShaderMaterial, dyes: Dyes, weaves: Partial<Record<Slot, Weave>>) {
  SLOTS.forEach((s, i) => {
    m.uniforms.uDyes.value[i].set(dyes[s])
    m.uniforms.uWeaves.value[i] = WEAVES.indexOf(weaves[s] ?? 'plain')
  })
}

export type P3 = [number, number, number]
/** One rigid piece of the rider, put together from simple shapes and drawn in one go. */
export class Piece {
  private shapes: THREE.BufferGeometry[] = []
  /** part 0 to 6: pieces that pass in front of each other need different numbers. */
  constructor(private part = 0) {}

  add(g: THREE.BufferGeometry, slot: Slot, at: P3 = [0, 0, 0], size: P3 = [1, 1, 1], turn: P3 = [0, 0, 0], part = this.part) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size))
    // Small balls are a few pixels wide: half the triangles will do.
    if (g === ball && Math.max(...size) < 0.11) g = bead
    const one = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m)
    one.deleteAttribute('uv')
    const n = one.getAttribute('position').count
    one.setAttribute('slot', new THREE.BufferAttribute(new Float32Array(n).fill(SLOTS.indexOf(slot)), 1))
    one.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(n).fill(EDGES[slot]), 1))
    one.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1))
    this.shapes.push(one)
    return this
  }

  get empty() { return !this.shapes.length }

  cut() {
    return this.empty ? new THREE.BufferGeometry() : mergeGeometries(this.shapes)
  }
}

export const ball = new THREE.SphereGeometry(1, 12, 8)
const bead = new THREE.SphereGeometry(1, 8, 5)
export const box = new THREE.BoxGeometry(1, 1, 1)
/** A tube standing up: top and bottom radius, height. */
export const tube = (top: number, bottom: number, high: number, sides = 10) => new THREE.CylinderGeometry(top, bottom, high, sides)

/** A round shape from the bottom up: [height, radius]. Padding swells it between the seams. */
export function padded(rings: [y: number, r: number][], puffs = 0, swell = 0.12, sides = 12) {
  const points: THREE.Vector2[] = [new THREE.Vector2(0, rings[0][0])]
  const [low, high] = [rings[0][0], rings[rings.length - 1][0]]
  const steps = Math.max(rings.length * 3, puffs * 5)
  for (let i = 0; i <= steps; i++) {
    const y = low + ((high - low) * i) / steps
    const k = Math.max(1, rings.findIndex(([h]) => h >= y - 1e-6))
    const [[y0, r0], [y1, r1]] = [rings[k - 1], rings[k]]
    const r = r0 + (r1 - r0) * ((y - y0) / (y1 - y0))
    points.push(new THREE.Vector2(r * (1 + (puffs ? swell * (Math.abs(Math.sin((i / steps) * puffs * Math.PI)) - 0.6) : 0)), y))
  }
  points.push(new THREE.Vector2(0, high))
  return new THREE.LatheGeometry(points, sides)
}
