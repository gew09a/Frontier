import { before, caveFloor, caveRoof, type Cave } from '@frontier/shared';
import type { Closed } from '../../../contracts.ts';
import type { Dress } from './dress.ts';

/** As high as the lens may hang over the ground before a mouth, metres. */
const SKY_M = 60;
/** The skin of the rock is rougher than its sheet by so much (shell.ts). */
const ROUGH = 0.1;
/** So near to a mouth the hill is cut open. */
const CUT_M = 7;
/** The lens is asked for round its own middle: that many points on a ring. */
const RING = 8;

/**
 * The air of a cave, for the lens: between floor and roof, and before its mouth over the land. Always in true places, whatever sheet the
 * world is asked about: somebody who runs in and somebody who has just stepped out have the same air round them.
 */
export function closedCave(c: Cave, dress: Dress, land: (x: number, z: number) => number): Closed {
  const mouths = c.mouths.filter((m) => m.from === 0), y0 = mouths[0] ? caveFloor(c.sheet, mouths[0].x, mouths[0].z) : 0;
  /** Out in the open before one of them. */
  const out = (x: number, z: number): boolean => mouths.some((m) => before(m, x, z));
  return {
    air(_world, x, z, thick, gap) {
      const open = out(x, z); let lo = -Infinity, hi = Infinity, under = false;
      for (let i = 0; i <= (thick > 0.01 ? RING : 0); i++) {
        const a = (i * 2 * Math.PI) / RING, px = i === 0 ? x : x + Math.sin(a) * thick, pz = i === 0 ? z : z + Math.cos(a) * thick, f = caveFloor(c.sheet, px, pz), r = caveRoof(c.sheet, px, pz);
        if (out(px, pz)) { lo = Math.max(lo, land(px, pz)); continue; }
        if (r - f < 0.2) {
          // Beside the opening the bank goes up: over it is sky, and in it is no place.
          if (open) { lo = Math.max(lo, land(px, pz)); continue; }
          gap.lo = 1; gap.hi = 0; return;
        }
        lo = Math.max(lo, f);
        // Where the hill is lower than the roof it is cut open: no roof there yet, only its two sides.
        if (land(px, pz) < r - 0.05 && mouths.some((m) => Math.abs(px - m.x) < CUT_M && Math.abs(pz - m.z) < CUT_M)) continue;
        under = true; hi = Math.min(hi, r - ROUGH);
      }
      for (const p of dress.pools) if ((x - p.x) ** 2 + (z - p.z) ** 2 < (p.r + thick) ** 2) lo = Math.max(lo, y0 - p.under);
      for (const b of dress.beams) { const s = Math.sin(b.yaw), co = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z; if (Math.abs(dx * s + dz * co) < 0.18 + thick && Math.abs(dx * co - dz * s) < b.half + thick) hi = Math.min(hi, caveFloor(c.sheet, b.x, b.z) + b.h - 0.18); }
      gap.lo = lo + thick; gap.hi = under ? hi - thick : lo + SKY_M;
    },
  };
}
