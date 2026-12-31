import type { Act } from './acts'
import { still } from './body'
import type { Mode } from './drawn'
import { PETS, told, type PetId } from './pets'

/** One of the pets with joints as a drawing: it holds still for a moment, doing what it does best standing, or riding. */
const held = (id: PetId, act: Act = 'sit', k = 1) => ({ ...told(id), dyes: PETS[id].dyes, build: (mode: Mode) => (mode === 'ride' ? still('ride', 1.2, id) : still(act, k, id)) })

/** Everybody who is for the app only: one animal for each mountain, three from colder water, and five who have no business here. */
export const NATIVES = {
  tappo: held('tappo'), sento: held('sento'), viento: held('viento', 'call'), brunost: held('brunost', 'call'),
  vongola: held('vongola'), budino: held('budino', 'sit', 9), granita: held('granita', 'sit', 1),
  espresso: held('espresso', 'sleep', 4), cannoli: held('cannoli'), contessa: held('contessa'), pesto: held('pesto'), nonno: held('nonno'),
}
