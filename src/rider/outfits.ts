import type { BoardId } from './board'
import type { Look } from './wardrobe'

/** Whole outfits put together by hand, for the website's front row. Each comes with a graphic. */
export interface Ready { name: string; note: string; board: BoardId; look: Look }
export const OUTFITS: Record<string, Ready> = {
  dragon: { name: 'Dragon', note: 'The wings open when you jump. Landing is still up to you.', board: 'night', look: {
    jacket: ['shell', 'ink', 'red'], shirt: ['long', 'red', 'ink'], trousers: ['straight', 'ink', 'red'], head: ['mohawk', 'ink', 'red'], eyes: ['visor', 'red', 'orange'], gloves: ['claws', 'red', 'ink'], boots: ['monster', 'red', 'cream'],
    pack: ['wings', 'red', 'gold'], extra: ['none', 'gold', 'cream'], hair: ['short', 'black', 'c'], beard: ['none', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], poles: ['classic', 'cream', 'ink'] } },
  dino: { name: 'Dino', note: 'Sixty-six million years late for the first lift.', board: 'flames', look: {
    jacket: ['dino', 'moss', 'gold'], shirt: ['long', 'cream', 'ink'], trousers: ['straight', 'moss', 'gold'], head: ['dino', 'moss', 'gold'], eyes: ['goggles', 'orange', 'gold'], gloves: ['talons', 'moss', 'cream'], boots: ['monster', 'moss', 'cream'],
    pack: ['none', 'moss', 'gold'], extra: ['none', 'gold', 'cream'], hair: ['short', 'brown', 'b'], beard: ['none', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], poles: ['classic', 'cream', 'ink'] } },
  santa: { name: 'Night shift', note: 'One night of work a year. The beard is his own.', board: 'gates', look: {
    jacket: ['parka', 'red', 'cream'], shirt: ['roll', 'cream', 'red'], trousers: ['baggy', 'red', 'cream', 'plain'], head: ['santa', 'red', 'cream'], eyes: ['glacier', 'gold', 'sky'], gloves: ['mittens', 'pine', 'cream'], boots: ['furry', 'ink', 'cream'],
    pack: ['barrel', 'orange', 'ink'], extra: ['bell', 'gold', 'pine'], hair: ['short', 'silver', 'a'], beard: ['full', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], poles: ['classic', 'cream', 'ink'] } },
  cow: { name: 'Off the farm', note: 'The other cows were told it was a business trip.', board: 'melon', look: {
    jacket: ['moo', 'cream', 'ink'], shirt: ['long', 'cream', 'ink'], trousers: ['straight', 'cream', 'ink', 'patches'], head: ['bear', 'cream', 'pink'], eyes: ['wide', 'pink', 'gold'], gloves: ['mittens', 'pink', 'cream'], boots: ['classic', 'ink', 'pink'],
    pack: ['none', 'teal', 'cream'], extra: ['bell', 'gold', 'red'], hair: ['short', 'brown', 'b'], beard: ['none', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], poles: ['classic', 'cream', 'ink'] } },
  diver: { name: 'Wrong holiday', note: 'Packed for the beach. Came anyway.', board: 'shark', look: {
    jacket: ['holiday', 'teal', 'gold', 'own', 'open'], shirt: ['tank', 'cream', 'orange'], trousers: ['shorts', 'orange', 'cream'], head: ['none', 'cream', 'ink'], eyes: ['snorkel', 'gold', 'sky'], gloves: ['gloves', 'orange', 'gold'], boots: ['wellies', 'gold', 'teal'],
    pack: ['duck', 'gold', 'orange'], extra: ['garland', 'pink', 'cream'], hair: ['curls', 'copper', 'd'], beard: ['none', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], poles: ['classic', 'cream', 'ink'] } },
  picnic: { name: 'Lunch first', note: 'Bread on the back, fondue on the head.', board: 'wool', look: {
    jacket: ['jumper', 'violet', 'gold'], shirt: ['flannel', 'red', 'cream'], trousers: ['bib', 'moss', 'cream'], head: ['fondue', 'red', 'gold'], eyes: ['goggles', 'gold', 'sky'], gloves: ['oven', 'red', 'cream'], boots: ['moon', 'cream', 'violet'],
    pack: ['bread', 'gold', 'orange'], extra: ['bandana', 'red', 'cream'], hair: ['braids', 'blond', 'b'], beard: ['none', 'auburn', 'b'], ears: ['none', 'cream', 'cream'], poles: ['classic', 'cream', 'ink'] } },
}
