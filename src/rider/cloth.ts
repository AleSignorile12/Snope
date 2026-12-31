import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DEEDS, LIVE_GLSL, type Deed } from './live'
import { KIT_GLSL, kitUniforms } from './kits'
import { BIG, LEG_GLSL } from './legs'
import { riderUniforms } from './paint'

/** What a surface is made of, each with its own colour, so clothes change colour without new models. A name ending in 2 is the
    second colour of the one before it. The number sets surfaces apart for the inner outlines: 0 to 11, different within one piece. */
const EDGES = {
  jacket: 0, jacket2: 1, trousers: 2, trousers2: 3, boots: 4, boots2: 5, gloves: 6, gloves2: 7, head: 8, head2: 9, eyes: 7, eyes2: 10,
  ears: 2, ears2: 3, pack: 3, pack2: 5, extra: 11, extra2: 10, hair: 6, hair2: 0, skin: 0, metal: 9, white: 5, dark: 4, shirt: 6, shirt2: 7, poles: 8, poles2: 10, fade: 6, fadeMid: 6, fadeLow: 6, fadeEnd: 6, wire: 0, jacket3: 8, trousers3: 2, badge: 7, bulb: 0, bulb2: 0, bulb3: 0, legFlag: 7,
} as const
export type Slot = keyof typeof EDGES
export const edgeOf = (s: Slot): number => EDGES[s]
export const SLOTS = Object.keys(EDGES) as Slot[]
export type Dyes = Record<Slot, string>
/** The most little lamps on one outfit. */
export const BULBS = 15
/** How the second colour runs through the first. Sizes are in metres. */
export const WEAVES = ['plain', 'stripes', 'seam', 'dots', 'yoke', 'zigzag', 'patches', 'halves', 'stars', 'flowers', 'lens', 'checks', 'tartan', 'argyle', 'hearts', 'camo', 'leopard', 'waves', 'bolts', 'peaks'] as const
export type Weave = (typeof WEAVES)[number]

const VERT = /* glsl */ `
in float slot;
in float part;
in float edge;
#include <skinning_pars_vertex>
out vec3 vN;
out vec3 vView;
flat out int vSlot;
flat out float vId;
out vec3 vAt;
out float vLong;
void main() {
  vec4 at = vec4(position, 1.0);
  vec3 up = normal;
#ifdef USE_SKINNING
  // The mascot: rigid parts too, but all in one shape, each tied to one joint.
  mat4 joint = getBoneMatrix(skinIndex.x);
  at = joint * at;
  up = mat3(joint) * up;
#endif
  vec4 w = modelMatrix * at;
  vN = normalize(mat3(modelMatrix) * up);
  vView = cameraPosition - w.xyz;
  vSlot = int(slot + 0.5);
  // Neighbouring parts need different ids: that is where the inner outlines go.
  vId = (1.0 + edge + part * 12.0) * 3.0 / 255.0;
  // Sleeves and legs are stretched to length; the pattern on them isn't.
  vLong = length(modelMatrix[1].xyz);
  vAt = position * vec3(1.0, vLong, 1.0);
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
in float vLong;
out vec4 outColor;
uniform vec3 uLight, uLightTint, uShadeTint;
uniform vec3 uDyes[${SLOTS.length}];
uniform int uWeaves[${SLOTS.length}];
uniform float uGain, uDark;
// Lamps on the clothes: where they are, and how bright right now. They take turns with their three colours.
uniform vec4 uBulbs[${BULBS}];
uniform int uBulbCount;
${LIVE_GLSL.replace('SLOT_COUNT', String(SLOTS.length))}
${KIT_GLSL}
${LEG_GLSL}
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
  if (weave == 11) return mod(floor(p.x / 0.07) + floor(p.y / 0.07), 2.0) < 0.5;
  if (weave == 12) { vec2 q = fract(p.xy / 0.16); return q.x < 0.26 != q.y < 0.26 || (abs(q.x - 0.63) < 0.07 || abs(q.y - 0.63) < 0.07); }
  if (weave == 13) {
    vec2 q = abs(fract(p.xy / vec2(0.15, 0.2)) - 0.5);
    float d = q.x + q.y;
    return d < 0.34 && !(d > 0.12 && d < 0.18);
  }
  if (weave == 14) {
    vec2 c = p.xy / 0.17;
    c.x += mod(floor(c.y), 2.0) * 0.5;
    vec2 q = (fract(c) - 0.5) * 2.9;
    q.x = abs(q.x);
    q.y -= sqrt(q.x) * 0.62 - 0.12;
    return dot(q, q) < 0.62;
  }
  if (weave == 15) return sin(p.x * 23.0 + sin(p.y * 15.0) * 1.8) + sin(p.y * 31.0 + sin(p.x * 13.0 + p.z * 9.0) * 2.0) > 0.35;
  if (weave == 16) {
    vec2 c = p.xy / 0.1;
    c.x += mod(floor(c.y), 2.0) * 0.5;
    float d = length((fract(c) - 0.5) * vec2(1.0, 1.25) + 0.09 * vec2(sin(floor(c.y) * 5.0 + floor(c.x) * 3.0), cos(floor(c.x) * 7.0)));
    return d > 0.17 && d < 0.37;
  }
  if (weave == 17) return fract((p.y + sin(p.x * 34.0) * 0.022) / 0.12) < 0.4;
  if (weave == 18) {
    vec2 q = fract(p.xy / vec2(0.17, 0.24)) - 0.5;
    return abs(q.y) < 0.4 && abs(q.x + q.y * 0.5 - (q.y > 0.0 ? 0.17 : -0.17)) < 0.13 * (q.y > 0.0 ? 1.0 : (q.y + 0.4) * 2.5);
  }
  if (weave == 19) { float row = floor(p.y / 0.17); return fract(p.y / 0.17) < 0.8 - abs(fract(p.x / 0.17 + row * 0.5) - 0.5) * 1.7; }
  return weave == 4 && p.y > 0.25;
}
void main() {
  vec3 n = normalize(vN);
  vec3 paint = uDyes[vSlot];
  if (second(uWeaves[vSlot], vAt)) paint = uDyes[vSlot + 1];
  // The jacket of a country: its design on the main colour, and its flag over everything.
  if (uKit > 0) {
    bool arm = vId * 85.0 > 48.5 && vId * 85.0 < 72.5;
    vec3 under = uDyes[${SLOTS.indexOf('jacket')}];
    if (vSlot == ${SLOTS.indexOf('jacket')}) paint = kit(uKit, vAt, arm, under, uDyes[${SLOTS.indexOf('jacket2')}], uDyes[${SLOTS.indexOf('jacket3')}]);
    if (!arm && (vSlot == ${SLOTS.indexOf('jacket')} || vSlot == ${SLOTS.indexOf('jacket2')} || vSlot == ${SLOTS.indexOf('jacket3')})) paint = flagged(vAt, under, paint);
    if (vSlot == ${SLOTS.indexOf('badge')}) paint = sleeved(uFlag, vAt, vLong);
  }
  // The trousers of a country. The shin has a slot of its own, so the design knows how high it is.
  if (uLegs > 0 && vId * 85.0 > 12.5 && vId * 85.0 < 48.5) {
    bool shin = vSlot == ${SLOTS.indexOf('trousers3')}, right = vId * 85.0 > 36.5, seat = vId * 85.0 < 24.5;
    float h = seat ? 1.0 : (vAt.y / vLong + 0.5) * 0.5 + (shin ? 0.0 : 0.5);
    if (shin || vSlot == ${SLOTS.indexOf('trousers')}) paint = trouser(vAt, h, seat ? 0.0 : (right ? 1.0 : -1.0) * vAt.x / max(length(vAt.xz), 0.001), uDyes[${SLOTS.indexOf('trousers')}], uDyes[${SLOTS.indexOf('trousers2')}], uLegC);
  }
  // A patch lies over the leg, so it isn't part of it. It has a slot of its own: with the one on the sleeve it would show the flag of the jacket. Legs are built from the bottom up and arms from the top down, so it is turned round.
  if (vSlot == ${SLOTS.indexOf('legFlag')}) paint = sleeved(uLegFlag, vAt * vec3(1.0, -1.0, -1.0) / ${BIG}, vLong);
  float l = dot(n, uLight) * 0.6 + n.y * 0.25 + 0.38;
  l += pow(1.0 - max(dot(n, normalize(vView)), 0.0), 2.5) * smoothstep(0.0, 0.5, dot(n, uLight)) * 0.7;
  // Hair catches the light strand by strand, so its light and shade end in points.
  if (vSlot == ${SLOTS.indexOf('hair')}) l += (sin(atan(vAt.x, vAt.z) * 21.0 + sin(vAt.y * 26.0) * 0.9) * 0.75 + sin(vAt.x * 60.0 + vAt.y * 17.0) * 0.25) * 0.1;
  vec3 c = paint;
  // Thin wool lets the light through, so its shade stays warm. 
  if (l < 0.32) c = vSlot == ${SLOTS.indexOf('extra')} ? mix(paint * 0.84, uShadeTint, 0.1) : mix(paint * 0.62, uShadeTint, 0.32);
  if (l < 0.32 && (vSlot == ${SLOTS.indexOf('shirt')} || vSlot == ${SLOTS.indexOf('shirt2')})) c = mix(paint * 0.76, uShadeTint, 0.16);
  else if (l > 0.9) c = mix(min(paint * 1.12, 1.0), uLightTint, 0.36);
  // Skin is flat, with a warm shade. Face and neck (part 6) are one colour, and the shade is only under the jaw and the nose. Hair shines in its own colour.
  if (vSlot == ${SLOTS.indexOf('skin')}) c = (abs(vId * 85.0 - 73.0) < 0.5 ? n.y < -0.4 : l < 0.14) ? paint * vec3(0.93, 0.8, 0.76) : paint;
  if (vSlot == ${SLOTS.indexOf('hair')}) c = l < 0.32 ? mix(paint * 0.68, uShadeTint, 0.12) : l > 0.92 ? min(paint * 1.25 + 0.03, 1.0) : paint;
  if (vSlot >= ${SLOTS.indexOf('fade')} && vSlot <= ${SLOTS.indexOf('fadeEnd')}) c = l < 0.32 ? paint * vec3(0.8, 0.72, 0.7) : paint;
  if (uWeaves[vSlot] == 10) {
    // Glass has no shade: the sky runs across it in slanted bands, with one bright glint.
    float k = vAt.x * 0.9 + vAt.y;
    // Every band is made from the lens's own colour, so it always matches.
    c = k < -0.05 ? paint * vec3(0.76, 0.68, 0.74) : k < 0.045 ? paint : min(paint * 1.1 + vec3(0.1, 0.13, 0.03), 1.0);
    if (abs(k - 0.085) < 0.013 || abs(k - 0.118) < 0.007) c = mix(paint, uGlint, 0.9);
  }
  c *= uGain;
  if (uLive[vSlot] > 0) c = alive(uLive[vSlot], c, paint, vAt);
  // What hangs close to a lamp catches its colour, in flat steps like all other light.
  vec3 at = cameraPosition - vView;
  for (int i = 0; i < uBulbCount; i++) {
    float near = (1.0 - distance(at, uBulbs[i].xyz) / 0.17) * uBulbs[i].w;
    if (near > 0.0) c = 1.0 - (1.0 - c) * (1.0 - uDyes[${SLOTS.indexOf('bulb')} + i % 3] * ceil(near * 3.0) / 3.0 * 0.6 * uDark);
  }
  if (vSlot >= ${SLOTS.indexOf('bulb')}) {
    float on = 0.6;
    for (int i = vSlot - ${SLOTS.indexOf('bulb')}; i < uBulbCount; i += 3) { on = uBulbs[i].w; break; }
    c = mix(paint * 0.62, min(paint * 1.2 + 0.14, 1.0), on);
  }
  outColor = vec4(c, vId);
}`

export const cloth = () =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...riderUniforms, ...kitUniforms(), uDyes: { value: SLOTS.map(() => new THREE.Color()) }, uWeaves: { value: SLOTS.map(() => 0) }, uBulbs: { value: Array.from({ length: BULBS }, () => new THREE.Vector4()) }, uBulbCount: { value: 0 },
      uLive: { value: SLOTS.map(() => 0) }, uTime: { value: 0 }, uLift: { value: 0 }, uCheer: { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG, blending: THREE.NoBlending,
  })

/** Colours everything made of this cloth. */
export function dye(m: THREE.ShaderMaterial, dyes: Dyes, weaves: Partial<Record<Slot, Weave>>, live: Partial<Record<Slot, Deed>> = {}) {
  SLOTS.forEach((s, i) => {
    m.uniforms.uDyes.value[i].set(dyes[s])
    m.uniforms.uLive.value[i] = DEEDS.indexOf(live[s] ?? 'none')
    m.uniforms.uWeaves.value[i] = WEAVES.indexOf(weaves[s] ?? 'plain')
  })
}

export type P3 = [number, number, number]
/** One rigid piece of the rider, put together from simple shapes and drawn in one go. */
export class Piece {
  private shapes: THREE.BufferGeometry[] = []
  /** part 0 to 6: pieces that pass in front of each other need different numbers. */
  constructor(private part = 0) {}
  private few = false
  /** For something small on screen: round things get fewer sides. */
  simple() { this.few = true; return this }

  add(g: THREE.BufferGeometry, slot: Slot, at: P3 = [0, 0, 0], size: P3 = [1, 1, 1], turn: P3 = [0, 0, 0], part = this.part) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size))
    // Small balls are a few pixels wide: half the triangles will do, and a button is one pixel.
    const big = Math.max(...size)
    if (this.few && (g === ball || g === bead)) g = big < 0.045 ? speck : big < 0.1 ? nub : knob
    else if (g === ball && big < 0.14) g = big < 0.035 ? speck : bead
    const one = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m)
    one.deleteAttribute('uv')
    const n = one.getAttribute('position').count
    one.setAttribute('slot', new THREE.BufferAttribute(new Float32Array(n).fill(SLOTS.indexOf(slot)), 1))
    one.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(n).fill(EDGES[slot]), 1))
    one.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1))
    this.shapes.push(one)
    return this
  }

  /** Everything of another piece, stretched. */
  put(from: Piece, size: P3) {
    for (const g of from.shapes) this.shapes.push(g.applyMatrix4(new THREE.Matrix4().makeScale(...size)))
    return this
  }

  /** Everything of another piece, moved and turned. */
  join(from: Piece, by: THREE.Matrix4) {
    for (const g of from.shapes) this.shapes.push(g.applyMatrix4(by))
    return this
  }

  get empty() { return !this.shapes.length }

  cut() {
    return this.empty ? new THREE.BufferGeometry() : mergeGeometries(this.shapes)
  }
}

export const ball = new THREE.SphereGeometry(1, 12, 7)
export const bead = new THREE.SphereGeometry(1, 8, 5)
const speck = new THREE.SphereGeometry(1, 6, 3)
/** For animals of 25 pixels. */
const [knob, nub] = [new THREE.SphereGeometry(1, 9, 5), new THREE.SphereGeometry(1, 7, 4)]
export const box = new THREE.BoxGeometry(1, 1, 1)
/** A tube standing up: top and bottom radius, height. gap: half an opening in front. */
export const tube = (top: number, bottom: number, high: number, sides = 10, gap = 0) => new THREE.CylinderGeometry(top, bottom, high, sides, 1, false, gap ? Math.PI + gap : 0, Math.PI * 2 - gap * 2)
/** A box with everything soft: bags, cushions, toys. hard: 0 is a ball, 1 a box. */
export function pillow(w: number, h: number, d: number, hard = 0.6) {
  const g = new THREE.SphereGeometry(1, 12, 8)
  const at = g.getAttribute('position')
  const k = (n: number) => Math.sign(n) * Math.abs(n) ** (1 - hard)
  for (let i = 0; i < at.count; i++) at.setXYZ(i, (k(at.getX(i)) * w) / 2, (k(at.getY(i)) * h) / 2, (k(at.getZ(i)) * d) / 2)
  g.computeVertexNormals()
  return g
}

/** A round shape from the bottom up: [height, radius]. Padding swells it between the seams. */
export function padded(rings: [y: number, r: number][], puffs = 0, swell = 0.12, sides = 12, gap = 0) {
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
  return new THREE.LatheGeometry(points, sides, gap ? Math.PI + gap : 0, Math.PI * 2 - gap * 2)
}
const turned = (rings: [y: number, r: number][], ...how: [number, number?, number?]) => new THREE.LatheGeometry(rings.map(([y, r]) => new THREE.Vector2(r, y)), ...how)
/** A strip of a round shape. a: its middle, counted from the front; wide: how far round it goes. */
export const arc = (rings: [y: number, r: number][], a: number, wide: number) => turned(rings, Math.max(2, Math.round(wide / 0.35)), Math.PI + a - wide / 2, wide)
/** A round shape without a bottom: the outside, and the inside to look into. */
export const hollow = (rings: [y: number, r: number][], sides = 12) => [turned(rings, sides), turned([...rings].reverse().map(([y, r]) => [y, r * 0.97]), sides)] as const
