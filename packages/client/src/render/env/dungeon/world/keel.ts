/**
 * Somebody rows across the river overhead, now and then, and has no idea. Where he is follows from the time, so everybody sees the same boat and whoever
 * looks away hears it (audio/abbeyValley.ts).
 */
const EVERY_MS = 74_000, TAKES_MS = 38_000;
/** From bank to bank: over the harbour, over the vines, over the causeway. Never over the church: there nobody rows twice. */
const LINES = [[[104, 84], [-30, 30]], [[-104, 40], [70, 96]], [[96, -30], [-20, 74]], [[30, 128], [-60, -30]]] as const;
export interface Keel { x: number; z: number; yaw: number; /** 0..1 across. */ t: number; round: number; /** 0..1: the oars, back and forth. */ stroke: number }
export function keelOver(now: number): Keel | null {
  const round = Math.floor(now / EVERY_MS), since = now - round * EVERY_MS; if (since > TAKES_MS) return null;
  const [a, b] = LINES[((round * 7) % LINES.length + LINES.length) % LINES.length]!, dx = b[0] - a[0], dz = b[1] - a[1], beat = (since / 1900) % 1;
  // A pull, and then it only glides.
  const t = (since + 260 * Math.sin(beat * Math.PI * 2)) / TAKES_MS;
  return { x: a[0] + dx * t, z: a[1] + dz * t, yaw: Math.atan2(dx, dz), t: Math.max(0, Math.min(1, t)), round, stroke: beat };
}
