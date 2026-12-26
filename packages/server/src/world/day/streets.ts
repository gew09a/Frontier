/**
 * How one gets from anywhere in a town to a door: for every place somebody wants to go to, how far it is from each square
 * metre of the town, worked out once. What is kept of it is which way one turns on each of them, half a byte a square: a town has
 * a hundred doors, and houses do not move. So everybody takes the street everybody takes, and that is where they meet.
 *
 * `next` works a way out on the spot if it has to. Where that is too much for one tick (a city on the continent, where even
 * asking whether a square is free costs something), `study` does it a slice at a time, and `knows` says when it is done.
 */
export interface Streets {
  /** Where to put one's feet next on the way from here to there; null: there is no way. The same object every time. */
  next(x: number, z: number, toX: number, toZ: number): { x: number; z: number } | null;
  knows(x: number, z: number): boolean;
  /** Work on the way to this place for so many squares. True when nothing is left to do for it. */
  study(x: number, z: number, squares: number): boolean;
  /** For whoever stands in a pocket, behind a bench or in somebody's bed of beans: the nearest square from which there is a way to that place. Null: none so near, or he stands on one. */
  exit(x: number, z: number, toX: number, toZ: number, r: number): { x: number; z: number } | null;
  /** How many squares have a way to this place: the more, the more of the town it belongs to. */
  size(x: number, z: number): number;
}
const NONE = 0xffff;
const DX = [1, -1, 0, 0, 1, 1, -1, -1] as const, DZ = [0, 0, 1, -1, 1, -1, 1, -1] as const;

/** `far` only while it is being worked out. `turn`: for each square the eighth of the circle that leads nearer, HERE where one has arrived, NOWAY where one cannot come from. */
interface Field { far: Uint16Array | null; turn: Uint8Array | null; rows: number[][]; d: number; i: number; k: number; done: boolean; n: number }
const HERE = 8, NOWAY = 15;

export function createStreets(cx: number, cz: number, half: number, free: (x: number, z: number) => boolean): Streets {
  const W = half * 2 + 1, open = new Int8Array(W * W), fields = new Map<number, Field>(), aim = { x: 0, z: 0 };
  const cell = (x: number, z: number): number => { const u = Math.round(x - cx) + half, v = Math.round(z - cz) + half; return u < 0 || v < 0 || u >= W || v >= W ? -1 : v * W + u; };
  /** Asked once for each square, when somebody first wants to know. */
  const clear = (k: number): boolean => { if (open[k] === 0) open[k] = free(cx + (k % W) - half, cz + Math.floor(k / W) - half) ? 1 : 2; return open[k] === 1; };
  /** The square one can stand on nearest to this point. */
  const stand = (x: number, z: number): number => {
    const k = cell(x, z);
    if (k < 0 || clear(k)) return k;
    let best = -1, near = Infinity;
    for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const q = cell(x + du, z + dv), d = du * du + dv * dv; if (q >= 0 && d < near && clear(q)) { near = d; best = q; } }
    return best;
  };
  /** Round a corner only where both sides of it are open. */
  const step = (k: number, i: number): number => { const u = (k % W) + DX[i]!, v = Math.floor(k / W) + DZ[i]!; if (u < 0 || v < 0 || u >= W || v >= W) return -1; const q = v * W + u; return clear(q) && (i < 4 || (clear(k + DX[i]!) && clear(k + DZ[i]! * W))) ? q : -1; };
  /** To which of its eight neighbours one gets from a square, a bit each: the same for every way that comes past it, so it is worked out once. -1: not yet. */
  const ways = new Int16Array(W * W).fill(-1), JUMP = DX.map((dx, i) => dx + DZ[i]! * W);
  const waysFrom = (k: number): number => { let m = ways[k]!; if (m < 0) { m = 0; for (let i = 0; i < 8; i++) if (step(k, i) >= 0) m |= 1 << i; ways[k] = m; } return m; };
  /** One sheet for reckoning is used again and again: at most two or three places are being worked out at a time. */
  let spare: Uint16Array | null = null;
  const begin = (goal: number): Field => {
    let f = fields.get(goal);
    if (!f) { const far = spare ?? new Uint16Array(W * W); spare = null; far.fill(NONE); far[goal] = 0; fields.set(goal, f = { far, turn: null, rows: [[goal]], d: 0, i: 0, k: 0, done: false, n: 0 }); }
    return f;
  };
  const turnAt = (f: Field, k: number): number => { const b = f.turn![k >> 1]!; return k & 1 ? b >> 4 : b & 15; };
  const reaches = (f: Field, k: number): boolean => (f.far ? f.far[k] !== NONE : turnAt(f, k) !== NOWAY);
  const work = (f: Field, squares: number): boolean => {
    const { far, rows } = f;
    if (!far) return true;
    for (; f.d < rows.length; f.d++, f.i = 0) {
      const row = rows[f.d], straight = f.d + 5, across = f.d + 7;
      if (!row) continue;
      for (; f.i < row.length; f.i++) {
        const k = row[f.i]!;
        if (far[k] !== f.d) continue;
        if (squares-- <= 0) return false;
        f.n++;
        const m = waysFrom(k);
        for (let i = 0; i < 8; i++) if (m & (1 << i)) { const q = k + JUMP[i]!, to = i < 4 ? straight : across; if (to < far[q]!) { far[q] = to; (rows[to] ??= []).push(q); } }
      }
      // Never looked at again.
      rows[f.d] = [];
    }
    // Which way from each: of the squares one gets to, the one that is nearest to the goal.
    const turn = f.turn ??= new Uint8Array((W * W + 1) >> 1).fill(NOWAY * 17);
    for (; f.k < far.length; f.k++) {
      const k = f.k; if (far[k] === NONE) continue;
      if (squares-- <= 0) return false;
      let best = far[k]!, to = HERE; const m = waysFrom(k);
      for (let i = 0; i < 8; i++) if (m & (1 << i) && far[k + JUMP[i]!]! < best) { best = far[k + JUMP[i]!]!; to = i; }
      turn[k >> 1] = k & 1 ? (turn[k >> 1]! & 15) | (to << 4) : (turn[k >> 1]! & 0xf0) | to;
    }
    f.done = true; f.rows = []; f.far = null; spare = far;
    return true;
  };
  return {
    knows(x, z) { const k = stand(x, z); return k < 0 || fields.get(k)?.done === true; },
    study(x, z, squares) { const k = stand(x, z); if (k < 0) return true; const f = begin(k); return f.done || work(f, squares); },
    size(x, z) { const k = stand(x, z); return k < 0 ? 0 : fields.get(k)?.n ?? 0; },
    exit(x, z, toX, toZ, r) {
      const goal = stand(toX, toZ), here = stand(x, z), f = goal < 0 ? undefined : fields.get(goal);
      if (!f?.done || (here >= 0 && reaches(f, here))) return null;
      let best = -1, near = Infinity; const n = Math.ceil(r);
      for (let dv = -n; dv <= n; dv++) for (let du = -n; du <= n; du++) { const d = du * du + dv * dv, q = d < near && d <= r * r ? cell(x + du, z + dv) : -1; if (q >= 0 && reaches(f, q)) { near = d; best = q; } }
      return best < 0 ? null : { x: cx + (best % W) - half, z: cz + Math.floor(best / W) - half };
    },
    next(x, z, toX, toZ) {
      const goal = stand(toX, toZ), here = stand(x, z);
      if (goal < 0 || here < 0) return null;
      const f = begin(goal); if (!f.done) work(f, Infinity);
      if (!reaches(f, here)) return null;
      let k = here;
      // Two squares ahead, so that nobody walks like a chess piece.
      for (let n = 0; n < 2 && k !== goal; n++) { const to = turnAt(f, k); if (to === HERE) break; k += JUMP[to]!; }
      if (k === goal) { aim.x = toX; aim.z = toZ; } else { aim.x = cx + (k % W) - half; aim.z = cz + Math.floor(k / W) - half; }
      return aim;
    },
  };
}
