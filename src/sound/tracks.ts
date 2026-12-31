import type { TimeId } from '../look/palettes'
import { APP } from '../mascot/pets'
import { beats } from './beats'
import { beatsApp } from './beatsApp'

/** The radio: one mix of everything (owner, 2026-12-27: no split by genre; since 2026-12-28 the moment decides what comes next). A new song is a line here and a file in app-music (or public/music, for the website).
    Only recordings by real musicians, chosen by the owner by ear, with a licence that allows games. Credits are in terms.html. */
export interface Track {
  id: string
  title: string
  by: string
  /** Where the player finds the sound. */
  file: string
  /** Seconds at which a phrase starts, or the band comes back after a stop. A trick landed there pays double.
      The owner marked Mystery, Don't Wait Right Now, Hey Big Shirley, Funky Groove and Bide No Time by ear: never overwrite those. The rest come from tools/beats.mjs, which learnt from them. */
  drops: number[]
  /** Every beat, in seconds. A landing on one pays a little extra. */
  beats?: number[]
  /** When it comes up. Your own songs have none: they always do. */
  mood?: Mood
}
/** ride: by day, live brass and funk first. golden: rides at dawn, golden hour and dusk. calm: at night, sitting, in the village and on the way up. */
export type Mood = 'ride' | 'golden' | 'calm'
/** What goes with a light, while you ride or look at the page. */
export const moodOf = (time: TimeId): Mood => (time === 'night' ? 'calm' : time === 'day' ? 'ride' : 'golden')
/** What the player can choose in the radio. auto: follow the ride. Names with character, never just where a song plays (owner). */
export const MOODS: Record<Mood | 'auto', [name: string, line: string]> = {
  auto: ['Let Chicco pick', 'Good ears. Follows your ride, and any snacks.'],
  ride: ['Hold my cocoa', 'Loud songs for questionable decisions.'],
  golden: ['Last run, promise', 'It was not the last run.'],
  calm: ['Boots off', 'Slow songs for warm socks.'],
}

export type StationId = 'snope' | 'mine'
export const STATIONS: Record<StationId, string> = { snope: 'Our records', mine: 'Your songs' }

/** The website leaves the app's songs out, and what we know about them. */
const ours: Record<string, string> = import.meta.env.DEV || import.meta.env.MODE === 'app' ? { ...beats, ...beatsApp } : beats
const beatsOf = (packed = '') => {
  let at = 0
  return (packed.match(/../g) ?? []).map((two) => (at += parseInt(two, 36)) / 100)
}
const songs = (by: string, folder: string, list: [id: string, title: string, mood: Mood, ...drops: number[]][]): Track[] =>
  list.map(([id, title, mood, ...drops]) => ({ id, title, by, file: `/${folder}/${id}.mp3`, drops, beats: beatsOf(ours[id]), mood }))

/** Only heard while building, never on the website: their page says CC BY 4.0 but the files themselves say no commercial use.
    Once the artist has said yes, move the files from waiting/ to app-music and drop the check. */
const WAITING = import.meta.env.DEV
  ? songs('William Ross Chernoff’s Nomads', 'waiting', [
      ['makie-elkino', 'Makie Elkino', 'calm', 8.1, 18.9, 32.7, 54.4, 65, 76, 87, 98, 113.7, 124.3, 135, 145.8, 153.6, 164.2, 174.8, 185.3, 195.8, 206.3, 217, 227.4, 238.1, 248.9, 259.3, 270.3, 273.7, 275.8, 281.8, 292.1, 298.9, 303.1, 314, 324.6, 335.2, 345.8, 356.5],
      ['in-shadows', 'In Shadows', 'calm', 7.1, 18.8, 26.8, 33, 44.2, 51.9, 59.8, 67.4, 75, 82.8, 90.4, 98.1, 106, 113.8, 121.5, 129.6, 137.2, 152.3, 167.2, 175.1, 182.8, 190.7, 198.4, 206.2, 213.9, 221.3, 228.9, 240.3, 248, 255.4, 262.6, 269.8, 277.1, 284.7, 292.3, 307.3, 314.6, 322.1, 329.8, 337.3, 344.9, 352.7, 365.9, 373.4],
      ['aim-to-stay', 'Aim to Stay', 'calm', 7.7, 16.6, 25.4, 43.4, 52.5, 61.6, 70.7, 79.7, 88.6, 97.8, 107, 113.8, 122.7, 131.7, 140.7, 149.8, 158.6, 167.5, 176.3, 184.9, 193.6, 202.3, 211.4, 220.2, 233.6],
      ['ahmad', 'Ahmad', 'golden', 15.4, 31, 38.7, 48.6, 58.9, 68.7, 79, 89.2, 99.5, 110.7, 121, 136.4, 146.8, 157.2, 167.5, 177.8, 187.9, 198.3, 208.2, 224, 244.2, 254.1, 274.5],
      ['four-way', 'Four-Way', 'ride', 9, 17.5, 25.8, 38, 47.4, 55.6, 63.7, 72.1, 80.6, 89, 97.3, 105.4, 113.5, 121.3, 129.4, 137.4, 145.7, 154.1, 162, 170.1, 177.8, 186.3, 194.1, 201, 209.6, 222.4, 230.2, 238.4, 245.5, 253.1, 261.3, 269.6, 278.2, 295.1],
    ])
  : []

/** The website's songs, chosen and put in this order by the owner (2026-12-28). Their files are in public/music. */
const SITE: Track[] = [
  // LowDown Brass Band is share-alike: play these as they are, never cut or set to pictures.
  ...songs('LowDown Brass Band', 'music', [
    ['mystery', 'Mystery', 'ride', 14.1, 27.6, 68.7, 82.2, 89, 95.7, 103.4, 108.8, 115.5, 122.3, 136.3, 143.1, 149.8, 153.6, 157.4, 163.3, 173.4, 183.6, 186.9, 190.2, 197.1, 203.8, 210.6, 217.3, 244.3, 257.7, 271],
    ['dont-wait-right-now', 'Don’t Wait Right Now', 'ride', 9.7, 19.1, 28.4, 37.8, 47.1, 61.1, 75.1, 79.7, 89, 98.3, 107.6, 117, 126.3, 135.6, 140.3, 142.6, 145, 147.3, 149.6, 151.9, 153.2, 154.3, 163.5, 200.8, 203.2, 205.5, 210.2, 219.5, 228.8, 238.1, 247.5, 256.8, 266.1, 275.4, 284.7, 287, 289.4, 291.8, 294.1, 296.4, 298.7, 304.6],
    ['hey-big-shirley', 'Hey Big Shirley', 'ride', 4, 4.9, 24.4, 33.5, 60.7, 87.8, 96.9, 105.9, 115, 142.2, 151.3, 164.8, 169.4, 200.3, 201.7, 216.2],
  ]),
  ...songs('Cedric Galke', 'music', [['funky-groove', 'Funky Groove', 'ride', 2.4, 21.6, 31.2, 40.8, 60, 69.6, 79.2, 88.8, 98.4, 108, 117.6, 127.4, 136.9, 146.4, 156, 175.2, 184.8, 194.4, 213.6, 232.8, 247.3]]),
  ...songs('Pierce Murphy', 'music', [
    ['bide-no-time', 'Bide No Time', 'golden', 0.2, 10.2, 15.4, 40.6, 50.8, 75.9, 91, 106.2, 116.2, 118.9, 123.6, 141.6, 156.2],
    ['delphi', 'Delphi', 'golden', 9, 17.73, 26.45, 35.18, 43.91, 52.64, 61.36, 70.09, 78.82, 96.27, 105, 113.73, 122.45, 131.18, 139.91, 148.64, 157.36, 174.82, 183.55, 192.27, 201],
    ['centerpiece', 'Centerpiece', 'calm', 14.99, 25.66, 36.33, 46.99, 57.66, 68.33, 78.99, 89.66, 99.66, 115.66, 126.33, 136.33, 146.99],
    ['sparkling-impermanence', 'Sparkling Impermanence', 'calm', 18, 28.1, 38.7, 49, 59, 69, 79.3, 89.2, 99.2, 109, 129, 138.9, 149.4, 159.6, 170.4, 180.4, 190.2, 199.8, 209.6, 215.7, 225.5, 235.5, 244.8, 254.6, 264.1, 273.3, 283.7],
  ]),
]

/** Everything else is for the app. The files are in app-music, so the website can't bring them along by accident. */
const ALL: Track[] = import.meta.env.DEV || import.meta.env.MODE === 'app' ? [
  ...SITE,
  ...songs('Artificial.Music', 'app-music', [['city-life', 'City Life', 'calm', 12.3, 18.5, 24.7, 30.8, 37, 43.1, 49.3, 55.4, 61.6, 73.9, 80, 86.2, 92.3, 98.5, 104.7, 110.8, 117, 123.1, 135.4, 141.6, 147.7, 153.9, 160, 166.2, 172.3, 178.5, 184.7, 190.8, 196.9, 203.1, 209.3]]),
  ...songs('Pierce Murphy', 'app-music', [
    ['maybe-youre-there', 'Maybe You’re There', 'golden', 12.05, 19, 25.96, 32.91, 43.35, 50.31, 57.26, 71.18, 78.13, 85.09, 92.05, 99, 105.96, 112.91, 119.87, 126.83, 133.78, 140.74, 147.7, 154.65, 161.61, 168.57, 179, 185.96, 192.91],
    ['galilee', 'Galilee', 'ride', 7, 13.9, 20.8, 27.6, 34.5, 41.3, 48.2, 61.9, 72.2, 79, 85.9, 92.7, 100.5, 107.3, 114.2, 124.4, 131.3, 138.2, 145, 151.8, 158.8, 165.6, 172.4, 179.3, 186.2, 193, 199.9, 206.7, 217, 223.8, 230.7, 237.6, 244.4, 251.3, 258.2, 265, 271.9, 278.8, 285.6, 292.5, 299.3, 306.1, 313, 319.9],
    ['romance-and-religion', 'Romance And Religion', 'ride', 10, 20.3, 30.6, 41, 51.3, 61.6, 72, 82.2, 92.6, 102.9, 113.2, 123.5, 133.9, 144.2, 154.5, 164.8, 175.1, 185.5, 193.2, 203.5, 213.9, 234.5, 244.1],
    ['a-serpent-i-did-hear', 'A Serpent I Did Hear', 'ride', 11.1, 21.1, 31.1, 41.2, 51.4, 61.5, 71.6, 81.5, 101.6, 111.5, 121.4, 131.4, 141.4, 151.4, 161.4, 171.4, 181.2, 191.1, 200.9, 220.4, 230.2, 240.1, 252.8, 262.9, 272.8, 280.3, 290.2, 300.1, 310.1],
    ['any-single-thing', 'Any Single Thing', 'calm', 15.4, 34.7, 42.8, 52.2, 61.6, 70.8, 80.2, 89.8, 99.2, 108.6, 118.3, 128, 137.5, 147, 161.2, 170.6, 180.1, 189.5, 199, 208.5, 220.6],
    ['bad-way', 'Bad Way', 'golden', 10.4, 20.5, 35.6, 45.8, 55.9, 66, 76.1, 86.2, 96.2, 116.5, 126.6, 136.7, 146.8, 156.9, 167, 177.1, 187.3, 197.3, 207.4, 217.5, 227.7, 237.8, 247.9, 258, 268.1, 278.2, 288.3, 303.5, 313.5],
    ['solitaire', 'Solitaire', 'ride', 7.8, 15.2, 22.6, 30, 37.4, 44.8, 52.2, 59.6, 66.9, 74.3, 85.4, 92.8, 100.2, 114.9, 122.3, 129.7, 137.1, 144.4],
    ['ikaros', 'Ikaros', 'golden', 14, 20.4, 26.8, 33.2, 39.6, 46, 52.4, 58.8, 65.2, 71.6, 78, 84.4, 90.8, 97.2, 103.6, 110, 116.4, 122.8, 129.2, 135.6, 142, 148.4, 154.8, 161, 167.4, 173.9, 180.4, 186.8, 199.6],
    ['what-a-sight-to-not-see', 'What A Sight To Not See', 'ride', 9.9, 19.5, 33.9, 43.5, 53.1, 62.6, 72.3, 81.9, 91.5, 101.1, 110.7, 120.2, 129.9, 139.5, 149.1, 158.7, 168.3, 177.9, 187.4, 197.1, 204.2],
    ['same-old', 'Same Old', 'golden', 7.7, 14.6, 21.4, 28.3, 35.1, 42, 48.9, 55.8, 66, 72.8, 79.8, 93.4, 100.3, 107.2, 114, 120.8, 127.7, 134.6, 141.4, 148.3, 158.6, 165.4, 172.3, 179.1, 186, 192.8, 199.7, 206.5, 213.3, 220.3, 227.1, 234, 240.8, 247.7, 255.4],
    ['turn-to-rome', 'Turn To Rome', 'ride', 17.7, 26.4, 35.2, 43.9, 52.6, 61.3, 70.1, 78.8, 87.5, 96.2, 105, 113.7, 122.4, 131.2, 139.8, 148.6, 157.4, 166, 174.8, 183.5, 192.2, 200.9, 209.7, 218.5, 227.2, 235.9, 244.7, 253.3, 262.1, 270.8, 279.5, 288.3, 297, 305.7, 314.4, 322.9],
  ]),
  ...songs('Azavela Torres', 'app-music', [
    ['why-so-proud', 'Why So Proud', 'calm', 8.2, 15.3, 24.2, 31.4, 38.6, 45.9, 53.2, 60.6, 67.9, 75.3, 82.7, 90, 97.3, 104.6, 112, 119.3, 126.6, 133.8, 148.4, 155.7, 162.9, 170.2, 177.5, 184.8, 192, 199.3, 206.5, 213.7, 220.9, 227.2, 235.1, 242.2, 254.9, 262.1, 269.4, 272.4, 276.9, 286.3, 293.7],
    ['swing-til-dawn', 'Swing til Dawn', 'calm', 11.3, 17.7, 24.2, 33.8, 40.2, 53, 66, 72.4, 78.9, 85.4, 91.9, 98.4, 104.9, 111.4, 117.9, 124.4, 131, 137.6, 150.8, 157.4, 167.4, 174.1, 180.7, 187.3, 194, 204, 210.7, 217.4, 224.1, 230.9, 237.6, 244.5, 258.1, 268.6],
    ['sorrows-by-pepe-sanchez', 'Sorrows by Pepe Sánchez', 'calm', 17.7, 28, 38.2, 48.5, 58.7, 69, 79.2, 89.5, 99.7, 110, 120.3, 130.5, 140.8, 151.2, 159.8, 161.9],
    ['corona-del-mar-mom', 'Corona del Mar Mom', 'golden', 12.7, 20.5, 28.2, 35.7, 43.4, 51.1, 59, 66.7, 74.4, 82.2, 90, 105.6, 113.6, 121.4, 129.2, 137.1, 145, 152.9, 160.9, 168.8, 176.8, 184.7, 192.7, 200.7, 208.7, 216.7, 224.8, 232.8, 240.9, 253.1],
    ['newport-beach-ball', 'Newport Beach Ball', 'golden', 15.3, 23.4, 31.5, 39.6, 47.8, 56, 64.1, 72.3, 80.5, 88.8, 96.8, 105, 113.2, 121.5, 129.7, 137.8, 146, 154.3, 162.5, 170.8, 179.1, 187.3, 193.5, 201.8, 210.1, 218.4, 226.7, 234.9, 243.2, 251.6, 265.3],
  ]),
  ...songs('LowDown Brass Band', 'app-music', [
    ['keep-on-burning', 'Keep On Burning', 'ride', 10.6, 20, 29.4, 38.8, 48.3, 57.7, 67, 76.5, 85.9, 95.3, 104.7, 114.1, 123.6, 132.9, 142.3, 151.8, 161.2, 170.6, 180, 189.4, 198.8, 212.9, 222.3, 231.8, 241.2],
  ]),
  ...WAITING,
] : []

/** The app: a new order every visit. Each artist's songs are spread evenly over their part of the mix, so nobody comes in a block. */
function mix(all: Track[]) {
  const shuffled = all.map((t) => ({ t, k: Math.random() })).sort((a, b) => a.k - b.k).map(({ t }) => t)
  return [...new Set(all.map((t) => t.by))]
    .flatMap((by) => {
      const own = shuffled.filter((t) => t.by === by)
      const start = Math.random()
      return own.map((t, n) => ({ t, k: (n + start) / own.length }))
    })
    .sort((a, b) => a.k - b.k)
    .map(({ t }) => t)
}
export const TRACKS: Record<Exclude<StationId, 'mine'>, Track[]> = { snope: APP ? (['ride', 'golden', 'calm'] as const).flatMap((m) => mix(ALL.filter((t) => t.mood === m))) : SITE }
