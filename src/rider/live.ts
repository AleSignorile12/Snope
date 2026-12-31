import type { Slot } from './cloth'
import type { Look, RailId } from './wardrobe'

/** What clothes do by themselves. lamp: a light that breathes, stronger in the dark. shine: glitters in the colour of the sky.
    fire: glows a little, burns in the air. tape: throws the light back at night. party: runs through colours after a landed trick. */
export const DEEDS = ['none', 'lamp', 'shine', 'fire', 'tape', 'party'] as const
export type Deed = (typeof DEEDS)[number]

/** Which part of which item does what. A name ending in 2 is the item's second colour. */
const LIVE: Partial<Record<RailId, Record<string, Partial<Record<Slot, Deed>>>>> = {
  head: { disco: { head: 'shine', head2: 'shine' }, crown: { head: 'shine' }, astronaut: { metal: 'lamp' }, hardhat: { head2: 'tape' }, cone: { head2: 'tape' }, unicorn: { metal: 'shine', head2: 'party' }, propeller: { head2: 'party' } },
  jacket: { track: { jacket2: 'tape' }, raincoat: { jacket2: 'tape' } },
  trousers: { joggers: { trousers2: 'tape' }, baggy: { trousers2: 'tape' }, hoops: { trousers2: 'tape' } },
  boots: { rocket: { boots2: 'fire' }, trainers: { boots2: 'party' }, moon: { boots2: 'lamp' } },
  pack: { jetpack: { pack2: 'fire' }, wings: { pack2: 'fire' }, boombox: { pack2: 'party' }, present: { pack2: 'shine' } },
  gloves: { foam: { gloves: 'party' } },
  eyes: { visor: { eyes2: 'lamp' }, headset: { eyes2: 'lamp' }, flame: { eyes: 'fire' } },
  ears: { studio: { ears2: 'lamp' }, headset: { ears2: 'lamp' } },
  extra: { medal: { extra: 'shine' }, chain: { extra: 'shine' }, balloon: { extra: 'party' }, bib: { extra2: 'tape' } },
  poles: { wand: { poles2: 'party' } },
}

/** Everything that is alive in an outfit. */
export function deeds(look: Look): Partial<Record<Slot, Deed>> {
  return Object.assign({}, ...(Object.keys(LIVE) as RailId[]).map((id) => LIVE[id]?.[look[id][0]]))
}

/** Colours a surface by what it does. c is what it would look like, paint its own colour, p where on the piece. */
export const LIVE_GLSL = /* glsl */ `
uniform int uLive[SLOT_COUNT];
uniform float uTime, uLift, uCheer;
uniform vec3 uGlint;
vec3 alive(int deed, vec3 c, vec3 paint, vec3 p) {
  vec3 lit = min(paint * 1.2 + 0.16, 1.0);
  if (deed == 1) return mix(c, lit, (0.35 + 0.65 * uDark) * (0.7 + 0.3 * sin(uTime * 2.1)));
  if (deed == 2) {
    // One tile in a few catches the light, swells and hands over to the next.
    vec3 tile = floor(p / 0.05);
    float own = fract(sin(dot(tile, vec3(12.9, 78.2, 37.7))) * 43758.5);
    float k = sin((uTime * 0.28 + own) * 6.2832);
    return mix(c, uGlint, floor(max(0.0, k - 0.62) / 0.38 * 3.0 + 0.5) / 3.0 * 0.85);
  }
  if (deed == 3) {
    float k = sin(p.y * 38.0 - uTime * 9.0 + sin(p.x * 27.0) * 2.0);
    vec3 fire = k > 0.35 ? vec3(1.0, 0.9, 0.52) : k > -0.4 ? vec3(1.0, 0.66, 0.24) : vec3(0.9, 0.34, 0.2);
    return mix(c, fire, max(uLift, uCheer) * 0.95 + (1.0 - max(uLift, uCheer)) * uDark * (0.25 + 0.12 * sin(uTime * 2.6)));
  }
  if (deed == 4) return mix(c, min(paint * 0.45 + vec3(0.6, 0.64, 0.66), 1.0), smoothstep(0.4, 1.0, uDark) * 0.9);
  if (deed == 5) {
    // Our own reds, golds and blues, one after the other.
    float turn = mod(floor(uTime * 5.0 + p.y * 9.0), 4.0);
    vec3 wheel = turn < 1.0 ? vec3(0.93, 0.36, 0.3) : turn < 2.0 ? vec3(1.0, 0.78, 0.34) : turn < 3.0 ? vec3(0.42, 0.78, 0.86) : vec3(1.0, 0.95, 0.85);
    return mix(c, wheel, uCheer);
  }
  return c;
}
`
