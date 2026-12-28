import { mulberry32 } from '@frontier/shared';

/** The outline of the wound, metres right of its middle at a height: torn, not cut, narrow at both ends and never the same on both sides. What props it open leans against this (portalKit.ts). */
export const TOP = 31, ROWS = 46;
const jag = (seed: number): readonly number[] => { const r = mulberry32(seed); return Array.from({ length: ROWS + 1 }, (_, i) => (r() - 0.5) * (i % 3 === 0 ? 2.3 : 1.1)); };
const LEFT = jag(71), RIGHT = jag(94);
/** Half its width without the tears: wide enough for a wagon at the foot, widest where three men stand on each other's shoulders. */
const belly = (t: number): number => 3.7 * Math.pow(1 - t, 0.62) + 3.4 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.06)) * (1 - t * 0.5);
/** Its middle wanders as it climbs. */
const lean = (t: number): number => 1.5 * Math.sin(t * 3.4) - 2.1 * t * t;
export function edge(side: -1 | 1, row: number): number { const t = row / ROWS, l = side < 0 ? LEFT : RIGHT, calm = row === ROWS ? 0 : Math.min(1, 0.25 + t * 3) * (1 - 0.55 * t); return lean(t) + side * (row === ROWS ? 0 : belly(t)) + l[row]! * calm; }
export const edgeAt = (side: -1 | 1, y: number): number => { const r = Math.max(0, Math.min(ROWS, (y / TOP) * ROWS)), i = Math.min(ROWS - 1, Math.floor(r)), k = r - i; return edge(side, i) * (1 - k) + edge(side, i + 1) * k; };
