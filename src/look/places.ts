import { PALETTES, type Kind, type Palette, type TimeId } from './palettes'

/** Landscapes. Each has one skyline, one building, one kind of tree and one colour of its own.
    news: what there is to ride that the mountain before didn't have (the data is PARKS in world/park.ts). */
export const PLACES = {
  alps: { name: 'Alps', ride: 'the Alps', note: 'Sharp peaks, dark spruce and chalets that light up at night.', news: 'Small jumps only, so a good place to start.' },
  japan: { name: 'Japan', ride: 'Japan', note: 'One wide volcano, white birches and red gates to ride under.', news: 'A longer way down, and this is where the big jumps begin.' },
  patagonia: { name: 'Patagonia', ride: 'Patagonia', note: 'Three granite towers, blue ice and trees bent by the wind.', news: 'Longer again, with big jumps and now rails too.' },
  norway: { name: 'Norway', ride: 'Norway', note: 'Cliffs either side and red cabins. Try it at night.', news: 'The longest of them all, with double rails, kinked rails, long ones and short ones.' },
} as const
export type PlaceId = keyof typeof PLACES

type Surfaces = Partial<Palette['surfaces']>
interface Tint { surfaces: Surfaces; haze: string }

/** What a place changes about each light. Anything not listed stays as in the Alps. */
const TINTS: Record<Exclude<PlaceId, 'alps'>, Record<TimeId, Tint>> = {
  japan: {
    dawn: {
      haze: '#ecd0da',
      surfaces: {
        sky: ['#a094dc', '#ffd8c8', '#ffffff'], snow: ['#a19fd6', '#e6e0f4', '#aaa6da'], foliage: ['#3f4274', '#6c6a9c', '#a596bc'],
        mountain: ['#6466a6', '#c188b4', '#f0b6c2'], ridge: ['#7376ae', '#9d8fbe', '#c4a8c8'], cap: ['#b4b0e2', '#ffdcd8', '#ffdcd8'],
        wood: ['#443650', '#75526c', '#75526c'],
      },
    },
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
    dusk: {
      haze: '#a868a4',
      surfaces: {
        sky: ['#43337f', '#ee8fa0', '#ffe6ea'], snow: ['#7361ac', '#a08cca', '#bfa8dc'], foliage: ['#2f2758', '#57447e', '#856aa0'],
        mountain: ['#48367e', '#8a5a9e', '#c47cac'], ridge: ['#3e3272', '#624c8c', '#8a639c'], cap: ['#8f7ec6', '#e8c8ea', '#f2d8ee'],
        wood: ['#38234a', '#643c5c', '#643c5c'],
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
    dawn: {
      haze: '#c3bfd8',
      surfaces: {
        sky: ['#7f8cd0', '#f8cfca', '#ffffff'], snow: ['#7f97c6', '#cbdaec', '#86a0cc'], mountain: ['#465684', '#96809e', '#d0a4b2'],
        ridge: ['#3a5078', '#5c7094', '#8a88aa'], wood: ['#86283a', '#c4443c', '#c4443c'], foliage: ['#1a4054', '#34666c', '#7a95a4'],
      },
    },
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
    dusk: {
      haze: '#7a6090',
      surfaces: {
        sky: ['#2c3270', '#c87c9c', '#ffe6ea'], snow: ['#54609c', '#7d8abc', '#9ea6d2'], mountain: ['#2c2f62', '#56507e', '#8a6a94'],
        ridge: ['#262a58', '#3c4070', '#5e5684'], wood: ['#66203a', '#b03a40', '#b03a40'],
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
    dawn: {
      haze: '#dfcfd0',
      surfaces: {
        sky: ['#9796d8', '#ffdcbc', '#ffffff'], snow: ['#93a4c8', '#dce2ea', '#9bacca'], mountain: ['#86587a', '#ea9c84', '#ffc8a4'],
        ridge: ['#56657a', '#86859a', '#b09ea4'], foliage: ['#3a5250', '#647c62', '#92a07e'], wood: ['#64404a', '#a8705a', '#a8705a'], accent: ['#2f8fa8', '#74cfd0', '#bcece8'],
      },
    },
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
    dusk: {
      haze: '#b0708c',
      surfaces: {
        sky: ['#553a80', '#f29a86', '#ffe6da'], snow: ['#6b629e', '#9a8ebe', '#b8a8d0'], mountain: ['#553668', '#9c5a78', '#d0808a'],
        ridge: ['#3c3c60', '#5e5270', '#866a80'], foliage: ['#2a3344', '#4c5650', '#76745e'], accent: ['#2c6c8c', '#58a8b4', '#94d4d2'],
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

const mix = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')

/** The same light with snow in the air: sky and peaks fade into it, shadows go soft, and the sun is behind the clouds.
    By night the moon and the northern lights stay, or there would be nothing left to look at. No stars: they look like flakes that forgot to fall. */
function snowy(p: Palette): Palette {
  const s = { ...p.surfaces }
  const fade = ([a, b, dot]: [string, string, string], k: number): [string, string, string] => [mix(a, p.haze, k), mix(b, p.haze, k), dot]
  s.sky = fade(s.sky, 0.5)
  for (const far of ['mountain', 'ridge'] as const) s[far] = fade(s[far], 0.3).map((c) => mix(c, p.haze, 0.1)) as [string, string, string]
  s.snow = [mix(s.snow[0], s.snow[1], 0.3), s.snow[1], s.snow[2]]
  return { ...p, surfaces: s, discSize: p.stars ? p.discSize : 2, stars: false }
}

/** The colours of one place in one light, and in its weather. */
export function paletteFor(place: PlaceId, time: TimeId, snowing = false): Palette {
  if (snowing) return snowy(paletteFor(place, time))
  const base = PALETTES[time]
  if (place === 'alps') return base
  const { surfaces, haze } = TINTS[place][time]
  return { ...base, haze, surfaces: { ...base.surfaces, ...surfaces } as Record<Kind, [string, string, string]> }
}
