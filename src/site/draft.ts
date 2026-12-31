import { keysOf, priceOf } from '../game/prices'
import { artOf } from '../rider/board'
import { purse } from '../game/purse'
import type { Outfit } from '../rider/rider'

/** Everything this outfit still needs paying for. Poles only count on skis: on a board nobody sees them. */
export const unpaid = ({ look, ride, board, shapes }: Required<Outfit>) =>
  [...keysOf(look).filter((k) => ride === 'skis' || !k.startsWith('poles:')), `art:${artOf(board)}`, `${ride}:${shapes[ride]}`].filter((k) => !purse.has(k))

const costOf = (keys: string[]) => keys.reduce((sum, k) => sum + priceOf(k), 0)
const said = (n: number) => n.toLocaleString('en-US')

/** The bill between the shelf and the name, never over the rider: how many things, what they cost together, and buying them in one go. */
export function billed(keys: string[]) {
  if (!keys.length) return ''
  const cost = costOf(keys)
  const left = cost - purse.coins
  return `<p>${left > 0 ? `You’re ${said(left)} short` : `Trying on ${keys.length} ${keys.length === 1 ? 'thing' : 'things'}`}<br><b>${said(cost)}</b> coins</p>
    <div class="row"><button class="quiet" data-key="undo"><span class="t">Put back</span></button><button class="go" data-key="buy" ${left > 0 ? 'disabled' : ''}><span class="t">${keys.length === 1 ? 'Buy it' : 'Buy all'}</span></button></div>`
}
