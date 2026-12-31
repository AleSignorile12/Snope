import { both, from, tilts, type Stance, type Takes } from './stance'

// Facing the way you go, hands low and in front, poles trailing.
export const skis = from({
  hip: 1.04, back: 0.07, yaw: 0, fold: 0.34, open: -0.1, roll: 0, gaze: 1, nod: 0.55, knee: [0.1, 0.15, -1],
  arms: both([0.18, -0.26, -0.05], [0.26, -0.24, -0.33]),
  pole: [0.16, -0.5, 0.85], gear: tilts(),
})

/** The same thing on the other side. */
const mirror = (s: Stance): Stance => {
  const [a, b, c, d] = s.arms
  const flip = (g: Stance['gear'][0]) => ({ ...g, x: -g.x, yaw: -g.yaw, roll: -g.roll })
  return { ...s, yaw: -s.yaw, open: -s.open, roll: -s.roll, arms: [c, d, a, b], gear: [flip(s.gear[1]), flip(s.gear[0])] }
}

// Turning right: outside hand reaching down the hill; hip right down with the inside hand on the snow; tall and wide.
const right = [
  skis({ hip: 0.9, yaw: -0.22, fold: 0.46, open: 0.22, roll: 0.24, arms: [[0.2, -0.3, -0.1], [0.34, -0.42, -0.3], [0.24, -0.12, -0.08], [0.4, -0.06, -0.3]], pole: [0.3, -0.42, 0.85] }),
  skis({ hip: 0.7, back: 0.16, yaw: -0.3, fold: 0.56, open: 0.2, roll: 0.1, arms: [[0.24, 0, -0.12], [0.46, 0.08, -0.3], [0.2, -0.3, -0.06], [0.34, -0.58, -0.14]], pole: [0.5, -0.1, 0.85], gear: [{ x: -0.05 }, { x: 0.02, z: -0.12 }] }),
  skis({ hip: 1, yaw: -0.16, fold: 0.2, open: 0.12, roll: 0.16, arms: both([0.25, -0.06, -0.06], [0.5, 0, -0.16]), pole: [0.4, -0.5, 0.75] }),
]

export const SKI_TAKES: Takes = {
  // Hands in front; upright, poles dangling; low with elbows out.
  ride: [
    skis({}),
    skis({ hip: 1.07, back: 0.04, fold: 0.18, arms: both([0.12, -0.28, 0], [0.16, -0.5, -0.1]), pole: [0.12, -0.3, 0.95] }),
    skis({ hip: 0.94, fold: 0.5, arms: both([0.28, -0.2, -0.06], [0.24, -0.26, -0.36]), pole: [0.3, -0.25, 0.9] }),
  ],
  right,
  left: right.map(mirror),
  // A racing tuck; crouched with fists by the knees; arms swept back like a ski jumper.
  tuck: [
    skis({ hip: 0.68, back: 0.22, fold: 1.05, open: 0, nod: 0.75, knee: [0.2, 0.15, -1], arms: both([0.1, -0.26, -0.12], [-0.08, -0.24, -0.4]), pole: [0.22, 0.75, 0.65] }),
    skis({ hip: 0.6, back: 0.26, fold: 0.7, open: 0, nod: 0.75, knee: [0.45, 0.15, -1], arms: both([0.24, -0.26, -0.12], [0.24, -0.44, -0.34]), pole: [0.35, 0.1, 0.95] }),
    skis({ hip: 0.7, back: 0.16, fold: 1.25, open: 0, nod: 0.75, arms: both([0.16, -0.25, 0.06], [0.2, -0.51, 0.09]), pole: [0.15, -0.9, 0.35] }),
  ],
  // The snow plough; a hard stop across the hill; the same the other way.
  brake: [
    skis({ hip: 0.84, back: 0.16, fold: 0.4, open: 0, knee: [-0.15, 0.15, -1], arms: both([0.22, -0.2, -0.04], [0.42, -0.2, -0.24]), pole: [0.3, -0.4, 0.85], gear: [{ yaw: -0.3, x: -0.1 }, { yaw: 0.3, x: 0.1 }] }),
    skis({ hip: 0.7, back: 0.18, yaw: 1.15, fold: 0.5, open: -0.5, roll: -0.25, gaze: 0.2, arms: [[0.24, -0.1, -0.06], [0.46, -0.04, -0.2], [0.24, -0.02, -0.08], [0.48, 0.1, -0.2]], pole: [0.5, -0.3, 0.8], gear: [{ roll: -0.25 }, { roll: -0.25 }] }),
    skis({ hip: 0.7, back: 0.18, yaw: -1.15, fold: 0.5, open: 0.5, roll: 0.25, gaze: 0.2, arms: [[0.24, -0.02, -0.08], [0.48, 0.1, -0.2], [0.24, -0.1, -0.06], [0.46, -0.04, -0.2]], pole: [0.5, -0.3, 0.8], gear: [{ roll: 0.25 }, { roll: 0.25 }] }),
  ],
  // Arms wide; both fists up; knees up, hands forward.
  air: [
    skis({ hip: 0.94, fold: 0.36, open: 0, arms: both([0.24, -0.06, -0.06], [0.5, 0.08, -0.2]), pole: [0.45, -0.35, 0.8], gear: [{ y: 0.1, pitch: 0.12 }] }),
    skis({ hip: 1.02, fold: 0.1, open: 0, arms: both([0.22, 0.2, -0.02], [0.32, 0.54, -0.06]), pole: [0.6, -0.1, 0.75], gear: [{ y: 0.06, pitch: 0.1, yaw: 0.14 }, { y: 0.06, pitch: 0.1, yaw: -0.14 }] }),
    skis({ hip: 0.78, back: 0.16, fold: 0.6, open: 0, arms: both([0.16, -0.12, -0.2], [0.18, -0.08, -0.5]), pole: [0.2, 0.1, 0.95], gear: [{ y: 0.26, pitch: 0.3 }] }),
  ],
  // Hugged in; one arm wrapped, one out; poles crossed above the head.
  spin: [
    skis({ hip: 0.84, back: 0.12, fold: 0.75, open: 0, arms: both([0.16, -0.24, -0.08], [0.14, -0.3, -0.34]), pole: [0.2, 0.35, 0.9], gear: [{ y: 0.24, pitch: 0.1 }] }),
    skis({ hip: 0.94, fold: 0.36, open: 0, roll: -0.15, arms: [[0.14, -0.22, -0.16], [-0.04, -0.24, -0.32], [0.26, 0.04, 0], [0.54, 0.12, -0.02]], pole: [0.3, 0.1, 0.95], gear: [{ y: 0.14 }] }),
    skis({ hip: 1.02, fold: 0.08, open: 0, arms: both([0.18, 0.26, -0.06], [0.06, 0.5, -0.14]), pole: [-0.5, 0.75, 0.3], gear: [{ y: 0.06 }] }),
  ],
  // A tight ball; stretched out long, skis apart; folded in half.
  flip: [
    skis({ hip: 0.78, back: 0.14, fold: 0.95, open: 0, arms: both([0.18, -0.3, -0.12], [0.16, -0.46, -0.28]), pole: [0.25, 0.4, 0.85], gear: [{ y: 0.32, pitch: 0.1 }] }),
    skis({ hip: 1.08, back: 0, fold: -0.18, open: 0, arms: both([0.27, 0.08, 0.02], [0.56, 0.18, 0.02]), pole: [0.7, 0, 0.7], gear: [{ yaw: 0.35, x: -0.06 }, { yaw: -0.35, x: 0.06 }] }),
    skis({ hip: 0.96, back: 0.2, fold: 1.35, open: 0, arms: both([0.16, -0.2, -0.2], [0.26, -0.3, -0.5]), pole: [0.4, 0.3, 0.85], gear: [{ y: 0.12, z: -0.1 }] }),
  ],
  // Sinking with poles up behind; one leg back, telemark; deep with arms wide.
  land: [
    skis({ hip: 0.46, back: 0.34, fold: 0.95, open: 0, nod: 0.75, knee: [0.6, 0.15, -1], arms: both([0.26, -0.1, -0.14], [0.46, -0.16, -0.36]), pole: [0.35, 0.3, 0.85], gear: [{ x: -0.06 }, { x: 0.06 }] }),
    skis({ hip: 0.62, back: 0.12, fold: 0.4, open: 0, nod: 0.7, arms: both([0.27, 0.04, -0.04], [0.54, 0.1, -0.06]), pole: [0.6, -0.3, 0.7], gear: [{ z: -0.24 }, { z: 0.26, pitch: -0.1 }] }),
    skis({ hip: 0.5, back: 0.3, fold: 0.6, open: 0, nod: 0.75, knee: [0.6, 0.15, -1], arms: both([0.26, 0.12, -0.04], [0.48, 0.36, -0.08]), pole: [0.6, 0, 0.8], gear: [{ x: -0.1, yaw: 0.1 }, { x: 0.1, yaw: -0.1 }] }),
  ],
  // Hands on the knees; leaning back on both hands; hugging the knees.
  sit: [
    skis({ hip: 0.28, back: 0.42, yaw: 0.12, fold: -0.08, open: -0.05, gaze: 0, nod: 0, knee: [0.15, 1, 0.1], arms: both([0.16, -0.28, -0.07], [0.09, -0.1, -0.33]), pole: [0.35, -0.42, -0.85], gear: [{ yaw: 0.12 }, { yaw: -0.12 }] }),
    skis({ hip: 0.26, back: 0.46, yaw: -0.1, fold: -0.5, open: 0, gaze: 0, nod: 0.7, knee: [0.2, 0.8, 0.1], arms: both([0.22, -0.22, 0.12], [0.34, -0.5, 0.2]), pole: [0.9, -0.1, 0.3], gear: [{ yaw: 0.4, x: -0.1 }, { yaw: -0.4, x: 0.1 }] }),
    skis({ hip: 0.28, back: 0.38, yaw: 0.3, fold: 0.34, open: 0, gaze: 0, nod: 0.9, knee: [0.05, 1, 0.1], arms: both([0.2, -0.22, -0.18], [-0.04, -0.3, -0.4]), pole: [0.3, -0.35, -0.9], gear: [{ yaw: -0.12 }, { yaw: 0.08 }] }),
  ],
  // Up from sitting: both poles planted; one hand behind; rocking forward with arms out.
  push: [
    skis({ hip: 0.5, back: 0.34, yaw: -0.3, fold: 0.7, open: 0, gaze: 0.6, nod: 0.75, knee: [0.2, 0.6, -0.8], arms: both([0.22, -0.02, -0.12], [0.28, -0.16, -0.34]), pole: [0.12, -1, 0.1], gear: [{ yaw: -0.1 }, { yaw: 0.1 }] }),
    skis({ hip: 0.46, back: 0.4, yaw: -0.5, fold: 0.4, open: -0.3, roll: -0.3, gaze: 0.4, nod: 0.7, knee: [0.25, 0.7, -0.7], arms: [[0.2, -0.04, -0.2], [0.34, 0.06, -0.48], [0.22, -0.32, 0.14], [0.26, -0.68, 0.24]], pole: [0.8, -0.05, 0.5] }),
    skis({ hip: 0.5, back: 0.3, fold: 0.95, open: 0, gaze: 0.6, nod: 0.8, knee: [0.35, 0.5, -0.8], arms: both([0.18, 0, -0.24], [0.2, 0.06, -0.54]), pole: [0.25, 0.1, 0.95] }),
  ],
  // Up from a fall: hands and knees; wiping the goggles; hauling yourself up on the poles.
  kneel: [
    skis({ hip: 0.52, back: 0.05, yaw: -0.2, fold: 1.05, open: 0, gaze: 0.1, nod: 0.6, knee: [0.35, -0.2, -1], arms: both([0.1, -0.3, -0.34], [0.12, -0.3, -0.66]), pole: [0.9, -0.05, 0.3], gear: [{ z: 0.22, pitch: -0.3, yaw: -0.2 }, { z: 0.16, pitch: -0.15, yaw: 0.25 }] }),
    skis({ hip: 0.46, back: 0.12, yaw: 0.25, fold: 0.6, open: 0, roll: 0.25, gaze: 0.1, nod: 0.5, knee: [0.35, -0.1, -1], arms: [[0.16, -0.32, -0.12], [0.24, -0.64, -0.24], [0.2, -0.02, -0.2], [-0.04, 0.24, -0.34]], pole: [0.9, -0.05, 0.4], gear: [{ z: 0.2, pitch: -0.25, yaw: 0.2 }, { z: -0.05 }] }),
    skis({ hip: 0.62, back: 0.2, fold: 0.8, open: 0, gaze: 0.4, nod: 0.75, arms: both([0.22, 0.06, -0.16], [0.24, 0.02, -0.44]), pole: [0.05, -1, -0.05] }),
  ],
}
