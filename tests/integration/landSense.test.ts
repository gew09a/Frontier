import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, COVER, settleRealm, type RegionId, type Trouble } from '@frontier/shared';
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
    expect(all.filter((t) => t.much > 0.45).map(say)).toEqual([]); expect(all.length, all.map(say).join('\n')).toBeLessThan(9);
  }, 240_000);
});
/** Whoever changes a model changes how much room it takes: `npx tsx scripts/sense/cover.ts` measures it again. */
it('knows how much ground every kind of thing covers', () => {
  const off = coverKinds().flatMap((k) => { const is = coverOf(k), said = COVER[k] ?? [0, 0, 0, 0], by = Math.max(...is.map((v, i) => Math.abs(v) - Math.abs(said[i]!))); return by > 0.2 ? [`${k} reaches ${by.toFixed(2)} m farther than sense/cover.ts says`] : []; });
  expect(off).toEqual([]);
}, 120_000);
