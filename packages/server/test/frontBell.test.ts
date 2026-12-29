import { beforeAll, expect, it, vi } from 'vitest';

/** What one sees when a place wakes up, with flesh on it, on the real Far Shore. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'),
  st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), people: await import('../src/world/frontline/war/people.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

it('people run indoors when the bell rings, militia come out of the doors, and nobody is anywhere all at once', () => {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f = m.st.warIn(zone)!, p = m.world.spawnPlayer(zone, 'Orla', 'warrior'), d = f.plan.nodes.find((n) => n.place === 'village')!;
  p.god = true; let now = 0; const was = new Map<number, { x: number; z: number }>(); let leapt = 0;
  const step = (ms: number, watch = false): void => { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); if (watch) for (const e of [...zone.enemies.values(), ...zone.npcs.values()]) { const o = was.get(e.id); if (o && Math.hypot(o.x - e.move.x, o.z - e.move.z) > 1.5) leapt++; was.set(e.id, { x: e.move.x, z: e.move.z }); } } };
  const here = (re: RegExp) => [...zone.enemies.values()].filter((e) => { const q = m.people.frontSpawn(e.slot?.spawn); return e.state !== 'dead' && q?.front === d.id && re.test(q.key); });
  m.tele.teleportPlayer(zone, p, d.banner.x + 3, d.banner.z + 12); step(12_000);
  const folk = here(/^(folk|hand|field|fire|dog)\./); expect(folk.length).toBeGreaterThan(6); expect(folk.every((e) => e.mild)).toBe(true); expect(here(/^(militia|bell)/)).toEqual([]);
  m.run.act(f, { t: 'wake', node: d.id, to: 1 }); step(400, true);
  expect(folk.filter((e) => e.march !== null && zone.enemies.has(e.id)).length).toBeGreaterThan(4);
  const militia = here(/^(militia|bell)/); expect(militia.length).toBeGreaterThan(1);
  // Nobody who runs home picks a fight on his doorstep.
  for (let i = 0; i < 44; i++) { step(500, true); for (const e of folk) if (zone.enemies.has(e.id)) expect(e.threat.entries.size, e.name).toBe(0); }
  expect(here(/^(folk|hand|field|fire|dog)\./)).toEqual([]); expect(leapt).toBe(0);
  for (const e of here(/^(militia|bell)/)) expect(Math.hypot(e.move.x - e.home.x, e.move.z - e.home.z), m.people.frontSpawn(e.slot?.spawn)!.key).toBeLessThan(6);
  // Once more, with soldiers: they are at their posts after a while, and nobody has jumped.
  m.run.act(f, { t: 'wake', node: d.id, to: 2 }); step(25_000, true); expect(here(/^(lot|tower|round|gate)/).length).toBeGreaterThan(3); expect(leapt).toBe(0);
}, 120_000);

it('one blow between the houses, and the bell rings', () => {
  const world = m.world.createWorld([m.s.CONTINENT], 5, 0, { start: 'continent' }), zone = world.startZone, f = m.st.warIn(zone)!, p = m.world.spawnPlayer(zone, 'Orla', 'warrior'), d = f.plan.nodes.find((n) => n.place === 'village')!;
  p.god = true; let now = 0; const step = (ms: number): void => { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } };
  m.tele.teleportPlayer(zone, p, d.banner.x + 3, d.banner.z + 12); step(12_000); expect(f.war.nodes[d.id].ready).toBe(0);
  const one = [...zone.enemies.values()].find((e) => e.mild && m.people.frontSpawn(e.slot?.spawn)?.front === d.id)!; one.threat.entries.set(p.id, 5); step(1000); expect(f.war.nodes[d.id].ready).toBe(0);
  for (let i = 0; i < 12 && f.war.nodes[d.id].ready === 0; i++) { one.threat.entries.set(p.id, 5); step(500); }
  expect(f.war.nodes[d.id].ready).toBe(1);
}, 120_000);
