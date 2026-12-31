import { ball, pillow, tube, type Piece } from '../cloth'
import { CUTS } from './cuts'
import { puff, shell, sink, strand, tuft, veil, type Full } from './forms'
import type { At } from './head'

const B = Math.PI

/** How far out hair must hang to be in front of what is on the eyes. */
const CLEAR: Record<string, number> = { goggles: 1.3, wide: 1.35, snorkel: 1.32, bubble: 1.46, visor: 1.34, shield: 1.34, moto: 1.46, goalie: 1.24, retro: 1.26, cucumber: 1.16, patch: 1.16, masque: 1.24, swim: 1.2 }
/** How full each cut is on top. The rest are close to the head, or made of something else. */
const FULL: Record<string, number> = { short: 0.13, mop: 0.24, crop: 0.12, undercut: 0.15, sidepart: 0.17, slick: 0.14, quiff: 0.14, edgar: 0.12, twoblock: 0.18, wolf: 0.18, blowout: 0.24, perm: 0.06, twists: 0.02, cornrows: 0, flow: 0.15, curtains: 0.15, pixie: 0.08, surfer: 0.13, mullet: 0.12, long: 0.1, fringe: 0.1, wavy: 0.13, bob: 0.1, sidebraid: 0.11, tucked: 0.13, layers: 0.18, halfup: 0.1, shag: 0.08, sweep: 0.18,
  buzz: 0, mohican: 0, dreads: 0.06, afro: 0.02, curls: 0.06, ponytail: 0.08, pigtails: 0.08, braids: 0.08, topknot: 0.08, manbun: 0.08, spikes: 0, flattop: 0, curlytop: 0 }
/** Cuts that fall from the crown in layers, and cuts combed back to where they are tied. */
const FALLS = ['short', 'mop', 'bob', 'long', 'mullet', 'fringe', 'wavy', 'spikes', 'sidebraid', 'curtains', 'surfer', 'twoblock', 'wolf', 'layers', 'sweep']
/** Cuts loose enough to fall over the strap of the goggles: how low, how far round to the back, and whether they are cut straight. */
const SIDES: Record<string, [low: number, round: number, blunt?: boolean]> = {
  mop: [0.25, 1.4], bob: [-0.52, 3.1, true], long: [-0.9, 3.1], fringe: [-0.85, 3.1, true], wavy: [-0.55, 3.1], surfer: [-0.42, 3.1], curtains: [0.02, 1.4], sidebraid: [-0.14, 1.6], twoblock: [0.24, 2.3], wolf: [-0.36, 2.2], layers: [-0.36, 3.1], sweep: [-0.4, 3.1],
}
/** Short at the sides with more on top: how low the top comes, and how far out it stands. */
const TOPS: Record<string, [low: number, out: number]> = { crop: [0.5, 1.01], edgar: [0.5, 1.01], undercut: [0.5, 1.02], curlytop: [0.54, 1.01], perm: [0.54, 1.01], flattop: [0.54, 1.01], sidepart: [0.44, 1.01], blowout: [0.4, 1.01], pixie: [0.4, 1.05] }
const TIED: Record<string, [x: number, y: number, z: number][]> = {
  ponytail: [[0, 0.32, 1]], bun: [[0.66, 0.84, 0.26], [-0.66, 0.84, 0.26]], pigtails: [[0.98, 0.32, 0.34], [-0.98, 0.32, 0.34]], braids: [[0.86, -0.5, 0.42], [-0.86, -0.5, 0.42]], topknot: [[0, 1, 0.12]], quiff: [[0, 0.1, 1]], slick: [[0, -0.36, 1]], manbun: [[0, 0.5, 0.92]], flow: [[0, -0.5, 1]], tucked: [[0.9, -0.3, 0.5], [-0.9, -0.3, 0.5], [0, -0.6, 1]], halfup: [[0, 0.62, 0.86]],
}

/** Hair. Under a hat it stays flat above the brow, and behind the goggles. */
export function hair(p: Piece, r: number, item: string, at: At, hat: boolean, eyes: string, band: boolean) {
  if (item === 'bald') return
  const c = CUTS[item]
  /** Where the hair ends. */
  const end = (round: number) => {
    const a = Math.min(round, B * 2 - round)
    const mix = (from: number, to: number) => Math.max(0, Math.min(1, (a - from) / (to - from)))
    return c.front + (c.side - c.front) * mix(0.72, 0.98) + (c.back - c.side) * mix(1.75, 2)
  }
  /** Where it stops being long: below that it is shaved, down to the end. */
  const low = (round: number) => {
    const a = Math.min(round, B * 2 - round)
    if (c.fade === undefined || a < 0.8 || a > (c.tail ?? 4)) return end(round)
    const behind = Math.max(0, Math.min(1, (a - 1.4) / 1.2))
    return Math.max(end(round), c.fade + ((c.nape ?? c.fade) - c.fade) * behind + Math.sin(round * 9) * 0.03)
  }
  // A fade: four steps from hair to skin, lying closer to the skull the lower they are, each ending in short points, so no line runs round the head.
  const N = 40
  const cut = (k: number) => (a: number) => { const drop = low(a) - end(a); return low(a) - drop * k + (Math.round((a / B / 2) * N) % 2 ? 0.5 : -0.5) * Math.min(0.07, drop * 0.3) }
  if (c.fade !== undefined) for (const [slot, from, to] of [['fade', 0, 0.28], ['fadeMid', 0.28, 0.54], ['fadeLow', 0.54, 0.78], ['fadeEnd', 0.78, 1]] as const) p.add(sink(shell(r * 0.962, from ? cut(from) : (a) => low(a) + (low(a) - end(a) > 0.01 ? 0.1 : 0), to < 1 ? cut(to) : end, 2, N), r, low, end), slot)
  // A hat or a headband presses it flat.
  const much = hat ? 0 : band ? 0.05 : FULL[item] ?? 0.16
  // Above shaved sides it starts flat, or the top sits there like a lid.
  const full: Full = much && c.fade !== undefined && item !== 'twoblock' ? [much, ((c.nape ?? c.fade) + c.fade) / 2] : much
  const up = puff(1, full)
  // Between cornrows you see the skin.
  p.add(shell(r * (item === 'cornrows' ? 0.965 : 0.985), () => 1, low, 6, 24, full), item === 'cornrows' ? 'fadeMid' : 'hair')
  const side = SIDES[item]
  const near = (a: number) => Math.min(Math.abs(a), Math.abs(B * 2 - a))
  /** In front it clears the goggles, at the sides only their strap. */
  const clearAt = (a: number) => { const c = CLEAR[eyes] ?? 1.18; return c + (Math.min(c, 1.2) - c) * Math.max(0, Math.min(1, (near(a) - 0.95) / 0.35)) }
  // Layers all over, or the back of a head is a bowl. Never two locks quite alike.
  const some = (i: number) => Math.sin(i * 12.99 + item.length * 4.1) * 0.5 + 0.5
  if (FALLS.includes(item)) for (const [row, [y0, y1, n, high]] of [[0.5, 0.02, 12, 0.08], [0.8, 0.3, 10, 0.12], [0.97, 0.6, 7, 0.13]].entries()) for (let i = 0; i < n; i++) {
    const a = ((i + (row % 2) * 0.5) / n) * B * 2
    const tip = Math.max(y1 - some(i + row * 20) * 0.22, low(a) - 0.04)
    // What the hair at the sides lies over needs no layers.
    if ((hat && y0 > 0.6) || (side && !hat && row < 2 && near(a) > 1.1 && near(a) < side[1] - 0.2)) continue
    if (y0 - tip > 0.12) p.add(tuft(r, { from: [a - 0.1, y0], to: [a + 0.16 * (some(i * 3 + row) - 0.3), tip], wide: 0.62 - row * 0.03, lift: ((item === 'spikes' && row ? 0.1 : high) + some(i * 7) * 0.055) * (c.fade !== undefined && row < 2 && near(a) > 0.8 ? 0.3 : 1) }, hat, 0, full), 'hair')
  }
  if (TOPS[item] && !hat) p.add(shell(r * TOPS[item][1], () => 1, () => TOPS[item][0], 4, 24, full), 'hair')
  const ties = TIED[item]
  if (ties && !hat) for (let i = 0; i < 22; i++) {
    const a = ((i + 0.5) / 22) * B * 2
    const y = low(a) + 0.03
    const from: [number, number, number] = [Math.sin(a) * Math.sqrt(1 - y * y), y, -Math.cos(a) * Math.sqrt(1 - y * y)]
    const to = ties.reduce((best, t) => (Math.hypot(t[0] - from[0], t[1] - from[1], t[2] - from[2]) < Math.hypot(best[0] - from[0], best[1] - from[1], best[2] - from[2]) ? t : best))
    if (Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) > 0.3) p.add(strand(r, from, to, 0.34, 0.06 + some(i) * 0.06, full), 'hair')
  }
  // The sides hang over the strap the way the fringe hangs over the goggles, or the hair would end there in a straight line.
  if (side && !hat) for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const a = 0.98 + i * 0.235
    if (a > side[1]) break
    const odd = some(i * 3 + s * 2)
    p.add(tuft(r, { from: [s * a * 0.94, 0.84], to: [s * (a + 0.1 * (odd - 0.3)), side[0] + (side[2] ? 0.04 : 0.2) * (odd - 0.5) - (i % 2) * (side[2] ? 0 : 0.08)], wide: 0.36, blunt: side[2], lift: 0.12 }, false, clearAt(a) + (i % 2) * 0.03, full), 'hair')
  }
  // A whole fringe is one piece with the sides.
  const tips = c.locks.filter((l) => l.over).map((l) => l.to).sort((a, b) => a[0] - b[0])
  if (!hat && tips.length > 3 && item !== 'dreads') {
    // Parted in the middle, it is open there.
    if (!tips.some(([a]) => Math.abs(a) < 0.2)) tips.push([0, 0.62]), tips.sort((a, b) => a[0] - b[0])
    const edge = (a: number) => {
      const i = tips.findIndex(([t]) => t >= a)
      const over = i > 0 ? (a - tips[i - 1][0]) / (tips[i][0] - tips[i - 1][0]) : 0
      const y = i > 0 ? tips[i - 1][1] + (tips[i][1] - tips[i - 1][1]) * over : tips[i < 0 ? tips.length - 1 : 0][1]
      const on = Math.max(0, Math.min(1, (Math.abs(a) - 0.9) / 0.4))
      return y + 0.08 + ((side ? side[0] + 0.12 : low(a) - 0.02) - y - 0.08) * on
    }
    // Loose hair goes all the way round over the strap, which would show between the locks.
    p.add(veil(r * 0.99, clearAt, edge, side && side[1] > 3 ? B : 1.6, full), 'hair')
  }
  for (const l of c.locks) {
    const clear = l.over && !hat ? clearAt(l.to[0]) : 0
    // A dark edge under the locks that hang over the face keeps them apart from the skin.
    if (Math.abs(l.to[0]) < 1.05 && l.to[1] > -0.55) p.add(tuft(r * 0.985, { ...l, to: [l.to[0], l.to[1] - 0.06], wide: l.wide * 1.1, lift: 0.03 }, hat, clear && clear - 0.02, full), 'dark')
    if (!clear) { p.add(tuft(r, l, hat, 0, full), 'hair'); continue }
    // In front of the goggles a lock is three thin ones that don't agree on where to stop.
    for (const i of [0, 1, 2]) {
      const [off, odd] = [(i - 1) * l.wide * 0.34, some(i * 5 + l.to[0] * 9) - 0.5]
      p.add(tuft(r, { ...l, from: [l.from[0] + off * 0.6, l.from[1]], to: [l.to[0] + off * 1.15 + odd * 0.1, l.to[1] + (l.blunt ? odd * 0.08 : Math.abs(i - 1) * 0.07 + odd * 0.12)], wide: l.wide * 0.56 }, hat, clear + (i === 1 ? 0.025 : 0), full), 'hair')
    }
  }
  for (const s of [-1, 1]) {
    if (item === 'braids') {
      for (let i = 0; i < 4; i++) p.add(ball, 'hair', at(s * (0.86 + (i % 2 ? 0.06 : -0.06)), -0.62 - i * 0.26, 0.42 + i * 0.06), at(0.24 - i * 0.02, 0.21, 0.22), [0, 0, s * (i % 2 ? 0.6 : -0.6)])
      p.add(tube(r * 0.16, r * 0.16, r * 0.12, 8), 'jacket', at(s * 0.86, -1.6, 0.66)).add(tube(r * 0.13, 0, r * 0.34, 7), 'hair', at(s * 0.86, -1.8, 0.68))
    }
    if (item === 'bun') {
      const [x, y, z] = hat ? [0.84, -0.4, 0.66] : [0.66 * up, 0.84 * up, 0.26]
      p.add(ball, 'hair', at(s * x, y, z), at(0.4, 0.38, 0.38)).add(tube(r * 0.3, r * 0.3, r * 0.12, 9), 'jacket', at(s * x * 0.78, y * 0.8, z * 0.8), [1, 1, 1], [hat ? 1 : 0.25, 0, s * (hat ? 1.6 : -0.65)])
    }
  }
  if (item === 'ponytail') {
    // Tied high; under a hat it comes out below.
    const y = hat ? -0.45 : 0.3
    p.add(tube(r * 0.2, r * 0.24, r * 0.16, 9), 'jacket', at(0, y + 0.06, 1), [1, 1, 1], [1.3, 0, 0]).add(ball, 'hair', at(0, y, 1.26), at(0.3, 0.32, 0.27))
      .add(ball, 'hair', at(0.03, y - 0.42, 1.44), at(0.33, 0.48, 0.28), [0.15, 0, 0]).add(tube(r * 0.27, 0, r * 0.62, 8), 'hair', at(0.06, y - 1, 1.46), [1, 1, 0.8], [-0.1, 0, 0.12])
  }
  if (item === 'curls' || item === 'afro' || item === 'shag') for (const [y, n, size] of item === 'shag' ? [[0.94, 6, 0.32], [0.62, 10, 0.32], [0.26, 11, 0.32], [-0.12, 11, 0.3], [-0.48, 9, 0.28], [-0.8, 6, 0.25]] : item === 'afro' ? [[1.1, 5, 0.46], [0.82, 8, 0.48], [0.46, 10, 0.46], [0.14, 11, 0.36]] : [[0.86, 5, 0.34], [0.5, 9, 0.34], [0.1, 11, 0.32], [-0.3, 10, 0.28]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n % 2) * 0.5) / n) * B * 2
    const front = Math.min(a, B * 2 - a)
    if ((front < 0.8 && y < 0.48) || (front < 1.3 && y < -0.5) || (hat && y > 0.05)) continue
    const round = item === 'afro' ? 1.16 * Math.sqrt(Math.max(0.12, 1 - (y / 1.24) ** 2)) : Math.sqrt(1 - y * y) * 0.98
    p.add(ball, 'hair', at(Math.sin(a) * round, y, -Math.cos(a) * round), at(size, size * 0.95, size))
  }
  if ((item === 'curlytop' || item === 'perm') && !hat) for (const [y, n] of [[1.1, 4], [0.9, 8], [0.62, 11]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n % 2) * 0.5) / n) * B * 2
    const out = y > 1 ? 0.3 : y > 0.8 ? 0.66 : 0.86
    const k = y > 0.8 ? 0.3 : 0.25
    p.add(ball, 'hair', at(Math.sin(a) * out, y + some(i) * 0.06, -Math.cos(a) * out), at(k, k, k))
  }
  if (item === 'flattop' && !hat) p.add(pillow(r * 1.7, r * 0.84, r * 1.76, 0.5), 'hair', at(0, 0.76, 0), [1, 1, 1], [-0.05, 0, 0])
  if (item === 'manbun' || item === 'halfup') {
    const [y, z] = hat ? [-0.42, 1.12] : item === 'halfup' ? [0.7, 0.98] : [0.56, 1.08]
    p.add(ball, 'hair', at(0, y, z), at(0.33, 0.32, 0.3)).add(tube(r * 0.22, r * 0.24, r * 0.12, 9), 'jacket', at(0, y - 0.04, z - 0.22), [1, 1, 1], [1.2, 0, 0])
  }
  // Pushed up and to the side with two fingers.
  if (!hat && (item === 'short' || item === 'mop')) for (const [a0, a1, y1, k] of [[2.7, 0.5, 0.86, 0.5], [3.3, -0.35, 0.84, 0.52], [2.2, 1.3, 0.72, 0.5], [3.9, -1.25, 0.7, 0.5]]) p.add(tuft(r, { from: [a0, 0.86], to: [a1 > 0 ? a1 : a1 + B * 2, y1], wide: k, lift: 0.05 }, false, 0, full), 'hair')
  // Curls that spill over the goggles.
  if ((item === 'perm' || item === 'shag') && !hat) for (let i = 0; i < 9; i++) {
    const a = -0.86 + i * 0.215
    const out = clearAt(a) * (i % 2 ? 0.9 : 0.84)
    p.add(ball, 'hair', at(Math.sin(a) * out, i % 2 ? 0.36 : 0.56, -Math.cos(a) * out), at(0.2, 0.2 + some(i) * 0.04, 0.2))
  }
  // Dried upwards, all of it: only the tips come out of the volume.
  if (item === 'blowout' && !hat) for (const [y, n] of [[0.96, 5], [0.76, 10], [0.5, 13]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n % 2) * 0.5) / n) * B * 2
    const [out, tilt] = [Math.sqrt(1 - y * y) * 1.2, Math.acos(y) * 0.8]
    p.add(tube(0, r * 0.25, r * (0.5 + some(i) * 0.16), 5), 'hair', at(Math.sin(a) * out, y * 1.24, -Math.cos(a) * out + 0.05), [1, 1, 1], [-tilt * Math.cos(a) + 0.2, 0, -tilt * Math.sin(a)])
  }
  if (item === 'twists' && !hat) for (const [y, n] of [[0.97, 5], [0.8, 9], [0.56, 12]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n % 2) * 0.5) / n) * B * 2
    const [out, tilt] = [Math.sqrt(1 - y * y) * 1.12, Math.acos(y) * 1.15 + some(i) * 0.25]
    p.add(tube(r * 0.085, r * 0.12, r * 0.42, 5), 'hair', at(Math.sin(a) * out, y * 1.13, -Math.cos(a) * out), [1, 1, 1], [-tilt * Math.cos(a), 0, -tilt * Math.sin(a)])
  }
  if (item === 'cornrows' && !hat) for (let i = -3; i <= 3; i++) {
    const x = i * 0.22
    const top = Math.sqrt(1 - x * x)
    // From the forehead over the top to the neck, side by side.
    p.add(strand(r * 1.01, [x * 0.9, 0.5, -0.86], [x, top, 0.05], 0.2, 0.07), 'hair').add(strand(r * 1.01, [x * 0.7, -0.3, 0.95], [x, top, -0.02], 0.2, 0.07), 'hair')
    if (Math.abs(i) < 3) p.add(tube(r * 0.08, r * 0.05, r * 0.34, 5), 'hair', at(x * 0.72, -0.44, 0.98), [1, 1, 1], [-0.15, 0, 0])
  }
  if (item === 'spikes' && !hat) for (const [y, n] of [[0.98, 4], [0.62, 8], [0.16, 9]]) for (let i = 0; i < n; i++) {
    const a = ((i + (n % 2) * 0.5) / n) * B * 2
    if (Math.min(a, B * 2 - a) < 0.9 && y < 0.5) continue
    const [out, tilt] = [Math.sqrt(Math.max(0.03, 1 - y * y)), Math.acos(Math.min(1, y))]
    p.add(tube(0, r * 0.22, r * 0.72, 5), 'hair', at(Math.sin(a) * out * 1.16, y * 1.16, -Math.cos(a) * out * 1.16), [1, 1, 1], [-tilt * Math.cos(a), 0, -tilt * Math.sin(a)])
  }
  if (item === 'mohican') for (let i = 0; i < 9; i++) {
    const a = -0.75 + i * 0.36
    if (hat && a < 1.6) continue
    p.add(tube(0, r * 0.3, r * (hat ? 0.5 : 0.95), 5), 'hair', at(0, Math.cos(a) * 1.28, Math.sin(a) * 1.28), [0.5, 1, 1.1], [a, 0, 0])
  }
  if (item === 'dreads') for (let i = 0; i < 17; i++) {
    const a = 0.98 + (i / 16) * (B * 2 - 1.96)
    const [long, out] = [1.12 + (i % 3) * 0.16, 1.05 + (i % 2) * 0.1]
    const x = Math.sin(a) * out, z = -Math.cos(a) * out
    // Under a hat they start at its edge.
    const y = hat ? -0.12 : 0.24
    p.add(tube(r * 0.13, r * 0.1, r * long, 6), 'hair', at(x * 1.04, y - long / 2, z * 1.06), [1, 1, 1], [z * -0.1, 0, x * 0.1])
    if (i % 5 === 2) p.add(tube(r * 0.15, r * 0.15, r * 0.14, 6), 'metal', at(x * 1.1, y - 0.04 - long * 0.8, z * 1.13))
  }
  if (item === 'topknot') {
    const [y, z] = hat ? [-0.5, 1.08] : [1.18 * up, 0.12]
    p.add(ball, 'hair', at(0, y, z), at(0.42, 0.4, 0.4)).add(tube(r * 0.27, r * 0.3, r * 0.13, 9), 'jacket', at(0, hat ? y + 0.04 : y - 0.26, hat ? z - 0.24 : z - 0.02), [1, 1, 1], [hat ? 1.5 : 0.1, 0, 0])
  }
  if (item === 'pigtails') for (const s of [-1, 1]) {
    const y = hat ? -0.42 : 0.32
    p.add(tube(r * 0.2, r * 0.2, r * 0.15, 8), 'jacket', at(s * 0.98, y, 0.34), [1, 1, 1], [0, 0, s * 1.2]).add(ball, 'hair', at(s * 1.24, y - 0.06, 0.4), at(0.28, 0.3, 0.3)).add(ball, 'hair', at(s * 1.36, y - 0.5, 0.46), at(0.3, 0.5, 0.32), [0, 0, s * 0.14]).add(tube(r * 0.27, 0, r * 0.6, 7), 'hair', at(s * 1.38, y - 1.06, 0.48))
  }
  if (item === 'sidebraid') {
    for (let i = 0; i < 6; i++) p.add(ball, 'hair', at(-0.72 - i * 0.05 + (i % 2 ? 0.07 : -0.07), -0.6 - i * 0.25, 0.5 - i * 0.17), at(0.28 - i * 0.02, 0.22, 0.26), [0, 0, i % 2 ? -0.6 : 0.6])
    p.add(tube(r * 0.16, r * 0.16, r * 0.12, 8), 'jacket', at(-1, -2.08, -0.44)).add(tube(r * 0.14, 0, r * 0.32, 7), 'hair', at(-1.02, -2.28, -0.46))
  }
}
