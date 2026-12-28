import { describe, expect, it } from 'vitest';
import { BOOKS, CONTINENT, FOOTPRINTS, collisionForZone, contHeight, planOf, resolveCollisions, settleRealm, townPieces, wondersOf, type Structure } from '@frontier/shared';
import { findsNear } from '../../shared/src/finds/defs.ts';
import { beyondBox, sizeOf } from '../../shared/src/realm/boxes.ts';
import { realmCell } from '../../shared/src/realm/cell.ts';
import { dry } from '../../shared/src/realm/ground.ts';
import { HEARTS } from '../../shared/src/realm/hearts.ts';
import { installRealLand } from '../src/world/land.ts';

installRealLand(); settleRealm();
/** Every country whose places have a large thing of their own (realm/wonders/). */
const COUNTRIES = BOOKS.flatMap((b) => { const plan = planOf(b.id)!, all = wondersOf(plan); return all.length ? [{ id: b.id, plan, all }] : []; }), world = collisionForZone(CONTINENT), CELL = 64;
/** Known for having nothing. */
const BARE: ReadonlySet<string> = new Set(['sallowfen:the_bar']);
const solid = (s: Structure): boolean => { const { k } = FOOTPRINTS[s.kind]; return k === 'box' || k === 'circle'; };

it('Hollowdown is one of them', () => expect(COUNTRIES.map((c) => c.id)).toContain('hollowdown'));
describe.each(COUNTRIES)('what each place in $id is known for', ({ plan, all }) => {
  it('every place with a heart has its large thing, and it stands in the land for whoever asks', () => {
    // Also not two of it, because an ordinary ground happens to have the name of a middle.
    expect(plan.hearts.map((h) => h.area).sort()).toEqual([...new Set(plan.hearts.map((h) => h.area))].sort());
    expect(all.map((w) => w.area).sort()).toEqual(plan.hearts.map((h) => h.area).filter((a) => !BARE.has(a)).sort());
    for (const w of all) for (const p of w.pieces.filter((q) => q.kind !== 'limb')) {
      expect(townPieces(Math.floor(p.x / CELL), Math.floor(p.z / CELL)), `${w.area}: ${p.kind}`).toContainEqual(p);
      expect(dry(p.x, p.z), `${w.area}: ${p.kind} stands in the water`).toBe(true);
    }
  });
  it('nobody is walled in: people, chests, finds and foes stand beside it', () => {
    for (const w of all) {
      const x0 = Math.floor(w.middle.x / CELL), z0 = Math.floor(w.middle.z / CELL), who: { x: number; z: number; what: string }[] = [];
      for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const c = realmCell(x0 + i, z0 + k); for (const s of c.spawns) who.push({ x: s.x, z: s.z, what: s.enemy }); for (const v of [...c.villagers, ...c.guards, ...c.chests, ...c.things]) who.push({ x: v.x, z: v.z, what: 'somebody' }); for (const id of c.people) who.push({ ...planOf(id.slice(0, id.indexOf(':')) as typeof plan.region)!.people.get(id)!, what: id }); }
      for (const f of findsNear(w.middle.x, w.middle.z, 70)) who.push({ x: f.x, z: f.z, what: `find ${f.kind}` });
      for (const p of w.pieces) { if (!solid(p)) continue; const round = FOOTPRINTS[p.kind].k === 'circle', size = sizeOf(p.kind, p.s); for (const q of who) expect(round ? Math.hypot(q.x - p.x, q.z - p.z) - size.hx : beyondBox({ x: p.x, z: p.z, yaw: p.yaw, ...size }, q.x, q.z), `${w.area}: ${q.what} and ${p.kind}`).toBeGreaterThan(0.3); }
    }
  });
  it('from the way in one comes on foot to where there is something to do, also through the hedges', () => {
    const STEP = 0.8, R = 0.45;
    for (const w of all) {
      const h = plan.hearts.find((o) => o.area === w.area)!, gate = (HEARTS as Record<string, { gates?: readonly (readonly number[])[] }>)[w.name]?.gates?.[0] ?? [0, 30], c = Math.cos(w.yaw), s = Math.sin(w.yaw), from = { x: w.middle.x + gate[0]! * 1.1 * c + gate[1]! * 1.1 * s, z: w.middle.z - gate[0]! * 1.1 * s + gate[1]! * 1.1 * c };
      const free = (x: number, z: number): boolean => { const q = resolveCollisions(world, x, z, R); return Math.hypot(q.x - x, q.z - z) < 0.2; };
      const seen = new Set<string>(['0,0']), next: [number, number][] = [[0, 0]]; let near = Infinity;
      while (next.length && near > 2) { const [i, k] = next.shift()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const u = i + a, v = k + b, key = `${u},${v}`, x = from.x + u * STEP, z = from.z + v * STEP; if (seen.has(key) || Math.hypot(x - h.x, z - h.z) > 90) continue; seen.add(key); if (!free(x, z)) continue; if (Math.abs(contHeight(x, z) - contHeight(x - a * STEP, z - b * STEP)) > STEP * 1.4) continue; near = Math.min(near, Math.hypot(x - h.x, z - h.z)); next.push([u, v]); } }
      expect(near, `${w.area}: nobody gets to the middle`).toBeLessThan(2.6);
    }
  });
});
