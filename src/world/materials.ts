import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import { RUNS_GLSL, SLOPE } from './terrain'

export const TRAIL_POINTS = 18
export const TRAIL_STEP = 0.6

// World surfaces don't output colours. They output what they are, how big their
// dot is, whether they are lit, and how far into the haze they sit. The pixel
// pass fills each surface with one flat colour and adds the dots.

/** Pools of light the snow can show at once. */
export const LAMPS = 14
export const worldUniforms = {
  uLight: { value: new THREE.Vector3() },
  uDisc: { value: new THREE.Vector3() },
  uDiscSize: { value: 1 },
  uShadowMap: { value: null as THREE.Texture | null },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uRiderZ: { value: 0 },
  /** Height above the camera where rock turns to snow. */
  uSnowLine: { value: 330 },
  /** Northern lights: 0 or 1, and the clock that moves them. */
  uAurora: { value: 0 },
  uSway: { value: new THREE.Vector3() },
  /** Lights on: 0 or 1, and the pools of light they throw on the snow (x, z, half width, half depth). */
  uNight: { value: 0 },
  uLamps: { value: Array.from({ length: LAMPS + 1 }, () => new THREE.Vector4()) },
  /** The mountain in use: curves of the main run, side runs (from, to, out), and the lake (x, z, size). */
  uPath: { value: new THREE.Vector3() },
  uRuns: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
  uLake: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** Sideways position of the rider's own track, one value every TRAIL_STEP metres behind. */
  uTrail: { value: new Float32Array(TRAIL_POINTS) },
  /** The same for whoever rides along: x for the first of them, y for the second. */
  uTrail2: { value: new Float32Array(TRAIL_POINTS * 2).fill(1e6) },
  uPalZ: { value: new THREE.Vector2() },
  /** Half the distance between the two lines of that track. */
  uGap: { value: 0.13 },
  uClear: { value: new THREE.Vector3(0, -1, 5) },
}

// What gets between the camera and the rider's back is left out. d: from the camera, level.
const CLEAR = /* glsl */ `
uniform vec3 uClear;
bool between(vec2 d, float wide) { return dot(d, uClear.xy) < uClear.z && abs(d.x * uClear.y - d.y * uClear.x) < wide; }`

const VERT = /* glsl */ `
in float ramp;
flat out float vRamp;
out vec3 vNormal2;
out vec3 vWorld;
out float vDist;
flat out float vGone;
${CLEAR}
void main() {
  mat4 m = modelMatrix;
  vGone = 0.0;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
    // A tree that stands in between goes as a whole.
    vec2 trunk = m[3].xz - cameraPosition.xz;
    if (between(trunk, 2.0) && dot(trunk, uClear.xy) > -2.5) vGone = 1.0;
  #endif
  vec4 w = m * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal2 = normalize(mat3(m) * normal);
  vRamp = ramp;
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

const COMMON = /* glsl */ `
precision highp float;
flat in float vRamp;
in vec3 vNormal2;
in vec3 vWorld;
in float vDist;
out vec4 outData;
uniform vec3 uLight;
uniform vec3 uDisc;
uniform float uDiscSize;
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform float uRiderZ;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Haze moves in a few flat steps, so distance reads as layers.
vec4 pack(float kind, float ink, float lit, float haze) {
  return vec4(kind / 15.0, clamp(ink, 0.0, 1.0), lit, floor(clamp(haze, 0.0, 1.0) * 5.0 + 0.5) / 5.0);
}
float hazeAt(float d) { return 0.8 * (1.0 - exp(-pow(d / 210.0, 1.5))); }
float skyBand(float y) { return 1.0 - floor(smoothstep(0.0, 0.42, y) * 4.0 + 0.5) / 4.0; }
`

const TERRAIN = /* glsl */ `
${RUNS_GLSL}
uniform float uTrail[${TRAIL_POINTS}];
uniform vec2 uTrail2[${TRAIL_POINTS}], uPalZ;
uniform float uGap, uNight;
uniform vec4 uLamps[${LAMPS + 1}];
float castShadow() {
  vec3 p = (uShadowMatrix * vec4(vWorld, 1.0)).xyz;
  if (any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) return 0.0;
  // The snow itself throws no shadow, so the margin can be small: more, and shadows start away from the feet and everybody floats.
  float s = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
    s += step(texture(uShadowMap, p.xy + vec2(x, y) * 0.0008).r + 0.0002, p.z);
  vec2 e = smoothstep(vec2(0.0), vec2(0.06), p.xy) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - p.xy);
  return s / 9.0 * e.x * e.y;
}
// A track is a line that never gets thinner than one dot.
float track(float d, float w) { return 1.0 - smoothstep(w, w * 1.5, abs(d)); }
// Short level dashes lying on the snow, fixed to the ground so they glide past.
float dashes(vec3 p) {
  float row = floor(p.z / 4.0);
  float id = row;
  float x = p.x + hash(vec2(id, 3.0)) * 40.0;
  float cell = floor(x / 6.0);
  float r = hash(vec2(cell, id));
  float along = abs(fract(x / 6.0) - 0.5);
  float across = abs(fract(p.z / 4.0) - 0.5) * 4.0;
  float thick = max(0.16, 0.0026 * vDist * vDist);
  return step(r, 0.17) * step(along, 0.12 + 0.3 * hash(vec2(id, cell))) * (1.0 - smoothstep(thick, thick * 1.4, across));
}
void main() {
#ifdef FAR
  if (vDist < 330.0) discard;
#endif
  vec3 n = normalize(vNormal2);
  vec3 flatN = normalize(vec3(0.0, 1.0, -${SLOPE.toFixed(2)}));
  float z = vWorld.z;
  float ink = 0.0;
  float mark = dashes(vWorld) * (1.0 - smoothstep(22.0, 42.0, vDist));
  ink = mark * 0.4;
  float w = max(0.13, 0.0065 * vDist);
  float far = 1.0 - smoothstep(35.0, 95.0, vDist);
  // Old tracks weave down the main run, and one down each side run.
  if (far > 0.0) {
    float mid = pathX(z);
    float old = max(track(vWorld.x - mid - 2.2 - 2.4 * sin(z * 0.071), w), track(vWorld.x - mid + 3.0 - 2.0 * sin(z * 0.053 + 2.0), w));
    for (int i = 0; i < 4; i++) {
      float k = (-z - uRuns[i].x) / (uRuns[i].y - uRuns[i].x);
      if (k > 0.0 && k < 1.0) { float s = sin(3.14159265 * k); old = max(old, track(vWorld.x - mid - uRuns[i].z * s * s - 1.6 * sin(z * 0.06), w)); }
    }
    ink = max(ink, old * far * 0.6);
  }
  float back = (z - uRiderZ) / ${TRAIL_STEP.toFixed(1)};
  if (back > 0.0 && back < ${(TRAIL_POINTS - 1).toFixed(1)}) {
    int i = int(back);
    float x0 = uTrail[i], x1 = uTrail[i + 1];
    if (abs(x0) < 9e5 && abs(x1) < 9e5) ink = max(ink, track(abs(vWorld.x - mix(x0, x1, fract(back))) - uGap, 0.035));
  }
  // The mascots' own tracks: one line each, their boards are that narrow.
  for (int k = 0; k < 2; k++) {
    back = (z - uPalZ[k]) / ${TRAIL_STEP.toFixed(1)};
    if (back <= 0.0 || back >= ${(TRAIL_POINTS - 1).toFixed(1)}) continue;
    int i = int(back);
    float x0 = uTrail2[i][k], x1 = uTrail2[i + 1][k];
    if (abs(x0) < 9e5 && abs(x1) < 9e5) ink = max(ink, track(vWorld.x - mix(x0, x1, fract(back)), 0.09));
  }
  // Slopes that turn away from the light, and cast shadows, take the shaded colour.
  float turned = dot(n, uLight) - dot(flatN, uLight);
  float lit = turned < -0.1 - 0.0007 * vDist || castShadow() > 0.5 ? 0.0 : 1.0;
  float kind = vRamp;
  // Snow lies in patches on the ice, and slides off anything steep.
  vec2 e = (vWorld.xz - uLake.xy) / uLake.zw;
  float rim = length(e) + 0.1 * (noise(vWorld.xz * 0.12) - 0.5);
  if (rim < 1.0 && noise(vWorld.xz * vec2(0.05, 0.13)) < 0.66) { kind = ${RAMP.ice.toFixed(1)}; ink = max(ink, mark * 0.6); }
  else if (n.y < 0.77 + 0.06 * (noise(vWorld.xz * 0.2) - 0.5)) { kind = ${RAMP.mountain.toFixed(1)}; ink = lit * 0.2; }
  // Warm light under the windows, thinning out in flat steps with a loose edge. The pass lays it over the snow, tracks and all.
  if (uNight > 0.5 && kind == ${RAMP.snow.toFixed(1)}) {
    float glow = 9.0;
    vec4 own = uLamps[${LAMPS}];
    for (int i = 0; i < ${LAMPS}; i++) if (uLamps[i].z > 0.3) glow = min(glow, length((vWorld.xz - uLamps[i].xy) / uLamps[i].zw));
    glow += 0.34 * (noise(vWorld.xz * 0.8) - 0.5);
    float warm = min(1.0 - glow, 1.0);
    // What the rider wears lights the snow at half strength, and has no edge to speak of.
    if (own.z > 0.3) { float k = max(0.0, 1.0 - length(vWorld.xz - own.xy) / own.z); warm = max(warm, 0.55 * k * k * (3.0 - 2.0 * k)); }
    if (warm > 0.0) { float step7 = ceil(warm * 7.0 - 0.35); if (step7 > 0.0) { kind = ${RAMP.lamp.toFixed(1)}; lit = (2.0 * step7 + lit - 1.0) / 16.0; } }
  }
  outData = pack(kind, ink, lit, hazeAt(vDist));
}`

/** Metres from the camera: trees with branches end, plain ones begin, and those join into groves. */
export const PLAIN_FROM = 168
export const GROVES_FROM = 260
const TREE = /* glsl */ `
flat in float vGone;
void main() {
  if (vDist < FROM || vDist > TO || vGone > 0.5) discard;
  vec3 n = normalize(vNormal2);
  float l = dot(n, uLight);
  bool isSnow = abs(vRamp - ${RAMP.cap.toFixed(1)}) < 0.5;
  float lit = step(isSnow ? 0.12 : 0.2, l);
  outData = pack(vRamp, 0.0, lit, hazeAt(vDist));
}`

/** Cabins, gates and ramps: things you can meet stay crisp and undotted. */
const PROP = /* glsl */ `
${CLEAR}
uniform float uNight;
void main() {
  // A flag the rider has just passed would fill the picture, so the gap to the camera is kept clear.
  if (vDist < 8.0 && between(vWorld.xz - cameraPosition.xz, 2.6)) discard;
  float lit = step(0.15, dot(normalize(vNormal2), uLight));
  float haze = hazeAt(vDist) * 0.8;
  // A light is as bright on its dark side, and shows from far away.
  if (vRamp > ${(RAMP.lamp - 0.5).toFixed(1)} && uNight > 0.5) { lit = 1.0; haze *= 0.25; }
  outData = pack(vRamp, 0.0, lit, haze);
}`

const MOUNTAIN = /* glsl */ `
uniform float uSnowLine;
void main() {
  vec3 n = normalize(vNormal2);
  bool ice = abs(vRamp - ${RAMP.accent.toFixed(1)}) < 0.5;
  bool woods = ice || abs(vRamp - ${RAMP.ridge.toFixed(1)}) < 0.5;
  float up = vWorld.y - cameraPosition.y;
  float side = dot(normalize(vec3(n.x, 0.25, n.z * 0.2)), normalize(vec3(uLight.x, 0.25, 0.0)));
  float lit = step(0.3, side);
  vec3 d = normalize(vWorld - cameraPosition);
  float rough = noise(vec2(atan(d.x, -d.z) * 34.0, d.y * 12.0)) * 190.0;
  float kind = !woods && up + rough > uSnowLine ? ${RAMP.cap.toFixed(1)} : vRamp;
  float ink = kind == vRamp ? lit * (ice ? 0.0 : woods ? 0.14 : 0.24) : 0.0;
  float haze = ice ? 0.2 : woods ? 0.75 * smoothstep(20.0, -190.0, up) : 0.2 + 0.6 * smoothstep(260.0, -60.0, up);
  outData = pack(kind, ink, lit, haze);
}`

/** Northern lights in this direction: 1 the bright edge, 0 the veil, -1 none. */
const LIGHTS = /* glsl */ `
uniform float uAurora;
uniform vec3 uSway;
float lights(vec3 d) {
  if (uAurora > 0.5) {
    // Two slow curtains: a bright lower edge and a darker veil above it.
    float a = atan(d.x, -d.z);
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float foot = 0.125 + k * 0.055 + 0.022 * sin(a * (5.0 - k) + uSway.x + k * 2.0) + 0.012 * sin(a * 13.0 - uSway.z);
      float tall = (0.045 + 0.02 * sin(a * 7.0 + uSway.y + k)) * smoothstep(1.1, 0.5, abs(a - 0.1 + k * 0.5));
      float up = d.y - foot;
      if (up > 0.0 && up < tall) return step(up, tall * 0.36);
    }
  }
  return -1.0;
}`

const SKY = LIGHTS + /* glsl */ `
void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  float on = lights(d);
  if (on >= 0.0) { outData = pack(${RAMP.accent.toFixed(1)}, 0.0, on, 0.0); return; }
  outData = dot(d, normalize(uDisc)) > uDiscSize
    ? pack(${RAMP.light.toFixed(1)}, 0.0, 1.0, 0.0)
    : pack(${RAMP.sky.toFixed(1)}, 0.0, skyBand(d.y), 0.0);
}`

/** Stars and snow spray. */
const POINT_VERT = /* glsl */ `
in float size;
in float bright;
flat out float vBright;
flat out float vHigh;
flat out vec3 vWay;
void main() {
  vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  vBright = max(bright, 0.0);
  // Below 0: a flake in its own shade.
  vHigh = bright < 0.0 ? 1.0 : position.y / 3200.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size;
}`
const POINT_FRAG = /* glsl */ `
precision highp float;
flat in float vBright;
flat in float vHigh;
flat in vec3 vWay;
uniform float uRamp, uDiscSize;
uniform vec3 uDisc;
${LIGHTS}
float skyBand(float y) { return 1.0 - floor(smoothstep(0.0, 0.42, y) * 4.0 + 0.5) / 4.0; }
out vec4 outData;
void main() {
  // Stars stay behind the moon and the northern lights.
  if (uRamp == ${RAMP.sky.toFixed(1)}) { vec3 d = normalize(vWay); if (dot(d, normalize(uDisc)) > uDiscSize || lights(d) >= 0.0) discard; }
  outData = vec4(uRamp / 15.0, vBright, skyBand(vHigh), 0.0); }`

const surface = (body: string, side: THREE.Side = THREE.FrontSide, far = false) =>
  new THREE.ShaderMaterial({
    defines: far ? { FAR: 1 } : {},
    glslVersion: THREE.GLSL3,
    uniforms: worldUniforms,
    vertexShader: VERT,
    fragmentShader: COMMON + body,
    blending: THREE.NoBlending,
    side,
  })

export const terrainMaterial = surface(TERRAIN)
const trees = (from: number, to: number) => {
  const m = surface(TREE, THREE.DoubleSide)
  m.defines = { FROM: from.toFixed(1), TO: to.toFixed(1) }
  return m
}
export const treeMaterial = trees(0, PLAIN_FROM + 6)
/** The same surfaces for what is too far away to need detail. They only show beyond the detailed ones. */
export const farGroundMaterial = surface(TERRAIN, THREE.FrontSide, true)
export const farTreeMaterial = trees(PLAIN_FROM, GROVES_FROM + 4)
export const groveMaterial = trees(GROVES_FROM, 9999)
export const propMaterial = surface(PROP, THREE.DoubleSide)
/** Things you climb into: like propMaterial, but never cut away in front of the camera. */
export const closeMaterial = surface(PROP.replace(/if \(vDist.*discard;/, ''), THREE.DoubleSide)
export const mountainMaterial = surface(MOUNTAIN, THREE.DoubleSide)
export const skyMaterial = surface(SKY, THREE.BackSide)

export const pointMaterial = (ramp: number) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { uRamp: { value: ramp }, uDisc: worldUniforms.uDisc, uDiscSize: worldUniforms.uDiscSize, uAurora: worldUniforms.uAurora, uSway: worldUniforms.uSway },
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    blending: THREE.NoBlending,
  })
