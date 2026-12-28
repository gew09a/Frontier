import { describe, expect, it } from 'vitest';
import { ENEMIES, dungeonZone, onSheet, playedOf, sheetOfTier, type DungeonDef } from '@frontier/shared';
import { DEF } from '../../shared/test/valley.ts';
import { callHound, houndOf } from '../src/sim/combat/companions.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { createEnemy, type EnemyEntity, type NpcEntity, type PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import { addEntity, type Zone } from '../src/sim/zone.ts';
import { createLife } from '../src/world/instances/life.ts';

/** The hound where heights count: it bites nobody over an edge, and stands beside its owner and not in the water below him. */
type At = readonly [number, number];
const walk = sheetOfTier(DEF, 'walk'), stair = sheetOfTier(DEF, 'stair');
function out(at: At): { zone: Zone; p: PlayerEntity; hound(): NpcEntity; run(ms: number, each?: () => void): void; foe(at: At): { e: EnemyEntity; pin(): void } } {
  const def: DungeonDef = playedOf({ ...DEF, packs: [], rooms: [...DEF.rooms] }), world = createWorld([dungeonZone(def)], 3, 1000), zone = world.startZone; zone.dungeon = createLife(zone, def); zone.safe = [];
  const p = spawnPlayer(zone, 'Anna', 'ranger'), run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
  setLevel(zone, p, 14); recalcStats(p); p.god = true; teleportPlayer(zone, p, at[0], at[1], 0); run(100);
  return {
    zone, p, run, hound: () => houndOf(zone, p)!,
    foe([x, z]) {
      const e = createEnemy(zone.nextId(), { ...ENEMIES['drowned_brother']!, aggroRadius: 0 }, 14, x, z, 0, 0, null, zone.collision); addEntity(zone, e); e.stats.maxHp = e.hp = 1e6;
      const y = e.move.y; return { e, pin: () => { e.move.x = x; e.move.z = z; e.move.y = y; } };
    },
  };
}
/** How often it bites within five seconds, while its owner does nothing but look on. */
function bites(from: At, to: At): number {
  const w = out(from), { e, pin } = w.foe(to), stay = { ...w.p.move }; callHound(w.zone, w.p); w.p.target = e.id; w.p.self.auto = true;
  let n = 0, was = e.hp; w.run(5000, () => { pin(); Object.assign(w.p.move, stay); w.p.nextSwingAt = w.zone.now + 5000; if (e.hp < was) n++; was = e.hp; });
  return n;
}

describe('the hound at an edge', () => {
  it('bites whoever stands on its level', () => { expect(bites([4, 5], [4, 7.5])).toBeGreaterThan(1); expect(bites([-26, 18], [-24.4, 20.2])).toBeGreaterThan(1); });
  it('bites nobody eight metres above it', () => { expect(bites([-16.2, -10], [-18.3, -10])).toBe(0); });
  it.each([['a bridge three metres wide', [onSheet(4, walk), -6]], ['a winding stair', [onSheet(75 + 5.2, stair), -60 + 0.6]]] as const)('stands beside its owner on %s, whichever way he looks', (_, at) => {
    for (let k = 0; k < 8; k++) {
      const w = out(at); w.p.move.yaw = (k * Math.PI) / 4; const stay = { ...w.p.move }; callHound(w.zone, w.p);
      w.run(4000, () => { Object.assign(w.p.move, stay); });
      expect(Math.abs(w.hound().move.y - w.p.move.y), `looking ${k * 45}°`).toBeLessThan(2); expect(Math.hypot(w.hound().move.x - w.p.move.x, w.hound().move.z - w.p.move.z)).toBeLessThan(4);
    }
  });
  it('comes back up when it has fallen off', () => {
    const w = out([onSheet(4, walk), -6]), stay = { ...w.p.move }; callHound(w.zone, w.p); w.run(300);
    const h = w.hound(); h.move.z = -6; h.move.x = 14; h.move.y = w.zone.collision.height(14, -6); expect(Math.abs(h.move.y - w.p.move.y)).toBeGreaterThan(3);
    w.run(6000, () => { Object.assign(w.p.move, stay); }); expect(Math.abs(w.hound().move.y - w.p.move.y)).toBeLessThan(2);
  });
});
