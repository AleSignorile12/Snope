import * as THREE from 'three'
import { DOT_MAX, DOT_PITCH, KINDS, RAMP, RIDER_PIXEL, type Kind, type Palette } from '../look/palettes'

const VERT = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`

// Step 1: one texel per dot. Averages the world under each dot, so dots swell
// and shrink smoothly while things move instead of blinking on and off.
const CELLS = /* glsl */ `
precision highp float;
out vec4 outCell;
uniform sampler2D uWorld, uWorldDepth;
uniform vec2 uNearFar;
const int P = ${DOT_PITCH};
float dist(ivec2 p) {
  p = clamp(p, ivec2(0), textureSize(uWorldDepth, 0) - 1);
  float z = texelFetch(uWorldDepth, p, 0).r * 2.0 - 1.0;
  return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x));
}
int kindAt(ivec2 p) {
  vec4 w = texelFetch(uWorld, min(p, textureSize(uWorld, 0) - 1), 0);
  int kind = int(w.r * 15.0 + 0.5);
  return kind == ${RAMP.lamp} && w.b > 0.03 && w.b < 0.9 ? ${RAMP.snow} : kind;
}
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy) * P;
  int middle = kindAt(o + P / 2);
  float ink = 0.0, crest = 0.0;
  for (int y = 0; y < P; y++) for (int x = 0; x < P; x++) {
    ivec2 p = o + ivec2(x, y);
    if (kindAt(p) != middle) continue;
    ink += texelFetch(uWorld, min(p, textureSize(uWorld, 0) - 1), 0).g;
    // A crest is where this slope ends and something much further away begins.
    if (middle == ${RAMP.snow}) {
      float d = dist(p);
      if (dist(p + ivec2(0, P)) > d * 1.55 && d > 14.0) crest += exp(-d / 230.0);
    }
  }
  float n = float(P * P);
  outCell = vec4(max(ink, crest * 0.6) / n, float(middle) / 15.0, 0.0, 1.0);
}`

// Step 2, at full screen resolution: flat colours, round dots, solid characters.
const FINAL = /* glsl */ `
precision highp float;
out vec4 outColor;
uniform sampler2D uWorld, uWorldDepth, uRider, uRiderDepth, uCells;
uniform vec3 uFills[${KINDS * 3}];
uniform vec3 uHaze, uOutline;
uniform float uScale, uRiderPixel;
uniform vec2 uNearFar;
const float P = ${DOT_PITCH.toFixed(1)};

float metres(sampler2D depth, ivec2 p) {
  float z = texelFetch(depth, p, 0).r * 2.0 - 1.0;
  return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x));
}

vec3 world(vec2 at) {
  vec4 w = texelFetch(uWorld, ivec2(at), 0);
  int kind = int(w.r * 15.0 + 0.5);
  // Lamplight on snow comes as a lamp that is neither lit nor dark: how strong, and whether the snow under it is in the shade.
  float warm = 0.0;
  if (kind == ${RAMP.lamp} && w.b > 0.03 && w.b < 0.9) {
    int v = int(w.b * 16.0 + 0.5) + 1;
    warm = float(v / 2) * 0.034;
    w.b = float(v % 2);
    kind = ${RAMP.snow};
  }
  vec3 fill = mix(uFills[kind * 3], uFills[kind * 3 + 1], w.b);
  vec2 cell = floor(at / P);
  vec4 c = texelFetch(uCells, ivec2(cell), 0);
  if (c.r > 0.012 && int(c.g * 15.0 + 0.5) == kind) {
    float r = P * ${DOT_MAX.toFixed(2)} * sqrt(min(c.r * 1.15, 1.0));
    float soft = 0.6 / uScale;
    fill = mix(fill, uFills[kind * 3 + 2], 1.0 - smoothstep(r - soft, r + soft, length(at - (cell + 0.5) * P)));
  }
  return mix(min(fill + uFills[${RAMP.lamp * 3}] * warm, 1.0), uHaze, w.a);
}

// Characters live on their own, chunkier pixel grid.
vec4 riderAt(ivec2 q) {
  if (any(lessThan(q, ivec2(0))) || any(greaterThanEqual(q, textureSize(uRider, 0)))) return vec4(0.0);
  vec4 r = texelFetch(uRider, q, 0);
  ivec2 p = min(ivec2((vec2(q) + 0.5) * uRiderPixel), textureSize(uWorldDepth, 0) - 1);
  return texelFetch(uRiderDepth, q, 0).r <= texelFetch(uWorldDepth, p, 0).r ? r : vec4(0.0);
}

void main() {
  vec2 at = gl_FragCoord.xy / uScale;
  ivec2 q = ivec2(at / uRiderPixel);
  const ivec2 near[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  vec4 r = riderAt(q);
  if (r.a > 0.0) {
    float d = texelFetch(uRiderDepth, q, 0).r;
    vec3 c = r.rgb;
    // Where one part passes behind another, darken the part behind.
    for (int i = 0; i < 4; i++) {
      vec4 o = riderAt(q + near[i]);
      if (o.a > 0.0 && abs(o.a - r.a) > 0.01 && texelFetch(uRiderDepth, q + near[i], 0).r < d) {
        c = mix(r.rgb, uOutline, 0.55);
        break;
      }
    }
    outColor = vec4(c, 1.0);
    return;
  }
  for (int i = 0; i < 4; i++) if (riderAt(q + near[i]).a > 0.0) {
    outColor = vec4(uOutline, 1.0);
    // Below whatever stands or slides on the snow there is no ink but the shade it presses into it: ink there cuts it loose from the ground.
    if (i == 2) {
      ivec2 p = min(ivec2((vec2(q) + 0.5) * uRiderPixel), textureSize(uWorldDepth, 0) - 1);
      float off = metres(uRiderDepth, q + near[i]) - metres(uWorldDepth, p);
      if (int(texelFetch(uWorld, p, 0).r * 15.0 + 0.5) == ${RAMP.snow} && off > -0.12 && off < 0.3) outColor = vec4(mix(uFills[${RAMP.snow * 3 + 1}], uOutline, 0.1), 1.0);
    }
    return;
  }
  outColor = vec4(world(at), 1.0);
}`

/** Turns the raw world and rider buffers into dots and solid pixels. */
export class PixelPass {
  private world = this.target(true)
  private rider = this.target(true)
  private cells = this.target(false)
  private camera = new THREE.Camera()
  private uniforms = {
    uWorld: { value: this.world.texture },
    uWorldDepth: { value: this.world.depthTexture },
    uRider: { value: this.rider.texture },
    uRiderDepth: { value: this.rider.depthTexture },
    uCells: { value: this.cells.texture },
    uNearFar: { value: new THREE.Vector2() },
    uFills: { value: Array.from({ length: KINDS * 3 }, () => new THREE.Color()) },
    uHaze: { value: new THREE.Color() },
    uRiderPixel: { value: RIDER_PIXEL },
    uOutline: { value: new THREE.Color() },
    uScale: { value: 1 },
  }
  private cellScene = this.quad(CELLS)
  private finalScene = this.quad(FINAL)

  private quad(fragmentShader: string) {
    const scene = new THREE.Scene()
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: this.uniforms,
        vertexShader: VERT,
        fragmentShader,
        blending: THREE.NoBlending,
        depthTest: false,
        depthWrite: false,
      }),
    )
    mesh.frustumCulled = false
    scene.add(mesh)
    return scene
  }

  private target(depth: boolean) {
    return new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: depth,
      depthTexture: depth ? new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) : null,
    })
  }

  setSize(w: number, h: number, scale: number) {
    this.world.setSize(w, h)
    // Keep each rider pixel a whole number of screen pixels.
    const block = Math.max(1, Math.round(RIDER_PIXEL * scale) / scale)
    this.uniforms.uRiderPixel.value = block
    this.rider.setSize(Math.round(w / block), Math.round(h / block))
    this.cells.setSize(Math.ceil(w / DOT_PITCH), Math.ceil(h / DOT_PITCH))
    this.uniforms.uScale.value = scale
  }

  apply(palette: Palette) {
    const u = this.uniforms
    for (const kind of Object.keys(palette.surfaces) as Kind[])
      palette.surfaces[kind].forEach((hex, i) => u.uFills.value[RAMP[kind] * 3 + i].set(hex))
    u.uHaze.value.set(palette.haze)
    u.uOutline.value.set(palette.outline)
  }

  /** Share of the picture each surface kind covers, for checking colour balance. */
  shares(renderer: THREE.WebGLRenderer): number[] {
    const { width, height } = this.world
    const px = new Uint8Array(width * height * 4)
    renderer.readRenderTargetPixels(this.world, 0, 0, width, height, px)
    const count = new Array(KINDS).fill(0)
    for (let i = 0; i < px.length; i += 4) count[Math.round((px[i] / 255) * 15)] += 400 / px.length
    return count
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.uniforms.uNearFar.value.set(camera.near, camera.far)
    renderer.setClearColor(0x000000, 0)
    camera.layers.set(0)
    renderer.setRenderTarget(this.world)
    renderer.render(scene, camera)
    camera.layers.set(1)
    renderer.setRenderTarget(this.rider)
    renderer.render(scene, camera)
    renderer.setRenderTarget(this.cells)
    renderer.render(this.cellScene, this.camera)
    renderer.setRenderTarget(null)
    renderer.render(this.finalScene, this.camera)
  }
}
