import type { Closed } from '../../../../contracts.ts';
import type { Field } from './field.ts';

/**
 * Where the lens may hang in a place made of rock: wherever there is air. Under a bridge as well as over it, before a cliff, off the edge of a ledge:
 * the same numbers that made the rock say how far it is. Asked over a place, from the height of whoever is looked at.
 */
export function closedIn(f: Field, height: (x: number, z: number) => number, at: { y: number }, water: number): Closed {
  return { leans: 0.35, air(_world, x, z, thick, out) {
    const eye = at.y + 1.7, keep = thick + 0.35; let y = eye;
    if (f.at(x, y, z) < keep) { for (const d of [1.4, 2.8, 4.5, -0.9]) if (f.at(x, eye + d, z) >= keep) { y = eye + d; break; } if (y === eye) { out.lo = 1; out.hi = 0; return; } }
    let hi = y; for (let n = 0; n < 14 && hi < eye + 24; n++) { const d = f.at(x, hi, z); if (d < keep) break; hi += Math.max(0.35, d - keep); }
    let lo = y; for (let n = 0; n < 14 && lo > eye - 24; n++) { const d = f.at(x, lo, z); if (d < keep) break; lo -= Math.max(0.35, d - keep); }
    const floor = height(x, z); if (floor < y) lo = Math.max(lo, floor + thick);
    out.lo = Math.max(lo, water + thick); out.hi = hi;
  } };
}
