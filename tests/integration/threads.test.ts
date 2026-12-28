import { HOLDS } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { HIGHER, pageLegs, tooStrong } from '../../scripts/settle/threads.ts';

beforeAll(() => { installRealLand(); });

describe('the way of the pages', () => {
  it('is one the arrow knows, from each stop to the next', () => {
    expect(pageLegs().length).toBeGreaterThan(100); expect(pageLegs().filter((l) => l.way.length < 2).map((l) => `${l.region} ${l.page}: ${l.name}`)).toEqual([]);
  }, 200_000);
  it('leads past no hold of the Host that is much too strong for whoever is on it', () => {
    expect(HOLDS.flatMap((h) => { const l = tooStrong(h); return l ? [`${h.id} (${h.level}) stands on the way of ${l.region} ${l.page}, ${l.name} (${l.level} and ${HIGHER})`] : []; })).toEqual([]);
    // It asks the garrison itself: one of level 50 on the first stretch of all is found.
    const { way, level } = pageLegs()[0]!, at = way[Math.floor(way.length / 2)]!, gate = HOLDS.find((h) => h.kind === 'toll')!;
    expect(tooStrong({ ...gate, x: at.x, z: at.z, level: 50 })).toMatchObject({ level });
  }, 200_000);
});
