import * as THREE from 'three'
import type { MoveId } from './moves'
import { NO_TRACK, type Actor, type Pose } from './pose'
import { Rider, type Outfit } from './rider'

/** A jump to act out: half turns (plus is left), flips (plus is backwards), then grabs in order. */
export interface Act { half?: number; flip?: number; moves?: MoveId[]; tweak?: boolean; switch?: boolean }

const LOOP = 3.4
const [UP, DOWN] = [0.7, 2.5]
const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)

/** The rider doing one trick at a time t, on the spot. */
export function actPose({ half = 0, flip = 0, moves = [], tweak = false, switch: sw = false }: Act, t: number): Pose {
  const now = t % LOOP
  const k = part((now - UP) / (DOWN - UP))
  const air = k > 0 && k < 1
  const turn = smooth(part((k - 0.06) / 0.84))
  const start = sw ? Math.PI : 0
  // Hands go down once the turn has started and are back before the snow.
  const reach = part((k - 0.12) / 0.14) * part((0.9 - k) / 0.12)
  const n = Math.min(moves.length - 1, Math.floor(part((k - 0.12) / 0.72) * moves.length))
  const share = part((k - 0.12) / 0.72) * moves.length - n
  const between = moves.length > 1 ? part(share / 0.2 + (n ? 0 : 1)) * part((1 - share) / 0.2 + (n < moves.length - 1 ? 0 : 1)) : 1
  // After landing, a short pause and then back to facing forwards for the next go.
  const after = smooth(part((now - DOWN - 0.45) / 0.35))
  const landed = start + half * Math.PI
  const home = start + Math.round((landed - start) / (Math.PI * 2)) * Math.PI * 2
  return {
    x: 0, y: 4 * k * (1 - k) * 1.25, z: 0, speed: 14, heading: 0, pitch: 0, carve: 0, brake: 0, sit: 0,
    crouch: smooth(part(now / UP)) * 0.8 * (1 - part(k * 7)),
    lift: part(k * 7) * part((1 - k) * 9),
    curl: half || flip ? part((k - 0.03) / 0.12) * part((0.88 - k) / 0.12) : 0,
    land: k < 1 ? 0 : part((now - DOWN) / 0.09) * (1 - smooth(part((now - DOWN - 0.09) / 0.45))),
    grab: moves.length ? reach * between : 0,
    move: moves[Math.max(0, n)],
    tweak: tweak ? smooth(part((k - 0.3) / 0.14)) : 0,
    spin: k < 1 ? start + turn * half * Math.PI : landed + (home - landed) * after,
    flip: k < 1 ? turn * flip * Math.PI * 2 : 0,
    air,
    trailX: () => NO_TRACK,
  }
}

const QUAD = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }'
// Rider pixels as they are, one dark pixel around them, sky and snow behind.
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uRider;
uniform vec2 uShade;
uniform float uSnow;
uniform bool uClear;
out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  vec4 r = texelFetch(uRider, q, 0);
  if (r.a > 0.0) { o = vec4(r.rgb, 1.0); return; }
  ivec2 near[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  for (int i = 0; i < 4; i++) if (texelFetch(uRider, q + near[i], 0).a > 0.0) { o = vec4(0.11, 0.08, 0.2, 1.0); return; }
  if (uClear) { o = vec4(0.0); return; }
  vec2 d = (gl_FragCoord.xy - uShade) / vec2(30.0, 5.0);
  o = gl_FragCoord.y > uSnow ? vec4(0.56, 0.79, 0.85, 1.0) : dot(d, d) < 1.0 ? vec4(0.71, 0.82, 0.91, 1.0) : vec4(0.95, 0.96, 0.97, 1.0);
}`

/** A small picture of the rider acting out a trick, seen from behind and a little to the side. */
export class Preview {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30)
  private target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private quad: THREE.Mesh
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private uniforms = { uRider: { value: this.target.texture }, uShade: { value: new THREE.Vector2() }, uSnow: { value: 0 }, uClear: { value: false } }
  /** Where the ground under the rider is in the picture, from the bottom left. */
  readonly foot = this.uniforms.uShade.value

  /** clear: only the rider, without sky and snow, to lay over something else. */
  constructor(canvas: HTMLCanvasElement, w: number, h: number, readonly rider: Actor = new Rider(), clear = false) {
    this.uniforms.uClear.value = clear
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: clear })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setPixelRatio(1)
    this.size(w, h)
    this.camera.layers.enable(1)
    this.scene.add(this.rider.root)
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: FRAG, uniforms: this.uniforms, depthTest: false }))
  }

  size(w: number, h: number) {
    this.renderer.setSize(w, h, false)
    this.target.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  wear(outfit: Outfit) {
    this.rider.wear(outfit)
  }

  /** aim: how high it looks. around: 0 straight behind, a quarter turn is the rider's right-hand side. */
  draw(t: number, pose: Pose, around = 0.55, far = 5.4, aim = far === 5.4 ? 1.2 : 1.05) {
    const { camera, renderer } = this
    camera.position.set(pose.x + Math.sin(around) * far, aim + far * 0.2, Math.cos(around) * far)
    camera.lookAt(pose.x, aim, 0)
    camera.updateMatrixWorld()
    this.rider.update(t, pose)
    const { width, height } = this.target
    const foot = new THREE.Vector3(pose.x, 0, 0).project(camera)
    this.uniforms.uShade.value.set(((foot.x + 1) / 2) * width, ((foot.y + 1) / 2) * height)
    this.uniforms.uSnow.value = Math.round(height * 0.42)
    renderer.setRenderTarget(this.target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.render(this.scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(this.quad, this.flat)
  }
}
