const made = new Map<number, { window: Float32Array; cos: Float32Array; sin: Float32Array; flip: Uint16Array }>()

/** How much of each pitch is in a piece of sound, as ears hear it (log). size: a power of two. */
export function spectrum(samples: Float32Array, at: number, size: number): Float32Array {
  let m = made.get(size)
  if (!m) {
    const bits = Math.log2(size)
    m = {
      window: Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1))),
      cos: Float32Array.from({ length: size / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / size)),
      sin: Float32Array.from({ length: size / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / size)),
      flip: Uint16Array.from({ length: size }, (_, i) => { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); return r }),
    }
    made.set(size, m)
  }
  const [re, im] = [new Float32Array(size), new Float32Array(size)]
  for (let i = 0; i < size; i++) re[m.flip[i]] = samples[at + i] * m.window[i]
  for (let half = 1; half < size; half *= 2) {
    const turn = size / 2 / half
    for (let i = 0; i < size; i += half * 2) for (let j = 0; j < half; j++) {
      const [a, b, c, s] = [i + j, i + j + half, m.cos[j * turn], m.sin[j * turn]]
      const [x, y] = [re[b] * c - im[b] * s, re[b] * s + im[b] * c]
      re[b] = re[a] - x
      im[b] = im[a] - y
      re[a] += x
      im[a] += y
    }
  }
  return Float32Array.from({ length: size / 2 }, (_, i) => Math.log1p(Math.hypot(re[i], im[i])))
}
