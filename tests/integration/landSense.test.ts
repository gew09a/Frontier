import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, COVER, MANNERS, arrivalsIn, bareAlong, holdOn, planOf, settleRealm, tilledIn, wondersOf, type RegionId, type Trouble } from '@frontier/shared';
import { coverKinds, coverOf } from '../../packages/client/src/render/env/continent/footroom.ts';
import { landDrawn, landTroubles } from '../../packages/client/src/render/env/continent/sense.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/** The continent makes sense outside its towns: shared/realm/sense.ts sees to it, this looks at the pictures. `npx tsx scripts/sense/land.ts --list` says what and where, for every country and rule. */
beforeAll(() => { installRealLand(); settleRealm(); }, 200_000);
const say = (t: Trouble): string => `${t.rule} ${t.what} at ${t.x.toFixed(0)}/${t.z.toFixed(0)}: ${t.say}`;

describe.each(BOOKS.map((b) => b.id))('%s', (id: RegionId) => {
  it('has nothing in its roads and tracks, and its boats on the water', () => {
    expect(landTroubles(id, landDrawn(id), new Set(['road', 'house', 'gate', 'dry', 'deck', 'posts', 'wet'])).map(say)).toEqual([]);
  }, 90_000);
});
/** Two countries thoroughly, one of hills and one of water: the rules are the same everywhere. */
describe.each(['hollowdown', 'sallowfen'] as const)('%s, thing by thing', (id) => {
  it('has nothing that runs into anything else, hangs in the air or has sunk into the ground', () => {
    const all = landTroubles(id, landDrawn(id), new Set(['clip', 'floats', 'sunk']));
    expect(all.filter((t) => t.much > 0.5).map(say)).toEqual([]); expect(all.length, all.map(say).join('\n')).toBeLessThan(9);
  }, 240_000);
});
/** Whoever changes a model changes how much room it takes: `npx tsx scripts/sense/cover.ts` measures it again. */
it('knows how much ground every kind of thing covers', () => {
  const off = coverKinds().flatMap((k) => { const is = coverOf(k, true), said = COVER[k] ?? [0, 0, 0, 0], by = Math.max(...is.map((v, i) => Math.abs(v) - Math.abs(said[i]!))); return by > 0.25 ? [`${k} reaches ${by.toFixed(2)} m farther than sense/cover.ts says`] : []; });
  expect(off).toEqual([]);
}, 240_000);
/** The first four hundred metres of a country, and two hundred of the open country before a town: `npx tsx scripts/sense/arrivals.ts --list`. */
it('says at every border whose land this is, and has something to see along the roads from there', () => {
  const unmarked: string[] = [], bare: string[] = [], towns = BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => (p.hub ? [{ x: p.hub.square.x, z: p.hub.square.z, r: p.hub.r }] : []))), tilled = tilledIn(BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => (p.hub ? [p.hub] : [])))); let ways = 0;
  for (const { id } of BOOKS) {
    const plan = planOf(id)!, things = [...plan.structures, ...plan.planted, ...plan.people.values(), ...wondersOf(plan).flatMap((w) => w.pieces)], marks = plan.structures.filter((s) => s.kind === MANNERS[id].mark);
    for (const a of arrivalsIn(id, [...plan.places.values()].flatMap((p) => (p.hub ? [{ x: p.hub.square.x, z: p.hub.square.z, r: p.hub.r }] : [])))) {
      ways++; const at = a.pts[0]!, name = `${a.from ? `${a.from} > ${id}` : `${id}, out of town`} at ${at.x.toFixed(0)}/${at.z.toFixed(0)}`, { most, from } = bareAlong(a, [...things, ...a.pts.filter((q) => tilled(q.x, q.z, 20))]);
      // Right before a town its gate says so, and the Host lets nobody put anything up before its walls.
      if (a.from && a.pts.length > 25 && !a.pts.slice(0, 10).some((q) => holdOn(q.x, q.z, 24)) && !towns.some((t) => Math.hypot(t.x - at.x, t.z - at.z) < t.r + 76) && !marks.some((s) => a.pts.slice(0, 11).some((q) => Math.hypot(s.x - q.x, s.z - q.z) < 12))) unmarked.push(name);
      if (most > 60) bare.push(`${name}: ${most} m from ${from}`);
    }
  }
  expect(unmarked).toEqual([]); expect(ways).toBeGreaterThanOrEqual(150); expect(bare.length, bare.join('\n')).toBeLessThan(9);
}, 120_000);
