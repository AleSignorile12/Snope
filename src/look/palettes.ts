// Colours are data. Every surface has a flat shaded colour, a flat lit colour,
// and one dot colour. Large quiet areas (sky, snow) carry about 62% of the
// picture, mountains and trees about 24%, everything bright the rest.
export type TimeId = 'day' | 'golden' | 'night'

/** Surface kinds shared with the shaders. */
export const RAMP = {
  sky: 0, snow: 1, foliage: 2, mountain: 3, bark: 4, light: 5, spray: 6,
  flagRed: 7, flagBlue: 8, wood: 9, window: 10, ridge: 11, cap: 12, accent: 13, ice: 14,
} as const
export type Kind = keyof typeof RAMP
export const KINDS = 16

/** Dot grid spacing in game pixels, and the largest dot as a share of it. */
export const DOT_PITCH = 3
export const DOT_MAX = 0.4
/** Rider pixels are this many game pixels wide, so characters look chunkier. */
export const RIDER_PIXEL = 1.5

type Surface = [shade: string, lit: string, dot: string]

export interface Palette {
  label: string
  surfaces: Record<Kind, Surface>
  haze: string
  outline: string
  /** Direction towards the light that casts shadows. */
  light: [number, number, number]
  /** Where the sun or moon is drawn, and its size (cosine of its radius). */
  disc: [number, number, number]
  discSize: number
  stars: boolean
  /** How characters' own colours are pushed by this light. */
  riderLight: string
  riderShade: string
  riderGain: number
}

export const PALETTES: Record<TimeId, Palette> = {
  day: {
    label: 'Day',
    surfaces: {
      sky: ['#4a9cc2', '#a6d9df', '#ffffff'],
      snow: ['#a9cbe0', '#eaf4f4', '#8db7d3'],
      foliage: ['#1c574f', '#2f8062', '#57a57a'],
      mountain: ['#5f82a8', '#8fb0c6', '#c4dbe4'],
      bark: ['#4a3230', '#7a523f', '#7a523f'],
      light: ['#ffe08a', '#ffe08a', '#ffe08a'],
      spray: ['#ffffff', '#ffffff', '#ffffff'],
      flagRed: ['#b8352f', '#e0483e', '#e0483e'],
      flagBlue: ['#1f4f9c', '#2f6fd0', '#2f6fd0'],
      wood: ['#7b4330', '#b2673f', '#b2673f'],
      window: ['#ffd166', '#ffd166', '#ffd166'],
      ridge: ['#3f7480', '#55909a', '#79adb0'],
      cap: ['#b4d2e4', '#ffffff', '#d5e7ef'],
      accent: ['#a83226', '#d4432c', '#d4432c'],
      ice: ['#8fc3d8', '#b5dcea', '#d6eef5'],
    },
    haze: '#b9dfe4',
    outline: '#1c1533',
    light: [-0.72, 0.6, -0.12],
    disc: [-0.36, 0.2, -0.9],
    discSize: 0.998,
    stars: false,
    riderLight: '#fff6d8',
    riderShade: '#3a4a86',
    riderGain: 1.02,
  },
  golden: {
    label: 'Golden hour',
    surfaces: {
      sky: ['#d9655a', '#fbc47c', '#ffe9b8'],
      snow: ['#a8688f', '#f3b8a0', '#cf8a94'],
      foliage: ['#173f4b', '#28605c', '#d98a62'],
      mountain: ['#8c4c78', '#d47f78', '#f3b487'],
      bark: ['#3b2236', '#6e3a3c', '#6e3a3c'],
      light: ['#fff0b8', '#fff0b8', '#fff0b8'],
      spray: ['#fff3dd', '#fff3dd', '#fff3dd'],
      flagRed: ['#a02a35', '#e0483e', '#e0483e'],
      flagBlue: ['#2a3f86', '#3d63c4', '#3d63c4'],
      wood: ['#5e2f38', '#a4543f', '#a4543f'],
      window: ['#ffe08a', '#ffe08a', '#ffe08a'],
      ridge: ['#6d3b66', '#8f4d6c', '#b56a74'],
      cap: ['#c98a9e', '#ffe3bd', '#ffe3bd'],
      accent: ['#962c30', '#e0503a', '#e0503a'],
      ice: ['#a884b4', '#e3aab4', '#f6d0c4'],
    },
    haze: '#f0a878',
    outline: '#1c1533',
    light: [-0.6, 0.34, -0.7],
    disc: [-0.3, 0.13, -0.9],
    discSize: 0.997,
    stars: false,
    riderLight: '#ffdfa8',
    riderShade: '#4a2f70',
    riderGain: 1,
  },
  night: {
    label: 'Night',
    surfaces: {
      sky: ['#0f1638', '#263a70', '#dfe8ff'],
      snow: ['#26396f', '#4866a3', '#6c8cc8'],
      foliage: ['#0b2b38', '#14474b', '#2f7470'],
      mountain: ['#1f2d5f', '#35508c', '#6484bd'],
      bark: ['#161329', '#33283f', '#33283f'],
      light: ['#fff4cf', '#fff4cf', '#fff4cf'],
      spray: ['#eaf1ff', '#eaf1ff', '#eaf1ff'],
      flagRed: ['#8f2b3c', '#d9473f', '#d9473f'],
      flagBlue: ['#2b4a9c', '#4b7fe0', '#4b7fe0'],
      wood: ['#38223a', '#6a3b40', '#6a3b40'],
      window: ['#ffc857', '#ffc857', '#ffc857'],
      ridge: ['#16244e', '#1e3160', '#33508a'],
      cap: ['#5270ad', '#a9c3ea', '#c8dbf7'],
      accent: ['#7d2438', '#c23f38', '#c23f38'],
      ice: ['#34548c', '#5c86bc', '#86aedb'],
    },
    haze: '#22346a',
    outline: '#070a1e',
    light: [0.55, 0.5, -0.62],
    disc: [0.34, 0.17, -0.9],
    discSize: 0.9982,
    stars: true,
    riderLight: '#dfe9ff',
    riderShade: '#1b2358',
    riderGain: 0.92,
  },
}
