import * as THREE from 'three'
import { Easel } from '../look/easel'
import { heap, pile } from '../world/heap'
import type { MoveId } from './moves'
import { NO_TRACK, type Actor, type Pose } from './pose'
import { Rider, type Outfit } from './rider'
import { linePose, Setpiece, type LineId } from './setpiece'
import { ANGLES, faces, HAIR_VIEW, TAIL_VIEW, type Solo } from './solo'

/** A jump to act out: half turns (plus is left), flips (plus is backwards), then grabs in order. */
export interface Act { half?: number; flip?: number; moves?: MoveId[]; tweak?: boolean; switch?: boolean
  /** Over rails and ramps instead of off one jump. turns: half turns getting on, on the rail and getting off. press: 1 the nose, -1 the tail. */
  line?: LineId; turns?: [number, number, number]; press?: number
  /** Turns on the snow before the jump, in half turns, leaning on the tail. */
  butter?: number
}

const LOOP = 3.4
const [UP, DOWN] = [0.7, 2.5]
const part = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (k: number) => k * k * (3 - 2 * k)

/** The rider doing one trick at a time t, on the spot. */
export function actPose(act: Act, t: number): Pose {
  const { half = 0, flip = 0, moves = [], tweak = false, switch: sw = false, butter = 0 } = act
  const now = t % LOOP
  if (act.line) return linePose(act, now)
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
  const landed = start + (half + butter) * Math.PI
  const buttered = butter * Math.PI * part((now - 0.12) / (UP - 0.12))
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
    press: butter ? -part((now - 0.05) / 0.12) * part((UP + 0.1 - now) / 0.1) : 0,
    spin: k < 1 ? start + buttered + turn * half * Math.PI : landed + (home - landed) * after,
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
bool rider(float a) { return a > 0.03; }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  vec4 r = texelFetch(uRider, q, 0);
  if (rider(r.a)) { o = vec4(r.rgb, 1.0); return; }
  ivec2 near[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  for (int i = 0; i < 4; i++) if (rider(texelFetch(uRider, q + near[i], 0).a)) { o = vec4(0.11, 0.08, 0.2, 1.0); return; }
  if (r.a > 0.0) { o = vec4(r.rgb, 1.0); return; }
  if (uClear) { o = vec4(0.0); return; }
  vec2 d = (gl_FragCoord.xy - uShade) / vec2(30.0, 5.0);
  o = gl_FragCoord.y > uSnow ? vec4(0.56, 0.79, 0.85, 1.0) : dot(d, d) < 1.0 ? vec4(0.71, 0.82, 0.91, 1.0) : vec4(0.95, 0.96, 0.97, 1.0);
}`

// Two flat tones. The alpha is an id no garment has, so the heap gets no outline of its own, as on the mountain.
const HEAP = /* glsl */ `
precision highp float;
in vec3 vN;
uniform vec3 uLit, uShaded;
out vec4 o;
void main() { o = vec4(dot(normalize(vN), vec3(-0.5, 0.75, 0.43)) > 0.62 ? uLit : uShaded, 4.0 / 255.0); }`
const HEAP_VERT = 'out vec3 vN; void main() { vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }'

/** Snow in two tones. */
export const snowy = (lit: string, shaded: string) =>
  new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAP_VERT, fragmentShader: HEAP, uniforms: { uLit: { value: new THREE.Color(lit) }, uShaded: { value: new THREE.Color(shaded) } }, side: THREE.DoubleSide, blending: THREE.NoBlending })

/** A small picture of the rider acting out a trick, seen from behind and a little to the side. */
export class Preview {
  private easel: Easel
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30)
  private target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private quad: THREE.Mesh
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private uniforms = { uRider: { value: this.target.texture }, uShade: { value: new THREE.Vector2() }, uSnow: { value: 0 }, uClear: { value: false } }
  /** Where the ground under the rider is in the picture, from the bottom left. */
  readonly foot = this.uniforms.uShade.value

  /** clear: only the rider, without sky and snow, to lay over something else. */
  constructor(readonly canvas: HTMLCanvasElement, w: number, h: number, readonly rider: Actor = new Rider(), clear = false) {
    this.uniforms.uClear.value = clear
    this.easel = new Easel(canvas, { antialias: false, alpha: clear })
    this.size(w, h)
    this.camera.layers.enable(1)
    this.scene.add(this.rider.root)
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: FRAG, uniforms: this.uniforms, depthTest: false }))
  }

  /** For a card that closes. */
  end() { this.easel.end() }

  private snow: { heap: THREE.Mesh; ground: THREE.Mesh } | null = null
  /** Gives them snow to fall into: it hides what is under the ground, and piles up on a buried rider. */
  drift(lit: string, shaded: string) {
    const material = snowy(lit, shaded)
    // Only there to be in the way.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false }))
    ground.renderOrder = -1
    this.snow = { heap: new THREE.Mesh(heap(), material), ground }
    this.scene.add(this.snow.heap, ground)
  }

  private set: Setpiece | null = null
  /** What the trick goes over, at the same moment as its pose. */
  over(act: Act, t: number) {
    if (!act.line && !this.set) return
    if (!this.set) {
      this.set = new Setpiece(snowy)
      this.scene.add(this.set.root)
    }
    this.set.show(act.line ?? null, t % LOOP)
  }

  size(w: number, h: number) {
    this.easel.size(w, h)
    this.target.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  wear(outfit: Outfit) {
    this.rider.wear(outfit)
  }

  /** aim: how high it looks. around: 0 straight behind, a quarter turn is the rider's right-hand side. tilt: the whole picture turned, plus is uphill to the right. */
  draw(t: number, pose: Pose, around = 0.55, far = 5.4, aim = far === 5.4 ? 1.2 : 1.05, tilt = 0) {
    const { camera } = this
    camera.position.set(pose.x + Math.sin(around) * far, aim + far * 0.2, Math.cos(around) * far)
    camera.lookAt(pose.x, aim, 0)
    if (tilt) camera.rotateZ(-tilt)
    camera.updateMatrixWorld()
    this.rider.update(t, pose)
    if (this.snow) {
      const { heap, ground } = this.snow
      pile(heap, pose)
      heap.position.set(pose.x, -0.05, 0)
      ground.visible = (pose.tumble ?? 0) > 0 || (pose.fall ?? 0) > 0
      ground.position.set(pose.x, -0.03, 0)
    }
    const { width, height } = this.target
    const foot = new THREE.Vector3(pose.x, 0, 0).project(camera)
    this.uniforms.uShade.value.set(((foot.x + 1) / 2) * width, ((foot.y + 1) / 2) * height)
    this.uniforms.uSnow.value = Math.round(height * 0.42)
    this.show()
  }

  /** A whole scene instead of one rider. over, up: the picture moved by that part of its size, so there is room for words beside it. The sky begins where the snow ends. */
  stage(eye: THREE.Vector3, at: THREE.Vector3, over = 0, up = 0) {
    const { camera } = this
    const { width, height } = this.target
    camera.position.copy(eye)
    camera.lookAt(at)
    camera.setViewOffset(width, height, Math.round(over * width), Math.round(up * height), width, height)
    camera.updateMatrixWorld()
    const end = at.clone().sub(eye).setY(0).setLength(1000).add(eye)
    this.uniforms.uShade.value.set(-999, -999)
    this.uniforms.uSnow.value = Math.round((1 - this.spot(end)[1]) * height)
    this.show()
  }
  /** Where a point of the scene is in the picture: 0 to 1 from the top left. */
  spot(p: THREE.Vector3): [x: number, y: number] {
    const q = p.clone().project(this.camera)
    return [(q.x + 1) / 2, (1 - q.y) / 2]
  }

  /** Back to the whole rider, after pictures of single things. */
  whole() {
    if (this.rider instanceof Rider && this.rider.only) this.rider.whole()
  }

  /** One thing by itself, as large as the picture allows. */
  alone(id: Solo, wear: Outfit) {
    const { rider, camera } = this
    if (!(rider instanceof Rider)) return
    rider.only = id
    rider.wear(wear)
    const meshes = rider.solo(id, id === 'gear' ? '' : wear.look![id][0])
    // A scarf or cape needs a moment to come to rest.
    for (let i = 0; i < (id === 'extra' ? 45 : 1); i++) rider.update(1 + i / 60, { ...actPose({}, 3.3), crouch: 0 })
    rider.root.updateMatrixWorld(true)
    // Some things are on the other side of the head.
    const [usual, high] = ANGLES[(id === 'extra' && wear.look!.extra[0] === 'warmer') ? 'head' : id === 'extra' && faces(id, wear.look!.extra[0]) ? 'shirt' : id]
    const around = (id === 'hair' && HAIR_VIEW[wear.look!.hair[0]]) || (id === 'jacket' && wear.look!.jacket[0] === 'dino' ? TAIL_VIEW : usual)
    const way = new THREE.Vector3(Math.sin(around), high, Math.cos(around)).normalize()
    camera.position.copy(way)
    camera.lookAt(0, 0, 0)
    // Long and thin: from corner to corner it is drawn largest.
    if (id === 'poles' && wear.look!.poles[0] !== 'none') camera.rotateZ(-0.7)
    const back = camera.quaternion.clone().invert()
    // As the camera sees them: the middle of all their corners, and how far they reach.
    const box = new THREE.Box3()
    const p = new THREE.Vector3()
    for (const m of meshes) {
      const at = m.geometry.getAttribute('position')
      for (let i = 0; i < at.count; i++) box.expandByPoint(p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).applyQuaternion(back))
    }
    const size = box.getSize(new THREE.Vector3())
    const far = (Math.max(size.x / camera.aspect, size.y) * 0.56) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + size.z / 2
    camera.position.copy(box.getCenter(p).applyQuaternion(camera.quaternion)).addScaledVector(way, far)
    camera.updateMatrixWorld()
    this.show()
  }

  private show() {
    const { easel: { renderer }, camera } = this
    renderer.setRenderTarget(this.target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.render(this.scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(this.quad, this.flat)
    this.easel.show()
  }
}
