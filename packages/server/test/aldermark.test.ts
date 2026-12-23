import { afterAll, describe, expect, it } from 'vitest';
import {
  BRIARVALE, CELL_M, CONTINENT, CONTINENT_CLIMB, FLYING, FRONTIER, ON_FOOT, PLAYER_SPEED, SANDBOX, STUB_LAND, SWIMMING, cellGround, collisionForZone, contHeight, contSlope, createMoveState, forgetCells, hirePlanter, installLand, mulberry32, planOf, regionAt, siteById, stepMovement, waterAt, waystoneAt, waystoneSites, wildSpawns,
  type LandCollision, type ZoneDef,
} from '@frontier/shared';
import { runDevCommand } from '../src/dev/commands.ts';
import { queueAction } from '../src/sim/control.ts';
import { createNpc, type EnemyEntity, type PlayerEntity } from '../src/sim/entities.ts';
import { addCellHook, addLife, stir, type CellSpawn } from '../src/sim/regions.ts';
import { die } from '../src/sim/combat/death.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import { buildOn } from '../src/sim/building.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import { beforeStone } from '../src/world/aldermark/ways.ts';
import { readLand } from '../src/world/land.ts';

function start(defs: readonly ZoneDef[] = [CONTINENT]): { world: World; zone: Zone; step(n: number, each?: () => void): void } {
  const world = createWorld(defs, 11, 0, { start: 'continent' });
  let now = 0;
  return { world, zone: world.zones.get('continent')!, step(n, each) { for (let i = 0; i < n; i++) { each?.(); tickWorld(world, now += 50); } } };
}
/** The land before anybody settled it: only what roams there by itself. */
const startWild = (): ReturnType<typeof start> => { const w = start(); w.zone.life!.sources = w.zone.life!.sources.filter((s) => s.id !== 'realm'); return w; };
const guest = (zone: Zone, name = 'Una'): PlayerEntity => { const p = spawnPlayer(zone, name, 'warrior'); p.god = true; return p; };
/** In the middle of a stretch with a few packs, and nobody's town. */
const WILD = { x: -2850, z: 2300 };
const near = (zone: Zone, x: number, z: number, r: number): EnemyEntity[] => [...zone.enemies.values()].filter((e) => Math.hypot(e.move.x - x, e.move.z - z) < r);

describe('life on the continent', () => {
  it('is only where somebody is: it comes, stays a while, and goes, and the same is there the next time', () => {
    const { zone, step } = startWild();
    step(40);
    expect(zone.enemies.size).toBe(0); expect(zone.life!.cells.size).toBe(0);
    const p = guest(zone);
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60);
    const there = near(zone, WILD.x, WILD.z, 90).map((e) => `${e.def.id} ${e.level} ${e.home.x.toFixed(2)} ${e.home.z.toFixed(2)}`).sort(), cells = zone.life!.cells.size;
    expect(there.length).toBeGreaterThan(5); expect(cells).toBeGreaterThan(8); expect(cells).toBeLessThan(26);
    // Within sight nothing is missing that the land has to offer.
    const cx = Math.floor(WILD.x / CELL_M), cz = Math.floor(WILD.z / CELL_M);
    for (const s of wildSpawns(cx, cz)) expect(near(zone, s.x, s.z, 12).length, `${s.enemy} at ${s.x}, ${s.z}`).toBeGreaterThan(0);
    teleportPlayer(zone, p, WILD.x + 1500, WILD.z); step(60);
    expect(near(zone, WILD.x, WILD.z, 90).length).toBe(there.length);
    step(20 * 40);
    expect(near(zone, WILD.x, WILD.z, 90)).toEqual([]);
    expect(zone.slots.length).toBe([...zone.life!.cells.values()].reduce((n, c) => n + c.slots.size, 0));
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60);
    expect(near(zone, WILD.x, WILD.z, 90).map((e) => `${e.def.id} ${e.level} ${e.home.x.toFixed(2)} ${e.home.z.toFixed(2)}`).sort()).toEqual(there);
  });

  it('remembers who was killed, also while nobody is there', () => {
    const { zone, step } = startWild(), p = guest(zone);
    const boss: CellSpawn = { key: 'greymaw', enemy: 'greymaw', x: WILD.x + 10, z: WILD.z, roam: 2, level: 12, respawnMs: 10 * 60_000 };
    addLife(zone, { id: 'test', cell: (cx, cz) => (cx === Math.floor(boss.x / CELL_M) && cz === Math.floor(boss.z / CELL_M) ? { spawns: [boss] } : null), owns: (x, z) => Math.hypot(x - boss.x, z - boss.z) < 60 });
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60);
    const alive = (): EnemyEntity | undefined => [...zone.enemies.values()].find((e) => e.def.id === 'greymaw' && e.state !== 'dead');
    expect(alive()).toMatchObject({ level: 12 });
    // The land around is left alone by what usually roams there.
    expect(near(zone, boss.x, boss.z, 50).every((e) => e.def.id === 'greymaw')).toBe(true);
    die(zone, alive()!, p.id);
    teleportPlayer(zone, p, WILD.x + 1500, WILD.z); step(20 * 60);
    expect(zone.life!.graves.size).toBe(1);
    teleportPlayer(zone, p, WILD.x, WILD.z); step(20 * 60);
    expect(alive()).toBeUndefined();
    step(20 * 60 * 8 + 200);
    expect(alive()).toBeDefined();
  });

  it('follows what its sources say, and lets nobody vanish out of a fight', () => {
    const { zone, step } = startWild(), p = guest(zone);
    let grown = false;
    addLife(zone, {
      id: 'village', owns: (x, z) => Math.hypot(x - WILD.x, z - WILD.z) < 80,
      cell: (cx, cz) => (cx === Math.floor(WILD.x / CELL_M) && cz === Math.floor(WILD.z / CELL_M) ? {
        spawns: grown ? [] : [{ key: 'a', enemy: 'wolf', x: WILD.x + 6, z: WILD.z + 3, roam: 0, level: 9 }],
        figures: [{ key: 'well', make: (z) => createNpc(z.nextId(), 'villager', 'Villager', null, WILD.x - 4, WILD.z, 0, z.collision) }, ...(grown ? [{ key: 'smith', make: (z: Zone) => createNpc(z.nextId(), 'merchant', 'Smith', null, WILD.x - 8, WILD.z, 0, z.collision) }] : [])],
      } : null),
    });
    const calls: string[] = [];
    addCellHook(zone, { id: 'log', settle: (_z, cx, cz) => { calls.push(`+${cx},${cz}`); }, leave: (_z, cx, cz) => { calls.push(`-${cx},${cz}`); } });
    p.god = false; p.stats = { ...p.stats, maxHp: 1e6 }; p.hp = 1e6;
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60);
    const wolf = [...zone.enemies.values()].find((e) => e.home.x === WILD.x + 6)!, well = [...zone.npcs.values()].find((e) => e.role === 'villager')!;
    expect(wolf.state).toBe('combat');
    grown = true; stir(zone, WILD.x, WILD.z, 40); step(5);
    expect([...zone.npcs.values()].map((e) => e.role)).toContain('merchant');
    expect([...zone.npcs.values()].find((e) => e.role === 'villager')).toBe(well);
    expect(zone.enemies.has(wolf.id)).toBe(true);
    teleportPlayer(zone, p, WILD.x + 900, WILD.z); step(20 * 60);
    expect(zone.enemies.has(wolf.id)).toBe(false);
    expect([...zone.npcs.values()].filter((e) => e.role !== 'waystone')).toEqual([]);
    const home = `${Math.floor(WILD.x / CELL_M)},${Math.floor(WILD.z / CELL_M)}`;
    expect(calls.filter((c) => c.slice(1) === home)).toEqual([`+${home}`, `-${home}`]);
    expect(zone.faults).toEqual([]);
  });

  it('a source with a mistake in it costs only itself', () => {
    const { zone, step } = startWild(), p = guest(zone);
    addLife(zone, { id: 'broken', cell: () => { throw new Error('oops'); } });
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60);
    expect(near(zone, WILD.x, WILD.z, 90).length).toBeGreaterThan(5);
    expect(zone.faults[0]!.what).toMatch(/life of broken/);
  });

  it('nobody stands in a wall that has just gone up', () => {
    const { zone, step } = startWild(), p = guest(zone);
    teleportPlayer(zone, p, WILD.x, WILD.z); step(5);
    const { x, z } = p.move;
    buildOn(zone, 'town', { colliders: [{ k: 'box', x, z, hx: 3, hz: 2, yaw: 0, h: 5, tag: 'house' }] });
    expect(Math.hypot(p.move.x - x, p.move.z - z)).toBeGreaterThan(2); expect(p.move.y).toBeCloseTo(zone.collision.height(p.move.x, p.move.z), 6);
    buildOn(zone, 'town', null);
    teleportPlayer(zone, p, x, z); expect(p.move.x).toBeCloseTo(x, 6);
  });
});

describe('the real ground', () => {
  afterAll(() => installLand(STUB_LAND));

  it('is cheap to ask, cells are planted a few milliseconds at a time, and most of it can be lived on', () => {
    installLand(readLand());
    const w = collisionForZone(CONTINENT) as LandCollision, rng = mulberry32(8), n = 200_000, town = siteById('hollowdown_town')!, at = Array.from({ length: 4000 }, () => [town.x + (rng() - 0.5) * 900, town.z + (rng() - 0.5) * 900] as const);
    const cells: number[] = [];
    for (let cx = -7; cx <= 7; cx++) for (let cz = -7; cz <= 7; cz++) { const t = performance.now(); cellGround(Math.floor(town.x / CELL_M) + cx, Math.floor(town.z / CELL_M) + cz); cells.push(performance.now() - t); }
    for (const [x, z] of at) w.query(x, z, 0);
    const time = (what: (x: number, z: number) => unknown): number => { const t = performance.now(); for (let i = 0; i < n; i++) { const [x, z] = at[i % at.length]!; what(x, z); } return ((performance.now() - t) / n) * 1e6; };
    const s = createMoveState(town.x, town.z, 0, w), c = { seq: 0, mx: 0.6, mz: 0.8, yaw: 0, jump: false }, t = performance.now();
    for (let i = 0; i < 60_000; i++) { if (i % 600 === 0) { const a = rng() * 6.28; c.mx = Math.sin(a); c.mz = Math.cos(a); } stepMovement(s, c, PLAYER_SPEED, w); }
    const step = ((performance.now() - t) / 60_000) * 1000, spawns = performance.now();
    let wild = 0;
    for (let i = 0; i < 400; i++) wild += wildSpawns(-60 + (i % 20), 10 + Math.floor(i / 20)).length;
    const wildMs = (performance.now() - spawns) / 400;
    cells.sort((a, b) => a - b);
    console.log(`query ${time((x, z) => w.query(x, z, 0)).toFixed(0)} ns, height ${time(contHeight).toFixed(0)} ns, water ${time(waterAt).toFixed(0)} ns, one movement step ${step.toFixed(1)} us, planting a cell ${cells[Math.floor(cells.length / 2)]!.toFixed(1)} ms (worst ${cells.at(-1)!.toFixed(1)}), wild cell ${wildMs.toFixed(2)} ms`);
    expect(step).toBeLessThan(80); expect(wild).toBeGreaterThan(200);
    // A waystone stands on ground one can walk away from, in every region that has one.
    for (const site of waystoneSites()) { const p = beforeStone(site); expect(waterAt(p.x, p.z), site.id).toBeNull(); expect(contSlope(p.x, p.z), site.id).toBeLessThan(CONTINENT_CLIMB); }
  });
});

describe('getting about', () => {
  it('waystones know whoever has been there, take them to the others, and wake them up when they die', () => {
    const { zone, step } = start(), p = guest(zone), gate = siteById('briarvale_gate')!, town = siteById('hollowdown_town')!, far = siteById('dawnhold')!;
    step(20);
    expect(p.ways).toEqual(['briarvale_gate']);
    { const at = beforeStone(town); teleportPlayer(zone, p, at.x, at.z); step(20); }
    expect([...p.ways].sort()).toEqual(['briarvale_gate', 'hollowdown_town']);
    const stoneAt = (id: string) => [...zone.npcs.values()].find((e) => e.way === id)!;
    p.outbox.length = 0;
    queueAction(p.control, { t: 'interact', id: stoneAt('hollowdown_town').id }, zone.now); step(1);
    expect(p.outbox).toContainEqual({ t: 'ways', known: p.ways, open: { npc: stoneAt('hollowdown_town').id, here: 'hollowdown_town' } });
    queueAction(p.control, { t: 'way', to: 'dawnhold' }, zone.now); step(1);
    expect(Math.hypot(p.move.x - far.x, p.move.z - far.z)).toBeGreaterThan(500);
    queueAction(p.control, { t: 'way', to: 'briarvale_gate' }, zone.now); step(1);
    expect(Math.hypot(p.move.x - waystoneAt(gate).x, p.move.z - waystoneAt(gate).z)).toBeLessThan(6);
    // Not from the middle of nowhere.
    teleportPlayer(zone, p, WILD.x, WILD.z);
    queueAction(p.control, { t: 'way', to: 'hollowdown_town' }, zone.now); step(1);
    expect(Math.hypot(p.move.x - WILD.x, p.move.z - WILD.z)).toBeLessThan(3);
    p.god = false; die(zone, p, null); step(2);
    queueAction(p.control, { t: 'respawn' }, zone.now); step(1);
    // At a stone they know, or in a village that is nearer.
    const beds = [...waystoneSites().filter((s) => p.ways.includes(s.id)).map(waystoneAt), ...planOf('hollowdown')!.wakes], away = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
    const nearest = beds.sort((a, b) => away(a, WILD) - away(b, WILD))[0]!;
    expect(p.state).toBe('idle'); expect(away(p.move, nearest)).toBeLessThan(8);
  });

  it('there is a way in and a way out: Briarvale, the continent, the frontier, and back', () => {
    const { world, step } = start([SANDBOX, FRONTIER, BRIARVALE, CONTINENT]), vale = world.zones.get('briarvale')!, land = world.zones.get('continent')!, frontier = world.zones.get('frontier')!, p = guest(vale);
    const use = (zone: Zone, to: string): void => {
      const e = [...zone.npcs.values()].find((n) => n.to?.zone === to)!;
      expect(e, `from ${zone.def.id} to ${to}`).toBeDefined();
      teleportPlayer(zone, p, e.move.x + 1, e.move.z + 1); queueAction(p.control, { t: 'interact', id: e.id }, zone.now); step(2);
    };
    const bram = [...vale.npcs.values()].find((e) => e.person?.coach)!;
    teleportPlayer(vale, p, bram.move.x + 1, bram.move.z + 1); queueAction(p.control, { t: 'service', npc: bram.id, what: 'travel' }, vale.now); step(2);
    const gate = siteById('briarvale_gate')!;
    expect(land.players.has(p.id)).toBe(true); expect(Math.hypot(p.move.x - gate.x, p.move.z - gate.z)).toBeLessThan(8);
    use(land, 'briarvale'); expect(vale.players.has(p.id)).toBe(true); expect(Math.hypot(p.move.x - bram.move.x, p.move.z - bram.move.z)).toBeLessThan(12);
    runDevCommand(world, p, { k: 'goto', to: 'dawnhold' }); step(1); expect(land.players.has(p.id)).toBe(true);
    use(land, 'frontier'); expect(frontier.players.has(p.id)).toBe(true);
    use(frontier, 'continent'); expect(land.players.has(p.id)).toBe(true); expect(Math.hypot(p.move.x - siteById('dawnhold')!.x, p.move.z - siteById('dawnhold')!.z)).toBeLessThan(8);
  });

  it('goto finds regions and places by id, by name and by part of it', () => {
    const { world, zone, step } = start(), p = guest(zone);
    for (const [to, id] of [['sunscar', 'sunscar'], ['The Pale Waste', 'palewaste'], ['wyrm', 'wyrmspine'], ['drowned abbey', 'hollowdown'], ['Dawnhold', 'dawnreach']] as const) {
      p.outbox.length = 0;
      runDevCommand(world, p, { k: 'goto', to });
      expect(p.outbox.some((m) => m.t === 'notice' && m.kind === 'info'), to).toBe(true);
      step(1); expect(regionAt(p.move.x, p.move.z), to).toBe(id);
      expect(waterAt(p.move.x, p.move.z), id).toBeNull();
      step(3);
    }
    runDevCommand(world, p, { k: 'goto', to: 'atlantis' });
    expect(p.outbox.at(-1)).toMatchObject({ t: 'notice', kind: 'error' });
  });

  it('whoever travels waits until the ground there is planted, though not for ever, and only once', () => {
    const { world, zone, step } = start(), p = guest(zone), there = siteById('dawnhold')!, away = (): number => Math.hypot(p.move.x - there.x, p.move.z - there.z), ordered = new Set<string>();
    // Ground nobody has asked for yet in this file.
    forgetCells();
    try {
      hirePlanter((cx, cz) => { ordered.add(`${cx},${cz}`); return true; });
      runDevCommand(world, p, { k: 'goto', to: 'dawnhold' }); runDevCommand(world, p, { k: 'goto', to: 'dawnhold' });
      step(20); expect(zone.departures).toHaveLength(1); expect(away()).toBeGreaterThan(100); expect(ordered.size).toBeGreaterThanOrEqual(9);
      step(20 * 4); expect(away()).toBeLessThan(8); expect(zone.departures).toHaveLength(0);
      forgetCells();
      runDevCommand(world, p, { k: 'goto', to: 'hollowdown' }); step(10); expect(away()).toBeLessThan(8);
      hirePlanter(null); step(1); expect(away()).toBeGreaterThan(100);
    } finally { hirePlanter(null); }
  });
});

describe('riding', () => {
  const press = (zone: Zone, p: PlayerEntity, on: boolean): boolean => queueAction(p.control, { t: 'fly', on, seq: 0 }, zone.now);
  const drive = (p: PlayerEntity, over: { mx?: number; mz?: number; my?: number; fast?: boolean }) => (): void => { for (let i = 0; i < 3; i++) p.control.queue.push({ seq: ++p.control.receivedSeq, mx: 0, mz: 0, yaw: 0, jump: false, at: 0, ...over }); };

  it('takes off, is seen by others, and is left alone up there', () => {
    const { zone, step } = start(), p = guest(zone);
    p.god = false; p.stats = { ...p.stats, maxHp: 1e6 }; p.hp = 1e6;
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60, drive(p, {}));
    press(zone, p, true); step(2, drive(p, {}));
    expect(p.move.mode).toBe(FLYING); expect(p.wire.meta).toEqual({ mount: 'mount_wyvern' });
    step(20 * 3, drive(p, { my: 1 }));
    expect(p.wire.h).toBeGreaterThan(60); expect(p.wire.alt).toBeCloseTo(p.move.y, 1);
    const hp = p.hp;
    for (const e of near(zone, WILD.x, WILD.z, 70)) addThreatTo(zone, e, p.id, 5);
    step(20 * 25, drive(p, {}));
    expect(p.hp).toBe(hp); expect([...zone.enemies.values()].filter((e) => e.threat.entries.has(p.id))).toEqual([]);
    // No sword from up here.
    queueAction(p.control, { t: 'cast', req: 7, abil: 'cleave', target: null, seq: 0 }, zone.now); step(1);
    expect(p.outbox).toContainEqual({ t: 'castResult', req: 7, ok: false, reason: 'mounted' });
    press(zone, p, false); step(1, drive(p, {}));
    expect(p.mount).toBeNull(); expect(p.move.grounded).toBe(false); expect(p.wire.meta).toEqual({ carrying: false });
    step(20 * 10, drive(p, {}));
    expect(p.move).toMatchObject({ grounded: true, mode: ON_FOOT }); expect(p.hp).toBe(hp); expect(p.wire.alt).toBeNull();
  });

  it('racing over the land wakes nothing, and stopping does', () => {
    const { zone, step } = start(), p = guest(zone);
    teleportPlayer(zone, p, -3000, 1800); press(zone, p, true); step(40, drive(p, { my: 1 }));
    step(20 * 12, drive(p, { mx: 0.2, mz: 1, fast: true }));
    expect(p.spd).toBeGreaterThan(110);
    const racing = zone.life!.cells.size;
    step(20 * 40, drive(p, { mx: -1, fast: true }));
    expect(zone.life!.cells.size).toBeLessThan(Math.max(6, racing));
    teleportPlayer(zone, p, WILD.x, WILD.z); step(60, drive(p, {}));
    expect(p.move.mode).toBe(FLYING); expect(near(zone, WILD.x, WILD.z, 90).length).toBeGreaterThan(5);
  });

  it('water is swum in, and the dead are carried out of it', () => {
    const { zone, step } = start(), p = guest(zone);
    let at: { x: number; z: number } | null = null;
    for (let z = 1400; z < 2400 && !at; z += 7) for (let x = -2200; x < -900 && !at; x += 3) { const w = waterAt(x, z); if (w && w.depth > 1.9) at = { x, z }; }
    teleportPlayer(zone, p, at!.x, at!.z); step(3, drive(p, {}));
    expect(p.move.mode).toBe(SWIMMING); expect(p.wire.alt).toBeCloseTo(waterAt(at!.x, at!.z)!.level - 1.3, 1);
    const { z } = p.move; step(40, drive(p, {})); expect(p.move.z).toBeGreaterThan(z + 0.8);
  });
});
