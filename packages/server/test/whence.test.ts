import { ENEMIES, lineOfSightBlocked, type Collider, type ZoneDef } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { whence } from '../src/sim/whence.ts';

/** Whoever comes back does not appear in front of anybody. */
const wall = (x: number, z: number, hx: number, hz: number): Collider => ({ k: 'box', x, z, hx, hz, yaw: 0, h: 6, tag: 'wall' }) as Collider;
const field = (colliders: Collider[], spawns: Parameters<typeof emptyField>[0]): ZoneDef => ({ ...emptyField(spawns, 200), colliders });

describe('where somebody comes from who comes back', () => {
  const at = { x: 0, z: 0 };
  it('is behind something, out of everybody\'s sight, with a way home from there', () => {
    const a = createArena(field([wall(18, 0, 1, 12)], [{ enemy: 'wolf', x: 0, z: 0, roam: 4 }]));
    a.join('warrior', -30, 0);
    let hidden = 0;
    for (let seed = 1; seed < 60; seed++) {
      const w = whence(a.zone, ENEMIES.wolf, at.x, at.z, 4, seed);
      if (!w) continue;
      hidden++;
      expect(w.rises).toBe(false);
      expect(lineOfSightBlocked(a.zone.collision, -30, 0, w.x, w.z)).toBe(true);
      expect(Math.hypot(w.x + 30, w.z)).toBeGreaterThan(27); expect(Math.hypot(w.x, w.z)).toBeLessThanOrEqual(44);
    }
    // Behind one wall in the open there is not always a place in sixteen tries, but mostly.
    expect(hidden).toBeGreaterThan(20);
  });
  it('is where he belongs when nobody looks, and out of the ground for what lives there', () => {
    const a = createArena(field([], [{ enemy: 'wolf', x: 0, z: 0, roam: 4 }]));
    expect(whence(a.zone, ENEMIES.wolf, 0, 0, 4, 7)).toBeNull();
    a.join('warrior', -30, 0);
    expect(whence(a.zone, ENEMIES.skeleton, 0, 0, 4, 7)).toEqual({ x: 0, z: 0, rises: true });
    // Bare ground, nothing to come from: he is simply there.
    expect(whence(a.zone, ENEMIES.wolf, 0, 0, 4, 7)).toBeNull();
  });
  it('takes nothing from the timing: he is back when he is due, belongs where he did, and walks there', () => {
    const a = createArena(field([wall(18, 0, 1, 12)], [{ enemy: 'wolf', x: 0, z: 0, roam: 3 }]));
    a.join('warrior', -34, 0);
    a.run(200);
    const first = [...a.zone.enemies.values()][0]!;
    expect(Math.hypot(first.move.x, first.move.z)).toBeLessThan(3.5);
    removeEntity(a.zone, first.id); a.zone.slots[0]!.entityId = null; a.zone.slots[0]!.respawnAt = a.now + 1000;
    a.run(1100);
    const next = [...a.zone.enemies.values()][0]!;
    expect(next).toBeDefined(); expect(next.home).toEqual({ x: 0, z: 0 });
    let near = Infinity;
    a.run(60_000, () => { near = Math.min(near, Math.hypot(next.move.x, next.move.z)); });
    expect(near).toBeLessThan(3.5);
  }, 30_000);
});
