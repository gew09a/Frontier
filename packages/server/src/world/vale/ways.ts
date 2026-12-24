import { TOWN, collisionOf } from '@frontier/shared';

/**
 * How one gets from anywhere in Larkwell to a door: for every place somebody wants to go to, how far it is from each square
 * metre of the town, worked out once and kept for good, because houses do not move. Whoever walks only looks which of the
 * squares around him is nearer. So everybody takes the street everybody takes, and that is where they meet.
 */
const HALF = 60, W = HALF * 2 + 1, NONE = 0xffff, BODY = 0.44;
const DX = [1, -1, 0, 0, 1, 1, -1, -1] as const, DZ = [0, 0, 1, -1, 1, -1, 1, -1] as const;
let open: Uint8Array | null = null;
const fields = new Map<number, Uint16Array>();
const cell = (x: number, z: number): number => { const u = Math.round(x - TOWN.x) + HALF, v = Math.round(z - TOWN.z) + HALF; return u < 0 || v < 0 || u >= W || v >= W ? -1 : v * W + u; };

function ground(): Uint8Array {
  if (open) return open;
  open = new Uint8Array(W * W);
  const c = collisionOf();
  for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) open[v * W + u] = c.free(TOWN.x + u - HALF, TOWN.z + v - HALF, BODY) ? 1 : 0;
  return open;
}
/** The square one can stand on nearest to this point. */
function stand(x: number, z: number): number {
  const g = ground(), k = cell(x, z);
  if (k < 0 || g[k]) return k;
  let best = -1, near = Infinity;
  for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const q = cell(x + du, z + dv), d = du * du + dv * dv; if (q >= 0 && g[q] && d < near) { near = d; best = q; } }
  return best;
}
/** Round a corner only where both sides of it are open. */
const steps = (g: Uint8Array, k: number, i: number): number => { const u = (k % W) + DX[i]!, v = Math.floor(k / W) + DZ[i]!; if (u < 0 || v < 0 || u >= W || v >= W) return -1; const q = v * W + u; return g[q] && (i < 4 || (g[k + DX[i]!] && g[k + DZ[i]! * W])) ? q : -1; };

function fieldTo(goal: number): Uint16Array {
  const had = fields.get(goal);
  if (had) return had;
  const g = ground(), far = new Uint16Array(W * W).fill(NONE), rows: number[][] = [[goal]];
  far[goal] = 0;
  for (let d = 0; d < rows.length; d++) for (const k of rows[d] ?? []) {
    if (far[k] !== d) continue;
    for (let i = 0; i < 8; i++) { const q = steps(g, k, i), to = d + (i < 4 ? 5 : 7); if (q >= 0 && to < far[q]!) { far[q] = to; (rows[to] ??= []).push(q); } }
  }
  fields.set(goal, far);
  return far;
}
/** Get to know the way there before anybody needs it. True if that was work. */
export function learnWay(x: number, z: number): boolean { const k = stand(x, z); if (k < 0 || fields.has(k)) return false; fieldTo(k); return true; }

const aim = { x: 0, z: 0 };
/** Where to put one's feet next on the way from here to there; null: there is no way. The same object every time. */
export function nextStep(x: number, z: number, toX: number, toZ: number): { x: number; z: number } | null {
  const goal = stand(toX, toZ), here = stand(x, z);
  if (goal < 0 || here < 0) return null;
  const g = ground(), far = fieldTo(goal);
  if (far[here] === NONE) return null;
  let k = here;
  // Two squares ahead, so that nobody walks like a chess piece.
  for (let n = 0; n < 2 && k !== goal; n++) { let best = k; for (let i = 0; i < 8; i++) { const q = steps(g, k, i); if (q >= 0 && far[q]! < far[best]!) best = q; } k = best; }
  if (k === goal) { aim.x = toX; aim.z = toZ; } else { aim.x = TOWN.x + (k % W) - HALF; aim.z = TOWN.z + Math.floor(k / W) - HALF; }
  return aim;
}
