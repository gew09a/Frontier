import type { Joints } from './figures.ts';

/** How stone people sit, stand and climb: joints for figures.ts, 100 from head to heel when one stands. */
export const POSES = {
  /** Sits on a slope with his knees up, one hand on the ground, and turns his head to whoever is there. */
  waking: { pelvis: [0, 15, -4], chest: [2, 44, 2], neck: [4, 59, 12], head: [6, 66, 24], look: [0, 0, 0], shoulder: [[27, 51, 6], [-24, 53, 4]], elbow: [[42, 27, 24], [-44, 30, 2]], hand: [[31, 40, 46], [-50, 5, 22]], fingers: [[-3, -8, 6], [-4, -1, 10]], bend: [0.5, 0.05], hip: [[11, 14, 4], [-11, 14, 4]], knee: [[26, 40, 36], [-25, 34, 38]], ankle: [[24, 5, 46], [-30, 5, 52]], toe: [[29, 3, 63], [-37, 3, 68]] },
  /** In the middle of a step uphill. */
  step: { pelvis: [0, 46, 0], chest: [0, 70, 10], neck: [0, 81, 22], head: [0, 86, 34], look: [0.1, 0, 0], shoulder: [[23, 76, 12], [-23, 74, 10]], elbow: [[36, 52, 22], [-37, 48, 2]], hand: [[36, 28, 38], [-40, 23, 4]], bend: [0.7, 0.5], hip: [[11, 43, 0], [-11, 43, 0]], knee: [[14, 34, 24], [-14, 24, -4]], ankle: [[15, 9, 20], [-15, 7, -20]], toe: [[17, 6, 36], [-17, 0, -6]] },
  /** Up a wall that is before him, at +z: seen from behind. */
  climb: { pelvis: [2, 34, -7], chest: [-2, 60, -8], neck: [-3, 72, -4], head: [-4, 81, -1], look: [-0.9, 0.35, 0], shoulder: [[20, 67, -5], [-23, 69, -4]], elbow: [[36, 82, 0], [-39, 62, -5]], hand: [[33, 106, 8], [-45, 82, 8]], fingers: [[-2, 9, 5], [2, 9, 4]], bend: [0.6, 0.6], hip: [[12, 32, -4], [-9, 32, -5]], knee: [[33, 38, 4], [-15, 8, 0]], ankle: [[29, 15, 2], [-13, -16, 4]], toe: [[33, 12, 13], [-16, -19, 14]] },
  /** On the ground with crossed legs, his hands before him, looking at something small. */
  bargain: { pelvis: [0, 12, 0], chest: [0, 38, 6], neck: [0, 52, 17], head: [0, 57, 29], look: [0, -0.35, 0], shoulder: [[25, 45, 10], [-25, 45, 10]], elbow: [[38, 22, 26], [-38, 22, 26]], hand: [[22, 14, 48], [-24, 17, 46]], fingers: [[-6, -1, 5], [6, 2, 4]], bend: [0.25, 0.5], hip: [[12, 11, 5], [-12, 11, 5]], knee: [[38, 11, 28], [-38, 11, 28]], ankle: [[10, 6, 42], [-12, 6, 38]], toe: [[-3, 5, 47], [2, 5, 46]] },
  /** Buried to the waist, hands on the ground before him. */
  sitting: { pelvis: [0, -14, 0], chest: [0, 26, 0], neck: [0, 46, 4], head: [0, 64, 7], look: [0, -0.06, 0], shoulder: [[25, 36, 1], [-25, 36, 1]], elbow: [[35, 12, 12], [-35, 12, 12]], hand: [[20, 2, 36], [-22, 2, 34]], fingers: [[-3, -2, 10], [3, -2, 10]], bend: [0.1, 0.1], hip: [[0, 0, 0], [0, 0, 0]], knee: [[0, 0, 0], [0, 0, 0]], ankle: [[0, 0, 0], [0, 0, 0]] },
  /** The same, one hand open towards the sky and his head bent to one side. */
  asking: { pelvis: [0, -14, 0], chest: [0, 25, 1], neck: [3, 44, 6], head: [7, 61, 11], look: [0.12, -0.18, -0.2], shoulder: [[25, 36, 2], [-26, 33, 4]], elbow: [[36, 13, 8], [-39, 9, 22]], hand: [[26, 2, 30], [-34, 3, 52]], fingers: [[-5, -2, 9], [3, 1, 10]], bend: [0.15, -0.25], hip: [[0, 0, 0], [0, 0, 0]], knee: [[0, 0, 0], [0, 0, 0]], ankle: [[0, 0, 0], [0, 0, 0]] },
  /** Sunk in deeper, arms round what must have been his knees. */
  sunk: { pelvis: [0, -24, 0], chest: [0, 14, 2], neck: [0, 32, 9], head: [0, 46, 16], look: [-0.1, -0.3, 0.08], shoulder: [[25, 23, 5], [-25, 23, 5]], elbow: [[34, 2, 24], [-34, 2, 24]], hand: [[8, 3, 40], [-10, 6, 42]], fingers: [[-10, 0, 1], [10, 0, 1]], bend: [0.4, 0.4], hip: [[0, 0, 0], [0, 0, 0]], knee: [[0, 0, 0], [0, 0, 0]], ankle: [[0, 0, 0], [0, 0, 0]] },
  /** Buried to the waist, one arm laid round a place at his left, his head bent over it; the other hand lies open. */
  guarding: { pelvis: [0, -14, 0], chest: [1, 25, 2], neck: [5, 43, 9], head: [10, 58, 17], look: [0.34, -0.42, -0.1], shoulder: [[26, 34, 4], [-25, 36, 1]], elbow: [[56, 7, 14], [-39, 11, 14]], hand: [[52, 4, 60], [-34, 3, 46]], fingers: [[-7, -1, 7], [2, 0, 10]], bend: [0.25, -0.2], hip: [[0, 0, 0], [0, 0, 0]], knee: [[0, 0, 0], [0, 0, 0]], ankle: [[0, 0, 0], [0, 0, 0]] },
  /** Walks, slowly, over a country. */
  walking: { pelvis: [0, 56, 0], chest: [0, 84, 6], neck: [0, 98, 14], head: [0, 109, 22], look: [0.25, -0.16, 0], shoulder: [[27, 90, 9], [-27, 90, 3]], elbow: [[45, 72, -14], [-47, 74, 22]], hand: [[47, 60, -40], [-44, 66, 50]], bend: [0.45, 0.45], hip: [[13, 52, 0], [-13, 52, 0]], knee: [[17, 36, 30], [-16, 27, -12]], ankle: [[17, 6, 38], [-17, 13, -46]], toe: [[19, 3, 56], [-17, 2, -36]] },
} satisfies Record<string, Joints>;
