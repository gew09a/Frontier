import { cos, hypot, sin, sq } from '../exact.ts';
import { FOOTPRINTS, type Structure } from '../frontier/layout.ts';
import { belongTogether, isSoft } from './clips.ts';
import { COVER } from './cover.ts';
import { HOUSE_M, PART_OF, THROUGH, VERGE, isHouse } from './roads.ts';

/**
 * The common sense of whoever lays out land by rule: when everything has found its place, nothing stands in a road and no
 * two things stand in each other. What is in the way steps aside, the smaller one for the larger one, as far as it has
 * to and no farther; what finds no room is left out. The check (inRoads, clips) looks at the pictures afterwards.
 */
export interface Tidying {
  /** Metres to the edge of the nearest road, track or path; negative on it. */
  road(x: number, z: number): number;
  /** Stands where it stands, whatever else: the houses of a town, a stone one wakes up at. */
  stays(s: Structure): boolean;
  /** What belongs to somebody else and is there already. */
  others: readonly Structure[];
  /** Whether something that has to move may stand here: on dry ground, on nobody's feet. */
  room(s: Structure): boolean;
  /** Too steep for it: then it looks for a better spot round about, and stays if there is none. */
  bears?(s: Structure): boolean;
}
/** What is drawn reaches a hand farther than the table of sizes says, and the check looks at what is drawn (inRoads). */
const SPARE = 0.15;
/** And what has boughs over a rider's head reaches farther still. */
const BOUGHS: Readonly<Record<string, number>> = { fallen_oak: 0.6 };
/** What comes in pieces: a piece that crosses a road is left out, because that is where one goes through. */
const ROWS = /wall|fence|hedge$|_rail|barricade|stakes|red_thread|web_veil|hurdle/;
/** Metres anything steps aside at the most, and how deep two outlines may run into each other: they are drawn round, and seldom full to their corners. */
const FAR_M = 3.2, HOUSE_FAR_M = 6, DEEP_M = 0.16, CELL = 12, NONE = [-0.5, 0.5, -0.5, 0.5] as const;

interface Plate { s: Structure; cx: number; cz: number; hx: number; hz: number; c: number; n: number; r: number }
/** What it covers between ankle and rider's head, as it is drawn, as a turned box round its own middle. */
export function plateOf(s: Structure): Plate {
  const b = COVER[s.kind] ?? NONE, f = FOOTPRINTS[s.kind].k, kx = f === 'gate' ? 1 : s.s, kz = f === 'gate' || f === 'box' ? 1 : s.s, x0 = b[0] * kx, x1 = b[1] * kx, z0 = b[2] * kz, z1 = b[3] * kz, c = cos(s.yaw), n = sin(s.yaw), u = (x0 + x1) / 2, v = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  return { s, cx: s.x + u * c + v * n, cz: s.z - u * n + v * c, hx, hz, c, n, r: hypot(hx, hz) };
}
/** By how much one has to push `a` out of `b`, and which way; null when they do not touch. */
function push(a: Plate, b: Plate): { deep: number; x: number; z: number } | null {
  const dx = a.cx - b.cx, dz = a.cz - b.cz; if (dx * dx + dz * dz > sq(a.r + b.r)) return null;
  let deep = Infinity, x = 0, z = 0;
  for (const p of [a, b]) for (const [ax, az] of [[p.c, -p.n], [p.n, p.c]] as const) {
    const ra = Math.abs(a.c * ax - a.n * az) * a.hx + Math.abs(a.n * ax + a.c * az) * a.hz, rb = Math.abs(b.c * ax - b.n * az) * b.hx + Math.abs(b.n * ax + b.c * az) * b.hz, d = dx * ax + dz * az, over = ra + rb - Math.abs(d);
    if (over <= 0) return null; if (over < deep) { deep = over; x = d < 0 ? -ax : ax; z = d < 0 ? -az : az; }
  }
  return { deep, x, z };
}
/** Who makes way for whom: the larger stays. */
const rank = (s: Structure): number => { const p = plateOf(s); return (isHouse(s.kind) ? 1000 : ROWS.test(s.kind) || THROUGH.test(s.kind) ? 90 : 0) + Math.min(400, p.hx * p.hz * 4); };

export function tidy(list: readonly Structure[], o: Tidying): Structure[] {
  const grid = new Map<number, Plate[]>(), key = (i: number, k: number): number => (i + 4096) * 8192 + k + 4096;
  const add = (p: Plate): void => { for (let i = Math.floor((p.cx - p.r) / CELL); i <= Math.floor((p.cx + p.r) / CELL); i++) for (let k = Math.floor((p.cz - p.r) / CELL); k <= Math.floor((p.cz + p.r) / CELL); k++) { const q = key(i, k), l = grid.get(q); if (l) l.push(p); else grid.set(q, [p]); } };
  /** The worst it stands in here, if anything. */
  const inside = (p: Plate): { deep: number; x: number; z: number } | null => {
    if (isSoft(p.s.kind)) return null; let worst: ReturnType<typeof push> = null;
    for (let i = Math.floor((p.cx - p.r) / CELL); i <= Math.floor((p.cx + p.r) / CELL); i++) for (let k = Math.floor((p.cz - p.r) / CELL); k <= Math.floor((p.cz + p.r) / CELL); k++) for (const q of grid.get(key(i, k)) ?? []) {
      if (isSoft(q.s.kind) || belongTogether(p.s.kind, q.s.kind)) continue; const d = push(p, q); if (d && d.deep > DEEP_M && d.deep > (worst?.deep ?? 0)) worst = d;
    }
    return worst;
  };
  /** How far it reaches into the room of a road, and which way out. */
  const inWay = (p: Plate): { deep: number; x: number; z: number } | null => {
    const { s } = p; if (THROUGH.test(s.kind) || PART_OF.test(s.kind)) return null;
    const need = (isHouse(s.kind) ? HOUSE_M : VERGE) + SPARE + (BOUGHS[s.kind] ?? 0) * s.s; if (o.road(p.cx, p.cz) > p.r + need) return null;
    let least = Infinity, px = p.cx, pz = p.cz; const nx = Math.max(2, Math.ceil(p.hx * 3)), nz = Math.max(2, Math.ceil(p.hz * 3)), at = (u: number, v: number): void => { const x = p.cx + u * p.c + v * p.n, z = p.cz - u * p.n + v * p.c, d = o.road(x, z); if (d < least) { least = d; px = x; pz = z; } };
    for (let i = 0; i <= nx; i++) { const u = (i / nx) * 2 - 1; at(u * p.hx, -p.hz); at(u * p.hx, p.hz); } for (let i = 1; i < nz; i++) { const v = (i / nz) * 2 - 1; at(-p.hx, v * p.hz); at(p.hx, v * p.hz); } at(0, 0);
    if (least >= need) return null;
    const e = 0.25; let x = o.road(p.cx + e, p.cz) - o.road(p.cx - e, p.cz), z = o.road(p.cx, p.cz + e) - o.road(p.cx, p.cz - e); if (hypot(x, z) < 0.05) { x = o.road(px + e, pz) - o.road(px - e, pz); z = o.road(px, pz + e) - o.road(px, pz - e); }
    const l = hypot(x, z) || 1; return { deep: need + 0.05 - least, x: x / l, z: z / l };
  };
  for (const s of o.others) add(plateOf(s));
  const out: (Structure | null)[] = list.map((s) => s), order: number[] = [];
  list.forEach((s, i) => { if (o.stays(s)) add(plateOf(s)); else order.push(i); });
  const ranks = new Map(order.map((i) => [i, rank(list[i]!)])); order.sort((a, b) => ranks.get(b)! - ranks.get(a)! || a - b);
  for (const i of order) {
    let s = list[i]!, p = plateOf(s), ok = false; const from = s, row = ROWS.test(s.kind), most = isHouse(s.kind) ? HOUSE_FAR_M : row ? 1.2 : s.kind === 'field' ? 9 : FAR_M;
    for (let t = 0; t < 12; t++) {
      const w = inWay(p) ?? inside(p); if (!w) { ok = true; break; }
      const by = Math.min(w.deep + 0.04, 1.6); s = { ...s, x: s.x + w.x * by, z: s.z + w.z * by }; p = plateOf(s);
      if (hypot(s.x - from.x, s.z - from.z) > most) break;
    }
    const steep = ok && !row && o.bears !== undefined && !o.bears(s) ? s : null; if (steep) ok = false;
    // Between a rock and a hard place: anywhere round about where there is room.
    if (!ok && !row) for (let r = 0.8; r <= most && !ok; r += 0.8) for (let k = 0; k < 10 && !ok; k++) { const a = (k / 10) * Math.PI * 2 + r; s = { ...from, x: from.x + sin(a) * r, z: from.z + cos(a) * r }; p = plateOf(s); ok = !inWay(p) && !inside(p) && o.room(s) && (!o.bears || o.bears(s)); }
    if (!ok && steep) { s = steep; p = plateOf(s); ok = true; }
    if (ok && s !== from && !o.room(s)) ok = false;
    out[i] = ok ? s : null; if (ok) add(p);
  }
  return out.filter((s): s is Structure => s !== null);
}
/** Whether it covers this spot, or comes nearer to it than `spare`. */
export function covers(s: Structure, x: number, z: number, spare: number): boolean { const p = plateOf(s), dx = x - p.cx, dz = z - p.cz; return Math.abs(dx * p.c - dz * p.n) < p.hx + spare && Math.abs(dx * p.n + dz * p.c) < p.hz + spare; }

