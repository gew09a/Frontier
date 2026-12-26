import { ENEMIES, regionAt } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createLarder } from '../src/game/larder.ts';

describe('bodies made ahead of time', () => {
  it('are those of the country one is in, each kind once, one at a time while somebody plays', () => {
    const at: { zone: 'briarvale' | 'continent'; x: number; z: number } = { zone: 'briarvale', x: 172, z: 268 }, made: string[] = [], l = createLarder(() => at, (k) => { made.push(k); });
    l.idle(); expect(made).toHaveLength(0);
    for (let i = 0; i < 80; i++) l.idle();
    // Beside Greymaw's den he and his pack come first.
    expect(made).toHaveLength(2); expect(made).toContain('greymaw');
    while (!l.work(5)); expect(made.length).toBeGreaterThan(25); expect(new Set(made).size).toBe(made.length);
    const home = made.length;
    at.zone = 'continent'; at.x = -2600; at.z = 1500;
    while (!l.work(5)); const region = regionAt(at.x, at.z)!, kinds = Object.keys(ENEMIES).filter((k) => k.startsWith(`${region}:`));
    expect(kinds.length).toBeGreaterThan(5); expect(made.slice(home)).toEqual(expect.arrayContaining(kinds)); expect(new Set(made).size).toBe(made.length);
  });
});
