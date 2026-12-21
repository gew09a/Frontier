/** Where a sound sits: level, pan and dullness from its position relative to the player and camera. */
export interface Placed { level: number; pan: number; /** Low-pass cutoff in Hz. */ cutoff: number }

/** Beyond this nothing is played at all. */
export const EARSHOT = 60;

/**
 * Distance is measured from the player, direction from the camera: what is next to me is loud even
 * when zoomed out, and what is on the left of the screen is on the left.
 * `reach` is the distance at which a sound has dropped by half (6 dB).
 */
export function placeSound(dx: number, dy: number, dz: number, rightX: number, rightZ: number, reach: number, out: Placed): Placed {
  const d = Math.hypot(dx, dy * 0.6, dz);
  const k = Math.max(0, d - 1.5) / reach;
  const edge = Math.min(1, Math.max(0, (EARSHOT - d) / 14));
  out.level = (1 / (1 + k * k * 0.6 + k * 0.4)) * edge;
  // Close things stay near the middle: a hard pan at arm's length sounds broken, not positional.
  const side = d > 0.01 ? (dx * rightX + dz * rightZ) / d : 0;
  out.pan = side * Math.min(1, d / 7) * 0.72;
  out.cutoff = d < 9 ? 20_000 : Math.max(1400, 20_000 * Math.exp(-(d - 9) / 13));
  return out;
}
