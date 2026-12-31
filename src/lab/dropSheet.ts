import { TRACKS } from '../sound/tracks'

/** /lab?sheet=drops (add &app for every song): listen to each drop and correct it by ear. Tap a time to hear it from 4 seconds before, the cross to throw it away, "Drop now" to add one while the song plays. */
export function dropSheet(app: HTMLElement) {
  document.body.style.cssText = 'margin:0;overflow:auto;background:#1c1533;color:#fff3dd;font:16px/1.4 system-ui'
  app.style.cssText = 'max-width:900px;margin:0 auto;padding:20px;display:block;height:auto'
  const el = new Audio()
  // The song and the click go through the same door, so earbuds make both equally late.
  let ctx: AudioContext | null = null
  const awake = () => {
    if (!ctx) {
      ctx = new AudioContext()
      ctx.createMediaElementSource(el).connect(ctx.destination)
    }
    void ctx.resume()
  }
  let clicks = true
  type Fix = { later?: boolean; times?: number }
  const fixes: Record<string, Fix> = JSON.parse(localStorage.getItem('snope-beats') ?? '{}')
  const beatsOf = (t: { id: string; beats?: number[] }) => {
    const { later, times = 1 } = fixes[t.id] ?? {}
    let b = t.beats ?? []
    if (times === 2) b = b.flatMap((x, i) => (i + 1 < b.length ? [x, (x + b[i + 1]) / 2] : [x]))
    if (times === 0.5) b = b.filter((_, i) => i % 2 === 0)
    return later ? b.slice(0, -1).map((x, i) => (x + b[i + 1]) / 2) : b
  }
  const button = (text: string, f: () => void, gold = false) => {
    const b = document.createElement('button')
    b.textContent = text
    b.style.cssText = `min-height:44px;padding:8px 12px;margin:0 4px 8px 0;border:0;font:600 16px system-ui;background:${gold ? '#f0b23c' : '#ffffff22'};color:${gold ? '#1c1533' : '#fff3dd'}`
    b.onclick = f
    return b
  }
  const kept: Record<string, number[]> = JSON.parse(localStorage.getItem('snope-drops') ?? '{}')
  const h = document.createElement('h1')
  h.textContent = 'Where the songs drop'
  const p = document.createElement('p')
  p.textContent = 'Tap a time: it starts 4 seconds before, and the square turns gold when the drop comes. Wrong one? Tap the cross. Missing one? Play the song and press Drop now when you hear it. Then copy the list and paste it in the chat. You also hear a click on every beat: if it falls between the beats, press Half a beat later. If it is too slow or too fast, change its speed.'
  const flash = document.createElement('div')
  flash.style.cssText = 'position:fixed;right:20px;top:20px;width:70px;height:70px;background:#474b8c'
  const text = () => [
    ...TRACKS.snope.filter((t) => kept[t.id]).map((t) => `${t.id}: ${kept[t.id].join(', ')}`),
    ...TRACKS.snope.filter((t) => fixes[t.id]).map((t) => `${t.id} beat:${fixes[t.id].later ? ' half later' : ''}${fixes[t.id].times ? ` times ${fixes[t.id].times}` : ''}`),
  ].join('\n') || 'No changes'
  const copy = button('Copy my changes', () => void navigator.clipboard.writeText(text()).then(() => { copy.textContent = 'Copied'; setTimeout(() => (copy.textContent = 'Copy my changes'), 1500) }), true)
  const click = button('Click: on', () => { clicks = !clicks; click.textContent = `Click: ${clicks ? 'on' : 'off'}` })
  app.append(h, p, copy, click, flash)
  let on = ''
  for (const t of TRACKS.snope) {
    const row = document.createElement('section')
    const draw = () => {
      const drops = kept[t.id] ?? t.drops
      const keep = (next: number[]) => {
        kept[t.id] = next.sort((a, b) => a - b)
        localStorage.setItem('snope-drops', JSON.stringify(kept))
        draw()
      }
      const play = (at: number) => {
        if (on !== t.id) el.src = t.file
        on = t.id
        awake()
        el.currentTime = Math.max(0, at)
        void el.play()
      }
      const title = document.createElement('h2')
      title.textContent = `${t.title}${kept[t.id] ? ' (changed)' : ''}`
      row.replaceChildren(title, button('Play', () => play(0)), button('Stop', () => el.pause()), button('Drop now', () => { if (on === t.id && !el.paused) keep([...drops, Math.round((el.currentTime - 0.1) * 10) / 10]) }, true), document.createElement('br'))
      const fix = (next: Fix) => {
        if (next.later || next.times) fixes[t.id] = next
        else delete fixes[t.id]
        localStorage.setItem('snope-beats', JSON.stringify(fixes))
        draw()
      }
      const now = fixes[t.id] ?? {}
      const pace = (times: number) => fix({ ...now, times: now.times === times ? undefined : times })
      row.append(button('Half a beat later', () => fix({ ...now, later: !now.later || undefined }), now.later), button('Twice as fast', () => pace(2), now.times === 2), button('Half as fast', () => pace(0.5), now.times === 0.5), document.createElement('br'))
      for (const d of drops) row.append(button(`${Math.floor(d / 60)}:${(d % 60).toFixed(1).padStart(4, '0')}`, () => play(d - 4)), button('✕', () => keep(drops.filter((o) => o !== d))))
    }
    draw()
    app.append(row)
  }
  let last = 0
  const loop = () => {
    const t = TRACKS.snope.find((o) => o.id === on)
    const now = el.currentTime
    const drop = !el.paused && t && (kept[t.id] ?? t.drops).some((d) => now >= d && now < d + 1)
    const beat = !el.paused && t && beatsOf(t).some((b) => now >= b && now < b + 0.1)
    // Clicks are planned a little ahead, so they land exactly.
    if (now < last - 0.3 || now > last + 0.5) last = now
    if (t && ctx && !el.paused) for (const b of beatsOf(t)) if (b > last && b <= now + 0.12) {
      last = b
      if (!clicks) continue
      const at = ctx.currentTime + Math.max(0, b - now)
      const [o, g] = [ctx.createOscillator(), ctx.createGain()]
      o.frequency.value = 1500
      g.gain.setValueAtTime(0.5, at)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.05)
      o.connect(g).connect(ctx.destination)
      o.start(at)
      o.stop(at + 0.06)
    }
    flash.style.background = drop ? '#f0b23c' : beat ? '#a6d9df' : '#474b8c'
    requestAnimationFrame(loop)
  }
  loop()
}
