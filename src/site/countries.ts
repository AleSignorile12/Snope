import { picture } from '../rider/flags'
import { NATIONS } from '../rider/nations'

/** Every country, by its flag. */
export const flags = (on: string) =>
  `<fieldset><legend>Country<em>${NATIONS[on].name}</em></legend><div class="tiles flags">${Object.entries(NATIONS).map(([id, { name }]) =>
    `<button data-key="pattern:${id}" aria-pressed="${id === on}" aria-label="${name}" title="${name}"><img alt="" src="${picture(id)}"></button>`).join('')}</div></fieldset>`

/** With this many flags it helps to read the name before choosing, and to get to one by its first letter. */
export function guide(panel: HTMLElement) {
  const flagAt = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('.flags button')
  const say = (flag: HTMLElement | null) => {
    const name = panel.querySelector('.flags')?.parentElement?.querySelector('legend em')
    if (name) name.textContent = (flag ?? panel.querySelector<HTMLElement>('.flags [aria-pressed=true]'))?.ariaLabel ?? ''
  }
  panel.addEventListener('pointerover', (e) => e.pointerType === 'mouse' && say(flagAt(e)))
  panel.addEventListener('pointerleave', () => say(null))
  panel.addEventListener('focusin', (e) => say(flagAt(e)))
  panel.addEventListener('keydown', (e) => {
    const flag = flagAt(e)
    if (!flag || e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey) return
    const all = [...panel.querySelectorAll<HTMLElement>('.flags button')]
    const at = all.indexOf(flag) + 1
    // The next one with that letter, and round again.
    const to = [...all.slice(at), ...all.slice(0, at)].find((b) => b.ariaLabel!.toLowerCase().startsWith(e.key.toLowerCase()))
    if (!to) return
    e.preventDefault()
    e.stopPropagation()
    to.focus()
  })
}
