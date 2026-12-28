/**
 * Where feet get through between walls. A pass is as wide as two squares of the way finder and winds; asked only in the middles of its squares, the land
 * would be a wall there, and the arrow would lead a kilometre round. So every square is looked at in cells of a quarter of its side: those that are no wall
 * and hang together are where one stands in it, and from square to square there is a way where such cells touch over half a side.
 */
/** Cells along a square, and squares looked at together with a rim of one round them. */
export const CELLS = 4;
/** So many cells at least are a place to stand; so many have to touch the next square's. */
const LEAST = 3, TOUCH = 2, FULL = CELLS * CELLS - 2;
/** Written by `look`: by square, the rim included. */
export interface Passes {
  /** Corners of the cells, `n * CELLS + 1` each way, and what feet get to there: the bottom, or swimming depth. NaN: it burns. */ readonly corners: Float32Array;
  /** 1: water over the ankles, where nobody slides. */ readonly wet: Uint8Array;
  /** Rise over run from which on it is a wall, and where a track runs in it: its cell, or -1. */ readonly wall: Float32Array; readonly track: Int8Array;
  /** Cells one stands in, bit by bit; 0: none. */ readonly mask: Uint16Array;
  /** Height and rise over run where one stands. */ readonly high: Float32Array; readonly steep: Float32Array;
  /** Works it out for everything above. */ look(size: number): void;
  /** From square `i` towards +x, +x+z, +z, -x+z: bits of those where one does not get to. */ shut(i: number): number;
  /** The cell to stand in: the middle one if the whole square is good. -1: the middle of the square itself. */ stand(i: number): number;
}
export function createPasses(n: number): Passes {
  const m = n * CELLS + 1, w = n * CELLS, corners = new Float32Array(m * m), wet = new Uint8Array(m * m), wall = new Float32Array(n * n), track = new Int8Array(n * n), mask = new Uint16Array(n * n), high = new Float32Array(n * n), steep = new Float32Array(n * n), H = new Float32Array(w * w), S = new Float32Array(w * w), queue = new Int8Array(CELLS * CELLS);
  let run = 0;
  const cell = (i: number, q: number): number => (Math.floor(i / n) * CELLS + (q >> 2)) * w + (i % n) * CELLS + (q & 3), joined = (a: number, b: number, l: number): boolean => Math.abs(H[a]! - H[b]!) <= l * run + 0.05;
  const right = (i: number): boolean => { const k = i + 1; let t = 0; for (let r = 0; r < CELLS; r++) if ((mask[i]! >> (r * 4 + 3)) & (mask[k]! >> (r * 4)) & 1 && joined(cell(i, r * 4 + 3), cell(k, r * 4), Math.max(wall[i]!, wall[k]!))) t++; return t >= TOUCH; };
  const down = (i: number): boolean => { const k = i + n; let t = 0; for (let c = 0; c < CELLS; c++) if ((mask[i]! >> (12 + c)) & (mask[k]! >> c) & 1 && joined(cell(i, 12 + c), cell(k, c), Math.max(wall[i]!, wall[k]!))) t++; return t >= TOUCH; };
  /** Two cells one after the other on the straight line that are a wall: a lip nobody gets up, however gently the ground rises on the whole. One alone is a step as high as a knee, and one goes round it. */
  const lip = (i: number, dx: number, dz: number, most: number): boolean => {
    const r0 = Math.floor(i / n) * CELLS + CELLS / 2, c0 = (i % n) * CELLS + CELLS / 2; let now = 0;
    for (let k = 0; k < CELLS; k++) {
      const s = !dz ? Math.min(S[r0 * w + c0 + k]!, S[(r0 - 1) * w + c0 + k]!) : !dx ? Math.min(S[(r0 + k) * w + c0]!, S[(r0 + k) * w + c0 - 1]!) : S[(r0 + k) * w + (dx > 0 ? c0 + k : c0 - 1 - k)]!;
      now = s <= most ? 0 : now + 1; if (now > 1) return true;
    }
    return false;
  };
  /** From middle to middle straight on, and it rises gently: rough ground is full of steps, and nobody minds them. Only where one stands in the middle of both. */
  const HALF = CELLS / 2, MIDDLE = 0b0000_0110_0110_0000, gentle = (i: number, dx: number, dz: number): boolean => {
    const k = i + dz * n + dx; if (!(mask[i]! & MIDDLE) || !(mask[k]! & MIDDLE)) return false;
    const o = (Math.floor(i / n) * CELLS + HALF) * m + (i % n) * CELLS + HALF, by = (dz * m + dx) * HALF, a = corners[o]!, b = corners[o + by]!, e = corners[o + 2 * by]!, half = HALF * run, l = dx && dz ? half * Math.SQRT2 : half, most = Math.max(wall[i]!, wall[k]!), q = o + by;
    if (lip(i, dx, dz, most)) return false;
    return Math.abs(b - a) <= most * l && Math.abs(e - b) <= most * l && (Math.abs(e - a) <= 0.24 * l || Math.hypot(corners[q + HALF]! - corners[q - HALF]!, corners[q + HALF * m]! - corners[q - HALF * m]!) <= most * 2 * half);
  };
  return {
    corners, wet, wall, track, mask, high, steep,
    look(size) {
      run = size;
      for (let r = 0; r < w; r++) for (let c = 0; c < w; c++) { const o = r * m + c, a = corners[o]!, b = corners[o + 1]!, d = corners[o + m]!, e = corners[o + m + 1]!; H[r * w + c] = (a + b + d + e) / 4; S[r * w + c] = wet[o]! & wet[o + 1]! & wet[o + m]! & wet[o + m + 1]! ? 0 : Math.hypot(b + e - a - d, d + e - a - b) / (2 * size); }
      for (let i = 0; i < n * n; i++) {
        const l = wall[i]!, on = track[i]!; let free = 0, best = 0, most = 0;
        for (let q = 0; q < CELLS * CELLS; q++) if (S[cell(i, q)]! <= l || q === on) free |= 1 << q; // NaN is no less than anything
        for (let q = 0; q < CELLS * CELLS; q++) {
          if (!((free >> q) & 1)) continue; let part = 1 << q, a = 0, b = 1; queue[0] = q; free &= ~part;
          while (a < b) { const p = queue[a++]!; for (const k of [p & 3 ? p - 1 : -1, (p & 3) < 3 ? p + 1 : -1, p - 4, p + 4]) if (k >= 0 && k < 16 && (free >> k) & 1 && joined(cell(i, p), cell(i, k), l)) { free &= ~(1 << k); part |= 1 << k; queue[b++] = k; } }
          // Where a track runs one stands on it; elsewhere where there is most room.
          if (on >= 0 && (part >> on) & 1) { best = part; most = b; break; } if (b > most) { best = part; most = b; }
        }
        mask[i] = on >= 0 || most >= LEAST ? best : 0; let h = 0, s = 0; for (let q = 0; q < CELLS * CELLS; q++) if ((best >> q) & 1) { h += H[cell(i, q)]!; s += S[cell(i, q)]!; } high[i] = most ? h / most : H[cell(i, 5)]!; steep[i] = most ? s / most : 0;
      }
    },
    shut(i) {
      const x = right(i), z = down(i), left = right(i - 1);
      return (x || gentle(i, 1, 0) ? 0 : 1) | ((x && down(i + 1)) || (z && right(i + n)) || gentle(i, 1, 1) ? 0 : 2) | (z || gentle(i, 0, 1) ? 0 : 4) | ((left && down(i - 1)) || (z && right(i + n - 1)) || gentle(i, -1, 1) ? 0 : 8);
    },
    stand(i) {
      const all = mask[i]!; let x = 0, z = 0, k = 0; for (let q = 0; q < CELLS * CELLS; q++) if ((all >> q) & 1) { x += q & 3; z += q >> 2; k++; } if (!k || k >= FULL) return -1;
      let to = -1, near = Infinity; for (let q = 0; q < CELLS * CELLS; q++) if ((all >> q) & 1) { const d = ((q & 3) - x / k) ** 2 + ((q >> 2) - z / k) ** 2; if (d < near) { near = d; to = q; } } return to;
    },
  };
}
