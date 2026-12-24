import * as THREE from 'three'
import { RAMP, type TimeId } from '../look/palettes'
import { paletteFor, type PlaceId } from '../look/places'
import { PixelPass } from '../render/pixelPass'
import type { Actor, Pose } from '../rider/pose'
import { riderUniforms } from '../rider/paint'
import { Rider } from '../rider/rider'
import { Chase, DOWN } from './chase'
import { mountainMaterial, skyMaterial, TRAIL_POINTS, TRAIL_STEP, worldUniforms } from './materials'
import { buildMountains } from './mountains'
import { buildStars, Spray } from './particles'
import { OpenWorld, progress } from './open'
import { Press } from './press'
import { height, pathSlope, pathX } from './terrain'

THREE.ColorManagement.enabled = false

export const INTERNAL_HEIGHT = 270
const SHADOW_SIZE = 2048
const SHADOW_REACH = 58

/** A camera following the main run by itself: metres behind the rider and above the snow, how much it looks out
    at the peaks instead of down the run, and its share against the riding camera. */
export interface Flight { back: number; above: number; look: number; share: number }

const UP = new THREE.Vector3(0, 1, 0)
/** The peaks and the ground end this far to the side. Nobody gets to see past it. */
const RIM = 1.24

/** Draws the mountain and a rider in a given pose. Holds no game state. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 5000)
  private pass = new PixelPass()
  private world = new OpenWorld()
  private spray = new Spray()
  private press = new Press()
  private stars: THREE.Points
  private backdrop = new THREE.Group()
  private shadowCam = new THREE.OrthographicCamera(-SHADOW_REACH, SHADOW_REACH, SHADOW_REACH, -SHADOW_REACH, 1, 400)
  private shadow = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(SHADOW_SIZE, SHADOW_SIZE, THREE.UnsignedIntType),
  })
  private peaks: THREE.Mesh
  private built = new Map<PlaceId, THREE.BufferGeometry>()
  private place: PlaceId = 'alps'
  private time: TimeId = 'day'
  private caster = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false })
  private light = new THREE.Vector3()
  /** Set while the camera is off on its own. Null is the riding camera. */
  flight: Flight | null = null
  stats = { calls: 0, triangles: 0 }
  /** The camera while riding. */
  readonly chase = new Chase()

  constructor(canvas: HTMLCanvasElement, seed = 1, readonly rider: Actor = new Rider()) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.info.autoReset = false

    this.scene.add(this.world.root)
    this.world.setPlace(this.place)
    const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 24, 12).setAttribute('ramp', new THREE.BufferAttribute(new Float32Array(25 * 13).fill(RAMP.sky), 1)), skyMaterial)
    this.peaks = new THREE.Mesh(this.peaksOf(this.place), mountainMaterial)
    this.stars = buildStars(seed)
    this.backdrop.add(sky, this.peaks, this.stars)
    this.backdrop.children.forEach((c) => (c.frustumCulled = false))
    this.scene.add(this.backdrop, this.rider.root, this.spray.points, this.press.mesh)
    this.shadowCam.layers.set(2)
  }

  /** w and h are game pixels. Each is drawn as scale x scale screen pixels so dots can be round. */
  setSize(w: number, h: number, scale: number) {
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(w * scale, h * scale, false)
    this.pass.setSize(w, h, scale)
    this.camera.aspect = w / h
    // Taller windows show more mountain rather than a bigger rider.
    this.camera.fov = Math.min(74, THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(25)) * h) / INTERNAL_HEIGHT)))
    const half = THREE.MathUtils.degToRad(this.camera.fov / 2)
    // A narrow screen sees less at once, so a sitting rider may turn further.
    this.chase.reach = { side: Math.max(0.3, Math.min(0.95, RIM - Math.atan(Math.tan(half) * this.camera.aspect))), up: Math.max(0.13, half - 0.3) }
    this.camera.updateProjectionMatrix()
  }

  private peaksOf(place: PlaceId) {
    let p = this.built.get(place)
    if (!p) this.built.set(place, (p = buildMountains(place)))
    return p
  }

  /** Changes to another mountain: its own runs, woods, houses and things to find. */
  setPlace(place: PlaceId) {
    if (place === this.place) return
    this.place = place
    this.peaks.geometry = this.peaksOf(place)
    this.world.setPlace(place)
    worldUniforms.uSnowLine.value = { alps: 330, japan: 290, norway: 330, patagonia: 99999 }[place]
    this.setTime(this.time)
  }

  setTime(time: TimeId) {
    this.time = time
    const p = paletteFor(this.place, time)
    worldUniforms.uAurora.value = this.place === 'norway' && time === 'night' ? 1 : 0
    this.pass.apply(p)
    this.light.set(...p.light).normalize()
    worldUniforms.uLight.value.copy(this.light)
    worldUniforms.uDisc.value.set(...p.disc)
    worldUniforms.uDiscSize.value = p.discSize
    this.stars.visible = p.stars
    riderUniforms.uLight.value.copy(this.light)
    riderUniforms.uLightTint.value.set(p.riderLight)
    riderUniforms.uShadeTint.value.set(p.riderShade)
    riderUniforms.uGain.value = p.riderGain
  }

  /** Slides the picture right and up, as shares of its size, so the rider can stand clear of a panel. */
  shift(right: number, up = 0) {
    const { x, y } = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    if (right || up) this.camera.setViewOffset(x, y, -right * x, up * y, x, y)
    else this.camera.clearViewOffset()
  }

  shares() {
    return this.pass.shares(this.renderer)
  }

  render(t: number, pose: Pose) {
    this.renderer.info.reset()
    const { x, y, z } = pose
    worldUniforms.uRiderZ.value = z
    worldUniforms.uClock.value = t
    for (let i = 0; i < TRAIL_POINTS; i++) worldUniforms.uTrail.value[i] = pose.trailX(i * TRAIL_STEP)
    this.rider.update(t, pose)
    this.spray.update(t, pose, this.rider.ride)
    this.press.update(pose, this.rider.prints(pose), this.light)
    worldUniforms.uGap.value = this.rider.ride === 'skis' ? 0.17 : 0.13

    this.chase.update(t, pose)
    const { side } = this.chase
    const aim = this.chase.aim.clone()
    this.camera.position.copy(this.chase.eye)
    let lean = 0
    // Shadows are drawn where you look.
    const lit = new THREE.Vector3(x - Math.sin(side) * 30, y, z + (1 - Math.cos(side)) * 30)
    if (this.flight) {
      const { above, look, share } = this.flight
      const fz = z + this.flight.back
      // Cuts the corners of the run and smooths its bumps, so the dive is one calm sweep.
      const at = new THREE.Vector3(0, 0, fz)
      for (let i = -3; i <= 3; i++) {
        at.x += pathX(fz + i * 8) / 7
        at.y += height(pathX(fz + i * 8), fz + i * 8) / 7
      }
      at.y = Math.max(at.y, height(at.x, fz) - 0.8) + above
      // Down the run, or out at the peaks.
      const far = new THREE.Vector3(pathX(fz - 40), 0, fz - 40)
      far.y = height(far.x, far.z) + 2
      far.lerp(new THREE.Vector3(at.x, at.y + 5, fz - 40), look)
      // Closing in, it keeps its eye on the rider.
      const on = THREE.MathUtils.smoothstep(75 - this.flight.back, 0, 45)
      far.sub(at).normalize().lerp(new THREE.Vector3(x, y + 1.5, z).sub(at).normalize(), on).multiplyScalar(20).add(at)
      lean = (pathSlope(fz - 14) - pathSlope(fz + 6)) * 0.25 * share * (1 - look)
      lit.lerp(new THREE.Vector3(at.x, at.y - above, fz - 25), share)
      this.camera.position.lerp(at, share)
      aim.lerp(far, share)
    }
    this.camera.lookAt(aim)
    if (side) this.camera.rotateOnWorldAxis(UP, side)
    const rise = (pose.look?.y ?? 0) * pose.sit
    if (rise) this.camera.rotateX(rise * (rise > 0 ? this.chase.reach.up : DOWN))
    if (lean) this.camera.rotateZ(lean)
    this.camera.updateMatrixWorld()
    this.backdrop.position.copy(this.camera.position)
    // The peaks are far, not painted on: they slide as you cross the slope, and grow as you come down.
    const down = progress(z)
    // Only so far, though: out in the open they stay in view however wide you ride.
    this.peaks.position.set(-180 * Math.tanh(x / 330), down * 70, down * 520)
    this.world.follow(this.camera.position.x, this.camera.position.z, pose.sit > 0.5)
    this.world.ride(t)

    this.renderShadow(lit.x, lit.y, lit.z)
    this.pass.render(this.renderer, this.scene, this.camera)
    this.stats = { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }
  }

  private renderShadow(x: number, y: number, z: number) {
    const cam = this.shadowCam
    // Move in whole shadow pixels, otherwise shadow edges crawl.
    cam.position.set(0, 0, 0)
    cam.lookAt(-this.light.x, -this.light.y, -this.light.z)
    cam.updateMatrixWorld()
    const centre = new THREE.Vector3(x, y - 5, z - 30).applyMatrix4(cam.matrixWorldInverse)
    const step = (SHADOW_REACH * 2) / SHADOW_SIZE
    centre.set(Math.round(centre.x / step) * step, Math.round(centre.y / step) * step, centre.z + 200)
    cam.position.copy(centre.applyMatrix4(cam.matrixWorld))
    cam.updateMatrixWorld()
    worldUniforms.uShadowMatrix.value
      .makeTranslation(0.5, 0.5, 0.5)
      .scale(new THREE.Vector3(0.5, 0.5, 0.5))
      .multiply(cam.projectionMatrix)
      .multiply(cam.matrixWorldInverse)
    worldUniforms.uShadowMap.value = null
    this.scene.overrideMaterial = this.caster
    this.renderer.setRenderTarget(this.shadow)
    this.renderer.render(this.scene, cam)
    this.scene.overrideMaterial = null
    worldUniforms.uShadowMap.value = this.shadow.depthTexture
  }
}
