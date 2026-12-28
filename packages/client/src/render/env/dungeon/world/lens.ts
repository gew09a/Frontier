import { onSheet, type DungeonGround, type RoomDef } from '@frontier/shared';
import type { Closed } from '../../../../contracts.ts';
import { SOLID_INSIDE, touches } from '../../../closed.ts';
import type { Field } from './field.ts';
import { footed, lintelTop, vaultOver, wallDeep, wallTop, type Vault } from './rooms.ts';

/** So thick is a wall behind its face, and so far from it a grid of them is asked. */
const WALL = 1, CELL = 4, HEAD = 2.5, BESIDE = [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const, MASONRY: ReadonlySet<string> = new Set(['vault', 'barrel', 'timber']);
interface Side { ax: number; az: number; ux: number; uz: number; nx: number; nz: number; long: number; /** How thick. */ deep: number; /** What it covers, from below to above. */ lo: number; hi: number }

/**
 * Where the lens may hang in a place made of rock: wherever there is air. Under a bridge as well as over it, before a cliff, off the edge of a ledge:
 * the same numbers that made the rock say how far it is. They are too coarse for a wall, though: over a floor the plan has the word (where somebody
 * can stand there is room for his head), and walls and arches are asked for themselves. Always from the height of whoever is looked at.
 */
export function closedIn(f: Field, g: DungeonGround, roomOf: (id: string) => RoomDef, seed: number, at: { y: number; /** He stands in a room of masonry or timber: which one, and on which storey. */ housed?: boolean; room?: string; sheet?: number }, water: (x: number, z: number) => number, bare: ReadonlySet<string> = new Set()): Closed {
  const grid = new Map<number, Side[]>(), key = (x: number, z: number): number => Math.floor(x / CELL) * 8192 + Math.floor(z / CELL);
  const put = (w: { ax: number; az: number; bx: number; bz: number; nx: number; nz: number }, lo: number, hi: number, deep: number): void => {
    const long = Math.hypot(w.bx - w.ax, w.bz - w.az); if (long < 0.05 || hi - lo < 0.3) return;
    const s: Side = { ax: w.ax, az: w.az, ux: (w.bx - w.ax) / long, uz: (w.bz - w.az) / long, nx: w.nx, nz: w.nz, long, deep, lo, hi }, e = WALL + 0.6;
    for (let i = Math.floor((Math.min(w.ax, w.bx) - e) / CELL); i <= Math.floor((Math.max(w.ax, w.bx) + e) / CELL); i++) for (let j = Math.floor((Math.min(w.az, w.bz) - e) / CELL); j <= Math.floor((Math.max(w.az, w.bz) + e) / CELL); j++) { const k = i * 8192 + j, list = grid.get(k); if (list) list.push(s); else grid.set(k, [s]); }
  };
  for (const t of g.tiers) { for (const w of footed(t)) if (w.kind === 'wall') put(w, Math.min(w.ya, w.yb) - 0.5, wallTop(w, roomOf(w.room), seed), wallDeep(g.tiers, w)); for (const l of t.lintels) put(l, l.from, lintelTop(l, roomOf(l.room)), 0.9); }
  /** Ways that climb through several storeys have their vault over the steps, and not where the plan puts the top of the room. */
  const range = new Map<string, [number, number]>(); for (const t of g.tiers) for (const p of t.pieces) { const e = range.get(p.room) ?? [Infinity, -Infinity], ys = [p.y, p.rise ?? p.ramp?.y ?? p.y]; range.set(p.room, [Math.min(e[0], ...ys), Math.max(e[1], ...ys)]); }
  const climbs = new Set([...range].filter(([id, [a, b]]) => b - a > 3.5 && (roomOf(id).roof === 'barrel' || roomOf(id).roof === 'vault')).map(([id]) => id));
  const vaults = new Map<string, Vault>(); for (const t of g.tiers) for (const id of new Set(t.pieces.map((p) => p.room))) { const v = bare.has(id) ? null : vaultOver(t, roomOf(id)); if (v) vaults.set(`${t.sheet}/${id}`, v); }
  /** Is there a step in the ground right here, as high as a wall? */
  const steps = (x: number, z: number): boolean => { let lo = Infinity, hi = -Infinity; for (const [dx, dz] of BESIDE) { let y = g.tiers[0]!.at(x + dx, z + dz)?.y; if (y === undefined) continue; if (y > at.y + 1.2) for (const t of g.tiers) { const s = t.sheet > 0 ? t.at(x + dx, z + dz) : null; if (s && Math.abs(s.y - at.y) < 1.2) y = s.y; } lo = Math.min(lo, y); hi = Math.max(hi, y); } return hi - lo > 1.7 && hi > at.y + 1.5; };
  return { leans: 0.35, air(world, x, z, thick, out) {
    const eye = at.y + 1.7, keep = thick + 0.35; let floor = -999, over = Infinity, sheet = 0, room: RoomDef | null = null, earth = -999;
    for (const t of g.tiers) { const s = t.at(x, z); if (!s) continue; /* The stair he is climbing goes on being a floor. */ const mine = at.housed && t.sheet === at.sheet && s.room.id === at.room && s.y < at.y + 4; if (s.y > at.y + 1.2 && !mine) { if (t.sheet === 0) earth = s.y; else over = Math.min(over, s.y); } else if (s.y > floor) { floor = s.y; room = s.room; sheet = t.sheet; } }
    // A dry wall stands out from the bank it holds by as much as somebody's shoulders.
    if (sheet === 0 && (earth > -999 || (room && (room.roof === 'water' || room.roof === 'open'))) && steps(x, z)) { out.lo = 1; out.hi = 0; return; }
    // Higher ground with nothing below it is ground all the way down: over the edge of a bank the lens goes, into the terrace behind a wall it does not.
    // Where one floor ends and the next begins there may be a hand's breadth that is nobody's.
    if (!room && (earth > -999 || at.housed)) seam: for (const [dx, dz] of BESIDE) for (const t of g.tiers) { const s = t.at(x + dx, z + dz); if (s && MASONRY.has(s.room.roof) && s.y <= at.y + 1.2 && s.y > at.y - 4) { floor = s.y; room = s.room; sheet = t.sheet; break seam; } }
    if (earth > -999) { if (room) over = Math.min(over, earth); else if (earth > at.y + 3.2) { out.lo = 1; out.hi = 0; return; } else floor = earth; }
    let lo: number, hi: number, y = eye;
    if (room && eye - floor < 5) {
      lo = floor + thick; y = Math.max(eye, floor + HEAD);
      if (room.roof === 'open' || room.roof === 'water') hi = eye + 24; else { hi = Math.max((climbs.has(room.id) ? Math.min(room.top, floor + 5.9) : room.top) - thick, floor + HEAD); const v = vaults.get(`${sheet}/${room.id}`); if (v) hi = Math.max(floor + 2.1, Math.min(hi, v.y(x, z) - thick)); }
      // Rock may hang lower than the plan says, but never as low as somebody's head.
      let up = y; for (let n = 0; n < 14 && up < hi; n++) { const d = f.at(x, up, z); if (d < keep) break; up += Math.max(0.35, d - keep); } hi = Math.min(hi, Math.max(up, floor + HEAD));
    } else {
      // Whoever is in a house is not looked at from out of the rock beside it.
      if (at.housed && floor === -999) { out.lo = 1; out.hi = 0; return; }
      if (floor > -999 && y < floor + thick) y = floor + thick + 0.4;
      if (f.at(x, y, z) < keep) { for (const d of [1.4, 2.8, 4.5, -0.9]) if (f.at(x, eye + d, z) >= keep) { y = eye + d; break; } if (y === eye) { out.lo = 1; out.hi = 0; return; } }
      hi = y; for (let n = 0; n < 14 && hi < eye + 24; n++) { const d = f.at(x, hi, z); if (d < keep) break; hi += Math.max(0.35, d - keep); }
      lo = y; for (let n = 0; n < 14 && lo > eye - 24; n++) { const d = f.at(x, lo, z); if (d < keep) break; lo -= Math.max(0.35, d - keep); }
      if (floor < y) lo = Math.max(lo, floor + thick);
    }
    // Another floor over one's head, with what it is made of.
    if (over - 0.5 - thick > eye) hi = Math.min(hi, over - 0.5 - thick);
    const near = grid.get(key(x, z));
    if (near) for (const s of near) {
      const dx = x - s.ax, dz = z - s.az, off = dx * s.nx + dz * s.nz; if (off > thick || off < -s.deep) continue;
      const t = dx * s.ux + dz * s.uz; if (t < -0.05 || t > s.long + 0.05 || s.hi < lo || s.lo > hi) continue;
      // Over it or under it, on whichever side of it the eye is; before it there is nothing.
      if (eye > s.hi + thick) lo = Math.max(lo, s.hi + thick); else if (eye < s.lo - thick) hi = Math.min(hi, s.lo - thick); else { out.lo = 1; out.hi = 0; return; }
    }
    // Houses and whatever else is as broad as one: they stand on the ground as things, and only the ground of the game knows them. What is slender opens instead (stone.ts).
    const sx = onSheet(x, sheet);
    if (world.query) for (const c of world.query(sx, z, thick)) {
      const door = c.tag !== undefined && c.tag !== 'wall' && SOLID_INSIDE.test(c.tag);
      if (c.tag === 'wall' || c.h < 2.6 || (!door && (c.k === 'circle' ? c.r < 1.9 : Math.max(c.hx, c.hz) < 2)) || !touches(c, sx, z, thick)) continue;
      const foot = c.y ?? g.height(x, z), top = foot + c.h;
      if (eye > top + thick) lo = Math.max(lo, top + thick); else if (eye > foot - 0.5) { out.lo = 1; out.hi = 0; return; }
    }
    out.lo = Math.max(lo, water(x, z) + thick); out.hi = hi;
  } };
}
