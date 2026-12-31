// Colours are data. Every surface has a flat shaded colour, a flat lit colour,
// and one dot colour. Large quiet areas (sky, snow) carry about 62% of the
// picture, mountains and trees about 24%, everything bright the rest.
export type TimeId = 'dawn' | 'day' | 'golden' | 'dusk' | 'night'

/** Surface kinds shared with the shaders. */
export const RAMP = {
  sky: 0, snow: 1, foliage: 2, mountain: 3, bark: 4, light: 5, spray: 6,
  flagRed: 7, flagBlue: 8, wood: 9, window: 10, ridge: 11, cap: 12, accent: 13, ice: 14, lamp: 15,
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
  /** What shiny clothes catch, and how much lights that are worn stand out. */
  glint: string
  dark: number
  /** Whether windows and lanterns throw their light on the snow. */
  lamps: boolean
}

export const PALETTES: Record<TimeId, Palette> = {
  // The sun touches the tops first: pink peaks over snow that is still blue.
  dawn: {
    label: 'Dawn',
    surfaces: {
      sky: ['#8c94e0', '#ffdcc8', '#ffffff'],
      snow: ['#8597cb', '#cfd9f0', '#8fa3d6'],
      foliage: ['#1d3f58', '#3a6a74', '#7a95a4'],
      mountain: ['#6272ad', '#c792b4', '#dcaabe'],
      bark: ['#3b2c42', '#69485a', '#69485a'],
      light: ['#fff0c4', '#fff0c4', '#fff0c4'],
      spray: ['#93a5d6', '#ffffff', '#ffffff'],
      flagRed: ['#a8304a', '#de4c4a', '#de4c4a'],
      flagBlue: ['#2a4a9c', '#3f72cf', '#3f72cf'],
      wood: ['#5f3a4a', '#a0605a', '#a0605a'],
      window: ['#ffd98a', '#ffd98a', '#ffd98a'],
      lamp: ['#ffd98a', '#ffd98a', '#ffd98a'],
      ridge: ['#4c6494', '#7484b0', '#a59cc0'],
      cap: ['#a3aede', '#ffd9d0', '#ffd9d0'],
      accent: ['#9c2f3e', '#d64a40', '#d64a40'],
      ice: ['#84a4dc', '#b9d2f2', '#e6e2f2'],
    },
    haze: '#dcc3d6',
    outline: '#1c1533',
    light: [0.62, 0.42, -0.5],
    disc: [0.3, 0.045, -0.9],
    discSize: 0.998,
    stars: false,
    riderLight: '#ffeadd',
    riderShade: '#3a3f86',
    riderGain: 0.98,
    glint: '#ffe6d8',
    dark: 0.6,
    lamps: false,
  },
  day: {
    label: 'Day',
    surfaces: {
      sky: ['#4a9cc2', '#a6d9df', '#ffffff'],
      snow: ['#a9cbe0', '#eaf4f4', '#8db7d3'],
      foliage: ['#1c574f', '#2f8062', '#57a57a'],
      mountain: ['#5f82a8', '#8fb0c6', '#c4dbe4'],
      bark: ['#4a3230', '#7a523f', '#7a523f'],
      light: ['#ffe08a', '#ffe08a', '#ffe08a'],
      spray: ['#a9cbe0', '#ffffff', '#ffffff'],
      flagRed: ['#b8352f', '#e0483e', '#e0483e'],
      flagBlue: ['#1f4f9c', '#2f6fd0', '#2f6fd0'],
      wood: ['#7b4330', '#b2673f', '#b2673f'],
      window: ['#ffd166', '#ffd166', '#ffd166'],
      // Panes of glass, off by day. By night the first colour is the snow they light, the second the light itself.
      lamp: ['#6f9db5', '#8fbdcb', '#8fbdcb'],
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
    glint: '#fffcf5',
    dark: 0.35,
    lamps: false,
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
      spray: ['#c98a9a', '#fff3dd', '#fff3dd'],
      flagRed: ['#a02a35', '#e0483e', '#e0483e'],
      flagBlue: ['#2a3f86', '#3d63c4', '#3d63c4'],
      wood: ['#5e2f38', '#a4543f', '#a4543f'],
      window: ['#ffe08a', '#ffe08a', '#ffe08a'],
      lamp: ['#ffe08a', '#ffe08a', '#ffe08a'],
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
    glint: '#ffd79a',
    dark: 0.65,
    lamps: false,
  },
  // The sun is gone, the sky still knows. The lamps come on, and the first stars.
  dusk: {
    label: 'Dusk',
    surfaces: {
      sky: ['#39357f', '#e58a9c', '#ffe6ea'],
      snow: ['#6560a8', '#8d86c4', '#aca2da'],
      foliage: ['#17294a', '#2b4a60', '#5a6a8c'],
      mountain: ['#40397c', '#7a5c9c', '#b27cac'],
      bark: ['#231a36', '#4a3048', '#4a3048'],
      light: ['#ffefc0', '#ffefc0', '#ffefc0'],
      spray: ['#a8a0de', '#f4ecff', '#f4ecff'],
      flagRed: ['#8f2845', '#da4650', '#da4650'],
      flagBlue: ['#2c3f98', '#4670d6', '#4670d6'],
      wood: ['#432748', '#7e4056', '#7e4056'],
      window: ['#ffcb66', '#ffcb66', '#ffcb66'],
      lamp: ['#ffb070', '#ffd873', '#e6a878'],
      ridge: ['#332f68', '#4f4482', '#7a5c96'],
      cap: ['#7f79c0', '#d9c2ea', '#ecd6f0'],
      accent: ['#84264a', '#c93f4a', '#c93f4a'],
      ice: ['#5a62ac', '#9094d2', '#b8b0e2'],
    },
    haze: '#a76c9e',
    outline: '#120d2a',
    light: [-0.5, 0.52, -0.55],
    disc: [-0.3, 0.13, -0.9],
    // No sun, no moon.
    discSize: 2,
    stars: true,
    riderLight: '#ffd9e4',
    riderShade: '#2c2468',
    riderGain: 0.95,
    glint: '#ffc4d4',
    dark: 0.85,
    lamps: true,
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
      spray: ['#a9c0ee', '#eaf1ff', '#eaf1ff'],
      flagRed: ['#8f2b3c', '#d9473f', '#d9473f'],
      flagBlue: ['#2b4a9c', '#4b7fe0', '#4b7fe0'],
      wood: ['#38223a', '#6a3b40', '#6a3b40'],
      window: ['#ffc857', '#ffc857', '#ffc857'],
      lamp: ['#ffb765', '#ffd873', '#e2ad6c'],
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
    glint: '#c3d4ff',
    dark: 1,
    lamps: true,
  },
}
