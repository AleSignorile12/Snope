import { calm } from './steps'

/** Splits a button's words into letters so they can hop one after the other. */
export function setLabel(button: HTMLElement, text = button.textContent!.trim()) {
  const slot = button.querySelector<HTMLElement>('.t')
  if (!slot) return
  button.setAttribute('aria-label', text)
  slot.ariaHidden = 'true'
  slot.innerHTML = [...text].map((c, i) => `<b style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</b>`).join('')
}

/** The marker in a row of choices slides to the chosen one. */
export function slideMarkers() {
  const place = (seg: HTMLElement) => {
    const on = seg.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!on) return seg.style.setProperty('--w', '0px')
    if (!on.offsetWidth) return
    seg.style.setProperty('--x', `${on.offsetLeft}px`)
    seg.style.setProperty('--w', `${on.offsetWidth}px`)
  }
  const sizes = new ResizeObserver((es) => es.forEach((e) => place(e.target as HTMLElement)))
  document.querySelectorAll<HTMLElement>('.seg').forEach((seg) => {
    sizes.observe(seg)
    new MutationObserver(() => place(seg)).observe(seg, { subtree: true, attributeFilter: ['aria-pressed'] })
  })
}

/** A handful of square snow, thrown up from where you pressed. */
export function burst(x: number, y: number) {
  if (calm.matches) return
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('i')
    const size = 4 + (i % 3) * 4
    s.className = 'flake'
    s.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`
    document.body.append(s)
    const a = -Math.PI / 2 + (i / 11 - 0.5) * 2.6
    const far = 46 + (i * 37) % 50
    const dx = Math.cos(a) * far
    const dy = Math.sin(a) * far
    s.animate(
      [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px)`, easing: 'cubic-bezier(.4,0,.8,.4)', offset: 0.45 }, { transform: `translate(${dx * 1.4}px, ${dy + 70}px) scale(0)` }],
      { duration: 620, easing: 'cubic-bezier(.1,.7,.3,1)' },
    ).onfinish = () => s.remove()
  }
}
