import { FRONTIER, NODES, NODE_IDS, TOWN_RADIUS, nodeAt, resolveCollisions, type NodeId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { die } from '../src/sim/combat/death.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import type { EnemyEntity } from '../src/sim/entities.ts';
import { nearbySafe } from '../src/sim/safe.ts';
import { isAsleep } from '../src/sim/systems/sleep.ts';
import type { LivingWorld } from '../src/world/living.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

function frontier(seed = 1): { a: Arena; w: LivingWorld } {
  const a = createArena(FRONTIER, seed);
  return { a, w: a.world.living! };
}
const forces = (a: Arena, id: NodeId, role: 'garrison' | 'commander'): EnemyEntity[] =>
  [...a.zone.enemies.values()].filter((e) => e.slot?.spawn.node === id && e.slot.spawn.role === role && e.state !== 'dead');
const slay = (a: Arena, s: SimPlayer, list: EnemyEntity[]): void => { for (const e of list) { e.credit.add(s.p.id); die(a.zone, e, s.p.id); } };
const heard = (w: LivingWorld): string[] => w.announcements.flatMap((m) => (m.t === 'chat' ? [m.text] : []));

describe('breaking a stronghold', () => {
  it('falls when the commander and 70% of the garrison are down, one level at a time', () => {
    const { a, w } = frontier();
    setNode(w, { node: 'broken_spire', stronghold: 2 });
    a.run(250_000);
    const s = a.join('warrior', NODES.broken_spire.x, NODES.broken_spire.z + 4);
    s.p.god = true;
    const garrison = forces(a, 'broken_spire', 'garrison');
    expect(garrison.length).toBeGreaterThan(8);
    const before = w.states.stonewake.xp;
    slay(a, s, garrison.slice(0, Math.floor(garrison.length * 0.5)));
    slay(a, s, forces(a, 'broken_spire', 'commander'));
    a.run(50);
    // Commander first is fine too: the rest has two minutes.
    expect(w.states.broken_spire.stronghold).toBe(2);
    expect(s.messages.some((m) => m.t === 'notice' && m.text.startsWith('The commander has fallen!'))).toBe(true);
    slay(a, s, forces(a, 'broken_spire', 'garrison').slice(0, Math.ceil(garrison.length * 0.25)));
    a.run(50);
    expect(w.states.broken_spire).toMatchObject({ owner: 'ai', stronghold: 1 });
    expect(heard(w)).toContain('The Keep at Broken Spire has been broken down to an Outpost!');
    expect(w.states.stonewake.xp - before).toBeCloseTo(80, 0);

    // A new, smaller garrison arrives once the players have left; then the last level falls.
    s.p.move.z += 120; a.zone.grid.update(s.p);
    a.run(330_000);
    expect(forces(a, 'broken_spire', 'commander')).toHaveLength(1);
    slay(a, s, forces(a, 'broken_spire', 'garrison'));
    slay(a, s, forces(a, 'broken_spire', 'commander'));
    a.run(100);
    expect(w.states.broken_spire).toMatchObject({ owner: 'neutral', stronghold: 0, tier: 0 });
    expect(heard(w)).toContain('Broken Spire has been liberated! Its ruins are free for settlers.');
    expect((w.people.broken_spire ?? []).map((id) => a.zone.npcs.get(id)!.role)).toContain('elder');
    expect(forces(a, 'broken_spire', 'garrison')).toEqual([]);
  });

  it('a commander alone does not bring the walls down, and the chance passes', () => {
    const { a, w } = frontier();
    const s = a.join('warrior', NODES.broken_spire.x, NODES.broken_spire.z + 4);
    s.p.god = true;
    slay(a, s, forces(a, 'broken_spire', 'commander'));
    a.run(121_000, () => { for (const e of a.zone.enemies.values()) e.threat.entries.clear(); });
    slay(a, s, forces(a, 'broken_spire', 'garrison'));
    a.run(50);
    expect(w.states.broken_spire.stronghold).toBe(1);
  });

  it('the Heartland can be beaten, never broken', () => {
    const { a, w } = frontier();
    const s = a.join('warrior', 0, -100);
    s.p.god = true;
    slay(a, s, forces(a, 'cinder_throne', 'garrison'));
    slay(a, s, forces(a, 'cinder_throne', 'commander'));
    a.run(100);
    expect(w.states.cinder_throne).toMatchObject({ owner: 'ai', stronghold: 3 });
    // No map shows this, so it comes as a notice too.
    expect(w.announcements.some((m) => m.t === 'notice' && m.text.includes('has been slain'))).toBe(true);
    for (const wish of [{ owner: 'player' as const }, { stronghold: 0 as const }, { ruined: true }, { tier: 4 as const }]) setNode(w, { node: 'cinder_throne', ...wish });
    expect(w.states.cinder_throne).toMatchObject({ owner: 'ai', stronghold: 3, tier: 0, ruined: false });
  });
});

describe('safe ground', () => {
  it('no enemy ever stands in a town, and players inside are never noticed', () => {
    const { a, w } = frontier();
    const s = a.join('mage', NODES.dawnhold.x, NODES.dawnhold.z + 20);
    for (const e of a.zone.enemies.values()) if (nodeAt(e.home.x, e.home.z) === 'dawnhold') e.home = { x: NODES.dawnhold.x + 10, z: NODES.dawnhold.z + 22 };
    a.run(60_000, () => {
      for (const e of a.zone.enemies.values()) if (!isAsleep(a.zone, e)) {
        const c = nearbySafe(a.zone, e.move.x, e.move.z, 0);
        expect(c === undefined || !c.town || Math.hypot(e.move.x - c.x, e.move.z - c.z) >= c.r - 1e-6).toBe(true);
      }
    });
    expect(s.p.engaged).toBe(false);
    expect(s.p.hp).toBe(s.p.stats.maxHp);
    expect(w.zone.safe.filter((c) => c.town).map((c) => c.r)).toEqual([TOWN_RADIUS[1]]);
  });

  it('guards finish whoever follows a player to the gate, and nobody profits', () => {
    const { a } = frontier();
    const guard = [...a.zone.npcs.values()].find((e) => e.role === 'guard' && e.node === 'dawnhold')!;
    const out = Math.atan2(guard.move.x - NODES.dawnhold.x, guard.move.z - NODES.dawnhold.z);
    const s = a.join('ranger', guard.move.x + Math.sin(out) * 10, guard.move.z + Math.cos(out) * 10);
    const e = [...a.zone.enemies.values()].find((x) => x.slot?.spawn.node === 'dawnhold' && x.def.id === 'skirmisher')!;
    e.move.x = s.p.move.x + Math.sin(out) * 6; e.move.z = s.p.move.z + Math.cos(out) * 6;
    e.home = { x: e.move.x, z: e.move.z };
    a.zone.grid.update(e);
    addThreatTo(a.zone, e, s.p.id, 5);
    s.walkTo(NODES.dawnhold.x, NODES.dawnhold.z);
    a.run(12_000, () => e.state === 'dead');
    expect(e.state).toBe('dead');
    expect(a.events('fire').some((f) => f.src === guard.id && f.target === e.id)).toBe(true);
    expect(a.events('xp')).toEqual([]);
    expect(e.loot).toBeNull();
  });

  it('chasers lose interest at once when their prey reaches town', () => {
    const { a, w } = frontier();
    for (const id of w.people.dawnhold ?? []) if (a.zone.npcs.get(id)?.role === 'guard') a.zone.npcs.delete(id);
    const s = a.join('warrior', NODES.dawnhold.x + 30, NODES.dawnhold.z);
    const e = [...a.zone.enemies.values()].find((x) => x.slot?.spawn.node === 'dawnhold' && x.def.id === 'cultist')!;
    e.move.x = NODES.dawnhold.x + 38; e.move.z = NODES.dawnhold.z; e.home = { x: e.move.x, z: e.move.z };
    a.zone.grid.update(e);
    addThreatTo(a.zone, e, s.p.id, 5);
    a.run(600);
    s.p.move.x = NODES.dawnhold.x + 15;
    const hp = s.p.hp;
    a.run(300);
    const before = s.p.hp;
    a.run(4000, () => e.state === 'evade');
    expect(e.state).toBe('evade');
    expect(before).toBeLessThanOrEqual(hp);
    expect(s.p.hp).toBe(before);
  });
});

describe('respawn', () => {
  it('brings the dead back at the nearest waystone that is not in enemy hands or ruins', () => {
    const { a, w } = frontier();
    const s = a.join('mage', NODES.broken_spire.x, NODES.broken_spire.z + 40);
    die(a.zone, s.p, null);
    s.do({ t: 'respawn' });
    a.run(50);
    const at = nodeAt(s.p.move.x, s.p.move.z)!;
    expect(NODE_IDS.filter((id) => w.states[id].owner !== 'ai')).toContain(at);
    expect(['stonewake', 'highmoor', 'ashen_ford', 'grimwatch']).toContain(at);
    setNode(w, { node: at, ruined: true });
    s.p.move.x = NODES.broken_spire.x; s.p.move.z = NODES.broken_spire.z + 40;
    die(a.zone, s.p, null);
    s.do({ t: 'respawn' });
    a.run(50);
    expect(nodeAt(s.p.move.x, s.p.move.z)).not.toBe(at);
    expect(s.p.auras.map((x) => x.id)).toEqual(['spawn_shield']);
  });
});

describe('scale', () => {
  it('simulates only what players can see, and wakes it before they do', () => {
    const { a } = frontier();
    const s = a.join('mage', 0, 100);
    a.run(1000);
    const awake = [...a.zone.enemies.values()].filter((e) => !isAsleep(a.zone, e));
    expect(awake.length).toBeGreaterThan(0);
    expect(awake.length).toBeLessThan(a.zone.enemies.size / 2);
    for (const e of a.zone.enemies.values()) if (Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) < 62) expect(isAsleep(a.zone, e)).toBe(false);
    for (const e of a.zone.enemies.values()) {
      const p = resolveCollisions(a.zone.collision, e.move.x, e.move.z, e.radius);
      expect(Math.hypot(p.x - e.move.x, p.z - e.move.z), `${e.def.id} at ${e.home.x.toFixed(0)},${e.home.z.toFixed(0)}`).toBeLessThan(0.02);
    }
  });

  it('stays far inside the tick budget with 25 players spread over the map', () => {
    const { a, w } = frontier();
    for (const id of ['ashen_ford', 'grimwatch'] as NodeId[]) setNode(w, { node: id, stronghold: 3 });
    const players = Array.from({ length: 25 }, (_, i) => {
      const n = NODES[NODE_IDS[i % 9]!], ang = i * 1.7;
      const s = a.join((['warrior', 'mage', 'ranger'] as const)[i % 3]!, n.x + Math.sin(ang) * 48, n.z + Math.cos(ang) * 48);
      s.p.god = true;
      return s;
    });
    a.run(130_000);
    const times: number[] = [];
    let last = performance.now();
    a.run(20_000, () => {
      const now = performance.now();
      times.push(now - last);
      last = now;
      for (const s of players) if (a.zone.rng() < 0.05) { const h = a.zone.rng() * 6.28; s.input.mx = Math.sin(h); s.input.mz = Math.cos(h); }
    });
    times.sort((x, y) => x - y);
    expect(a.zone.enemies.size).toBeGreaterThan(150);
    expect(times[Math.floor(times.length * 0.95)]!).toBeLessThan(12);
  });
});
