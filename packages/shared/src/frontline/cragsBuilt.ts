import { NEAR_SHOWN } from './near/zones.ts';
import type { Collider } from '../world.ts';
import { contHeight, contSites } from '../continent/index.ts';
import { hashString } from '../rng.ts';
import { CRAG_PIECES, CRAG_RUNS, type CragKind, type CragPiece, type CragRun } from './crags.ts';
import { standing } from './install.ts';

/**
 * Pieces of cliff before the steep faces of the land (the lines are crags.ts), one answer for server, page and helpers. The ground is a map of heights and never
 * upright; a piece is let into it: its top edge at the back meets the ground, its front comes out below. Heights are measured when the land is there, so
 * nothing here goes stale when the land is moved by some metres.
 */
export type CragAny = CragPiece['kind'];
/** Metres at size 1: from one piece to the next in a row, half of what one bumps into, how high that is, and how far the drawn front stands before it. Two looks each; of the rocks in the sea every look has a size of its own. */
export const CRAG_SIZES: Readonly<Record<CragKind, { step: number; hx: number; hz: number; h: number; front: number }>> = { cliff_low: { step: 4, hx: 2, hz: 1.2, h: 3.84, front: 0.6 }, cliff_mid: { step: 8, hx: 4, hz: 2, h: 7.68, front: 1.3 }, cliff_high: { step: 14, hx: 7, hz: 2.8, h: 13.44, front: 1.8 } };
export const STACK_SIZES: readonly { r: number; h: number }[] = [{ r: 4.8, h: 14 }, { r: 3.7, h: 9 }];
/** The highest first, and how far from either end of a band it has to stay, metres: a band runs out, it does not stop. */
const INWARDS: readonly (readonly [CragKind, number])[] = [['cliff_high', 19], ['cliff_mid', 7], ['cliff_low', -1.6]];
/** Less than this of a front to be seen is no cliff. */
const LEAST_M = 1.6;
/** A foot goes at least so deep into the ground, and a rock in the sea stands at most so far under water: the rest of it would be all that is seen. */
const FOOT_M = 0.5, SUNK_M = 3;

export interface CragStand { kind: CragAny; look: number; x: number; y: number; z: number; yaw: number; s: number; seed: number }
type Height = (x: number, z: number) => number;

/** Let into the slope at the middle of its back edge. Null: there is no slope worth speaking of. */
function letIn(kind: CragKind, bx: number, bz: number, yaw: number, s: number, height: Height): CragStand | null {
  const d = CRAG_SIZES[kind], fx = Math.sin(yaw), fz = Math.cos(yaw), at = (u: number, v: number): number => height(bx + fz * u + fx * v, bz - fx * u + fz * v), over = [-0.7, 0, 0.7].map((q) => q * d.hx * s);
  const behind = Math.min(...over.map((u) => at(u, 0))), before = Math.min(...over.map((u) => at(u, (d.hz * 2 + d.front) * s))), y = Math.min(behind - d.h * s, before - FOOT_M * s);
  if (y + d.h * s - before < LEAST_M) return null;
  const seed = hashString(`crag ${Math.round(bx * 4)} ${Math.round(bz * 4)}`); return { kind, look: seed & 1, x: bx + fx * d.hz * s, y, z: bz + fz * d.hz * s, yaw, s, seed };
}
export function cragStands(runs: readonly CragRun[], pieces: readonly CragPiece[], height: Height): CragStand[] {
  const out: CragStand[] = [];
  for (const { p, kind, s = 1 } of runs) {
    const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
    const long = far.at(-1)!, on = (d: number): readonly [number, number] => { let i = 1; while (i < p.length - 1 && far[i]! < d) i++; const k = (d - far[i - 1]!) / Math.max(1e-6, far[i]! - far[i - 1]!), a = p[i - 1]!, b = p[i]!; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    for (let d = 0; ;) {
      const k = kind ?? INWARDS.find(([q, m]) => Math.min(d, long - d - CRAG_SIZES[q].step * s) >= m * s)?.[0]; if (!k) break; const step = CRAG_SIZES[k].step * s; if (d + step > long + step * 0.4) break;
      const a = on(d), b = on(d + step), len = Math.hypot(b[0] - a[0], b[1] - a[1]); d += step; if (len < 0.1) continue;
      // The rock is on the side of (bz - az, ax - bx), so it looks the other way.
      const c = letIn(k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0]), s, height); if (c) out.push(c);
    }
  }
  for (const { kind, x, z, yaw, s = 1 } of pieces) {
    if (kind !== 'sea_stack') { const hz = CRAG_SIZES[kind].hz * s, c = letIn(kind, x - Math.sin(yaw) * hz, z - Math.cos(yaw) * hz, yaw, s, height); if (c) out.push(c); continue; }
    const seed = hashString(`crag ${Math.round(x * 4)} ${Math.round(z * 4)}`), look = seed & 1, r = STACK_SIZES[look]!.r * s, y = Math.min(...[0, 1, 2, 3].map((i) => height(x + Math.sin(i * 1.571) * r, z + Math.cos(i * 1.571) * r)), height(x, z));
    out.push({ kind, look, x, y: Math.max(y, -SUNK_M), z, yaw, s, seed });
  }
  return out;
}
/** What one bumps into. Heights of walls count from the ground in their middle, and that lies on a slope here. */
export function cragWall(c: CragStand, height: Height): Collider {
  const lift = c.y - height(c.x, c.z); if (c.kind === 'sea_stack') { const { r, h } = STACK_SIZES[c.look]!; return { k: 'circle', x: c.x, z: c.z, r: r * c.s, h: h * c.s + lift, tag: 'crag_stack' }; }
  const d = CRAG_SIZES[c.kind], top = d.h * c.s + lift; return { k: 'box', x: c.x, z: c.z, hx: d.hx * c.s, hz: d.hz * c.s, yaw: c.yaw, h: top, top, tag: 'crag_piece' };
}
let known: { of: unknown; all: readonly CragStand[] } | null = null;
/** All there are, for whoever draws them. */
export const crags = (): readonly CragStand[] => { if (NEAR_SHOWN) return []; if (known?.of !== contSites()) known = { of: contSites(), all: cragStands(CRAG_RUNS, CRAG_PIECES, contHeight) }; return known.all; };
standing('crags', () => {
  const all = crags();
  return {
    structures: [], solids: all.map((c) => cragWall(c, contHeight)),
    // Nothing grows out of the rock, or right behind its edge.
    clears: all.flatMap((c) => { if (c.kind === 'sea_stack') return [{ x: c.x, z: c.z, r: STACK_SIZES[c.look]!.r * c.s + 1 }]; const d = CRAG_SIZES[c.kind], n = Math.max(1, Math.round(d.hx / d.hz)); return Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n * 2 - 1) * d.hx * c.s; return { x: c.x + Math.cos(c.yaw) * u, z: c.z - Math.sin(c.yaw) * u, r: (d.hz + d.front) * c.s + 0.5 }; }); }),
  };
});
