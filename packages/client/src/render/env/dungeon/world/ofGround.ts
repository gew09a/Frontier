import type { DungeonDef, DungeonGround, RoomDef, PropDef } from '@frontier/shared';
import type * as THREE from 'three';
import { joiner } from '../../../materials/kitPage.ts';
import { surfaceId } from '../../../materials/surfaces.ts';
import type { Steps } from '../../../../steps.ts';
import type { Lamp, LightAt } from '../light.ts';
import type { DistrictLook, Look, Outline } from '../looks/types.ts';
import type { Lay } from '../mesh.ts';
import { hasCrag, type Loose } from './crag.ts';
import { clamp, dice, mix, step, swell, swells } from './dice.ts';
import type { Box3, Solid } from './field.ts';
import { STONES, trimmed } from './gothic.ts';
import type { Land } from './land.ts';
import { pack, skinOf, type Mason } from './mason.ts';
import { layFloors, layLedges, layWalls, pavingOf } from './masses.ts';
import { nichesOf } from './niches.ts';
import { linear, rockPaint, wetStone } from './paint.ts';
import type { Place, Shape3, Inside } from './place.ts';
import { PIECES } from '../pieces/index.ts';
import { dressedUp, forgetShapes, type Stand } from './settle.ts';
import { depthOf, flanks, nearest, on, sheet, type Sheet } from './sheet.ts';
import { footed, houseRoofs, houseVaults, houseWalls } from './rooms.ts';

/** From a dungeon's ground and its look to a place: what is air, what is rock, what is laid, what shines. */
const MARGIN = 18;
/** Metres from one point of the ground to the next that make a cliff of it. */
const SHEER = 6.5, /** So far its edge hangs down over the rock. */ BROW = 2.6;
export function inOutline(p: Outline, x: number, z: number): number {
  let d = Infinity, odd = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j]!, [bx, bz] = p[i]!, dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), e = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (e < d) d = e; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd; }
  return odd ? Math.sqrt(d) : -Math.sqrt(d);
}
const OPEN: ReadonlySet<string> = new Set(['water', 'open', 'broken']);

export interface Plan { readonly place: Place; /** Whoever is there has the valley round him and no roof over him. */ outdoors(x: number, y: number, z: number): boolean; /** So far one sees at the most from here, metres. */ sees(x: number, y: number, z: number): number; /** The rooms one could see something of. */ seenFrom(x: number, z: number): ReadonlySet<string>; /** Which district is at a place. */ districtAt(x: number, z: number, y?: number): DistrictLook; readonly lamps: readonly Lamp[]; /** How high there is air over a place of the ground, for the lens. */ ceiling(x: number, z: number): number }

export function planOf(def: DungeonDef, g: DungeonGround, look: Look, o: { cell: number; mirror: number; key: number }, /** Those of its furniture. */ more: readonly Lamp[] = []): Plan {
  const ground = g.tiers[0]!, { hollows } = look, xs = [ground.bounds.minX, ground.bounds.maxX, ...hollows.flatMap((h) => h.shape.map((p) => p[0]))], zs = [ground.bounds.minZ, ground.bounds.maxZ, ...hollows.flatMap((h) => h.shape.map((p) => p[1]))];
  const x0 = Math.floor(Math.min(...xs)) - MARGIN, x1 = Math.ceil(Math.max(...xs)) + MARGIN, z0 = Math.floor(Math.min(...zs)) - MARGIN, z1 = Math.ceil(Math.max(...zs)) + MARGIN;
  const rooms: readonly RoomDef[] = def.rooms, index = new Map(rooms.map((r, i) => [r.id, i])), base = sheet(x0, z0, x1, z1, 1), n = base.v.length, room = new Int16Array(n).fill(-1), mask = new Uint8Array(n), rock = new Uint8Array(n), stone = new Uint8Array(n), /** Land, and nothing laid on it. */ grown = new Uint8Array(n);
  for (let j = 0; j < base.rows; j++) for (let i = 0; i < base.cols; i++) { const k = j * base.cols + i, a = ground.at(x0 + i, z0 + j); if (!a) continue; mask[k] = 1; base.v[k] = a.y; room[k] = index.get(a.room.id) ?? 0; if (a.land) grown[k] = 1; if (a.room.roof === 'rock') rock[k] = 1; else if (!OPEN.has(a.room.roof)) stone[k] = 1; }
  // Rooms without a roof of masonry, but with walls of it: a pit, a yard, a stair in the rock. Behind their walls the rock has to stand back, or its skin comes through them. Land under an open sky is none of them: there the rock comes up to its edge.
  const share = new Map<string, [number, number]>(); for (const w of ground.walls) { const e = share.get(w.room) ?? share.set(w.room, [0, 0]).get(w.room)!, l = Math.hypot(w.bx - w.ax, w.bz - w.az); e[1] += l; if (w.kind === 'wall') e[0] += l; }
  const walled = new Uint8Array(n); for (let k = 0; k < n; k++) { const r = room[k]! >= 0 ? rooms[room[k]!]! : null, e = r && share.get(r.id); if (r && ((r.roof === 'open' && !grown[k]) || (r.roof === 'rock' && e && e[0] > e[1] * 0.55))) walled[k] = 1; }
  const inWalled = depthOf(base, walled), yard = nearest(base, walled, 5), /** Up to where such a room has air. */ yardTop = nearest({ ...base, v: Float32Array.from(base.v, (y, k) => { if (!walled[k]) return -99; const r = rooms[room[k]!]!; return r.roof === 'open' ? r.top + 3 : y + 7.6; }) }, walled, 5);
  // Where a room opens on to the sky one sees past the end of its wall, and what lies behind that has to be there.
  const inOpen = depthOf(base, Uint8Array.from(mask, (m, k) => (m && !stone[k] && !walled[k] ? 1 : 0)));
  const walk = depthOf(base, mask), inRock = depthOf(base, rock), inStone = depthOf(base, stone), steep = flanks(base, mask, look.stands.falls, look.stands.bed), level = flanks(base, mask, 0.12, look.stands.bed);
  // Where the land itself drops further than a dry wall does, it is a cliff: rock is drawn there, not the land.
  const cliff = new Uint8Array(n); for (let j = 1; j < base.rows - 1; j++) for (let i = 1; i < base.cols - 1; i++) { const k = j * base.cols + i; if (!mask[k]) continue; let lo = Infinity, hi = -Infinity; for (const e of [k, k - 1, k + 1, k - base.cols, k + base.cols]) if (mask[e]) { lo = Math.min(lo, base.v[e]!); hi = Math.max(hi, base.v[e]!); } if (hi - lo > SHEER) cliff[k] = 1; }
  // Where feet come to: up to the foot of a cliff, and right up to the edge everywhere else, at the height it has there. The rock keeps off that, however it bulges.
  const trod = new Uint8Array(n); for (let k = 0; k < n; k++) trod[k] = mask[k] && !(cliff[k] && [k - 1, k + 1, k - base.cols, k + base.cols].some((e) => mask[e] && base.v[k]! - base.v[e]! > SHEER)) ? 1 : 0;
  const inTrod = depthOf(base, trod), trodden = nearest(base, trod, 4);
  // Beside a cliff rock is never higher than what people stand on up there.
  const crest = sheet(x0, z0, x1, z1, 1), beside = new Uint8Array(n); for (let j = 2; j < base.rows - 2; j++) for (let i = 2; i < base.cols - 2; i++) { const k = j * base.cols + i; let hi = -Infinity, any = 0; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const e = k + q * base.cols + r; if (cliff[e]) any = 1; if (mask[e] && base.v[e]! > hi) hi = base.v[e]!; } crest.v[k] = Number.isFinite(hi) ? hi : 999; beside[k] = any; }
  const deep = hollows.map((h) => sheet(x0, z0, x1, z1, 2, (x, z) => inOutline(h.shape, x, z))), hollow = (x: number, z: number): number => { let d = -99; for (const s of deep) d = Math.max(d, on(s, x, z)); return d; };
  // In the open what one stands on falls away beside itself; towards the cliff it runs on into it.
  const floor: Sheet = { ...base, v: Float32Array.from(base.v, (y, k) => { if (mask[k]) return y; const x = x0 + (k % base.cols), z = z0 + Math.floor(k / base.cols), t = step(0.5, 4, hollow(x, z)), shore = look.stands.bed + Math.max(0, 6 - hollow(x, z)) * 0.8 + 2.4 * (swells(x / 11, 0.5, z / 11, 6) - 0.5); return mix(level.v[k]!, Math.max(steep.v[k]!, shore), t); }) };
  const tilt: Sheet = { ...floor, v: Float32Array.from(floor.v, (_, k) => { const i = k % base.cols, j = Math.floor(k / base.cols), a = floor.v[k - (i ? 1 : 0)]!, b = floor.v[k + (i < base.cols - 1 ? 1 : 0)]!, c = floor.v[k - (j ? base.cols : 0)]!, d = floor.v[k + (j < base.rows - 1 ? base.cols : 0)]!; return 1 / Math.sqrt(1 + Math.min(16, (a - b) ** 2 / 4 + (c - d) ** 2 / 4)); }) };
  // The nearest room, for what lies beside one: its height and its district.
  const near = new Int16Array(room); for (let turn = 0; turn < 2; turn++) { for (let k = 0; k < n; k++) if (near[k]! < 0) near[k] = Math.max(k > 0 ? near[k - 1]! : -1, k >= base.cols ? near[k - base.cols]! : -1); for (let k = n - 1; k >= 0; k--) if (near[k]! < 0) near[k] = Math.max(k + 1 < n ? near[k + 1]! : -1, k + base.cols < n ? near[k + base.cols]! : -1); }
  const nodeOf = (x: number, z: number): number => Math.max(0, Math.min(base.rows - 1, Math.round(z - z0))) * base.cols + Math.max(0, Math.min(base.cols - 1, Math.round(x - x0))), roomNear = (x: number, z: number): RoomDef => rooms[Math.max(0, near[nodeOf(x, z)]!)]!;
  // Ways under the ground have air of their own.
  const isUnder = (t: DungeonGround['tiers'][number]): boolean => t !== g.tiers[0] && t.pieces.length > 0 && t.pieces.every((p) => { const r = rooms[index.get(p.room)!]!; return !OPEN.has(r.roof) && r.storey < 1; }), under = g.tiers.filter(isUnder).map((t) => { const b = t.bounds, s0 = sheet(Math.floor(b.minX) - 4, Math.floor(b.minZ) - 4, Math.ceil(b.maxX) + 4, Math.ceil(b.maxZ) + 4, 1), m = new Uint8Array(s0.v.length); for (let k = 0; k < m.length; k++) { const x = s0.x0 + (k % s0.cols), z = s0.z0 + Math.floor(k / s0.cols); if (t.inside(x, z)) { m[k] = 1; s0.v[k] = t.height(x, z); } } return { d: depthOf(s0, m), h: flanks(s0, m, 0.1, -99), low: Math.min(...t.pieces.map((p) => Math.min(p.y, p.rise ?? p.y))), high: Math.max(...t.pieces.map((p) => Math.max(p.y, p.rise ?? p.y))) }; });
  const inUnder = (x: number, y: number, z: number, more: number): number => { let best = -99; for (const u of under) { if (y < u.low - 3 || y > u.high + 8 || x < u.d.x0 || z < u.d.z0 || x > u.d.x0 + u.d.cols - 1 || z > u.d.z0 + u.d.rows - 1) continue; const d = on(u.d, x, z); if (d < -4) continue; const h = on(u.h, x, z); best = Math.max(best, Math.min(d + more, h + 5.4 - y, y - h + 0.7)); } return best; };
  /** Rock round such a way, some metres of it, even where it runs out through the side of a hill, but never higher than the ground somebody walks on over it: below 0 in it. */
  const crust = (x: number, y: number, z: number): number => { let best = 99; for (const u of under) { if (y < u.low - 9 || y > u.high + 16 || x < u.d.x0 || z < u.d.z0 || x > u.d.x0 + u.d.cols - 1 || z > u.d.z0 + u.d.rows - 1) continue; const d = on(u.d, x, z), h = on(u.h, x, z); if (h < -90) continue; best = Math.min(best, Math.max(on(inTrod, x, z) > -1.6 ? y - on(trodden, x, z) + 0.4 : -99, -d - 3.2 - 1.4 * swell(x / 6, y / 6, z / 6, 61), y - h - 8.2, h - 4 - y)); } return best; };
  const lined = new Set(look.lined ?? []), linings = lined.size ? g.tiers.flatMap((t) => { const own = t.pieces.filter((p) => lined.has(p.room)); if (!own.length) return []; const xs2 = own.flatMap((p) => p.shape.map((q) => q[0])), zs2 = own.flatMap((p) => p.shape.map((q) => q[1])), s0 = sheet(Math.floor(Math.min(...xs2)) - 4, Math.floor(Math.min(...zs2)) - 4, Math.ceil(Math.max(...xs2)) + 4, Math.ceil(Math.max(...zs2)) + 4, 1), m = new Uint8Array(s0.v.length); for (let k = 0; k < m.length; k++) { const a = t.at(s0.x0 + (k % s0.cols), s0.z0 + Math.floor(k / s0.cols)); if (a && lined.has(a.room.id)) { m[k] = 1; s0.v[k] = a.y; } } return [{ d: depthOf(s0, m), h: nearest(s0, m, 4) }]; }) : [];
  const inLining = (x: number, y: number, z: number): boolean => linings.some(({ d, h }) => { if (x < d.x0 || z < d.z0 || x > d.x0 + d.cols - 1 || z > d.z0 + d.rows - 1 || on(d, x, z) < -1.7) return false; const y0 = on(h, x, z); return y > y0 - 1.5 && y < y0 + 6.4; });
  const lows = [...def.floors.map((f) => Math.min(f.y, f.rise ?? f.y)), look.stands.bed], tops = [...hollows.map((h) => h.top), ...rooms.filter((r) => r.roof === 'rock').map((r) => r.top)];
  const box: Box3 = { x0, y0: Math.min(...lows) - 4, z0, x1, y1: Math.max(...tops) + 4, z1 };

  const shape: Solid = (x, y, z) => {
    let air = -40;
    for (const [i, h] of hollows.entries()) {
      const s = on(deep[i]!, x, z); if (s < -14) { air = Math.max(air, s); continue; }
      // Cliffs belly out, draw back into long hollows, and lean in again at the top.
      const up = clamp((y - h.floor) / (h.top - h.floor)), lean = (h.lean ?? 1) * (6 * (swell(x / 27, y / 30, z / 27, 3) - 0.42) + 3 * Math.sin(up * 7 + 5 * swell(x / 40, 0.5, z / 40, 4)) + 2.5 * up * up);
      air = Math.max(air, Math.min((s + lean) * 0.86, y - h.floor));
    }
    air = Math.min(air, crust(x, y, z));
    const r = on(inRock, x, z); if (r > -9) { const top = roomNear(x, z).top, y0 = on(floor, x, z), high = top - y0 > 12 ? top : Math.max(Math.min(top, y0 + 9), y0 + 6.2), t = clamp((r + 1.6) / 9), dome = y0 + (high - y0) * (0.42 + 0.58 * Math.sqrt(1 - (1 - t) ** 2)) - 1.6 * swells(x / 9, 0.5, z / 9, 31); air = Math.max(air, Math.min((r + 1.9 + 1.8 * (swell(x / 8, y / 7, z / 8, 33) - 0.4)) * 0.9, (dome - y) * 0.85)); }
    const b = on(inStone, x, z); if (b > -3) air = Math.max(air, Math.min(b + 1.2, roomNear(x, z).top + 0.8 - y));
    const lie = (y - on(floor, x, z)) * on(tilt, x, z);
    return Math.max(Math.min(air, lie), inUnder(x, y, z, 1));
  };
  const nicheHigh = new Map((look.niches ?? []).flatMap((q) => q.rooms.map((r) => [r, q.rows * q.high + 0.6] as const)));
  const free: Solid = (x, y, z) => { const w = on(inTrod, x, z), h = w > -3 ? on(trodden, x, z) : on(floor, x, z), hewn = nicheHigh.get(roomNear(x, z).id) ?? 0; const inn = clamp(on(inRock, x, z) + 1); let a = Math.min(w + (hewn ? 1.9 + Math.max(0, o.cell - 1.25) : 0.25 + 0.75 * inn), y - h + 0.6, h + Math.max(5.2 + 1.2 * inn, hewn) - y - 1.4 * inn * clamp(1 - w / 2.5)); const v = on(inWalled, x, z); if (v > -2) a = Math.max(a, Math.min(v + 1.6, y - on(yard, x, z) + 0.6, on(yardTop, x, z) - y)); const b = on(inStone, x, z); if (b > -1) a = Math.max(a, Math.min(b + 0.9, y - h + 0.6, roomNear(x, z).top - y)); if (beside[nodeOf(x, z)]) a = Math.max(a, y - on(crest, x, z) - 0.02); return Math.max(a, inUnder(x, y, z, 0.6)); };

  // Light by district, let run into each other over a dozen metres.
  const first = Object.values(look.districts)[0]!, of = (r: RoomDef): DistrictLook => look.districts[r.district ?? ''] ?? first, nine = Array.from({ length: 9 }, () => sheet(x0, z0, x1, z1, 4)), one = nine[0]!;
  for (let k = 0; k < one.v.length; k++) { const d = of(roomNear(x0 + (k % one.cols) * 4, z0 + Math.floor(k / one.cols) * 4)); [...d.above, ...d.beside, ...d.below].forEach((v, i) => { nine[i]!.v[k] = v; }); }
  for (const s of nine) for (let turn = 0; turn < 2; turn++) { const was = s.v.slice(); for (let j = 1; j < s.rows - 1; j++) for (let i = 1; i < s.cols - 1; i++) { const k = j * s.cols + i; s.v[k] = (was[k]! * 2 + was[k - 1]! + was[k + 1]! + was[k - s.cols]! + was[k + s.cols]!) / 6; } }
  const height = (x: number, z: number): number => { const y = ground.height(x, z); return Number.isFinite(y) && ground.inside(x, z) ? y : on(floor, x, z); };
  const niches = nichesOf(g, look.niches ?? []), lamps: Lamp[] = [...more, ...niches.lamps, ...look.lamps.map((l) => ({ x: l.x, y: l.at ?? height(l.x, l.z) + (l.up ?? 2), z: l.z, r: l.hue[0] * l.k, g: l.hue[1] * l.k, b: l.hue[2] * l.k, reach: l.reach, flame: l.flame ?? 0, room: '' }))];
  const water = look.mere?.y ?? -999, wet = wetStone(height, water, 4), dry = wetStone(height, water, 9, 0.6), land: Land = { x0, z0, cell: 1, cols: base.cols, rows: base.rows, h: floor.v, walk: Float32Array.from(walk.v, (v, k) => (cliff[k] ? -1 : v)) }, topOf = (id: string): number => rooms[index.get(id) ?? 0]!.top, name = (s: string): string => s;
  const bare: ReadonlySet<string> = new Set(look.bare ?? []), timber: ReadonlySet<string> = new Set(rooms.filter((r) => look.walls?.[r.id] === 'timber').map((r) => r.id));
  /** Nobody looks into it from outside. */
  const shut = (id: string): boolean => { const r = rooms[index.get(id) ?? 0]!.roof; return r !== 'broken' && !OPEN.has(r); };
  const built: { name: string; paint?: typeof wet; make: (m: Mason) => void; lod?: number; hide?: number; fine?: boolean }[] = [];
  for (const t of g.tiers) built.push({ name: name(`floors ${t.id}`), paint: t.sheet ? dry : wet, make: (m) => layFloors(m, t, (r) => !shut(r)), lod: 60, fine: true }, { name: name(`sides ${t.id}`), paint: wet, make: (m) => { layLedges(m, t, STONES.sand, (x, z) => { const r = t.at(x, z)?.room.id; return r === 'pit' && bare.has(r); }); layWalls(m, t, STONES.sand); } }, { name: `walls ${t.id}`, paint: dry, make: (m) => houseWalls(m, t, { stone: STONES.sand, outside: (x, y, z) => !isUnder(t) && hollow(x, z) > 1 && !stone[nodeOf(x, z)] && on(floor, x, z) < y + 1.2, roomOf: (r) => rooms[index.get(r) ?? 0]!, bare, timber, blind: new Set(look.blind ?? []), openings: look.openings, capped: look.capped, tiers: g.tiers, seed: look.rock.seed }), lod: 90 });
  const loose: Loose[] = [];
  const edges = (plain: boolean, fallen: (x: number, y: number, z: number, hx: number, hy: number, hz: number, rx: number, ry: number, rz: number, lay: Lay) => void): void => {
    // The edge over a drop is never a line: stones lie on it, half over, and some have gone.
    for (let j = 1; j < base.rows - 1; j++) for (let i = 1; i < base.cols - 1; i++) { const k = j * base.cols + i; if (!cliff[k]) continue; const y = base.v[k]!, up = [k - 1, k + 1, k - base.cols, k + base.cols].some((e) => mask[e] && y - base.v[e]! > SHEER); if (!up) continue;
      // Most of them no larger than what one could lift, a third of them slabs that lie flat; now and then one that nobody has moved.
      for (let q = 0; q < (plain ? 2 : 4); q++) { const r = (a: number): number => dice(i, j, q, a), size = r(1) > 0.94 ? 0.6 : 0.16 + 0.26 * r(1) ** 2, px = x0 + i, pz = z0 + j, bare3 = look.flat?.some((f) => Math.hypot(px - f.x, pz - f.z) < f.r) ?? false, slab = bare3 || r(11) < 0.36; if (r(2) > (bare3 ? 0.6 : 0.8)) continue; fallen(x0 + i + (r(3) - 0.5) * 1.3, y - (slab ? 0.02 : size * 0.4), z0 + j + (r(4) - 0.5) * 1.3, size * (slab ? 1.5 : 0.9 + 0.6 * r(5)), slab ? (bare3 ? 0.05 : 0.08) + 0.07 * r(5) : size * 0.8, size * (0.8 + 0.6 * r(6)), (r(7) - 0.5) * (slab ? 0.16 : 0.6), r(8) * 6.3, (r(9) - 0.5) * (slab ? 0.16 : 0.6), trimmed(STONES.sand, r(10))); } }
  };
  // Where the rock is carved these are pieces of it (crag.ts).
  if (hasCrag()) edges(false, (x, y, z, hx, hy, hz, rx, ry, rz) => { loose.push({ x, y, z, hx, hy, hz, rx, ry, rz }); }); else built.push({ name: 'edges', paint: wet, make: (m) => edges(m.plain, (...a) => { m.fallen(...a); }), lod: 45 });
  built.push({ name: 'roofs', paint: dry, make: (m) => houseRoofs(m, inStone, roomNear, look.rock.seed, bare, (x, z) => hollow(x, z) > 0), lod: 70 });
  // The insides: each room with its floor, its vault and what stands in it.
  const propsAt = (list: readonly PropDef[]): Stand[] => list.map((q) => { const t = q.tier ? g.tiers.find((e) => e.id === q.tier) : undefined; return { kind: q.kind, x: q.x, z: q.z, y: (t ? t.height(q.x, q.z) : height(q.x, q.z)) + (q.lift ?? 0), yaw: q.yaw, s: q.s, v: q.v ?? def.props.indexOf(q) }; });
  const inside: Inside[] = [];
  for (const t of g.tiers) for (const r of rooms) {
    if (!shut(r.id)) continue; const b = spanOf(t, r.id); if (!b) continue; const own = def.props.filter((q) => isGreat(q.kind) && (q.tier ?? g.tiers[0]!.id) === t.id && t.at(q.x, q.z)?.room.id === r.id), hide = Math.min(140, b.wide + 22);
    inside.push({ name: `${t.id}/${r.id}`, at: [b.x, 0, b.z], r: b.wide / 2, far: hide, built: [{ name: `floor in ${r.id}`, paint: dry, make: (m) => layFloors(m, t, (id) => id === r.id), lod: 60, hide, fine: true }, { name: `vault ${r.id}`, paint: dry, make: (m) => houseVaults(m, t, [r], bare, STONES.sand, look.rock.seed), lod: 60, hide }], ...(own.length ? { things: (light: LightAt) => greats(g, propsAt(own), light) } : {}) });
  }
  const held = new Set(g.tiers.flatMap((t) => def.props.filter((q) => { const a = (q.tier ?? g.tiers[0]!.id) === t.id ? t.at(q.x, q.z) : null; return a !== null && shut(a.room.id); })));
  for (const w of look.niches ?? []) for (const t of g.tiers) { const b = w.rooms.map((r) => spanOf(t, r)).filter((e) => e !== null), one = b[0]; if (!one) continue; const far = Math.max(...b.map((e) => Math.hypot(e.x - one.x, e.z - one.z) + e.wide / 2)); inside.push({ name: `niches ${w.rooms[0]}`, at: [one.x, 0, one.z], r: far, far: 150, built: [{ name: 'niches', paint: dry, make: nichesOf(g, [w]).make, lod: 60, hide: 150 }] }); }
  for (const w of look.works ?? []) built.push({ name: w.name, paint: w.paint === 'wet' ? wet : dry, make: w.make, /** Out of carved stones it has three times the corners. */ lod: (w.lod ?? 70) * (joiner.heap ? 0.6 : 1), ...(w.hide ? { hide: w.hide } : {}) });
  // How far it is on foot from everywhere inside to where one has a sky over him: beyond a few bends nothing of it is to be seen.
  const way = new Float32Array(n).fill(Infinity); { let ring: number[] = []; for (let k = 0; k < n; k++) if (mask[k] && !rock[k] && !stone[k]) { way[k] = 0; ring.push(k); } for (let d = 1; ring.length; d++) { const next: number[] = []; for (const k of ring) for (const e of [k - 1, k + 1, k - base.cols, k + base.cols]) if (mask[e] && way[e] === Infinity) { way[e] = d; next.push(e); } ring = next; } }
  // From a small room one looks out into the large one next door: what counts is the widest of those it opens into.
  const widest = rooms.map((r) => spanOf(ground, r.id)?.wide ?? 0); { const own = widest.slice(); for (let k = 0; k + base.cols < n; k++) for (const e of [k + 1, k + base.cols]) { const a = room[k]!, b = room[e]!; if (a >= 0 && b >= 0 && a !== b && Math.abs(base.v[k]! - base.v[e]!) < 6) { widest[a] = Math.max(widest[a]!, own[b]!); widest[b] = Math.max(widest[b]!, own[a]!); } } }
  const sees = (x: number, y: number, z: number): number => { const a = ground.at(x, z); if (!a || Math.abs(a.y - y) > 2.5 || !shut(a.room.id)) return Infinity; const d = way[nodeOf(x, z)]!; return d < 45 ? Infinity : Math.min(160, (widest[index.get(a.room.id) ?? 0] || 60) + 30); };
  const seenFrom = (x: number, z: number): Set<string> => { const out = new Set(['', ...rooms.map((r) => r.id)]); for (const r of rooms) if (shut(r.id)) out.delete(r.id); for (const j of inside) { const id = j.name.slice(j.name.indexOf('/') + 1); if (index.has(id) && Math.hypot(j.at[0] - x, j.at[2] - z) - j.r < j.far) out.add(id); } return out; };
  const outdoors = (x: number, y: number, z: number): boolean => { let best = -Infinity, open = hollow(x, z) > 0; for (const t of g.tiers) { const a = t.at(x, z); if (a && a.y < y + 0.5 && a.y > best) { best = a.y; open = !shut(a.room.id); } } return open; };
  return {
    outdoors, sees, seenFrom, lamps, districtAt: (x, z, y) => { if (y !== undefined) for (const t of g.tiers.slice(1)) { const a = t.at(x, z); if (a && Math.abs(a.y - y) < 1.5) return of(a.room); } return of(roomNear(x, z)); }, ceiling: (x, z) => (on(inStone, x, z) > 0 || on(inRock, x, z) > 0 ? roomNear(x, z).top : 999),
    place: {
      box, cell: o.cell, land,
      rock: { shape, free, loose, kind: look.rock.kind, seed: look.rock.seed, paint: rockPaint(look.rock.paint, water, look.rock.seed), floor: box.y0, hidden: (x, y, z) => { if (inLining(x, y, z)) return true; const v = on(inWalled, x, z); if (v > -1.35 && y > on(yard, x, z) - 0.4 && y < on(yardTop, x, z) + 0.8) return true; if (on(inOpen, x, z) > -6 && y >= look.stands.bed + 0.5) return false; return (y < look.stands.bed + 0.5 && on(inRock, x, z) < -9 && on(inStone, x, z) < -6 && inUnder(x, y, z, 3) < 0) || on(inStone, x, z) > -1.7 && y > on(floor, x, z) - 0.8 && y < roomNear(x, z).top + 1.2 && hollow(x, z) < 1 && on(inRock, x, z) < -4; }, passes: (x, y, z) => inUnder(x, y, z, 2.4) > -0.8 },
      ground: null, laid: (light) => landSkins(g, land, hollow, water, light),
      ...(look.mere ? { water: { y: look.mere.y, inside: (x: number, z: number) => hollow(x, z) > -4, mirror: Math.min(o.mirror, look.mere.mirror) } } : {}),
      solids: [...wallSolids(g, topOf), ...(look.works ?? []).flatMap((w) => w.solids ?? [])],
      built, inside, done: forgetShapes, start: [def.checkpoints[0]!.x, 0, def.checkpoints[0]!.z], things: (light) => greats(g, [...(look.great ?? []).map((q) => ({ ...q, y: q.y ?? height(q.x, q.z) })), ...propsAt(def.props.filter((q) => isGreat(q.kind) && !held.has(q)))], light),
      lamps, air: (x, y, z, a) => { const k = 0.8 + 0.4 * step(-4, 50, y); for (let i = 0; i < 9; i++) a[i] = on(nine[i]!, x, z) * k; },
      ...(look.key ? { key: { ...look.key, size: o.key } } : {}), ...(look.sky ? { nets: look.sky.nets, sky: { ...look.sky, over: (x: number, z: number) => hollow(x, z) > -9, ...(look.sky.dead ? { dead: { ...look.sky.dead, inside: (x: number, z: number) => hollow(x, z) > 1 } } : { dead: undefined }) } as Place['sky'] } : {}),
      falls: look.falls ?? [], haze: { hue: first.haze, thick: first.thick, low: first.mist?.thick ?? 0, thins: first.mist?.thins ?? 0.1, top: first.mist?.top ?? 0 },
    },
  };
}

/** Walls keep the light off and the eye in: one thin solid for each stretch, asked only near itself. */
function wallSolids(g: DungeonGround, topOf: (room: string) => number): { solid: Solid; box: Box3 }[] {
  const out: { solid: Solid; box: Box3 }[] = [];
  for (const t of g.tiers) for (const w of footed(t)) { if (w.kind !== 'wall') continue; const l = Math.hypot(w.bx - w.ax, w.bz - w.az); if (l < 0.4) continue; const ux = (w.bx - w.ax) / l, uz = (w.bz - w.az) / l, y0 = Math.min(w.ya, w.yb) - 1, y1 = topOf(w.room), cx = (w.ax + w.bx) / 2 - w.nx * 0.45, cz = (w.az + w.bz) / 2 - w.nz * 0.45; out.push({ box: { x0: Math.min(w.ax, w.bx) - 1, x1: Math.max(w.ax, w.bx) + 1, y0, y1, z0: Math.min(w.az, w.bz) - 1, z1: Math.max(w.az, w.bz) + 1 }, solid: (x, y, z) => { const dx = x - cx, dz = z - cz; return Math.max(Math.abs(dx * ux + dz * uz) - l / 2 - 0.2, Math.abs(dx * w.nx + dz * w.nz) - 0.55, y - y1, y0 - y); } }); }
  return out;
}
/** Whatever is large enough to have light on every corner: the great pieces of the look and those props of the data. The small ones stay in a batch of their own (things.ts), where a hundred share one shape. */
export const isGreat = (kind: string): boolean => PIECES[kind]?.bake === true;
/** Where a room lies on its level, and how wide it is from corner to corner. */
function spanOf(t: DungeonGround['tiers'][number], room: string): { x: number; z: number; wide: number } | null { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of t.pieces) if (p.room === room) for (const [x, z] of p.shape) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return x1 > x0 ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, wide: Math.hypot(x1 - x0, z1 - z0) } : null; }
function* greats(g: DungeonGround, list: readonly Stand[], light: LightAt): Steps<Shape3[]> {
  const out: Shape3[] = [];
  /** A thing in a room is seen from that room and from its doors. */
  const wide = (r: string): number => Math.max(0, ...g.tiers.map((t) => spanOf(t, r)?.wide ?? 0));
  const within = (s: Shape3): number | undefined => { const b = s.geo.boundingBox!, x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2; let best: { y: number; room: RoomDef } | null = null; for (const t of g.tiers) { const a = t.at(x, z); if (a && a.y < b.min.y + 1.5 && (!best || a.y > best.y)) best = a; } const r = best?.room; if (!r || OPEN.has(r.roof) || r.roof === 'broken' || b.max.y > r.top + 0.3 || s.geo.boundingSphere!.radius > 12) return undefined; return Math.min(140, (wide(r.id) || 60) + 22); };
  for (const [i, q] of list.entries()) { const s = dressedUp(q, light), far = within(s); out.push(far && !(s.hide && s.hide < far) ? { ...s, hide: far } : s); if (i % 6 === 5) yield i / list.length; }
  return out;
}

/** Grown ground: the very triangles people stand on, in the paint of what they are covered with. Beyond the edge towards rock it goes on for a step or two, under the rock. */
function* landSkins(g: DungeonGround, all: Land, hollow: (x: number, z: number) => number, water: number, light: LightAt): Steps<THREE.BufferGeometry[]> {
  const out: THREE.BufferGeometry[] = [], CHUNK = 28, c = new Float32Array(4), l = new Float32Array(3), moss = linear('#5d6a41', 'moss'), slime = linear('#29312c');
  for (const t of g.tiers) for (const q of t.lands) {
    const { minX, minZ, cell, cols, rows, y, paving, pavings, cover } = q, parts = new Map<number, { pos: number[]; nor: number[]; idx: number[]; a: number[]; b: number[]; w: number[]; pv: number[]; made: Map<number, number> }>();
    const h = (i: number, j: number): number => y[Math.max(0, Math.min(rows - 1, j)) * cols + Math.max(0, Math.min(cols - 1, i))]!, at = (x: number, z: number): number => q.height(x, z);
    const corner = (p: NonNullable<ReturnType<typeof parts.get>>, x: number, z: number, hy: number, nx: number, ny: number, nz: number, a: number, b: number, pv: number): number => { const key = (((Math.round((x - minX) * 8) * 8192 + Math.round((z - minZ) * 8)) * 64 + a) * 64 + b) * 2 + (ny > 0.72 ? 1 : 0), had = p.made.get(key); if (had !== undefined) return had; const k = p.pos.length / 3; p.pos.push(x, hy, z); p.nor.push(nx, ny, nz); p.a.push(a); p.b.push(b); p.w.push(pv === b ? 1 : 0); p.pv.push(pv); p.made.set(key, k); return k; };
    const foot = (p: NonNullable<ReturnType<typeof parts.get>>, i: number, j: number, a: number, b: number): void => {
      const c4 = [h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)] as const, lo = Math.min(...c4), up = lo + 0.05, dx = c4[1] + c4[3] - c4[0] - c4[2], dz = c4[2] + c4[3] - c4[0] - c4[1], along = Math.abs(dx) > Math.abs(dz), sx = along ? Math.sign(dx) : 0, sz = along ? 0 : Math.sign(dz), pv = paving[j * cols + i]!;
      for (let k = 0; k < 4; k++) { const x = minX + (i + sx * k) * cell, z = minZ + (j + sz * k) * cell, y0 = k ? up : Infinity, q4 = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v], n) => { const at3 = p.pos.length / 3; p.pos.push(x + u! * cell, Math.min(c4[n]!, up, y0), z + v! * cell); p.nor.push(0, 1, 0); p.a.push(a); p.b.push(b); p.w.push(0); p.pv.push(pv); return at3; }) as [number, number, number, number]; p.idx.push(q4[0], q4[2], q4[3], q4[0], q4[3], q4[1]); }
    };
    for (let j = 0; j + 1 < rows; j++) {
      for (let i = 0; i + 1 < cols; i++) {
        const k = j * cols + i, v = cover[k]!, mx = minX + (i + 0.5) * cell, mz = minZ + (j + 0.5) * cell, beyond = v === 0 && hollow(mx, mz) < 1.6 && [k - 1, k + 1, k - cols, k + cols, k - 2, k + 2, k - 2 * cols, k + 2 * cols].some((e) => (cover[e] ?? 0) > 0);
        if (v === 3 || (v === 0 && !beyond)) continue;
        const id = Math.floor((mz - all.z0) / CHUNK) * 64 + Math.floor((mx - all.x0) / CHUNK), p = parts.get(id) ?? (parts.set(id, { pos: [], nor: [], idx: [], a: [], b: [], w: [], pv: [], made: new Map() }), parts.get(id)!);
        const four = [paving[k]!, paving[k + 1]!, paving[k + cols]!, paving[k + cols + 1]!], a = four[0]!, b = four.find((e) => e !== a) ?? a, open = v === 2 && hollow(mx, mz) > 1.6, N = open ? 4 : 1, s = cell / N;
        for (let e = 0; e < N * N; e++) {
          const x = minX + i * cell + (e % N) * s, z = minZ + j * cell + Math.floor(e / N) * s; if (open && !t.inside(x + s / 2, z + s / 2)) continue;
          const ys = N === 1 ? [h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)] : [at(x, z), at(x + s, z), at(x, z + s), at(x + s, z + s)], high = Math.max(...ys), tall = high - Math.min(...ys), sharp = tall > 1.1 * s;
          // The foot of a cliff: the ground down there goes on for a step or two, or there would be a gap where the rock stands back.
          // And its brow: the ground up there hangs over a little, for the rock is rounded and begins some way below the edge.
          if (tall > SHEER) { if (N === 1) foot(p, i, j, a, b); for (let q = 0; q < 4; q++) ys[q] = Math.max(ys[q]!, high - BROW * (0.9 + 0.3 * swell((x + (q & 1) * s) / 2.3, 1, (z + (q >> 1) * s) / 2.3, 5))); }
          const nor = (u: number, w: number): [number, number, number] => { const dx = (h(u + 1, w) - h(u - 1, w)) / (2 * cell), dz = (h(u, w + 1) - h(u, w - 1)) / (2 * cell), r = Math.hypot(dx, 1, dz); return [-dx / r, 1 / r, -dz / r]; }, C = (dx: number, dz: number, yy: number, pv: number): number => { const [nx, ny, nz] = sharp ? face : nor(i + (dx ? 1 : 0), j + (dz ? 1 : 0)); return corner(p, x + dx * s, z + dz * s, yy, nx, ny, nz, a, b, pv); };
          const fx = (ys[1]! + ys[3]! - ys[0]! - ys[2]!) / (2 * s), fz = (ys[2]! + ys[3]! - ys[0]! - ys[1]!) / (2 * s), fr = Math.hypot(fx, 1, fz), face: [number, number, number] = [-fx / fr, 1 / fr, -fz / fr];
          const A = C(0, 0, ys[0]!, four[0]!), B = C(1, 0, ys[1]!, four[1]!), D = C(0, 1, ys[2]!, four[2]!), E = C(1, 1, ys[3]!, four[3]!); p.idx.push(A, D, E, A, E, B);
        }
      }
      if (j % 40 === 39) yield j / rows;
    }
    for (const p of parts.values()) {
      const n = p.pos.length / 3; if (!p.idx.length) continue;
      const paint = new Uint8Array(n * 4), lit = new Uint8Array(n * 4), fx = new Float32Array(n * 3), texN = new Int8Array(n * 4), edge = new Int16Array(n * 4);
      for (let k = 0; k < n; k++) {
        const e = k * 3, x = p.pos[e]!, yy = p.pos[e + 1]!, z = p.pos[e + 2]!, nx = p.nor[e]!, ny = p.nor[e + 1]!, nz = p.nor[e + 2]!, own = pavingOf(pavings[p.pv[k]!]), wall = ny < 0.62, c0 = wall ? linear('#99917c') : linear(own.c[0], own.surf), c1 = wall ? linear('#6e6858') : linear(own.c[1], own.surf), t0 = clamp(0.5 + (swells(x / 5, 0.5, z / 5, 8) - 0.5) * 1.9), m = 0.86 + 0.28 * swells(x / 1.7, 1, z / 1.7, 5);
        c[0] = mix(c0[0], c1[0], t0) * m; c[1] = mix(c0[1], c1[1], t0) * m; c[2] = mix(c0[2], c1[2], t0) * m; c[3] = 0.3 * step(0.5, 0.8, swells(x / 7, 2, z / 7, 3));
        const green = (own.slab === 0 && own.surf !== 'cobble' ? 0.5 : 0.28) * step(0.48, 0.74, swells(x / 4, 3, z / 4, 15)); for (let i = 0; i < 3; i++) c[i] = mix(c[i]!, moss[i]!, green);
        const w = step(1.8, 0, yy - water); if (w > 0) { for (let i = 0; i < 3; i++) c[i] = mix(c[i]!, slime[i]!, 0.75 * w); c[3] = Math.max(c[3]!, w); }
        light(x, yy, z, nx, ny, nz, '', l); pack(paint, lit, k, c, l, wall && hasCrag() ? 1 : 0.5); fx[e + 2] = 1; texN[k * 4] = Math.round(nx * 127); texN[k * 4 + 1] = Math.round(ny * 127); texN[k * 4 + 2] = Math.round(nz * 127);
        const sa = wall ? 'redrock' : pavingOf(pavings[p.a[k]!]).surf, sb = wall ? 'redrock' : pavingOf(pavings[p.b[k]!]).surf; texN[k * 4 + 3] = wall && hasCrag() ? 0 : surfaceId(sa); edge[k * 4] = (surfaceId(sb) - 1) * 1000; edge[k * 4 + 1] = p.w[k]! * 1000;
      }
      out.push(skinOf(Float32Array.from(p.pos), p.nor, paint, lit, fx, texN, edge, p.idx)); yield 1;
    }
  }
  void dice;
  return out;
}
