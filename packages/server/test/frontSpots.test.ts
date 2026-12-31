import { beforeAll, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { contHeight, contRoadDistance, contRoads, contSlope, regionAt, waterAt } from '@frontier/shared';
import { COUNTERS, FRONT_HOME, FRONT_PLAN, FRONT_WILDS, HALLS, HAUNTS, bordersOf, frontCell, inHaunt, settleFrontline, theDelves } from '@frontier/shared/frontline';
import { FRONT_SPOTS } from '../../shared/src/frontline/gear/spots.ts';
import { installRealLand } from '../src/world/land.ts';
import { onFoot } from './frontFeet.ts';

/** Whatever has coordinates of its own (haunts, dens, caves, ruins, war gates, caches, ore and plants, what stands by the roads) lies on the land as it is now: whoever lays the land anew sees here what has been left behind. */
let feet: ReturnType<typeof onFoot>;
beforeAll(() => { installRealLand(); settleFrontline(); feet = onFoot({ height: contHeight, water: waterAt }); }, 120_000);
interface P { readonly x: number; readonly z: number }
const off = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z), dry = (p: P): boolean => waterAt(p.x, p.z) === null, round = (p: P, r: number, n = 12): P[] => Array.from({ length: n }, (_, i) => ({ x: p.x + Math.sin((i * 2 * Math.PI) / n) * r, z: p.z + Math.cos((i * 2 * Math.PI) / n) * r }));
/** Metres to the middle of the nearest road, up to 200; a path may lead to somebody's door. (contRoadDistance knows only what lies close to one.) */
const road = (p: P): number => contRoads().reduce((m, w) => w.path ? m : w.points.reduce((k, q) => Math.min(k, off(q, p)), m), 200);
const lines = (): P[] => bordersOf(FRONT_PLAN).flatMap((b) => b.stretches.flatMap((s) => s.points));
/** Fought over: no ground for anything else. */
const fought = (p: P, r: number): string | undefined => FRONT_PLAN.nodes.find((n) => off(n, p) < n.r + r || n.camps.some((c) => off(c, p) < c.r + r + 20))?.name ?? FRONT_PLAN.pickets.find((q) => off(q, p) < q.r + r + 20)?.id;

describe('what has a spot of its own on this land', () => {
  it('haunts: everybody and everything in them on dry, level ground one gets to, away from roads, lines and places', () => {
    const bad: string[] = [], line = lines();
    for (const h of HAUNTS) {
      for (const [kind, r, a] of h.things) { const p = inHaunt(h, [r, a]); if (!dry(p) || contSlope(p.x, p.z, 4) > 0.3 || contRoadDistance(p.x, p.z) < 5) bad.push(`${h.id}: ${kind} at ${p.x.toFixed(0)} ${p.z.toFixed(0)}`); }
      for (const f of h.foes) for (const at of f.at) { const p = inHaunt(h, at); if (!dry(p) || !feet.reached(p.x, p.z) || contSlope(p.x, p.z, 3) > 0.4) bad.push(`${h.id}: ${f.enemy} at ${p.x.toFixed(0)} ${p.z.toFixed(0)}`); }
      const who = fought(h, h.r); if (who) bad.push(`${h.id} lies in ${who}`); if (line.some((q) => off(q, h) < h.r)) bad.push(`${h.id} lies in a line`);
      for (const w of FRONT_WILDS) if (off(w, h) < w.r + h.r) bad.push(`${h.id} lies in ${w.id}`); for (const o of HAUNTS) if (o !== h && off(o, h) < o.r + h.r + 60) bad.push(`${h.id} lies in ${o.id}`);
      for (const c of COUNTERS) if (off(c, h) < h.r + 30) bad.push(`${h.id}: a lookout sits in it`);
    }
    expect(bad).toEqual([]);
  });
  it('dens, ruins, war gates, caches and caves: one gets there, dry and level, off the roads and lines, each nearest to the place it belongs to', () => {
    const bad: string[] = [], line = lines();
    for (const w of FRONT_WILDS) {
      const r = /* the rock begins a few steps behind it */ w.kind === 'cave' ? 2.5 : w.r; if (!feet.reached(w.x, w.z)) bad.push(`${w.id}: nobody gets there`);
      for (const p of [w, ...round(w, r * 0.5), ...round(w, r)]) if (!dry(p) || contSlope(p.x, p.z, 4) > (w.kind === 'cave' ? 0.6 : 0.35)) { bad.push(`${w.id}: wet or steep at ${p.x.toFixed(0)} ${p.z.toFixed(0)}`); break; }
      if (road(w) < w.r + 40) bad.push(`${w.id} lies by a road`); if (line.some((q) => off(q, w) < w.r + 8)) bad.push(`${w.id} lies in a line`); const who = fought(w, w.r); if (who) bad.push(`${w.id} lies in ${who}`);
      const near = [...FRONT_PLAN.nodes].sort((a, b) => off(a, w) - off(b, w))[0]!; if (near.id !== w.near) bad.push(`${w.id} belongs to ${w.near}, but ${near.id} is nearer`);
      if (w.kind !== 'cave' && w.kind !== 'cache' && off(near, w) > 1000) bad.push(`${w.id} is ${off(near, w).toFixed(0)} m from its place`);
      for (const o of FRONT_WILDS) if (o !== w && off(o, w) < 200) bad.push(`${w.id} lies beside ${o.id}`);
      if (HALLS.some((h) => off(h.at, w) < 100)) bad.push(`${w.id} lies before a hall`);
    }
    for (const d of theDelves()) if (d.plan.bank < 2.6 || d.plan.cover < 1) bad.push(`${d.def.id}: the rock is not high enough (${d.plan.bank.toFixed(1)}, ${d.plan.cover.toFixed(1)})`);
    expect(bad).toEqual([]);
  });
  it('and are spread over the land: something of the wild within 1300 m of every place, nowhere a heap, and somebody can do the ones near the portal alone', () => {
    for (const n of FRONT_PLAN.nodes) expect(FRONT_WILDS.some((w) => off(w, n) < 1300), n.name).toBe(true);
    for (const w of FRONT_WILDS) expect(FRONT_WILDS.filter((o) => off(o, w) < 500).length, w.id).toBeLessThanOrEqual(5);
    const caves = theDelves(); expect(caves.filter((d) => d.people === 1).length).toBeGreaterThan(0); expect(caves.some((d) => d.people === 2)).toBe(true); for (const d of caves) if (off(d.def.wild, FRONT_HOME) < 1000) expect(d.people, d.def.id).toBe(1);
  });
  it('halls: level, dry ground before the door, and one gets there', () => {
    for (const h of HALLS) { expect(feet.reached(h.at.x, h.at.z), h.id).toBe(true); for (const p of round(h.at, 9)) { expect(dry(p), h.id).toBe(true); expect(contSlope(p.x, p.z, 4), h.id).toBeLessThan(0.35); } }
  });
  it('ore and plants: in their own country, dry, to be got at, and in nobody\'s camp', () => {
    const bad: string[] = [];
    for (const [c, by] of Object.entries(FRONT_SPOTS)) for (const [m, rows] of Object.entries(by)) for (const [n, x, z] of rows) {
      const p = { x, z }, say = (why: string): number => bad.push(`${m}_${n} at ${x}, ${z}: ${why}`);
      if (regionAt(x, z) !== c) say(`not in ${c}`); if (!dry(p)) say('under water'); if (!feet.reached(x, z)) say('nobody gets there'); if (contRoadDistance(x, z) < 3) say('in the road');
      if (HAUNTS.some((h) => off(h, p) < h.r) || FRONT_WILDS.some((w) => off(w, p) < w.r) || HALLS.some((h) => off(h.at, p) < 30)) say('in somebody\'s camp');
      if (frontCell(Math.floor(x / 64), Math.floor(z / 64)).clears.some((q) => off(q, p) < q.r)) say('in something that stands there');
    }
    expect(bad).toEqual([]);
  });
  it('by every road stands the one thing one remembers it by', () => {
    const bad: string[] = [], built = new Set<string>(); for (let x = -56; x < 72; x++) for (let z = -72; z < 66; z++) for (const q of frontCell(x, z).structures) built.add(q.kind);
    for (const w of FRONT_PLAN.lands.flatMap((l) => l.wayside)) if (!built.has(w.kind)) bad.push(`${w.a} ${w.b}: no room for ${w.kind}`);
    expect(bad).toEqual([]);
  });
});
