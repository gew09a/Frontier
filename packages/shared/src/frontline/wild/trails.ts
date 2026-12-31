import { hypot } from '../../exact.ts';
import { biomeAt, contSlope, regionAt, waterAt } from '../../continent/index.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { FRONT_PLAN } from '../plan.ts';
import type { GreatOne } from './great.ts';
import { natureOf } from './natures.ts';

/**
 * The way a great one walks: a round through its countries over ground its feet can take, past nobody's door. Worked out of the land, so that a land
 * drawn anew has them too: some seconds of work in all, done a bite of a millisecond or so at a time while the game goes on.
 */
const STEP = 14, STEEP = 0.62, PLACE_M = 45, PORTAL_M = 260, ANCHORS = 7, APART = [190, 620] as const, MOST_STEPS = 9000, STARTS = 6, ENOUGH = 4, ASKED = 14;
type P = { readonly x: number; readonly z: number };
function walks(x: number, z: number): boolean {
  if (regionAt(x, z) === null || contSlope(x, z, 3) > STEEP || (waterAt(x, z)?.depth ?? 0) > 0.7 || hypot(x - FRONT_PLAN.portal.x, z - FRONT_PLAN.portal.z) < PORTAL_M) return false;
  return FRONT_PLAN.nodes.every((n) => hypot(n.x - x, n.z - z) > n.r + PLACE_M);
}
/** Something of that size goes round a wood where it can: between the trunks it gets stuck. 0: no way at all. */
const WOOD = 5, isWood = /conifer|broadleaf|oldgrowth/;
const dear = (x: number, z: number): number => (!walks(x, z) ? 0 : isWood.test(biomeAt(x, z)) ? WOOD : 1);
const WAYS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]] as const;
/** From here to there on a net of steps; null: there is no way, or a very long one. */
function* leg(a: P, b: P, known: Map<string, number>): Generator<void, P[] | null> {
  const ok = (i: number, j: number): number => { const k = `${i},${j}`; let v = known.get(k); if (v === undefined) known.set(k, v = dear(i * STEP, j * STEP)); return v; };
  const at = (p: P): [number, number] => [Math.round(p.x / STEP), Math.round(p.z / STEP)], [si, sj] = at(a), [ti, tj] = at(b), from = new Map<string, { i: number; j: number; g: number; by: string | null }>([[`${si},${sj}`, { i: si, j: sj, g: 0, by: null }]]);
  const heap: { f: number; k: string }[] = [{ f: 0, k: `${si},${sj}` }], done = new Set<string>(); let seen = known.size;
  const push = (e: { f: number; k: string }): void => { heap.push(e); let c = heap.length - 1; while (c > 0) { const q = (c - 1) >> 1; if (heap[q]!.f <= heap[c]!.f) break; [heap[q], heap[c]] = [heap[c]!, heap[q]!]; c = q; } };
  const pop = (): { f: number; k: string } => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && heap[l]!.f < heap[m]!.f) m = l; if (r < heap.length && heap[r]!.f < heap[m]!.f) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c]!, heap[m]!]; c = m; } } return top; };
  for (let n = 0; heap.length > 0 && n < MOST_STEPS; n++) {
    if (known.size - seen > ASKED || n % 60 === 59) { seen = known.size; yield; }
    const { k } = pop(); if (done.has(k)) continue; done.add(k);
    const o = from.get(k)!;
    if (Math.abs(o.i - ti) <= 1 && Math.abs(o.j - tj) <= 1) { const out: P[] = []; for (let q: typeof o | undefined = o; q; q = q.by === null ? undefined : from.get(q.by)) out.push({ x: q.i * STEP, z: q.j * STEP }); return out.reverse(); }
    for (const [dx, dz, c] of WAYS) {
      const i = o.i + dx, j = o.j + dz, kk = `${i},${j}`; if (done.has(kk)) continue; const by = ok(i, j); if (!by) continue;
      const g = o.g + c * by, had = from.get(kk); if (had && had.g <= g) continue;
      from.set(kk, { i, j, g, by: k }); push({ f: g + hypot(ti - i, tj - j), k: kk });
    }
  }
  return null;
}
/** No further from every place than this: nobody looks for one of them behind the last hill. */
const FAR_M = 1250;
/** Bite by bite: call it until it says it is done. Closed: the last point leads back to the first. Null when its countries have no room for one. */
export function* layTrail(g: GreatOne): Generator<void, readonly P[] | null> {
  const rng = mulberry32(hashString(`trail ${g.id}`)), known = new Map<string, number>(), spots: P[] = [];
  let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (const n of FRONT_PLAN.nodes) { lo = [Math.min(lo[0]!, n.x - 700), Math.min(lo[1]!, n.z - 700)]; hi = [Math.max(hi[0]!, n.x + 700), Math.max(hi[1]!, n.z + 700)]; }
  for (let k = 0; k < 9000 && spots.length < 260; k++) {
    const x = lo[0]! + rng() * (hi[0]! - lo[0]!), z = lo[1]! + rng() * (hi[1]! - lo[1]!), c = regionAt(x, z);
    if (c !== null && g.in.includes(natureOf(c, biomeAt(x, z))) && walks(x, z) && FRONT_PLAN.nodes.some((n) => hypot(n.x - x, n.z - z) < FAR_M)) spots.push({ x, z });
    if (k % 12 === 11) yield;
  }
  if (spots.length < 4) return null;
  // From one to the next, each time a good way off; whatever cannot be reached is left out. Rock and water cut a land into rooms: where the
  // first one leads nowhere, or only round a yard, it is tried from another.
  let round: P[] = [], out: P[] = [];
  for (let start = 0; start < STARTS && round.length < ENOUGH; start++) {
    const r: P[] = [spots[Math.floor((start * spots.length) / STARTS)]!], o: P[] = [];
    for (let n = 1; n < ANCHORS; n++) {
      const last = r.at(-1)!, far = spots.filter((s) => { const d = hypot(s.x - last.x, s.z - last.z); return d > APART[0] && d < APART[1] && r.every((q) => hypot(q.x - s.x, q.z - s.z) > APART[0] * 0.7); });
      for (let t = 0; t < 4 && far.length > 0; t++) { const s = far[Math.floor(rng() * far.length)]!, way = yield* leg(last, s, known); if (way) { r.push(s); o.push(...way); break; } }
    }
    if (r.length > round.length) { round = r; out = o; }
  }
  if (round.length < 2) return null;
  const home = yield* leg(round.at(-1)!, round[0]!, known);
  // No way home but the one it came by.
  if (home) out.push(...home); else out.push(...[...out].reverse());
  // The net's corners off: every other point is enough for something of that size.
  return out.filter((_, i) => i % 2 === 0 || i === out.length - 1);
}
