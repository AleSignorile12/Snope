import * as THREE from 'three'
import type { BoardId, Ride } from '../rider/board'
import { GearModel, PARTS } from './gearModel'
import { calm } from './steps'

/** One pose of the product: how it is turned, where it stands, how far apart it is. */
interface Key { rx: number; ry: number; rz: number; x: number; open: number }
const KEYS: Key[] = [
  { rx: 0.02, ry: 0, rz: 0, x: -1.6, open: 0 }, // edge on, still off to the side
  { rx: 0.95, ry: -0.35, rz: 0.24, x: 0, open: 0 }, // turned towards you
  { rx: 0.4, ry: -0.5, rz: 0, x: -0.2, open: 1 }, // taken apart
  { rx: 1.2, ry: 0, rz: 0.34, x: 0, open: 0 }, // back together, to choose from
]
const PIXEL = 3
const smooth = (k: number) => k * k * (3 - 2 * k)

/** The board or skis beside the text: follows the scroll, tilts to the pointer, turns over, comes apart. */
export function gearView(canvas: HTMLCanvasElement, labels: HTMLElement[], design: BoardId, ride: Ride) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30)
  const model = new GearModel(design)
  model.show(ride)
  const spin = new THREE.Group()
  spin.add(model.root)
  scene.add(spin)

  const now = { at: 0, turn: 0, tx: 0, ty: 0 }
  const want = { at: 0, turn: 0, tx: 0, ty: 0 }
  let next: { design?: BoardId; ride?: Ride } | null = null
  let drag: { y: number; from: number } | null = null
  let last = 0
  let depth = 6
  let running = false
  let visible = false
  const at = new THREE.Vector3()

  const draw = () => {
    const i = Math.min(KEYS.length - 2, Math.max(0, Math.floor(now.at)))
    const k = smooth(Math.max(0, Math.min(1, now.at - i)))
    const mix = (key: keyof Key) => KEYS[i][key] + (KEYS[i + 1][key] - KEYS[i][key]) * k
    spin.rotation.set(mix('rx') + now.tx, mix('ry') + now.ty, mix('rz'), 'ZYX')
    // Coming in from the side needs room; narrow screens get less.
    spin.position.x = mix('x') * Math.min(1.6, camera.aspect * 1.1)
    // Turning over happens about the long axis.
    model.root.rotation.x = now.turn
    const open = mix('open')
    // On a phone it steps back while apart, to leave room for the names.
    camera.position.z = depth * (camera.aspect < 1.25 ? 1 + open * 0.24 : 1)
    model.spread(open)
    renderer.render(scene, camera)

    canvas.parentElement!.style.setProperty('--open', String(Math.max(0, (open - 0.6) / 0.4)))
    if (open > 0.4)
      labels.forEach((label, n) => {
        model.anchor(ride, PARTS[n], at).project(camera)
        label.style.transform = `translate(${((at.x + 1) / 2) * canvas.clientWidth}px, ${((1 - at.y) / 2) * canvas.clientHeight}px)`
      })
  }

  const frame = (time: number) => {
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    const ease = (from: number, to: number, rate: number) => (calm.matches ? to : to + (from - to) * Math.exp(-rate * dt))
    now.at = ease(now.at, want.at, 9)
    if (!drag) now.turn = ease(now.turn, want.turn, 9)
    now.tx = ease(now.tx, want.tx, 11)
    now.ty = ease(now.ty, want.ty, 11)
    // New gear is swapped in at the moment the old one is edge-on.
    if (next && Math.abs(want.turn - now.turn) < 4.4) {
      if (next.design) model.design(next.design)
      if (next.ride) model.show((ride = next.ride))
      next = null
    }
    const left = Math.abs(now.at - want.at) + Math.abs(now.turn - want.turn) + Math.abs(now.tx - want.tx) + Math.abs(now.ty - want.ty)
    running = visible && (drag !== null || left > 0.003)
    draw()
    if (running) requestAnimationFrame(frame)
  }
  const wake = () => {
    if (running || !visible) return
    running = true
    last = performance.now()
    requestAnimationFrame(frame)
  }

  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth / PIXEL))
    const h = Math.max(1, Math.round(canvas.clientHeight / PIXEL))
    renderer.setPixelRatio(1)
    renderer.setSize(w, h, false)
    model.res.value.set(w, h)
    camera.aspect = w / h
    // Far enough back that the whole length fits, whatever the shape of the box.
    depth = 1.16 / (Math.tan((12 * Math.PI) / 180) * Math.min(camera.aspect, 1.25))
    camera.updateProjectionMatrix()
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    wake()
  }).observe(canvas)

  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      now.turn = drag.from + ((e.clientY - drag.y) / canvas.clientHeight) * Math.PI * 2.4
      return
    }
    if (e.pointerType !== 'mouse') return
    // Tilt card: the near corner dips towards the pointer.
    const box = canvas.getBoundingClientRect()
    want.ty = ((e.clientX - box.left) / box.width - 0.5) * 0.9
    want.tx = ((e.clientY - box.top) / box.height - 0.5) * 0.7
    wake()
  })
  canvas.addEventListener('pointerleave', () => {
    want.tx = want.ty = 0
    wake()
  })
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { y: e.clientY, from: now.turn }
    wake()
  })
  const drop = (e: PointerEvent) => {
    if (!drag) return
    // A tap turns it over; a drag settles on the nearest side.
    const tapped = Math.abs(e.clientY - drag.y) < 5 && e.type === 'pointerup'
    want.turn = Math.round((tapped ? drag.from + Math.PI : now.turn) / Math.PI) * Math.PI
    drag = null
    wake()
  }
  canvas.addEventListener('pointerup', drop)
  canvas.addEventListener('pointercancel', drop)

  const change = (to: { design?: BoardId; ride?: Ride }) => {
    next = { ...next, ...to }
    // One full turn, landing on the top sheet.
    want.turn = (Math.floor(want.turn / (Math.PI * 2)) + 1) * Math.PI * 2
    wake()
  }
  return {
    /** 0 to 3, one step for each pose. */
    scroll(to: number) {
      want.at = to
      wake()
    },
    turn() {
      want.turn += Math.PI
      wake()
    },
    design: (id: BoardId) => change({ design: id }),
    ride: (to: Ride) => change({ ride: to }),
  }
}
