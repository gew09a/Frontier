import { contHeight, contRoadDistance } from '../continent/index.ts';
import { depthAt, type Spot } from '../realm/ground.ts';
import type { StructureKind } from '../frontier/layout.ts';
import { hashString, type Rng } from '../rng.ts';
import { inside, type Gate, type Paper } from './layoutGround.ts';
import { captainFor, hostFor, type HostRole } from './people.ts';
import type { HoldDef, HoldSpawn, HoldThing } from './types.ts';

/** What every kind of hold is put together from: people who stand together, rows of tents, cages, the fire. */
export type HoldPlace = Pick<HoldDef, 'id' | 'region' | 'kind' | 'x' | 'z' | 'yaw' | 'r' | 'level' | 'trade'>;
type Clear = { x: number; z: number; r: number };
export interface Sheet { p: Paper; def: HoldPlace; rng: Rng; clears: Clear[]; yards: { x: number; z: number; r: number; grade: number }[]; spawns: (HoldSpawn & { from: number })[]; things: HoldThing[]; gates: Gate[]; prisoners: Spot[]; /** Where people are made to work. */ hands: Spot[] }

export const near = (rng: Rng, k: number): number => (rng() - 0.5) * 2 * k;
/** People who stand together. `from`: the strength at which they are there. */
export function squad(s: Sheet, key: string, right: number, ahead: number, who: readonly HostRole[], from = 0, o: { roam?: number; route?: readonly Spot[]; up?: number; out?: boolean } = {}): void {
  const mid = s.p.stand(right, ahead, 7, o.out); if (!mid) return;
  who.forEach((role, i) => {
    const a = (i / who.length) * Math.PI * 2 + s.rng() * 1.2, d = who.length === 1 ? 0 : 1.5 + s.rng() * 0.7, { x, z } = s.p.free(mid.x + Math.sin(a) * d, mid.z + Math.cos(a) * d, 1.6) ?? mid;
    s.spawns.push({ key: `${key}.${i}`, enemy: hostFor(role, s.def.level, s.rng), x, z, level: s.def.level + (o.up ?? 0), roam: o.route ? 0 : o.roam ?? 2.2, from, role: o.route ? 'patrol' : 'guard', ...(o.route ? { route: o.route.map((q) => ({ x: q.x + Math.sin(a) * d, z: q.z + Math.cos(a) * d })) } : {}) });
  });
}
export function captain(s: Sheet, right: number, ahead: number, up = 1): void {
  const at = s.p.stand(right, ahead, 6) ?? s.p.spot(right, ahead), d = s.def, luck = (hashString(`${d.id}:captain`) % 9973) / 9973;
  s.spawns.push({ key: 'captain', enemy: captainFor(d.id, d.kind, d.level, luck), x: at.x, z: at.z, level: Math.min(50, d.level + up), roam: 1.2, from: 0, role: 'captain' });
}
export function hearth(s: Sheet, right: number, ahead: number): void {
  const h = s.p.put('host_hearth', right, ahead, { slack: 6, steep: 3, gap: 1.6 }) ?? s.p.set('host_hearth', s.def.x, s.def.z, s.def.yaw);
  s.things.push({ key: 'fire', kind: 'fire', x: h.x, z: h.z, yaw: h.yaw });
}
export function cages(s: Sheet, list: readonly (readonly [number, number])[]): void {
  list.forEach(([r, a], i) => { const c = s.p.put('host_cage', r, a, { yaw: near(s.rng, 0.5), slack: 4 }); if (!c) return; s.things.push({ key: `cage.${i}`, kind: 'cage', x: c.x, z: c.z, yaw: c.yaw }); s.prisoners.push({ x: c.x, z: c.z }); });
}
export const tents = (s: Sheet, rows: readonly number[], places: readonly number[], turn: number): void => { for (const r of rows) for (const a of places) s.p.put('host_tent', r + near(s.rng, 0.35), a + near(s.rng, 0.4), { yaw: turn + near(s.rng, 0.07), slack: 2.4 }); };
export const banners = (s: Sheet, half: number, ahead: number): void => { for (const k of [-1, 1]) s.p.put('host_banner', half * k, ahead, { slack: 1.6, steep: 4, road: true, gap: 0.3 }); };
/** Everything a wall goes round is trodden bare; so is the way in. */
export function tread(s: Sheet, line: readonly Spot[] | null, r: number): void {
  const step = 9;
  for (let x = -r * 1.3; x <= r * 1.3; x += step) for (let z = -r * 1.3; z <= r * 1.3; z += step) { const X = s.def.x + x, Z = s.def.z + z; if (line ? inside(line, X, Z) : Math.hypot(x, z) < r * 0.62) s.clears.push({ x: X, z: Z, r: 7 }); }
  for (const b of s.p.boxes) s.clears.push({ x: b.x, z: b.z, r: Math.hypot(b.hx, b.hz) + 1.4 });
}

/** What gathers in the corners of a yard over a winter: things put down wherever there was room. */
export function clutter(s: Sheet, kinds: readonly StructureKind[], n: number, R: number, apart: number): void {
  for (let i = 0, put = 0; put < n && i < n * 7; i++) { const r = near(s.rng, R), a = near(s.rng, R), q = s.p.spot(r, a), kind = kinds[Math.floor(s.rng() * kinds.length)]!, yaw = s.rng() * 6; if (!s.p.yard || !inside(s.p.yard, q.x, q.z) || s.p.boxes.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < apart)) continue; if (s.p.put(kind, r, a, { yaw, slack: 1, gap: 2.2, steep: 3 })) put++; }
}
/** Nobody has left a tree standing in front of the gate. Stumps say that there were some. */
export function approach(s: Sheet, right: number, ahead: number, length: number, half: number): void {
  for (let d = 4; d <= length; d += 9) for (const k of d > length * 0.6 ? [0] : [-1, 0, 1]) s.clears.push({ ...s.p.spot(right + k * half * 0.7, ahead + d), r: half * 0.62 });
  for (let i = 0; i < 4; i++) { const q = s.p.spot(right + (i % 2 ? 1 : -1) * (half * 0.6 + s.rng() * half * 0.3), ahead + 14 + i * (length - 18) / 4); if (s.rng() < 0.8) s.p.set('felled', q.x, q.z, s.rng() * 6, 1, false); }
}
/** Soldiers walk the wall road: there and back along these spots on paper. */
export const wayOf = (s: Sheet, list: readonly (readonly [number, number])[]): Spot[] => list.map(([r, a]) => s.p.stand(r, a, 4)).filter((q): q is Spot => q !== null);
/** Is there room for something large here, for all the land says? */
export const level = (x: number, z: number, r: number): boolean => [0, 1, 2, 3, 4, 5].every((i) => Math.abs(contHeight(x + Math.sin(i * 1.05) * r, z + Math.cos(i * 1.05) * r) - contHeight(x, z)) < r * 0.35) && depthAt(x, z) < 0.2 && contRoadDistance(x, z) > r * 0.5;
