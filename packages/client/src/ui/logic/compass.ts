/** Directions on the ground. North is -z (the Heartland), east is +x; angles run clockwise from north. */
export const bearing = (dx: number, dz: number): number => Math.atan2(dx, -dz);
/** Into -π..π. */
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Where the camera looks, from its world matrix (three.js cameras look along -z). */
export const headingOf = (m: ArrayLike<number>): number => bearing(-m[8]!, -m[10]!);

const EIGHT = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] as const;
export const pointOf = (angle: number): string => EIGHT[((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8]!;

/** Coarser with distance, so the number is calm while walking. */
export function metres(d: number): string {
  const step = d < 20 ? 1 : d < 100 ? 5 : 10;
  return `${Math.max(1, Math.round(d / step) * step)} m`;
}

/** Half of what the strip shows. */
export const HALF_VIEW = Math.PI / 2;
export interface Pip { /** -1..1 across the strip. */ at: number; /** Beyond the strip: -1 left, 1 right. */ off: -1 | 0 | 1 }
export function pipOf(target: number, heading: number, out: Pip): Pip {
  const rel = wrap(target - heading);
  out.off = rel < -HALF_VIEW ? -1 : rel > HALF_VIEW ? 1 : 0;
  out.at = Math.max(-1, Math.min(1, rel / HALF_VIEW));
  return out;
}
