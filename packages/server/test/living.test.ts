import { emptyGear, FRONTIER, NODES, NODE_IDS, TOWN_RADIUS, collisionForZone, frontierColliders, initialNodeStates, nodePoints, resolveCollisions, type NodeId, type NodeTier, type StrongholdLevel, type WireNode } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { spawnCharacter } from '../src/sim/world.ts';
import type { LoadedCharacter } from '../src/db/state.ts';
import { giveNodeXp } from '../src/world/growth.ts';
import { advanceDays, saveAll, settle, type LivingWorld } from '../src/world/living.ts';
import { canLeave } from '../src/world/reach.ts';
import { EMPTY_QUESTS, type WorldSnapshot, type WorldStore } from '../src/world/types.ts';
import { NO_TALES } from '../src/world/vale/tales.ts';
import { createArena, type Arena } from '../../../tests/bots/arena.ts';

/** What the database would have seen. */
function fakeStore(): WorldStore & { saves: { change: WorldSnapshot; characters: readonly string[] }[]; counts: string[] } {
  const saves: { change: WorldSnapshot; characters: readonly string[] }[] = [], counts: string[] = [];
  return {
    saves, counts, load: () => Promise.resolve(null),
    save(change, characters = []) {
      saves.push({ change, characters });
      // The constraints of migration 002: contradictions must never reach the table.
      for (const n of change.nodes) {
        expect(n.owner === 'ai', `${n.id} stronghold`).toBe(n.stronghold > 0);
        if (n.tier > 0) expect(n).toMatchObject({ owner: 'player', ruined: false });
        if (NODES[n.id].kind === 'player') expect(n.owner).not.toBe('ai');
        if (n.id === 'cinder_throne') expect(n).toMatchObject({ owner: 'ai', stronghold: 3, ruined: false, tier: 0 });
        for (const v of [n.pressure, n.strongholdGrowth]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
      }
    },
    count: (kind, node, detail, by = 1) => { counts.push(`${kind}:${node}:${detail ?? ''}:${by}`); },
  };
}

function frontier(seed = 1, options: Parameters<typeof createArena>[2] = {}): { a: Arena; w: LivingWorld } {
  const a = createArena(FRONTIER, seed, options);
  return { a, w: a.world.living! };
}
const mobsOf = (a: Arena, id: NodeId): number => [...a.zone.enemies.values()].filter((e) => e.slot?.spawn.node === id).length;
const folkOf = (w: LivingWorld, id: NodeId): string[] => (w.people[id] ?? []).map((n) => w.zone.npcs.get(n)!.role).sort();
const news = (w: LivingWorld): WireNode[] => w.announcements.flatMap((m) => (m.t === 'world' ? m.nodes : []));

describe('one source of truth', () => {
  it('boots into exactly the map the client builds', () => {
    const { a, w } = frontier();
    const client = collisionForZone(FRONTIER, frontierColliders(initialNodeStates()));
    for (let x = -200; x <= 200; x += 7) for (let z = -320; z <= 270; z += 7) expect(a.zone.collision.query(x, z, 0)).toEqual(client.query(x, z, 0));
    expect(folkOf(w, 'dawnhold')).toEqual(expect.arrayContaining(['elder', 'storehouse_chest', 'supply_crate', 'merchant', 'villager', 'guard']));
    expect(folkOf(w, 'broken_spire')).toEqual([]);
    expect(a.zone.enemies.size).toBeGreaterThan(120);
  });

  it('a change rebuilds walls, spawns, people and safe ground, tells everyone once, and is saved', () => {
    const store = fakeStore();
    const { a, w } = frontier(1, { store });
    a.run(100);
    expect(store.saves[0]!.change.nodes).toHaveLength(9);
    w.announcements.length = 0; store.saves.length = 0;
    const guards = folkOf(w, 'dawnhold').filter((r) => r === 'guard').length;
    giveNodeXp(w, 'dawnhold', 1300);
    a.run(50);
    expect(w.states.dawnhold.tier).toBe(2);
    const client = collisionForZone(FRONTIER, frontierColliders(w.states));
    for (let x = -40; x <= 40; x += 5) for (let z = 170; z <= 250; z += 5) expect(a.zone.collision.query(x, z, 0)).toEqual(client.query(x, z, 0));
    expect(a.zone.safe.find((c) => c.x === 0 && c.z === 210)).toMatchObject({ town: true, r: TOWN_RADIUS[w.states.dawnhold.tier] });
    expect(folkOf(w, 'dawnhold').filter((r) => r === 'guard')).toHaveLength(guards);
    // The neighbours' caps and rates follow from it, so they are part of the news. Nobody else is.
    expect(news(w).map((n) => n.id).sort()).toEqual(['amberfield', 'dawnhold', 'millbrook']);
    expect(w.announcements).toContainEqual({ t: 'chat', from: 'Town Crier', ch: 'crier', text: 'Dawnhold has grown into a Town!' });
    // Clients announce the map themselves; a notice on top would say it twice.
    expect(w.announcements.some((m) => m.t === 'notice')).toBe(false);
    expect(store.saves).toHaveLength(1);
    expect(store.saves[0]!.change.nodes.map((n) => n.id)).toEqual(['dawnhold']);
    w.announcements.length = 0;
    a.run(3000);
    // Nothing visible changed, so nothing is said, whatever creeps along behind the decimals.
    expect(news(w).filter((n) => n.id === 'dawnhold')).toEqual([]);
  });

  it('hands the store everything on shutdown, and starts again from it', () => {
    const store = fakeStore();
    const { a, w } = frontier(1, { store, dayMs: 60_000 });
    setNode(w, { node: 'grimwatch', stronghold: 2 });
    giveNodeXp(w, 'dawnhold', 123);
    a.run(30_000);
    saveAll(w);
    const last = store.saves.at(-1)!.change;
    expect(last.nodes).toHaveLength(9);
    expect(last.day).toBeCloseTo(0.5, 1);
    expect(Math.abs(last.clockMs - 30_000)).toBeLessThanOrEqual(100);
    const b = frontier(1, { store: fakeStore(), snapshot: last });
    expect(b.w.states).toEqual(w.states);
    expect(b.w.day).toBeCloseTo(last.day, 2);
    expect(b.w.clockMs - last.clockMs).toBeLessThan(200);
    expect(mobsOf(b.a, 'grimwatch')).toBeGreaterThan(10);
  });

  it('saves slow changes in batches', () => {
    const store = fakeStore();
    const { a, w } = frontier(1, { store });
    a.run(100); store.saves.length = 0;
    a.run(20_000, () => { giveNodeXp(w, 'dawnhold', 0.1); });
    expect(store.saves.length).toBeGreaterThanOrEqual(3);
    expect(store.saves.length).toBeLessThanOrEqual(5);
  });
});

describe('building around people', () => {
  it('moves everyone out of new walls to a place they can walk away from', () => {
    const tiers: NodeTier[] = [2, 3, 4, 0, 1, 4];
    const { a, w } = frontier();
    const crowd = Array.from({ length: 40 }, (_, i) => {
      const ang = i * 2.4, d = 3 + (i % 14) * 2.2;
      const s = a.join('mage', Math.sin(ang) * d, 210 + Math.cos(ang) * d);
      s.p.god = true;
      return s;
    });
    a.run(100);
    for (const tier of tiers) {
      setNode(w, { node: 'dawnhold', tier });
      a.run(50);
      for (const { p } of crowd) {
        const free = resolveCollisions(a.zone.collision, p.move.x, p.move.z, p.radius);
        expect(Math.hypot(free.x - p.move.x, free.z - p.move.z), `tier ${tier}`).toBeLessThan(1e-6);
        expect(canLeave(a.zone.collision, 'dawnhold', p.move.x, p.move.z, 0.44), `sealed in at ${p.move.x.toFixed(1)}, ${p.move.z.toFixed(1)} (tier ${tier})`).toBe(true);
      }
    }
  });

  it('small shifts keep the client in place; only long ones are a teleport', () => {
    const { a, w } = frontier();
    const s = a.join('warrior', 0, 210 + 27);
    a.run(100);
    s.messages.length = 0;
    setNode(w, { node: 'dawnhold', tier: 2 });
    a.run(50);
    expect(Math.hypot(s.p.move.x, s.p.move.z - 237)).toBeLessThan(3.2);
    expect(s.messages.filter((m) => m.t === 'zone')).toEqual([]);
  });

  it('every settlement and stronghold can be entered and left, at every size', () => {
    const { w } = frontier();
    for (const id of NODE_IDS) {
      const goal = nodePoints(id).respawn;
      if (NODES[id].kind !== 'heartland') for (const tier of [0, 1, 2, 3, 4] as NodeTier[]) {
        setNode(w, { node: id, owner: 'player', tier });
        expect(canLeave(w.zone.collision, id, goal.x, goal.z, 0.45), `${id} tier ${tier}`).toBe(true);
        for (const e of w.zone.npcs.values()) if (e.node === id && e.role !== 'waystone') expect(canLeave(w.zone.collision, id, e.move.x, e.move.z, 0.45), `${e.role} in ${id} tier ${tier}`).toBe(true);
      }
      if (NODES[id].kind === 'frontier') for (const stronghold of [1, 2, 3] as StrongholdLevel[]) {
        setNode(w, { node: id, stronghold });
        for (const slot of w.zone.slots) if (slot.spawn.node === id && slot.spawn.role === 'commander') expect(canLeave(w.zone.collision, id, slot.spawn.x, slot.spawn.z, 0.45), `${id} stronghold ${stronghold}`).toBe(true);
      }
    }
  });
});

describe('spawns follow the node', () => {
  it('replaces the garrison, leaves unrelated camps alone, and never appears on top of players', () => {
    const { a, w } = frontier();
    const kept = [...a.zone.enemies.values()].filter((e) => e.slot?.spawn.node === 'dawnhold').map((e) => e.id);
    expect(mobsOf(a, 'ashen_ford')).toBeGreaterThan(5);
    const s = a.join('warrior', NODES.ashen_ford.x, NODES.ashen_ford.z + 5);
    s.p.god = true;
    setNode(w, { node: 'ashen_ford', stronghold: 1 });
    const camps = a.zone.slots.filter((x) => x.spawn.node === 'ashen_ford' && x.spawn.role !== 'raider');
    expect(camps.length).toBeGreaterThan(5);
    let closest = Infinity;
    const seen = new Set<number>(a.zone.enemies.keys());
    a.run(200_000, () => {
      for (const e of a.zone.enemies.values()) if (!seen.has(e.id)) { seen.add(e.id); closest = Math.min(closest, Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z)); }
    });
    expect(closest).toBeGreaterThan(12);
    // While a player stands inside, reinforcements wait.
    expect(camps.every((c) => c.entityId === null)).toBe(true);
    s.p.move.z += 90;
    a.zone.grid.update(s.p);
    a.run(1000);
    expect(camps.every((c) => c.entityId !== null)).toBe(true);
    for (const id of kept) expect(a.zone.enemies.has(id)).toBe(true);
  });

  it('someone in a fight stays until it is over, then goes for good', () => {
    const { a, w } = frontier();
    const e = [...a.zone.enemies.values()].find((x) => x.slot?.spawn.node === 'broken_spire' && x.slot.spawn.role === 'garrison' && x.def.id === 'skirmisher')!;
    const s = a.join('warrior', e.move.x + 2, e.move.z);
    s.p.god = true;
    a.run(1000, () => { s.face(e.id); return e.target === s.p.id; });
    expect(e.target).toBe(s.p.id);
    setNode(w, { node: 'broken_spire', owner: 'neutral' });
    a.run(500);
    expect(a.zone.enemies.has(e.id)).toBe(true);
    s.p.god = false; s.p.hp = 1;
    a.run(15_000, () => !a.zone.enemies.has(e.id));
    expect(a.zone.enemies.has(e.id)).toBe(false);
    expect(a.zone.slots.some((x) => x.entityId === e.id)).toBe(false);
  });
});

describe('time', () => {
  it('lets the enemy gather strength with the game clock, says when it is ready, and builds nothing', () => {
    const store = fakeStore();
    const { a, w } = frontier(1, { store });
    // Nobody is awake to answer, so it takes its time.
    advanceDays(w, 150);
    a.run(50);
    expect(w.day).toBeCloseTo(150, 2);
    // Building takes a directive that somebody has approved.
    expect([w.states.ashen_ford.owner, w.states.grimwatch.owner, w.states.broken_spire.stronghold]).toEqual(['neutral', 'neutral', 1]);
    expect(w.states.broken_spire.strongholdGrowth).toBe(100);
    const scouts = w.announcements.flatMap((m) => (m.t === 'chat' && m.text.startsWith('Scouts report') ? [m.text] : []));
    expect(scouts.sort()).toEqual(['Ashen Ford', 'Broken Spire', 'Grimwatch'].map((n) => `Scouts report the enemy is ready to dig in at ${n}.`));
    for (const id of ['dawnhold', 'millbrook', 'amberfield', 'stonewake', 'highmoor'] as NodeId[]) expect(w.states[id].owner).toBe('player');
  });

  it('runs a day in the configured time', () => {
    const { a, w } = frontier(1, { dayMs: 10_000 });
    a.run(25_000);
    expect(w.day).toBeCloseTo(2.5, 1);
  });
});

describe('growth', () => {
  it('counts kills near a node by rank, and explains a cap to the players there, once', () => {
    const { a, w } = frontier();
    setNode(w, { node: 'dawnhold', tier: 3 });
    setNode(w, { node: 'millbrook', tier: 2, xp: 3199 });
    const here = a.join('warrior', NODES.millbrook.x, NODES.millbrook.z + 5), away = a.join('mage', 0, 215);
    a.run(50);
    for (let i = 0; i < 5; i++) giveNodeXp(w, 'millbrook', 100);
    a.run(50);
    const said = (s: typeof here): string[] => s.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
    expect(said(here)).toEqual(['Millbrook cannot grow past Town while Dawnhold is a City.']);
    expect(said(away)).toEqual([]);
    setNode(w, { node: 'dawnhold', tier: 2 });
    giveNodeXp(w, 'millbrook', 10);
    settle(w);
    expect(w.states.millbrook.tier).toBe(3);
  });
});

describe('coming back', () => {
  const saved = (x: number, z: number, hp = 50): LoadedCharacter => ({
    id: 'c', name: 'Asta', classId: 'mage', lease: 'l', version: 1,
    state: { level: 5, xp: 0, zone: 'frontier', at: { x, z, yaw: 1 }, hp, resource: 50, inv: { bag: [], gear: emptyGear(), total: {}, coins: 0, goods: {} }, bank: [], quests: EMPTY_QUESTS, tales: NO_TALES, skills: null, seen: [], ways: [], finds: {}, crafts: { trades: {}, now: [], made: [], taken: {} }, talents: {}, bar: null, claimed: [] }, rewards: [],
  });

  it('restores a good position, and picks the nearest waystone when the map has changed', () => {
    const { a, w } = frontier();
    const at = (c: LoadedCharacter): { x: number; z: number } => { const { player } = spawnCharacter(a.world, c); return { x: player.move.x, z: player.move.z }; };
    const open = at(saved(20, 100));
    expect(Math.hypot(open.x - 20, open.z - 100)).toBeLessThan(1.6);
    // Inside what is now an enemy stronghold.
    const spire = at(saved(NODES.broken_spire.x + 3, NODES.broken_spire.z + 5));
    const nearest = Math.min(...NODE_IDS.filter((id) => w.states[id].owner !== 'ai').map((id) => Math.hypot(nodePoints(id).respawn.x - spire.x, nodePoints(id).respawn.z - spire.z)));
    expect(nearest).toBeLessThan(2.5);
    // Died far from home: back at the nearest waystone, not at the start of the world.
    const dead = at(saved(NODES.highmoor.x + 40, NODES.highmoor.z, 0));
    expect(Math.hypot(dead.x - NODES.highmoor.x, dead.z - NODES.highmoor.z)).toBeLessThan(8);
  });
});
