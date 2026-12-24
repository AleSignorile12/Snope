import { both, from, tilts, type Takes } from './stance'

// Left foot in front. The toe edge is on the right as you ride, the heel edge on the left.
export const board = from({
  hip: 1, back: 0.07, yaw: -1.24, fold: 0.34, open: 0.3, roll: 0, gaze: 1, nod: 0.55, knee: [0.35, 0.15, -1],
  arms: [[0.21, -0.2, -0.05], [0.42, -0.24, -0.19], [0.21, -0.18, 0.01], [0.42, -0.16, -0.09]],
  pole: [0, -1, 0], gear: tilts(),
})

export const BOARD_TAKES: Takes = {
  // Ready; upright with loose arms; low and leaning over the front foot.
  ride: [
    board({}),
    board({ hip: 1.03, back: 0.04, fold: 0.2, open: 0.42, arms: [[0.13, -0.26, 0], [0.2, -0.5, -0.06], [0.14, -0.26, 0.05], [0.24, -0.48, 0.06]] }),
    board({ hip: 0.86, back: 0.12, fold: 0.52, roll: 0.14, arms: [[0.24, -0.06, -0.08], [0.5, 0.06, -0.16], [0.24, -0.04, 0.08], [0.5, 0.1, 0.14]] }),
  ],
  // Left, on the heels: sitting back as on a chair; laid back with a hand in the snow; tall with arms high.
  left: [
    board({ hip: 0.78, back: 0.2, yaw: -1.04, fold: 0.5, arms: [[0.2, -0.12, -0.14], [0.36, -0.06, -0.42], [0.22, -0.06, -0.12], [0.44, 0.08, -0.36]] }),
    board({ hip: 0.66, back: 0.32, yaw: -1, fold: 0.12, open: 0.1, roll: 0.2, arms: [[0.18, -0.28, 0.12], [0.3, -0.62, 0.26], [0.24, 0.1, -0.1], [0.46, 0.34, -0.14]] }),
    board({ hip: 0.92, back: 0.13, yaw: -1.1, fold: 0.26, arms: [[0.25, 0.06, -0.04], [0.48, 0.24, -0.1], [0.25, 0.08, 0], [0.5, 0.3, -0.04]] }),
  ],
  // Right, on the toes: back hand feeling for the snow; both hands low in front; stretched right out.
  right: [
    board({ hip: 0.86, back: -0.02, yaw: -1.44, fold: 0.46, arms: [[0.24, -0.06, -0.02], [0.5, 0.06, -0.06], [0.2, -0.3, -0.12], [0.36, -0.56, -0.24]] }),
    board({ hip: 0.72, back: 0.08, yaw: -1.4, fold: 0.85, arms: [[0.16, -0.3, -0.16], [0.26, -0.58, -0.28], [0.18, -0.28, -0.16], [0.3, -0.58, -0.28]] }),
    board({ hip: 0.98, back: -0.08, yaw: -1.4, fold: 0.16, arms: [[0.26, 0.06, 0.02], [0.54, 0.16, 0.04], [0.26, 0.02, 0.02], [0.54, 0.04, 0.06]] }),
  ],
  // Tucked low; arms swept back like a sprinter; squatting with a hand on the front knee.
  tuck: [
    board({ hip: 0.7, back: 0.17, fold: 0.86, arms: [[0.17, -0.24, -0.12], [0.24, -0.34, -0.36], [0.2, -0.2, 0.08], [0.36, -0.3, 0.16]] }),
    board({ hip: 0.68, back: 0.2, fold: 0.98, arms: [[0.2, -0.08, 0.2], [0.3, 0.02, 0.46], [0.2, -0.08, 0.2], [0.3, 0.02, 0.46]] }),
    board({ hip: 0.56, back: 0.24, fold: 0.62, arms: [[0.24, -0.2, -0.16], [0.3, -0.42, -0.3], [0.26, 0.02, 0.04], [0.52, 0.12, 0.08]] }),
  ],
  // Board across on the heels; leaning far back with a hand down; on the toes, facing back up the hill.
  brake: [
    board({ hip: 0.84, back: 0.2, yaw: -0.14, fold: 0.42, open: 0.1, gaze: 0.2, arms: both([0.24, -0.1, -0.04], [0.5, -0.02, -0.1]), gear: [{ pitch: 0.2 }] }),
    board({ hip: 0.62, back: 0.36, yaw: -0.3, fold: 0.14, open: 0, gaze: 0.2, arms: [[0.24, 0, -0.14], [0.46, 0.14, -0.3], [0.2, -0.28, 0.16], [0.28, -0.6, 0.3]], gear: [{ pitch: 0.35 }] }),
    board({ hip: 0.84, back: -0.02, yaw: -2.75, fold: 0.5, open: 0, gaze: -0.3, arms: both([0.24, -0.06, 0.02], [0.5, 0.04, 0.04]), gear: [{ pitch: -0.2 }] }),
  ],
  // Arms wide; both fists up; front hand forward, back hand high.
  air: [
    board({ hip: 0.92, fold: 0.3, arms: [[0.25, 0, -0.03], [0.52, 0.12, -0.12], [0.25, 0.02, 0.02], [0.52, 0.2, -0.02]], gear: [{ y: 0.1 }] }),
    board({ hip: 0.98, fold: 0.1, arms: both([0.22, 0.2, 0], [0.3, 0.54, -0.04]), gear: [{ y: 0.08 }] }),
    board({ hip: 0.8, fold: 0.5, roll: 0.15, arms: [[0.2, -0.16, -0.16], [0.36, -0.2, -0.42], [0.22, 0.18, 0.06], [0.36, 0.48, 0.1]], gear: [{ y: 0.2, roll: -0.25 }] }),
  ],
  // Hugged in; one arm wrapped, one out; hands above the head like a skater.
  spin: [
    board({ hip: 0.86, back: 0.12, fold: 0.7, arms: [[0.17, -0.22, -0.1], [0.12, -0.24, -0.34], [0.17, -0.22, -0.1], [0.12, -0.2, -0.36]], gear: [{ y: 0.24 }] }),
    board({ hip: 0.92, back: 0.08, fold: 0.4, roll: -0.15, arms: [[0.14, -0.22, -0.16], [-0.06, -0.24, -0.32], [0.26, 0.04, 0.04], [0.56, 0.1, 0.08]], gear: [{ y: 0.16 }] }),
    board({ hip: 1, back: 0.04, fold: 0.1, arms: both([0.16, 0.26, -0.04], [0.02, 0.5, -0.1]), gear: [{ y: 0.06 }] }),
  ],
  // A tight ball; stretched out long; folded in half, hands to the board.
  flip: [
    board({ hip: 0.78, back: 0.12, fold: 0.95, arms: both([0.18, -0.3, -0.14], [0.14, -0.46, -0.3]), gear: [{ y: 0.32 }] }),
    board({ hip: 1.06, back: 0, fold: -0.18, open: 0, arms: both([0.27, 0.08, 0.04], [0.56, 0.18, 0.06]), gear: [{ y: 0 }] }),
    board({ hip: 0.96, back: 0.2, fold: 1.35, arms: both([0.16, -0.2, -0.2], [0.24, -0.34, -0.5]), gear: [{ y: 0.12, z: -0.1 }] }),
  ],
  // Arms out; a hand on the snow; deep, with arms swinging down behind.
  land: [
    board({ hip: 0.56, back: 0.24, fold: 0.7, nod: 0.75, arms: [[0.27, 0.02, -0.06], [0.55, 0.16, -0.12], [0.27, 0.06, 0.02], [0.55, 0.26, 0]] }),
    board({ hip: 0.5, back: 0.22, fold: 0.85, roll: -0.2, nod: 0.75, arms: [[0.25, 0.1, 0], [0.48, 0.32, 0.04], [0.2, -0.34, -0.14], [0.32, -0.66, -0.22]] }),
    board({ hip: 0.46, back: 0.3, fold: 0.9, nod: 0.85, arms: both([0.24, -0.1, 0.14], [0.42, -0.16, 0.38]) }),
  ],
  // Hands on the knees; leaning back on both hands; hugging the knees.
  sit: [
    board({ hip: 0.28, back: 0.42, yaw: 0.2, fold: -0.08, open: -0.1, gaze: 0, nod: 0, knee: [0.15, 1, 0.1], arms: both([0.16, -0.28, -0.07], [0.09, -0.1, -0.33]), gear: [{ pitch: 0.3 }] }),
    board({ hip: 0.26, back: 0.46, yaw: 0.12, fold: -0.5, open: 0, gaze: 0, nod: 0.7, knee: [0.2, 0.8, 0.1], arms: both([0.22, -0.22, 0.12], [0.34, -0.5, 0.2]), gear: [{ pitch: 0.35, z: -0.04 }] }),
    board({ hip: 0.28, back: 0.38, yaw: -0.25, fold: 0.34, open: 0.05, gaze: 0, nod: 0.9, knee: [0.05, 1, 0.1], arms: both([0.2, -0.22, -0.18], [-0.04, -0.3, -0.4]), gear: [{ pitch: 0.25 }] }),
  ],
  // Up from sitting: one hand behind; both hands behind; rocking forward with arms out.
  push: [
    board({ hip: 0.46, back: 0.4, yaw: -0.75, fold: 0.42, open: -0.35, roll: -0.3, gaze: 0.4, nod: 0.7, knee: [0.3, 0.7, -0.7], arms: [[0.2, -0.04, -0.2], [0.34, 0.06, -0.5], [0.22, -0.32, 0.14], [0.26, -0.7, 0.24]], gear: [{ pitch: 0.2 }] }),
    board({ hip: 0.44, back: 0.42, yaw: -0.4, fold: 0.05, open: 0, gaze: 0.3, nod: 0.7, knee: [0.3, 0.8, -0.5], arms: both([0.2, -0.3, 0.14], [0.26, -0.64, 0.2]), gear: [{ pitch: 0.2 }] }),
    board({ hip: 0.48, back: 0.3, yaw: -0.5, fold: 0.95, open: 0, gaze: 0.3, nod: 0.8, knee: [0.35, 0.5, -0.8], arms: both([0.18, 0, -0.24], [0.2, 0.06, -0.56]), gear: [{ pitch: 0.1 }] }),
  ],
  // Up from a fall: hands and knees; on one hand, wiping the goggles; a big push with both arms and the bum up.
  kneel: [
    board({ hip: 0.5, back: 0.05, yaw: -0.7, fold: 1.05, open: 0, gaze: 0.1, nod: 0.6, knee: [0.35, -0.2, -1], arms: both([0.1, -0.3, -0.34], [0.12, -0.3, -0.66]), gear: [{ z: 0.24, pitch: -0.35 }] }),
    board({ hip: 0.44, back: 0.12, yaw: -0.8, fold: 0.6, open: 0, roll: 0.25, gaze: 0.1, nod: 0.5, knee: [0.35, -0.1, -1], arms: [[0.16, -0.32, -0.12], [0.24, -0.64, -0.24], [0.2, -0.02, -0.2], [-0.04, 0.24, -0.34]], gear: [{ z: 0.2, pitch: -0.25 }] }),
    board({ hip: 0.86, back: 0.12, yaw: -0.9, fold: 1.5, open: 0, gaze: 0.1, nod: 0.5, arms: both([0.12, 0.02, -0.34], [0.16, 0.06, -0.68]), gear: [{ z: 0.08 }] }),
  ],
}
