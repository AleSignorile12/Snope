/** Films a loop that starts with its second round, when scarf and straps have found their rhythm. Says in the title whether its end meets its start.
    The raw film goes to sheets/<name>.h264. */
export async function film(canvas: HTMLCanvasElement, draw: (t: number) => void, name: string, loop: number, fps: number) {
  const total = loop * fps
  const [width, height] = [canvas.width & ~1, canvas.height & ~1]
  const parts: Uint8Array[] = []
  let failed = ''
  const encoder = new VideoEncoder({
    output: (chunk) => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); parts.push(b) },
    error: (e) => (failed = String(e)),
  })
  encoder.configure({ codec: 'avc1.640034', width, height, bitrate: 60e6, framerate: fps, avc: { format: 'annexb' }, latencyMode: 'quality' })
  const small = document.createElement('canvas')
  ;[small.width, small.height] = [width / 2, height / 2]
  const g = small.getContext('2d', { willReadFrequently: true })!
  const look = () => { g.drawImage(canvas, 0, 0, small.width, small.height); return g.getImageData(0, 0, small.width, small.height).data }
  const apart = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return (n / a.length) * 400 }

  for (let i = total - 10 * fps; i < total; i++) draw(i / fps)
  let first: Uint8ClampedArray | null = null
  let second: Uint8ClampedArray | null = null
  for (let i = 0; i < total; i++) {
    draw((i + total) / fps)
    if (i === 0) first = look()
    if (i === 1) second = look()
    const frame = new VideoFrame(canvas, { timestamp: (i * 1e6) / fps, duration: 1e6 / fps, visibleRect: { x: 0, y: 0, width, height } })
    encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 })
    frame.close()
    // Not by a timer: those are slow in a tab nobody looks at.
    while (encoder.encodeQueueSize > 4 && !failed) await new Promise((r) => encoder.addEventListener('dequeue', r, { once: true }))
    if (failed) break
    if (i % fps === 0) document.title = `filming ${i / fps} of ${loop}`
  }
  draw((total * 2) / fps)
  const seam = apart(look(), first!)
  await encoder.flush()
  await fetch(`/__sheet?name=${name}&as=h264`, { method: 'POST', body: new Blob(parts as BlobPart[]) })
  document.title = failed || `done, the seam changes ${seam.toFixed(4)}% of the picture, one step usually ${apart(first!, second!).toFixed(4)}%`
}
