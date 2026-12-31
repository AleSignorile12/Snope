import * as THREE from 'three'
import { FLAG_H, FLAG_W, pixels } from './flags'
import { WORD_H, WORD_W, word } from './letters'
import { legUniforms, trouserKit } from './legs'
import { DESIGNS, NATIONS, type Design, type Nation } from './nations'

/** Where the flags are: a big one on the back with three letters over it, clear of a hood, and a small one on the chest. The one on the sleeve is a patch of its own. In metres. */
const [BACK, WORD, CHEST] = [{ y: 0.142, w: 0.225, h: 0.15 }, { y: 0.29, cell: 0.0175 }, { x: -0.125, y: 0.33, w: 0.072, h: 0.048 }]
/** Five small squares in a row on the other side of the chest: our own mark. Never linked, never in five colours: that would be somebody else's. */
const ROW = { x: 0.128, y: 0.29, step: 0.0345, size: 0.0225 }
/** The patch on the upper arm: its width in metres, its height as a share of that half of the sleeve. */
export const PATCH = { w: 0.08, h: 0.17 }

/** Until a team jacket is on. */
const blank = new THREE.DataTexture(new Uint8Array(FLAG_W * FLAG_H * 4), FLAG_W, FLAG_H)
blank.needsUpdate = true
const sewn = new Map<string, [flag: THREE.DataTexture, word: THREE.DataTexture]>()
const sew = (code: string) => {
  let both = sewn.get(code)
  if (!both) {
    sewn.set(code, (both = [new THREE.DataTexture(pixels(code), FLAG_W, FLAG_H), new THREE.DataTexture(word(NATIONS[code].short), WORD_W, WORD_H)]))
    for (const t of both) t.needsUpdate = true
  }
  return both
}
/** How light a colour is, from 0 to 1. */
const light = (hex: string) => { const { r, g, b } = new THREE.Color(hex); return r * 0.3 + g * 0.59 + b * 0.11 }
/** The letters are white on a dark jacket; on a light one they take its own dark colour, if it has one. */
const inkOf = ({ a, b, c }: Nation) => (light(a) < 0.62 ? '#f7f5ef' : [b, c].filter((k) => light(a) - light(k) > 0.42)[0] ?? '#2b2a36')
/** The five squares are only ever white or black, whichever shows on the jacket (owner). */
const markOf = ({ a }: Nation) => (light(a) < 0.56 ? '#f7f5ef' : '#1b1b20')
export const kitUniforms = () => ({ uKit: { value: 0 }, uFlag: { value: blank }, uWord: { value: blank }, uInk: { value: new THREE.Color() }, uMark: { value: new THREE.Color() }, ...legUniforms(blank) })
/** Puts the designs and flags of countries on the cloth, or takes them off: one for the jacket, one for the trousers. */
export function badge(m: THREE.ShaderMaterial, code: string | null, legs: string | null) {
  trouserKit(m, legs, legs ? sew(legs)[0] : blank)
  m.uniforms.uKit.value = code ? DESIGNS.indexOf(NATIONS[code].design) + 1 : 0
  ;[m.uniforms.uFlag.value, m.uniforms.uWord.value] = code ? sew(code) : [blank, blank]
  if (!code) return
  m.uniforms.uInk.value.set(inkOf(NATIONS[code]))
  m.uniforms.uMark.value.set(markOf(NATIONS[code]))
}

const id = (d: Design) => DESIGNS.indexOf(d) + 1
const f = (n: number) => n.toFixed(4)
/** kit(): the design, from the three colours. y goes from the hips (0) to the neck (0.5); on an arm it goes along the sleeve.
    flagged(): the flags on top. Everything is flat: no line is thinner than a pixel of the rider. */
export const KIT_GLSL = /* glsl */ `
uniform int uKit;
uniform sampler2D uFlag, uWord;
uniform vec3 uInk, uMark;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
vec3 kit(int uKit, vec3 p, bool arm, vec3 a, vec3 b, vec3 c) {
  float x = p.x, y = p.y;
  if (!arm) {
    if (uKit == ${id('yoke')}) return y > 0.345 ? b : y > 0.32 ? c : a;
    if (uKit == ${id('band')}) { float d = abs(y - 0.36); return d < 0.03 ? b : d < 0.052 ? c : a; }
    if (uKit == ${id('fade')}) {
      // Five flat steps from the shoulders to the hem, each with a soft edge like a drift.
      float k = floor(clamp((0.4 - y + sin(x * 24.0 + p.z * 9.0) * 0.014) / 0.42, 0.0, 0.99) * 5.0) / 4.0;
      return k < 0.5 ? mix(a, c, k * 2.0) : mix(c, b, k * 2.0 - 1.0);
    }
    if (uKit == ${id('folk')}) {
      // A woven band: diamonds between two lines.
      float d = abs(y - 0.355);
      if (d < 0.052) return d > 0.036 || abs(fract(x / 0.085) - 0.5) * 0.085 + d < 0.026 ? b : c;
      return a;
    }
    if (uKit == ${id('chevron')}) { float v = y + abs(x) * 0.42; return v > 0.44 ? b : v > 0.4 ? a : v > 0.365 ? c : a; }
    if (uKit == ${id('sides')}) return abs(x) > 0.18 ? b : abs(x) > 0.158 ? c : a;
    if (uKit == ${id('front')}) return p.z > 0.0 ? (y > 0.36 ? b : a) : abs(x) < 0.1 ? b : abs(x) < 0.122 ? c : a;
    if (uKit == ${id('thirds')}) return y > 0.315 ? a : y > 0.125 ? b : c;
    // Not letters anybody can read, just where they would be.
    if (uKit == ${id('letters')}) return p.z < 0.0 && abs(x - 0.075) < 0.022 && y < 0.3 && fract(y / 0.052) < 0.66 ? b : a;
    if (uKit == ${id('ribs')}) return y > 0.072 ? a : y > 0.045 ? b : y > 0.018 ? vec3(0.96, 0.95, 0.93) : c;
    if (uKit == ${id('streaks')}) { float t = y + x * 0.35 + 0.03 * sin(x * 31.0); return t < 0.05 ? b : t < 0.1 ? c : t > 0.125 && t < 0.142 ? c : a; }
    if (uKit == ${id('sash')}) { float w = abs(y - 0.24 - x * 0.75); return w < 0.05 ? b : w < 0.078 ? c : a; }
    if (uKit == ${id('shoulders')}) return y > 0.36 ? b : y > 0.325 ? c : a;
  }
  // Green, white and red, slanting round the arm.
  if (arm && uKit == ${id('ribbon')}) { float t = y - 0.052 + p.z * 0.55; return t < 0.0 || t > 0.054 ? a : t < 0.018 ? vec3(0.12, 0.6, 0.33) : t < 0.036 ? vec3(0.96, 0.95, 0.93) : c; }
  // Round the body and round the sleeve, so nothing stretches at the sides.
  float s = arm ? atan(x, p.z) * 0.09 : atan(x, -p.z) * 0.2;
  if (uKit == ${id('zebra')}) return sin(y * 78.0 + sin(s * 24.0) * 2.1 + sin(s * 9.0 + y * 14.0)) > 0.0 ? b : a;
  if (uKit == ${id('maze')}) {
    vec2 cell = floor(vec2(s, y) / 0.066), q = fract(vec2(s, y) / 0.066);
    float h = dice(cell);
    bool line = (h < 0.5 && q.y < 0.24) || (h > 0.34 && h < 0.82 && q.x < 0.24);
    return line ? (dice(floor(cell / 3.0)) < 0.55 ? b : c) : a;
  }
  if (uKit == ${id('map')}) { if (!arm && y < 0.11) return c; float h = sin(s * 13.0 + 1.0) + sin(y * 15.0 + s * 6.0) + sin((s - y) * 9.0); return abs(fract(h * 1.15) - 0.5) < 0.13 ? b : a; }
  if (uKit == ${id('jungle')}) {
    if (!arm && y > 0.34 + 0.02 * sin(s * 40.0)) return c;
    vec2 g = vec2(s, y) / 0.11; g.x += mod(floor(g.y), 2.0) * 0.5;
    vec2 q = abs(fract(g) - 0.5);
    return q.x * 1.5 + q.y * 0.9 < 0.34 && q.x > 0.045 ? b : a;
  }
  if (uKit == ${id('spots')}) { vec2 g = vec2(s, y) / 0.072; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 q = fract(g) - 0.5 + 0.18 * vec2(dice(floor(g)) - 0.5, dice(floor(g) + 7.0) - 0.5); return dot(q, q) < 0.085 ? b : a; }
  if (uKit == ${id('collage')}) { vec2 g = vec2(s + y * 0.45, y - s * 0.3) / 0.115; float h = dice(floor(g) + (fract(g.x) + fract(g.y) > 1.05 ? 17.0 : 0.0)); return h < 0.44 ? a : h < 0.72 ? b : c; }
  if (uKit == ${id('marble')}) { float h = sin(s * 25.0 + sin(y * 19.0) * 1.9) + sin(y * 27.0 + sin(s * 17.0) * 2.2); return h > 0.75 ? b : h < -1.25 ? c : a; }
  if (uKit == ${id('specks')}) { vec2 g = vec2(s, y) / 0.06; return dice(floor(g)) > 0.7 && length(fract(g) - 0.5) < 0.3 ? c : a; }
  if (uKit == ${id('stars')}) { vec2 g = vec2(s, y) / 0.13; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 q = abs(fract(g) - 0.5); return q.x * q.y < 0.011 && q.x + q.y < 0.33 ? c : a; }
  if (uKit == ${id('checks')}) { float h = mod(floor(s / 0.06) + floor(y / 0.06), 2.0); return h < 0.5 ? b : a; }
  if (uKit == ${id('stripes')}) return fract(s / 0.092 + 0.25) < 0.5 ? b : a;
  return a;
}
/** u to the right and v down, from 0 to 1 on the flag. A thin seam runs round it, so a white flag shows on a white jacket. */
vec3 patchOn(vec2 uv, vec2 size, vec3 under, vec3 paint) {
  vec2 out2 = (abs(uv - 0.5) - 0.5) * size;
  float d = max(out2.x, out2.y);
  if (d > 0.009) return paint;
  vec4 t = d > 0.0 ? vec4(0.0) : texelFetch(uFlag, ivec2(clamp(uv, 0.0, 0.999) * vec2(${f(FLAG_W)}, ${f(FLAG_H)})), 0);
  if (t.a > 0.5) return t.rgb;
  return d > 0.0 ? (dot(under, vec3(0.34)) > 0.6 ? under * 0.7 : mix(under, vec3(0.96, 0.95, 0.93), 0.55)) : paint;
}
bool inked(vec2 at) {
  ivec2 k = ivec2(floor(at));
  return k.x >= 0 && k.y >= 0 && k.x < ${WORD_W} && k.y < ${WORD_H} && texelFetch(uWord, k, 0).a > 0.5;
}
/** Three letters over the flag. Their edge has the main colour of the jacket: you only see it where a pattern runs behind them. */
vec3 written(vec3 p, vec3 under, vec3 paint) {
  vec2 at = vec2(p.x, ${f(WORD.y)} - p.y) / ${f(WORD.cell)} + vec2(${f(WORD_W / 2)}, ${f(WORD_H / 2)});
  if (inked(at)) return uInk;
  for (int i = 0; i < 9; i++) if (inked(at + vec2(float(i % 3 - 1), float(i / 3 - 1)) * 0.75)) return under;
  return paint;
}
vec3 flagged(vec3 p, vec3 under, vec3 paint) {
  if (p.z > 0.0) return p.y > ${f(BACK.y + BACK.h / 2 + 0.012)} ? written(p, under, paint) : patchOn(vec2(0.5 + p.x / ${f(BACK.w)}, 0.5 - (p.y - ${f(BACK.y)}) / ${f(BACK.h)}), vec2(${f(BACK.w)}, ${f(BACK.h)}), under, paint);
  vec2 row = vec2(p.x - ${f(ROW.x)}, p.y - ${f(ROW.y)});
  if (abs(row.x) < ${f(ROW.step * 2.5)} && abs(row.y) < ${f(ROW.size / 2)} && fract(row.x / ${f(ROW.step)} + 0.5) < ${f(ROW.size / ROW.step)}) return uMark;
  return patchOn(vec2(0.5 - (p.x - ${f(CHEST.x)}) / ${f(CHEST.w)}, 0.5 - (p.y - ${f(CHEST.y)}) / ${f(CHEST.h)}), vec2(${f(CHEST.w)}, ${f(CHEST.h)}), under, paint);
}
/** The patch on the sleeve lies flat on the outside of the arm: up is towards the shoulder. long: how far that half of the arm is stretched. */
vec3 sleeved(sampler2D flag, vec3 p, float len) {
  vec2 uv = vec2(0.5 + (p.x > 0.0 ? 1.0 : -1.0) * p.z / ${f(PATCH.w)}, 0.5 + p.y / len / ${f(PATCH.h)});
  vec4 t = texelFetch(flag, ivec2(clamp(uv, 0.0, 0.999) * vec2(${f(FLAG_W)}, ${f(FLAG_H)})), 0);
  return t.a > 0.5 ? t.rgb : vec3(0.96, 0.95, 0.93);
}
`
