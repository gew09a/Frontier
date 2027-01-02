import type { LineHead, LineMouth } from '../api.ts';
import type { LandMeta, LineSet } from './data.ts';

/** What a line of water or lava has besides its middle, level and half width: one number per point, one word per end. */
export interface Beds {
  /** From the middle to the top of the bank, looking downstream. */
  left: Float32Array; right: Float32Array;
  deep: Float32Array; bank: Float32Array; crust: Float32Array;
  /** Of a river: how much of its bed lies in the map of heights already, 0 to 1. Where it opens into the sea the map has all of it, and nothing is cut there (scripts/worldgen/frontmouths.py). */
  open: Float32Array;
  heads: LineHead[]; mouths: LineMouth[];
  /** 1 for lines whose bed is in the map of heights already; the others get the plain trough of `ground.ts`. */
  shaped: Uint8Array;
  /** 1 for points of shaped lines that keep the plain trough all the same: they lie in a country whose land is still the old one. */
  plain: Uint8Array;
}

/** Depth in the middle of a plain trough of this half width; `ground.ts` cuts it. */
export const troughDepth = (half: number): number => 0.4 + (half < 28 ? 0.13 * half : 3.64);
/** How wide the banks of a plain trough are. */
export const troughBank = (half: number): number => 2.2 + 0.24 * half;

/** Beds for files that do not know them yet: what the plain trough makes of a line, and the ends as they lie. */
export function plainBeds(l: LineSet, meta: LandMeta, lakeAt: (x: number, z: number) => number, sea: number): Beds {
  const n = l.x.length, lines = l.start.length - 1, beds: Beds = { left: new Float32Array(n), right: new Float32Array(n), deep: new Float32Array(n), bank: new Float32Array(n).fill(0.45), crust: new Float32Array(n), open: new Float32Array(n), heads: [], mouths: [], shaped: new Uint8Array(lines), plain: new Uint8Array(n) };
  for (let i = 0; i < n; i++) { const w = l.half[i]!; beds.deep[i] = troughDepth(w); beds.left[i] = beds.right[i] = w + troughBank(w); }
  /** Does the point lie on another line than its own? */
  const meets = (own: number, i: number): boolean => {
    for (let k = 0; k < lines; k++) if (k !== own) for (let j = l.start[k]!; j < l.start[k + 1]!; j++) { const dx = l.x[j]! - l.x[i]!, dz = l.z[j]! - l.z[i]!, far = l.half[j]! + 14; if (dx * dx + dz * dz < far * far) return true; }
    return false;
  };
  const still = (i: number): string => { const q = lakeAt(l.x[i]!, l.z[i]!); return q === sea ? 'sea' : q ? meta.lakes[q - 1]!.kind : ''; };
  for (let k = 0; k < lines; k++) {
    const a = l.start[k]!, b = l.start[k + 1]! - 1, lava = l.kinds[k] === 'lava', from = still(a), to = still(b);
    beds.heads.push(lava ? (from === 'lava' ? 'breach' : 'fissure') : from ? 'lake' : meets(k, a) ? 'fork' : 'spring');
    beds.mouths.push(l.level[b]! < 0.05 || to === 'sea' ? (lava ? 'fan' : 'sea') : lava ? (to === 'lava' ? 'pool' : 'crust') : meets(k, b) ? 'river' : to ? 'lake' : 'sink');
    if (!lava) continue;
    // A skin forms with the way it has come, and tears where it falls.
    let way = 0;
    for (let i = a; i <= b; i++) {
      const j = i < b ? i + 1 : i, h = j > a ? j - 1 : j, dx = l.x[j]! - l.x[h]!, dz = l.z[j]! - l.z[h]!, len = Math.sqrt(dx * dx + dz * dz) + 1e-6, fall = (l.level[h]! - l.level[j]!) / len;
      way += len; const skin = 0.15 + 0.7 * Math.min(1, way / 1400) - 1.6 * fall; beds.crust[i] = skin < 0 ? 0 : skin > 1 ? 1 : skin;
    }
  }
  return beds;
}
