import * as THREE from 'three'
import { RAMP } from '../look/palettes'
import type { PlaceId } from '../look/places'
import { seeded } from './random'

/** How it snows in each place: flakes in the air, how fast they fall and how hard the wind takes them sideways (metres a second). */
const WEATHER: Record<PlaceId, { flakes: number; fall: number; wind: number }> = {
  alps: { flakes: 900, fall: 1.7, wind: 0.5 },
  // Deep powder: more of it, and in no hurry.
  japan: { flakes: 1500, fall: 1.3, wind: 0.15 },
  // It comes from the side.
  patagonia: { flakes: 1000, fall: 1.8, wind: 5 },
  norway: { flakes: 1100, fall: 2, wind: -1.8 },
}
const MOST = 1500
/** The block of air that is full of flakes, in front of the camera. What leaves on one side comes back on the other. */
const ROOM = new THREE.Vector3(64, 30, 60)
/** Nothing closer than this: a flake across your face is no fun, and the cabin of the lift stays dry. */
const CLEAR = 6
/** How much of your own speed the flakes keep up with. At 0 they shoot past like stars, which makes people sick. */
const CARRY = 0.7

const VERT = /* glsl */ `
in float speed;
flat out float vLit;
uniform vec3 uRoom, uMiddle, uDrift;
void main() {
  // White on white is nowhere to be seen, so two flakes in five are in the shade.
  vLit = fract(position.x * 91.0) < 0.4 ? 0.0 : 1.0;
  vec3 p = position * uRoom + uDrift * speed;
  p.x += sin(uDrift.y * 0.5 + position.z * 40.0) * 0.5;
  vec3 at = mod(p - uMiddle, uRoom) - uRoom * 0.5 + uMiddle + modelMatrix[3].xyz;
  float far = distance(at, cameraPosition);
  gl_Position = far < ${CLEAR.toFixed(1)} ? vec4(0.0, 0.0, 9.0, 1.0) : projectionMatrix * viewMatrix * vec4(at, 1.0);
  gl_PointSize = far < 16.0 ? 3.0 : far < 36.0 ? 2.0 : 1.0;
}`
const FRAG = /* glsl */ `
precision highp float;
flat in float vLit;
out vec4 outData;
void main() { outData = vec4(${RAMP.spray.toFixed(1)} / 15.0, 0.0, vLit, 0.0); }`

/** Falling snow. Where a flake is depends on the time and the camera alone, worked out on the graphics card, so it costs one call. */
export class Snowfall {
  readonly points: THREE.Points
  private uniforms = { uRoom: { value: ROOM }, uMiddle: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector3() } }

  constructor() {
    const rand = seeded(77)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: MOST * 3 }, rand), 3))
    g.setAttribute('speed', new THREE.BufferAttribute(Float32Array.from({ length: MOST }, () => 0.75 + rand() * 0.5), 1))
    // No depth of its own, like the spray: a flake never punches a hole in the rider.
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, blending: THREE.NoBlending, depthWrite: false }))
    this.points.frustumCulled = false
    this.points.renderOrder = 10
    this.points.visible = false
  }

  /** still: the flakes ride along with you and only fall, for who asked for less motion. */
  update(t: number, place: PlaceId, camera: THREE.Camera, still: boolean) {
    const { flakes, fall, wind } = WEATHER[place]
    this.points.geometry.setDrawRange(0, flakes)
    this.uniforms.uDrift.value.set(wind * t, -fall * t, 0)
    const ahead = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(ROOM.z * 0.42)
    // In the room's own air: the camera's place less what the flakes keep up with.
    const { uMiddle } = this.uniforms
    uMiddle.value.copy(camera.position).multiplyScalar(1 - (still ? 1 : CARRY)).add(ahead)
    this.points.position.copy(camera.position).multiplyScalar(still ? 1 : CARRY)
  }
}
