import { NODES, NODE_IDS, TOWN_RADIUS, nodePoints, refugeRadius, siegeCamps, marchRoute, type NodeId, type NodeTier } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { setSiege } from '../src/world/siege.ts';
import { besieged, notices, type Field } from './siegeField.ts';
import type { SimPlayer } from '../../../tests/bots/arena.ts';

/** A damaged town is a dangerous town. */
const from = (id: NodeId, e: { move: { x: number; z: number } }): number => Math.hypot(e.move.x - NODES[id].x, e.move.z - NODES[id].z);
const safeRadius = (f: Field, id: NodeId): number => f.a.zone.safe.find((c) => c.node === id)!.r;
const inside = (f: Field, id: NodeId): number => [...f.a.zone.enemies.values()].filter((e) => e.state !== 'dead' && from(id, e) < TOWN_RADIUS[2]!).length;
function place(f: Field, s: SimPlayer, x: number, z: number): void { s.p.move.x = x; s.p.move.z = z; f.a.zone.grid.update(s.p); }

/** The siege stands still at this meter; the bystander is awake and does nothing about it. */
function hold(f: Field, meter: number, ms: number, each?: () => boolean | void): void {
  f.a.run(ms, () => { f.s.record.meter = meter; for (const { p } of f.team) p.lastInputAt = f.a.now; return each?.(); });
}

describe('the safe ground of a besieged town', () => {
  it('is whole while the town stands, its inner half when it burns, and the waystone when it is breached', () => {
    for (const tier of [1, 2, 3, 4] as NodeTier[]) {
      expect([0, 1].map((d) => refugeRadius(tier, d as 0 | 1))).toEqual([TOWN_RADIUS[tier], TOWN_RADIUS[tier]]);
      expect(refugeRadius(tier, 2)).toBe(TOWN_RADIUS[tier]! / 2);
      expect(refugeRadius(tier, 3)).toBe(9);
    }
    // Whoever comes back to life, looks for the elder or opens the storehouse does it in safety.
    for (const id of NODE_IDS) { const n = NODES[id], { respawn, giver, storehouse } = nodePoints(id); for (const p of [respawn, giver, storehouse]) expect(Math.hypot(p.x - n.x, p.z - n.z) + (p === respawn ? 1.5 : 0), id).toBeLessThan(9); }
  });

  it.each([['millbrook', -50, 14.25], ['stonewake', -80, 9]] as const)('%s at meter %i: soldiers come through the gate and find whoever stands in the street', (id, meter, r) => {
    const f = besieged(1, 1, id), s = f.team[0]!;
    f.a.run(1000);
    expect(safeRadius(f, id)).toBe(TOWN_RADIUS[2]);
    setSiege(f.w, f.s.record.id, { day: 6, meter });
    f.a.run(100);
    expect(safeRadius(f, id)).toBe(r);
    expect(notices(s).at(-1)).toMatch(meter < -70 ? /breached/ : /burning/);
    // On the main street, half way between what is safe and the gate.
    const route = marchRoute(id, f.s.record.fromNodeId, 2, 17), at = route.at(-1)!;
    place(f, s, at.x, at.z);
    let hurt = 0;
    const since = f.a.now;
    hold(f, meter, 300_000, () => { if (s.p.hp < s.p.stats.maxHp) hurt = f.a.now - since; return hurt > 0; });
    console.log(`${id}, ${meter}: first blood in the street after ${(hurt / 1000).toFixed(0)} s`);
    expect(hurt).toBeGreaterThan(0);

    // At the waystone nobody is touched, however long it goes on and however close they come.
    s.p.hp = s.p.stats.maxHp;
    s.p.state = 'idle';
    const home = nodePoints(id).respawn;
    place(f, s, home.x, home.z);
    let closest = Infinity;
    hold(f, meter, 5000);
    s.p.hp = s.p.stats.maxHp;
    hold(f, meter, 300_000, () => { for (const e of f.a.zone.enemies.values()) if (e.state !== 'dead') closest = Math.min(closest, from(id, e)); });
    expect(s.p.hp).toBe(s.p.stats.maxHp);
    expect(closest).toBeGreaterThanOrEqual(r);
    expect(closest).toBeLessThan(TOWN_RADIUS[2]!);
  }, 60_000);

  it('grows back when the meter does, but only over cleared streets', () => {
    const f = besieged(2, 1), id = 'millbrook';
    setSiege(f.w, f.s.record.id, { day: 6, meter: -80 });
    hold(f, -80, 300_000, () => inside(f, id) >= 2);
    expect(inside(f, id)).toBeGreaterThanOrEqual(2);
    let jumps = 0, grewOver = 0, before = new Map<number, { x: number; z: number }>();
    hold(f, 0, 180_000, () => {
      const r = safeRadius(f, id);
      for (const e of f.a.zone.enemies.values()) {
        const old = before.get(e.id);
        if (e.state !== 'dead' && r > 28 && from(id, e) < r - 0.01) grewOver++;
        if (old && Math.hypot(old.x - e.move.x, old.z - e.move.z) > 1) jumps++;
      }
      before = new Map([...f.a.zone.enemies.values()].map((e) => [e.id, { x: e.move.x, z: e.move.z }]));
      return r === TOWN_RADIUS[2];
    });
    expect(safeRadius(f, id)).toBe(TOWN_RADIUS[2]);
    expect({ jumps, grewOver }).toEqual({ jumps: 0, grewOver: 0 });
    f.a.run(50);
    expect(notices(f.team[0]!).at(-1)).toMatch(/streets of Millbrook have been cleared/);
  }, 60_000);
});

describe('Dawnhold', () => {
  it('is out of reach of an Outpost and within reach of a Keep, and its siege works like any other', () => {
    expect(() => besieged(1, 0, 'dawnhold')).toThrow('close enough');
    const g = besieged(1, 1, 'dawnhold', (w) => setNode(w, { node: 'broken_spire', stronghold: 2 })), { record } = g.s;
    expect(record.fromNodeId).toBe('broken_spire');
    setSiege(g.w, record.id, { day: 6, meter: -50 });
    // Not one camp in the middle of the place where people enter the world.
    for (const c of siegeCamps(record)) expect(Math.hypot(c.x - NODES.dawnhold.x, c.z - NODES.dawnhold.z)).toBeGreaterThan(TOWN_RADIUS[2]! + 8);
    let marchers = 0;
    hold(g, -50, 180_000, () => { marchers = [...g.a.zone.enemies.values()].filter((e) => e.march && e.state !== 'dead' && from('dawnhold', e) < TOWN_RADIUS[2]!).length; return marchers > 0; });
    expect(marchers).toBeGreaterThan(0);
  }, 60_000);
});
