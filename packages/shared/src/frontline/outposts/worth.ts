import { FIELD_M, type Field } from './field.ts';
import type { Lie } from './types.ts';

/**
 * What somebody would hold: read off the land alone, square by square. A crossing or a bridge first, then where hills or water leave only a narrow way, bends of roads,
 * rises one looks out from, the rim of a slope, the edge of a wood. Whatever has none of it is open ground and only holds a gap shut.
 */
export interface Worth { /** 0: nobody camps there. */ readonly worth: Float32Array; readonly lie: Uint8Array }
export const LIES: readonly Lie[] = ['open', 'wood', 'rim', 'rise', 'road', 'bend', 'pass', 'crossing', 'bridge'];
const BASE: Readonly<Record<Lie, number>> = { open: 1, wood: 2, rim: 4, rise: 5, road: 5, bend: 6.5, pass: 8, crossing: 11, bridge: 11 };
/** The eight ways, as steps of columns and rows. */
const WAYS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
/** Squares: so far one looks for a slope, for the hills on both sides, and for the arms of a crossing. */
const NEAR = 3, FAR = 6, ARMS = 4;

export function worthOf(f: Field): Worth {
  const { n, height: h, road, deep, wood, cost } = f, N = n * n, worth = new Float32Array(N), lie = new Uint8Array(N), sums = tableOf(h, n);
  const isRoad = (i: number): boolean => cost[i]! > 0 && road[i]! < FIELD_M * 0.6;
  for (let r = FAR + 1; r < n - FAR - 1; r++) for (let c = FAR + 1; c < n - FAR - 1; c++) {
    const i = r * n + c; if (cost[i] === 0 || deep[i]! > 0.15) continue;
    // Level enough for tents and a palisade, and dry on all sides.
    let up = 0, wet = false; for (const [dc, dr] of WAYS) { const j = i + dr * n + dc; up = Math.max(up, Math.abs(h[j]! - h[i]!)); if (deep[j]! > 0.6) wet = true; } if (up > 6.4 || wet) continue;
    const mean = meanOf(sums, n, c, r, FAR), over = h[i]! - mean, onRoad = road[i]! < 22;
    let what: Lie = 'open', more = 0; const take = (l: Lie, m: number): void => { if (BASE[l] + m > BASE[what] + more) { what = l; more = m; } };
    if (onRoad) {
      take('road', 0);
      // Round it on a ring: how many roads leave, and whether two of them are one that bends; and whether one of them goes over water close by.
      const arms: number[] = []; let was = false; for (let k = 0; k < 32; k++) { const [dc, dr] = RING[k]!, on = isRoad(i + dr * n + dc); if (on && !was) arms.push(k); was = on; } if (was && arms[0] === 0) arms.pop();
      if (arms.length > 2) take('crossing', Math.min(2, arms.length - 3)); else if (arms.length === 2) { const d = Math.abs(arms[0]! - arms[1]!); if (Math.min(d, 32 - d) < 11) take('bend', 0); }
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const j = i + dr * n + dc; if (deep[j]! > 0.5 && road[j]! < 4) take('bridge', 0); }
    }
    // Between two hills, or a hill and the water, with the way through open to both sides.
    for (let k = 0; k < 4; k++) {
      const shut = (q: number): number => { const [dc, dr] = WAYS[q]!, a = i + (dr * n + dc) * NEAR, b = i + (dr * n + dc) * FAR; return cost[a] === 0 || cost[b] === 0 ? 14 : Math.max(h[a]!, h[b]!) - h[i]!; };
      const left = shut(k), right = shut(k + 4), on = shut((k + 2) % 8), back = shut((k + 6) % 8), walls = Math.min(left, right); if (walls > 11 && on < walls * 0.3 && back < walls * 0.3) take('pass', Math.min(3, (walls - 11) / 6) + (onRoad ? 2 : 0));
    }
    if (over > 4) take('rise', Math.min(4, (over - 4) / 3) + (onRoad ? 1.5 : 0));
    // Steep down on one side and level on the other: whoever stands there looks down on whoever comes.
    for (let k = 0; k < 8; k++) { const [dc, dr] = WAYS[k]!, o = dr * n + dc, down = h[i]! - h[i + o * NEAR]!, back = h[i]! - h[i - o * NEAR]!; if (down > 9 && Math.abs(back) < 5) take('rim', Math.min(4, (down - 9) / 4)); }
    if (wood[i]! > 0.15 && wood[i]! < 0.7) { let lo = 1, hi = 0; for (const [dc, dr] of WAYS) { const w = wood[i + (dr * n + dc) * NEAR]!; lo = Math.min(lo, w); hi = Math.max(hi, w); } if (hi - lo > 0.6) take('wood', 0); }
    // The more level the better, and never the bottom of a hollow without need.
    worth[i] = BASE[what] + more - up * 0.22 - (what === 'open' || what === 'wood' ? Math.max(0, -over) * 0.1 : 0) + (what === 'open' ? 0.6 : 0); if (worth[i]! < 0.2) worth[i] = 0.2;
    lie[i] = LIES.indexOf(what);
  }
  return { worth, lie };
}
/** Squares on a ring of `ARMS`, once round. */
const RING: readonly (readonly [number, number])[] = ((): (readonly [number, number])[] => { const out: [number, number][] = [], a = ARMS; for (let k = -a; k < a; k++) out.push([k, -a]); for (let k = -a; k < a; k++) out.push([a, k]); for (let k = a; k > -a; k--) out.push([k, a]); for (let k = a; k > -a; k--) out.push([-a, k]); return out; })();
/** Sums from the corner, so that the mean of any square is four look-ups. */
function tableOf(h: Float32Array, n: number): Float64Array { const s = new Float64Array((n + 1) * (n + 1)); for (let r = 0; r < n; r++) { let row = 0; for (let c = 0; c < n; c++) { row += h[r * n + c]!; s[(r + 1) * (n + 1) + c + 1] = s[r * (n + 1) + c + 1]! + row; } } return s; }
function meanOf(s: Float64Array, n: number, c: number, r: number, k: number): number { const m = n + 1, a = r - k, b = r + k + 1, p = c - k, q = c + k + 1; return (s[b * m + q]! - s[a * m + q]! - s[b * m + p]! + s[a * m + p]!) / ((b - a) * (q - p)); }
