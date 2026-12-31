/** A clip-path that keeps the part of a picture a stepped snow slope hasn't reached yet, or with reached the part it has. p runs 0 to 1. */
export function slope(p: number, rows = 18, reached = false): string {
  if (p <= 0 && !reached) return 'none'
  const pts = reached ? ['0% 0%', '0% 100%'] : ['100% 0%', '100% 100%']
  for (let i = rows; i > 0; i--) {
    // Rounded to whole steps, so the edge moves like pixels.
    const x = Math.round(Math.max(0, Math.min(1, p * 1.4 - (i / rows) * 0.4)) * 80) * 1.25
    pts.push(`${x}% ${(i / rows) * 100}%`, `${x}% ${((i - 1) / rows) * 100}%`)
  }
  return `polygon(${pts.join(',')})`
}

export { calm } from '../look/motion'
