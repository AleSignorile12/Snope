import { APP, OUT, PET_IDS, PETS, type PetId } from '../mascot/pets'
import { sell } from './prices'
import { purse } from './purse'

for (const id of PET_IDS) { const { coins } = PETS[id]; if (coins) sell(`pet:${id}`, coins) }

/** Whose film was already shown. The pets themselves come with the mountains in the purse. */
const KEY = 'snope-met'
export const met = (): string[] => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(s) ? s : [] } catch { return [] } }
export const remember = (id: PetId) => { try { localStorage.setItem(KEY, JSON.stringify([...met(), id])) } catch { /* private window: it says hello again next time */ } }

/** Everybody you may ride with. A mountain pet needs its mountain open; the Alps always are, so Tappo waits until you have made it down once.
    Whoever hides has to be in the purse by name. */
export const yours = () => (APP ? PET_IDS : OUT).filter((id) => {
  const { lives, hides } = PETS[id]
  if (hides) return purse.has(`pet:${id}`)
  return !lives || (purse.has(`place:${lives}`) && (lives !== 'alps' || met().includes(id)))
})
