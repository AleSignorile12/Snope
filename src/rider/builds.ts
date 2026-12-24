/** Body proportions, in metres. Joints and clothes are made from these, so a new body is a new entry. */
export interface Build {
  name: string
  note: string
  /** Radius of the helmet. */
  head: number
  /** Height of the hips when standing on the snow, and of the shoulders above the hips. */
  hip: number
  rise: number
  shoulder: number
  /** Half width and half depth of the jacket at the chest and at the hem. */
  chest: [number, number]
  hem: [number, number]
  /** How far hands reach; 1 is average. */
  arm: number
  sleeve: [upper: number, lower: number]
  /** How much the jacket swells between its seams; 0 is smooth. */
  puff: number
  glove: number
  leg: [ankle: number, knee: number, thigh: number]
  boot: number
  /** Half the distance between the feet on a snowboard. */
  stance: number
}

export const BUILDS = {
  // A slim jacket with a waist, smooth sleeves, a small round helmet.
  slim: {
    name: 'Slim', note: 'The first rider, tidied up',
    head: 0.218, hip: 0.84, rise: 0.45, shoulder: 0.235, chest: [0.275, 0.2], hem: [0.23, 0.175], arm: 1.06, sleeve: [0.112, 0.095], puff: 0.07,
    glove: 0.1, leg: [0.115, 0.125, 0.145], boot: 0.95, stance: 0.28,
  },
} as const satisfies Record<string, Build>
export type BuildId = keyof typeof BUILDS
