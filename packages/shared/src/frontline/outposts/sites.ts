import { cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import { hashString } from '../../rng.ts';
import { CELL_M } from '../../continent/api.ts';
import { frontCell } from '../install.ts';
import { LAID_DOORS } from '../laid.ts';
import { groundOf } from '../line/whose.ts';
import { roomOf } from '../theatre.ts';
import { isTaken, KEPT_FREE, wasTaken } from '../taken.ts';
import type { FrontPlan } from '../types.ts';
import { cellOf, FIELD_M, lieAt, steepAt, xOf, zOf, type Field } from './field.ts';
import { NET } from './tuning.ts';
import type { OutpostDef, OutpostId } from './types.ts';
import { LIES, worthOf } from './worth.ts';

const DOORS = Object.values(LAID_DOORS);
/** Something stands there for good: a ruin, a farm, a landmark by the road. */
function built(x: number, z: number): boolean { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of frontCell(Math.floor(x / CELL_M) + a, Math.floor(z / CELL_M) + b).structures) if (hypot(q.x - x, q.z - z) < NET.room) return true; return false; }
/**
 * Where the outposts lie: the best spots first, and none nearer to another than one can shout; then whatever ground is still too far from all of them gets the best it
 * has. So they follow the roads and the shape of the hills, and nobody could lay a ruler along them.
 */
export function outpostsOf(plan: FrontPlan, f: Field): OutpostDef[] {
  const { worth, lie } = worthOf(f), { n } = f, N = n * n, key = new Float32Array(N), order: number[] = [];
  // Two spots as good as each other: chance decides, the same for everybody.
  for (let i = 0; i < N; i++) if (worth[i]! > 0) { key[i] = worth[i]! + ((Math.imul(i, 2654435761) >>> 0) % 1000) / 900; order.push(i); }
  order.sort((a, b) => key[b]! - key[a]! || a - b);
  const out: { i: number; x: number; z: number; apart: number }[] = [], grid = new Map<number, number[]>(), box = (x: number, z: number): number => (Math.floor(x / 400) + 64) * 256 + Math.floor(z / 400) + 64;
  const nearest = (x: number, z: number): number => { let d = Infinity; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of grid.get(box(x + a * 400, z + b * 400)) ?? []) d = Math.min(d, hypot(out[k]!.x - x, out[k]!.z - z)); return d; };
  const places = plan.nodes.map((d) => ({ x: d.x, z: d.z, r: roomOf(d) + (d.ring === 0 ? NET.offHome : NET.offPlace), camps: d.camps }));
  const kept = KEPT_FREE.flatMap((q) => q(plan));
  const free = (x: number, z: number): boolean => groundOf(plan, x, z) !== null && !kept.some((q) => hypot(q.x - x, q.z - z) < q.r) && !places.some((p) => hypot(p.x - x, p.z - z) < p.r || p.camps.some((c) => hypot(c.x - x, c.z - z) < c.r + 45)) && !DOORS.some((d) => hypot(d.x - x, d.z - z) < 50) && !isTaken(plan, x, z, NET.room) && !wasTaken(x, z, NET.room) && !built(x, z);
  const put = (i: number, apart: number): boolean => { const x = xOf(f, i), z = zOf(f, i); if (nearest(x, z) < apart || !free(x, z)) return false; const k = out.push({ i, x, z, apart }) - 1, b = box(x, z), l = grid.get(b); if (l) l.push(k); else grid.set(b, [k]); return true; };
  // What is worth something by itself, then whatever closes a gap.
  for (const i of order) { const l = LIES[lie[i]!]!; if (worth[i]! < 2.4) break; put(i, l === 'rise' || l === 'rim' || l === 'wood' ? NET.wide : NET.near); }
  for (const i of order) if (nearest(xOf(f, i), zOf(f, i)) > NET.wide) put(i, NET.wide);
  return out.map((o, k): OutpostDef => { const at = settle(f, o.x, o.z), c = cellOf(f, o.x, o.z); return { id: `o${k}` as OutpostId, ...at, lie: LIES[lie[c]!]!, worth: Math.round(worth[c]! * 10) / 10, road: f.road[c]! < 22, of: groundOf(plan, at.x, at.z) }; });
}
/** From the middle of its square to the most level spot a few steps round it: beside the road, never in it, and dry with room for a fire. */
function settle(f: Field, x: number, z: number): { x: number; z: number } {
  let best = Infinity, at = { x, z }; const turn = (hashString(`${x} ${z}`) % 628) / 100;
  for (let i = 0; i < 40; i++) {
    const a = turn + i * 2.399963, d = 22 * Math.sqrt(i / 40), px = x + cos(a) * d, pz = z + sin(a) * d, off = contRoadDistance(px, pz), s = steepAt(px, pz, 5) + d * 0.004 + (off < 9 ? (9 - off) * 0.2 : 0) + ([[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]] as const).reduce((m, [p, q]) => m + Math.min(1, lieAt(px + p, pz + q).deep) * 3, 0);
    if (s < best && (f.cost[cellOf(f, px, pz)] ?? 0) > 0) { best = s; at = { x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10 }; }
  }
  return at;
}
