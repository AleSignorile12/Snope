/** Twelve colours that sit well in every light and on every mountain. */
export const DYES = {
  red: { name: 'Gate red', hex: '#e0483e' },
  orange: { name: 'Lift orange', hex: '#ee8443' },
  gold: { name: 'Gold', hex: '#f0b23c' },
  moss: { name: 'Moss', hex: '#7d9a4a' },
  pine: { name: 'Pine', hex: '#23705a' },
  teal: { name: 'Teal', hex: '#2f8f86' },
  sky: { name: 'Sky', hex: '#86c5d6' },
  denim: { name: 'Denim', hex: '#2f5480' },
  violet: { name: 'Dusk violet', hex: '#7a62ae' },
  pink: { name: 'Pink', hex: '#e88fa0' },
  cream: { name: 'Cream', hex: '#f3ecdb' },
  ink: { name: 'Ink', hex: '#38294f' },
} as const
export type DyeId = keyof typeof DYES

export const HAIR = {
  black: { name: 'Black', hex: '#2c2233' },
  brown: { name: 'Brown', hex: '#5b3a2c' },
  auburn: { name: 'Auburn', hex: '#93401f' },
  copper: { name: 'Copper', hex: '#b5562f' },
  blond: { name: 'Blond', hex: '#dcae5c' },
  silver: { name: 'Silver', hex: '#c9c6cf' },
  rose: { name: 'Pink', hex: '#e88fa0' },
  mint: { name: 'Mint', hex: '#4fae9a' },
  lilac: { name: 'Lilac', hex: '#8f74c4' },
} as const
export const SKIN = {
  a: { name: 'Skin 1', hex: '#f6d0b1' }, b: { name: 'Skin 2', hex: '#e8b088' }, c: { name: 'Skin 3', hex: '#cf8f63' },
  d: { name: 'Skin 4', hex: '#a96b45' }, e: { name: 'Skin 5', hex: '#7f4c34' }, f: { name: 'Skin 6', hex: '#593528' },
} as const
