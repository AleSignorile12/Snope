import { PALETTES, type Kind, type Palette, type TimeId } from './palettes'

/** Landscapes. Each has one skyline, one building, one kind of tree and one colour of its own. */
export const PLACES = {
  alps: { name: 'Alps', ride: 'the Alps', note: 'Sharp peaks, dark spruce and chalets with the lights on.' },
  japan: { name: 'Japan', ride: 'Japan', note: 'One wide volcano, white birches and red gates to ride under.' },
  norway: { name: 'Norway', ride: 'Norway', note: 'Cliffs either side and red cabins. Try it at night.' },
  patagonia: { name: 'Patagonia', ride: 'Patagonia', note: 'Three granite towers, blue ice and trees bent by the wind.' },
} as const
export type PlaceId = keyof typeof PLACES

type Surfaces = Partial<Palette['surfaces']>
interface Tint { surfaces: Surfaces; haze: string }

/** What a place changes about each light. Anything not listed stays as in the Alps. */
const TINTS: Record<Exclude<PlaceId, 'alps'>, Record<TimeId, Tint>> = {
  japan: {
    day: {
      haze: '#e6dbe6',
      surfaces: {
        sky: ['#8aa5d6', '#f3d3d6', '#ffffff'], snow: ['#c3bfe0', '#f7f1f5', '#b3add6'], foliage: ['#4c4a72', '#77729c', '#9a96bb'],
        mountain: ['#6f6fa6', '#918fc0', '#c3c0de'], ridge: ['#8a86b4', '#a7a3ca', '#bdb9d8'], cap: ['#d3cfe8', '#ffffff', '#e4e0f0'],
        wood: ['#4a3a4e', '#75596a', '#75596a'], bark: ['#54465c', '#7d6a80', '#7d6a80'],
      },
    },
    golden: {
      haze: '#f3b89c',
      surfaces: {
        sky: ['#d8687a', '#f8cba0', '#ffe9b8'], snow: ['#b886ac', '#f9d0c0', '#d79cab'], foliage: ['#4a3560', '#7c5680', '#a87a92'],
        mountain: ['#7d4f86', '#b4709a', '#e09f9f'], ridge: ['#8f5c8c', '#b87c98', '#cf9aa2'], cap: ['#d39bb4', '#ffe9d0', '#ffe9d0'],
        wood: ['#472f48', '#7a4a58', '#7a4a58'],
      },
    },
    night: {
      haze: '#332f6b',
      surfaces: {
        sky: ['#17143f', '#3c3876', '#e8e2ff'], snow: ['#37346f', '#6462a6', '#8583c4'], foliage: ['#1f1b45', '#3b3668', '#5b5590'],
        mountain: ['#2b2860', '#474392', '#7672be'], ridge: ['#24214f', '#322e68', '#4b4688'], cap: ['#6f6bb4', '#c9c4f0', '#d9d5f7'],
      },
    },
  },
  norway: {
    day: {
      haze: '#c3d5e2',
      surfaces: {
        sky: ['#5d86ad', '#c4dbe6', '#ffffff'], snow: ['#a3bdd6', '#e8f0f5', '#87a8c8'], mountain: ['#3f5674', '#5f7c9a', '#91a9bf'],
        ridge: ['#33506a', '#4a6c84', '#6d8ea2'], wood: ['#93291f', '#c9432f', '#c9432f'], foliage: ['#1b4a4a', '#2c6a5e', '#57a57a'],
      },
    },
    golden: {
      haze: '#dba394',
      surfaces: {
        sky: ['#8a6aa0', '#f4b89a', '#ffe9b8'], snow: ['#8b79a8', '#e9b9b4', '#b98fa8'], mountain: ['#4e4672', '#8a688c', '#c99494'],
        ridge: ['#413c66', '#604f78', '#8b6a86'], wood: ['#7c2430', '#c4442f', '#c4442f'],
      },
    },
    night: {
      haze: '#1c3a62',
      surfaces: {
        sky: ['#0b1230', '#1c2a5e', '#dfe8ff'], snow: ['#22406e', '#4a76a6', '#6fa3c4'], mountain: ['#16264a', '#2a4672', '#4f7a9c'],
        ridge: ['#101d3e', '#1a2f58', '#2f5478'], wood: ['#5c1f30', '#a8372f', '#a8372f'], accent: ['#3f9e8d', '#8ff0b4', '#8ff0b4'],
      },
    },
  },
  patagonia: {
    day: {
      haze: '#cfd8dc',
      surfaces: {
        sky: ['#5f8cc0', '#d9dfe0', '#ffffff'], snow: ['#b0c3cf', '#eff1ee', '#95adbd'], mountain: ['#8a6a63', '#c79a7d', '#e2c0a2'],
        ridge: ['#66735a', '#87946e', '#a4ae8a'], foliage: ['#48623a', '#6f8e50', '#8fab6a'], wood: ['#7a4a34', '#b57a48', '#b57a48'], accent: ['#2a9aa0', '#5fd0c8', '#a4ece4'],
      },
    },
    golden: {
      haze: '#eab48e',
      surfaces: {
        sky: ['#c06a78', '#fbcf8e', '#ffe9b8'], snow: ['#a87f94', '#f5cbb0', '#c99a9a'], mountain: ['#8f3f4c', '#e58a5c', '#ffc58a'],
        ridge: ['#6a4a56', '#94685a', '#b58868'], foliage: ['#4a4038', '#84683e', '#b08a4c'], accent: ['#3c7f8c', '#7fc4b4', '#b8e6d0'],
      },
    },
    night: {
      haze: '#26405f',
      surfaces: {
        sky: ['#101c3a', '#2c4a72', '#dfe8ff'], snow: ['#2b4468', '#54799c', '#7ba2bd'], mountain: ['#33304e', '#5c5474', '#867c98'],
        ridge: ['#1c2f42', '#28445a', '#3f6276'], foliage: ['#182c30', '#2c4a44', '#4b6e5c'], accent: ['#1f6f80', '#3fb0b0', '#7ddcd0'],
      },
    },
  },
}

/** The colours of one place in one light. */
export function paletteFor(place: PlaceId, time: TimeId): Palette {
  const base = PALETTES[time]
  if (place === 'alps') return base
  const { surfaces, haze } = TINTS[place][time]
  return { ...base, haze, surfaces: { ...base.surfaces, ...surfaces } as Record<Kind, [string, string, string]> }
}
