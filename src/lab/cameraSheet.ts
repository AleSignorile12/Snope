import * as THREE from 'three'
import { Run } from '../game/run'
import { PLACES, type PlaceId } from '../look/places'
import { Chase } from '../world/chase'
import { toRuns } from '../world/bearings'
import { useMountain } from '../world/layout'
import { height, pathX } from '../world/terrain'

/** /lab?sheet=camera: rides every mountain like a restless player and tells how much the camera moves, on the runs and
    in the open. Turning in degrees a second, shaking in metres a second squared, and where the rider ends up in the picture. */
export function cameraSheet(app: HTMLElement) {
  const lines: string[] = []
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 5000)
  for (const place of Object.keys(PLACES) as PlaceId[]) {
    useMountain(place)
    // Zigzags on the run, then out in the open: across the hill, straight down, and back.
    for (const wild of [false, true]) {
      const chase = new Chase()
      chase.smooth = true
      const run = wild ? new Run({ x: 150, z: -600 }) : new Run()
      const list = { yaw: [] as number[], pitch: [] as number[], shake: [] as number[], 'off the way (deg)': [] as number[], 'off the heading (deg)': [] as number[], left: [] as number[], feet: [] as number[], head: [] as number[], hidden: [] as number[] }
      let [yaw, pitch, y, vy] = [NaN, 0, 0, 0]
      const dt = 1 / 60
      for (let t = 0; t < 75; t += dt) {
        // Hard zigzags, a jump now and then, and sometimes a long line across the hill.
        const wide = t % 20 > 14
        const want = wild ? [1.3, -1.3, 0, -1.3, 1.3, 0][Math.floor(t / 6) % 6] : Math.max(-1.2, Math.min(1.2, (run.x - pathX(run.z)) * 0.05 + (wide ? 1.1 : 0.6) * Math.sign(Math.sin(t * (wide ? 0.9 : 2.6)))))
        run.step(dt, { steer: run.air ? 0 : Math.max(-1, Math.min(1, (run.heading - want) * 4)) || 0.001, push: 0, jump: t % 7 > 6.2 && t % 7 < 6.8, grab: false })
        const pose = run.pose()
        chase.update(t, pose)
        cam.position.copy(chase.eye)
        cam.lookAt(chase.aim)
        cam.updateMatrixWorld()
        const d = chase.aim.clone().sub(chase.eye).normalize()
        const [a, b] = [Math.atan2(d.x, -d.z), Math.asin(d.y)]
        const v = (chase.eye.y - y) / dt
        if (t > 1) {
          list.yaw.push(Math.abs(a - yaw) / dt * 57.3)
          list.pitch.push(Math.abs(b - pitch) / dt * 57.3)
          list['off the way (deg)'].push(Math.abs(a - toRuns(run.x, run.z)) * 57.3)
          list['off the heading (deg)'].push(Math.abs(a + run.heading) * 57.3)
          list.shake.push(Math.abs(v - vy) / dt)
          const feet = new THREE.Vector3(pose.x, pose.y, pose.z).project(cam)
          const head = new THREE.Vector3(pose.x, pose.y + 1.75, pose.z).project(cam)
          list.left.push(Math.abs(feet.x)); list.feet.push(-feet.y); list.head.push(head.y)
          // How far the snow in between rises above the line to the rider's back.
          list.hidden.push(Math.max(...[0.25, 0.5, 0.75].map((k) => height(chase.eye.x + (pose.x - chase.eye.x) * k, chase.eye.z + (pose.z - chase.eye.z) * k) - chase.eye.y - (pose.y + 0.9 - chase.eye.y) * k)))
        }
        ;[yaw, pitch, y, vy] = [a, b, chase.eye.y, v]
      }
      const at = (v: number[], k: number) => +[...v].sort((p, q) => p - q)[Math.floor((v.length - 1) * k)].toFixed(2)
      lines.push(`${place} ${wild ? 'in the open' : 'on the run'}: ` + Object.entries(list).map(([n, v]) => `${n} ${at(v, 0.5)} / ${at(v, 0.95)} / ${at(v, 1)}`).join(', '))
    }
  }
  const note = document.createElement('pre')
  note.textContent = 'middle / worst 5% / worst. left, feet and head: 1 is the edge of the picture\n' + lines.join('\n')
  app.append(note)
}
