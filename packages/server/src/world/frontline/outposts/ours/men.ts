import { CELL_M } from '@frontier/shared';
import { OURS, SOLDIER_BODIES, outpostLook, outpostNet, planOfWall, wornIn, yardOf, type OutpostId, type WallLevel } from '@frontier/shared/frontline';
import { createNpc, type NpcEntity } from '../../../../sim/entities.ts';
import { stir, type CellFigure, type LifeSource } from '../../../../sim/regions.ts';
import type { Zone } from '../../../../sim/zone.ts';
import { nameOfPerson } from '../../../settlements/people.ts';
import { freshSoldier } from '../../war/soldiers.ts';
import { giveRole, type FrontWar, type Soldier } from '../../war/state.ts';
import { frontIn, placeBy, warOf, type Camp } from '../state.ts';
import { wallsAt } from './walls.ts';

/**
 * Who stands at our outposts and behind the line on both sides of them. As many as the rules count (shared outposts/men.ts), place by place, the most needed first; everybody has a number of
 * his own, and keeps it when he is given another place. Smiths, cooks and carters come on top and count as nobody's men.
 */
export interface Place { readonly key: string; readonly x: number; readonly z: number; readonly yaw: number; readonly doing: 'sit' | 'watch' | 'walk' | 'bow'; readonly up?: number; readonly route?: readonly { readonly x: number; readonly z: number }[]; readonly fire?: { readonly x: number; readonly z: number }; readonly mends?: { readonly x: number; readonly z: number }; /** Which way is out, and how far behind the works he is. */ readonly out: number; readonly in: number }
/** A platform stands from this much of it on (shared outposts/ours/works.ts, yard.ts). */
const DECK_AT = { wall: 6 as WallLevel, yard: 12 };
interface Seats { key: string; list: readonly Place[]; /** The cell in which each of them has come into the world, by his number: there he is asked for, wherever he has gone since. */ born: Map<number, number> }
const seats = new WeakMap<Camp, Seats>(), cellOf = (x: number, z: number): number => (Math.floor(x / CELL_M) + 4096) * 8192 + Math.floor(z / CELL_M) + 4096;
const seatsOf = (c: Camp): Seats => { let s = seats.get(c); if (!s) seats.set(c, s = { key: '', list: [], born: new Map() }); return s; };
/** All places there are now. When they are others, whoever has a place that is still there keeps it, and the rest go to what is free. */
export function placesOf(f: FrontWar, c: Camp): readonly Place[] {
  const s = seatsOf(c), v = outpostLook(c.wire), walls = wallsAt(f, c.d.id), key = `${v.face ?? ''}${v.strong ? 's' : ''}${v.level >= DECK_AT.yard ? 'd' : ''}|${walls.map((h) => `${h.id}${h.level >= DECK_AT.wall ? 'd' : ''}`).join()}`; if (key === s.key) return s.list;
  const y = yardOf(f.plan, c.d, 'ours', v), own = y.posts.map((p, i): Place => ({ key: `y${i}`, x: p.x, z: p.z, yaw: p.yaw, doing: p.doing, ...(p.up !== undefined && v.level >= DECK_AT.yard ? { up: p.up } : {}), ...(p.route ? { route: p.route } : {}), ...(p.doing === 'sit' ? { fire: y.fire } : {}), out: y.fire.yaw, in: Math.max(1, OURS.ahead - ((p.x - y.fire.x) * Math.sin(y.fire.yaw) + (p.z - y.fire.z) * Math.cos(y.fire.yaw))) }));
  const line = walls.flatMap((h) => h.w.posts.flatMap((p, i): Place[] => { if (p.of !== c.d.id) return []; const { of: _, up, ...q } = p; return [{ ...q, key: `${h.id}/${i}`, ...(up !== undefined && h.level >= DECK_AT.wall ? { up } : {}) }]; }));
  const was = s.list, men = c.men; s.key = key; s.list = [...own.slice(0, 3), ...line, ...own.slice(3)];
  if (was.length) { const by = new Map(was.map((p, i) => [p.key, men[i] ?? 0])), left = new Set(men.filter(Boolean)); c.men = s.list.map((p) => { const no = by.get(p.key) ?? 0; left.delete(no); return no; }); for (const no of left) { const i = c.men.indexOf(0); if (i < 0) break; c.men[i] = no; } settle(f, c); }
  return s.list;
}
/** Everybody who is flesh and blood hears where he belongs now. */
function settle(f: FrontWar, c: Camp): void { const { list } = seatsOf(c), at = new Map(c.men.map((no, k) => [no, k])); for (const s of f.soldiers.values()) if (s.outpost === c.d.id && s.no) { const k = at.get(s.no); if (k !== undefined) belongs(s, list[k]!, k); } }
export function belongs(s: Soldier, p: Place, k: number): void {
  s.man = k; s.post = { x: p.x, z: p.z, yaw: p.yaw }; s.route = p.route ?? null; s.leg = 0; s.up = p.up; s.doing = p.doing === 'sit' ? 'sit' : null; s.rest = 0; delete s.errand; s.cover = { yaw: p.out, in: p.in, ...(p.doing === 'bow' ? { bow: true as const } : {}) };
}
const STRONG = [1, 1.1, 1.25, 1.5, 1.8] as const;
function soldier(f: FrontWar, c: Camp, no: number, k: number, p: Place, from: { x: number; z: number }): (zone: Zone) => NpcEntity {
  return (zone) => {
    const { d } = c, e = createNpc(zone.nextId(), 'guard', nameOfPerson(d.id, `${no}`), null, from.x, from.z, p.yaw, zone.collision, { body: p.doing === 'bow' ? 'ours.bow' : SOLDIER_BODIES[no % SOLDIER_BODIES.length]! }); e.worn = wornIn('crude'); if (p.doing === 'sit') e.doing = 'sit'; if (p.up !== undefined) { e.move.y += p.up; e.move.grounded = false; }
    const s = freshSoldier({ post: { x: p.x, z: p.z, yaw: p.yaw }, node: null, convoy: null, outpost: d.id, man: k, no, strong: STRONG[Math.min(4, Math.floor(warOf(f).posts[d.id]!.built)) as 0] }); belongs(s, p, k); s.leg = no % 4; f.soldiers.set(e.id, s); return giveRole(e, { job: 'soldier', node: placeBy(f, d), key: `${d.id}.${no}` });
  };
}
/** Of one outpost: the figures of a cell. `came`: where somebody with this number has come from, if he has just arrived. */
export function oursInCell(f: FrontWar, c: Camp, cx: number, cz: number, came: (no: number) => { x: number; z: number } | null): CellFigure[] {
  const s = seatsOf(c), here = (cx + 4096) * 8192 + cz + 4096, out: CellFigure[] = [], v = outpostLook(c.wire), y = yardOf(f.plan, c.d, 'ours', v);
  c.men.forEach((no, k) => { const p = s.list[k]; if (!no || !p) return; let cell = s.born.get(no); if (cell === undefined) s.born.set(no, cell = cellOf(p.x, p.z)); if (cell !== here) return; out.push({ key: `${c.d.id}.${no}`, make: (zone) => soldier(f, c, no, k, p, came(no) ?? p)(zone) }); });
  y.hands.forEach((h, i) => { if (h.from > v.level / 4 + 1e-6 || cellOf(h.x, h.z) !== here) return; const key = `${c.d.id}/hand.${i}.${h.look}`; out.push({ key, make: (zone) => { const e = createNpc(zone.nextId(), 'person', nameOfPerson(c.d.id, key), null, h.x, h.z, h.yaw, zone.collision, { body: h.look }); e.doing = h.doing; return giveRole(e, { job: 'folk', node: placeBy(f, c.d), key }); } }); });
  return out;
}
/** Nothing that eats people, and no herd, within so many metres of the barricade. */
const KEEPS_OFF_M = 62;
export function atOurLine(f: FrontWar, x: number, z: number, m: number): boolean {
  if (!f.war.front?.line) return false; const net = outpostNet(f.plan);
  for (const id in f.war.front.line) { const p = planOfWall(net, id); if (!p) continue; const dx = p.to.x - p.from.x, dz = p.to.z - p.from.z, t = Math.max(0, Math.min(1, ((x - p.from.x) * dx + (z - p.from.z) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(p.from.x + dx * t - x, p.from.z + dz * t - z) < m) return true; } return false;
}
/** So far from its fire somebody of an outpost may stand. */
export const REACH_M = 150;
export const lineLife = (f: FrontWar, came: (c: Camp, no: number) => { x: number; z: number } | null): LifeSource => ({
  id: 'our own line',
  cell(cx, cz) {
    const o = frontIn(f.zone); if (!o) return null; const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, figures: CellFigure[] = [];
    for (const c of o.camps.values()) if (isOurs(c) && Math.abs(c.d.x - x) < REACH_M + CELL_M / 2 && Math.abs(c.d.z - z) < REACH_M + CELL_M / 2) figures.push(...oursInCell(f, c, cx, cz, (no) => came(c, no)));
    return figures.length ? { figures } : null;
  },
  // Where an army stands nothing hungry comes out of the grass.
  owns: (x, z) => atOurLine(f, x, z, KEEPS_OFF_M),
});
export const isOurs = (c: Camp): boolean => (c.wire.by ?? c.wire.held) === 'ours';
export const stirOurs = (zone: Zone, c: Camp): void => stir(zone, c.d.x, c.d.z, REACH_M);
/** By number: who of an outpost is flesh and blood now. */
export function fleshOf(f: FrontWar): Map<OutpostId, { e: NpcEntity; s: Soldier }[]> { const m = new Map<OutpostId, { e: NpcEntity; s: Soldier }[]>(); for (const [id, s] of f.soldiers) { if (s.outpost === undefined || !s.no) continue; const e = f.zone.npcs.get(id); if (!e) continue; const l = m.get(s.outpost); if (l) l.push({ e, s }); else m.set(s.outpost, [{ e, s }]); } return m; }
