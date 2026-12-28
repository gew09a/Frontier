import { CONTINENT, DOORSTEP_M, DUNGEONS, PEOPLE, TALES, dungeonDoors, enderOf, lengthOf, playedOf, type ServerMsg, type TaleId } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { captureState } from '../src/db/state.ts';
import { die, respawn } from '../src/sim/combat/death.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { queueAction, type ActionIntent } from '../src/sim/control.ts';
import type { NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import { sureGround } from '../src/sim/footing.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnCharacter, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { interact } from '../src/world/interact.ts';
import { installRealLand } from '../src/world/land.ts';
import { searchWay } from '../src/world/realm/path.ts';
import { feetTo } from './abbeyHouse.ts';

/** In by the door on the coast and out by it again, on the land as it is; and whoever was down there when the house was built anew. */
const DOOR = (): ReturnType<typeof dungeonDoors>[number] => dungeonDoors().find((d) => d.id === 'drowned_abbey')!, ABBEY = playedOf(DUNGEONS.drowned_abbey);
const step = (): { x: number; z: number } => { const d = DOOR(); return { x: d.x + Math.sin(d.yaw) * DOORSTEP_M, z: d.z + Math.cos(d.yaw) * DOORSTEP_M }; };
beforeAll(() => { installRealLand(); });

function country(): { world: World; p: PlayerEntity; run(ms: number): void; door(): NpcEntity } {
  const world = createWorld([CONTINENT], 11, 0, { start: 'continent' }), p = spawnPlayer(world.startZone, 'Una', 'warrior');
  const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) tickWorld(world, world.now + 50); };
  setLevel(world.startZone, p, 14); recalcStats(p); p.hp = p.stats.maxHp; p.god = true;
  return { world, p, run, door: () => [...world.zones.get('continent')!.npcs.values()].find((e) => e.name === 'The Drowned Abbey')! };
}
const land = (w: World) => w.zones.get('continent')!;

describe('the door on the coast', () => {
  it('is reached on foot from those who send one there, and one gets away from it again', () => {
    const { world, run, p } = country(), zone = land(world), to = step();
    teleportPlayer(zone, p, to.x, to.z); run(2000);
    // The step before it is ground one can stand on and walk away from: nobody who comes out is put anywhere else.
    const sure = sureGround(zone, to.x, to.z)!;
    expect(Math.hypot(sure.x - to.x, sure.z - to.z)).toBeLessThan(1);
    for (const who of ['hollowdown:martin', 'hollowdown:philippa'] as const) {
      const from = PEOPLE[who], s = searchWay(zone.collision, from, to); let way: readonly { x: number; z: number }[] | null = null;
      for (let i = 0; i < 20_000 && !way; i++) way = s.advance(1000);
      expect(way!.length, `${who}: no way`).toBeGreaterThan(2);
      const straight = Math.hypot(from.x - to.x, from.z - to.z); console.log(`${who}: ${Math.round(straight)} m straight, ${Math.round(lengthOf(way!))} m on foot`);
      expect(lengthOf(way!)).toBeLessThan(straight * 2.6 + 150);
      // The last hundred metres by foot, there and back.
      for (const line of [[...way!], [...way!].reverse()]) {
        const near = line.filter((q) => Math.hypot(q.x - to.x, q.z - to.z) < 110); let at: { x: number; z: number } = near[0]!;
        for (const q of near.slice(1)) { const f = feetTo(zone.collision, at, q, 0.6); expect(f.off, `${who}: held up at ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`).toBeLessThan(0.7); at = f; }
      }
    }
  }, 240_000);

  it('nobody lies in wait on the step before it, and one stands there in peace for as long as one likes', () => {
    const { world, run, p } = country(), zone = land(world), to = step();
    p.god = false; teleportPlayer(zone, p, to.x, to.z); let low = 1; for (let t = 0; t < 90_000; t += 1000) { run(1000); low = Math.min(low, p.hp / p.stats.maxHp); }
    expect(low).toBe(1); expect(p.self.combat).toBe(false);
  }, 240_000);

  it('says once to whoever is not up to it yet what is behind it, and lets him in all the same', () => {
    const { world, p, run, door } = country(), to = step(), said = (): string[] => p.outbox.splice(0).flatMap((m) => (m.t === 'notice' ? [m.text] : []));
    setLevel(land(world), p, 12); teleportPlayer(land(world), p, to.x, to.z); run(1500); said();
    interact(land(world), p, door().id, world.now); run(400); expect(p.zoneId).toBe('continent'); expect(said()).toContain(DUNGEONS.drowned_abbey.warns!.text);
    interact(land(world), p, door().id, world.now); run(400); expect(p.zoneId).toBe('drowned_abbey');
  }, 240_000);

  it('lets one in, wakes the dead of the first stretch in the lodge, and lets one out where one came in', () => {
    const { world, p, run, door } = country(), to = step(), d = DOOR();
    teleportPlayer(land(world), p, to.x, to.z); run(1500);
    const at = feetTo(land(world).collision, p.move, d, 2.6);
    expect(at.off, 'one can walk up to it').toBeLessThan(3.2);
    teleportPlayer(land(world), p, at.x, at.z); run(200);
    interact(land(world), p, door().id, world.now); run(400);
    expect(p.zoneId).toBe('drowned_abbey');
    const l = zoneOf(world, p).dungeon!, lodge = ABBEY.checkpoints[0]!;
    expect(Math.hypot(p.move.x - lodge.x, p.move.z - lodge.z)).toBeLessThan(1.5);
    // He falls on the terraces, before he has reached anything.
    const vines = l.inRoom('vines', false)!;
    teleportPlayer(l.zone, p, vines.x, vines.z); run(300); p.god = false; die(l.zone, p, null as never); run(300); respawn(l.zone, p); run(300);
    expect(p.state).not.toBe('dead'); expect(Math.hypot(p.move.x - lodge.x, p.move.z - lodge.z)).toBeLessThan(2);
    const out = l.fixtures.get('exit')!, f = feetTo(l.zone.collision, p.move, out.move, 2);
    expect(f.off, 'from where one wakes up one walks to the way out').toBeLessThan(2.2);
    teleportPlayer(l.zone, p, f.x, f.z); p.lastCombatAt = -Infinity; run(300);
    interact(l.zone, p, out.id, world.now); run(400);
    expect(p.zoneId).toBe('continent'); expect(Math.hypot(p.move.x - to.x, p.move.z - to.z)).toBeLessThan(1.5);
  }, 120_000);

  it('and whoever was inside when the house was built anew stands before it', () => {
    const a = country(), to = step();
    teleportPlayer(land(a.world), a.p, to.x, to.z); a.run(1500);
    interact(land(a.world), a.p, a.door().id, a.world.now); a.run(400);
    expect(a.p.zoneId).toBe('drowned_abbey');
    // Anywhere in the old one, alive or dead: what is stored is the step before the door, and this server has never heard of his copy.
    for (const dead of [false, true]) {
      a.p.move.x = 3; a.p.move.z = 41; if (dead) { a.p.god = false; die(zoneOf(a.world, a.p), a.p, null as never); }
      const state = captureState(a.p), b = createWorld([CONTINENT], 12, 0, { start: 'continent' });
      const { zone, player } = spawnCharacter(b, { id: 'una', name: 'Una', classId: 'warrior', state: structuredClone(state), awayMs: 20_000 } as never);
      expect(zone.def.id).toBe('continent'); expect(player.state).not.toBe('dead'); expect(player.hp).toBeGreaterThan(1);
      expect(Math.hypot(player.move.x - to.x, player.move.z - to.z)).toBeLessThan(2);
      for (let t = 0; t < 1500; t += 50) tickWorld(b, b.now + 50);
      expect(feetTo(zone.collision, player.move, { x: player.move.x + Math.sin(DOOR().yaw) * 12, z: player.move.z + Math.cos(DOOR().yaw) * 12 }, 0.6).off, 'and walks away').toBeLessThan(0.8);
    }
  }, 120_000);
});

describe('The Abbot\'s Bell', () => {
  it('is taken from the Sister, leads to the door, counts in the pit and is told in Wethercross', () => {
    const { world, p, run, door } = country(), id = 'tale:hollowdown:bell' as TaleId, tale = TALES[id]!, heard: ServerMsg[] = [];
    const listen = (ms: number): void => { for (let t = 0; t < ms; t += 200) { run(200); heard.push(...p.outbox.splice(0)); } };
    const last = <T extends ServerMsg['t']>(t: T) => heard.findLast((m) => m.t === t) as Extract<ServerMsg, { t: T }> | undefined, wire = () => last('tales')?.log.find((t) => t.id === id);
    const meet = (who: keyof typeof PEOPLE): NpcEntity => { const at = PEOPLE[who]; teleportPlayer(land(world), p, at.x + 0.9, at.z + 0.9); let e: NpcEntity | undefined; for (let i = 0; i < 40 && !e; i++) { listen(400); e = [...land(world).npcs.values()].find((q) => q.person?.id === who); } interact(land(world), p, e!.id, world.now); listen(400); return e!; };
    const say = (msg: unknown): void => { expect(queueAction(p.control, msg as ActionIntent, world.now)).toBe(true); };
    p.tales = { ...p.tales, done: [...p.tales.done, ...(tale.after ?? [])] };
    meet('hollowdown:philippa' as never);
    expect(last('talk')?.tales.find((t) => t.id === id)?.status).toBe('available');
    say({ t: 'quest', action: 'accept', questId: id }); listen(400);
    const d = DOOR(), goal = wire()!.goals[0]!;
    expect(Math.hypot(goal.x - d.x, goal.z - d.z), 'the arrow leads to the door').toBeLessThan(40);
    const to = step(); teleportPlayer(land(world), p, to.x, to.z); listen(1500);
    interact(land(world), p, door().id, world.now); listen(400);
    const l = zoneOf(world, p).dungeon!;
    const touch = (name: string, wait: number): void => { const f = l.fixtures.get(name)!; expect(f, name).toBeDefined(); teleportPlayer(l.zone, p, f.move.x + Math.sin(f.move.yaw) * 1.2, f.move.z + Math.cos(f.move.yaw) * 1.2); p.lastCombatAt = -Infinity; listen(400); interact(l.zone, p, f.id, world.now); listen(wait); };
    for (const boss of ['gudgeon', 'scrivener', 'precentor', 'abbot']) {
      if (boss === 'abbot') { touch('wheel_crypt', 13_000); touch('wheel_bell', 16_000); }
      const e = l.zone.enemies.get(l.bosses.get(boss)!.entity!)!; expect(e, boss).toBeDefined();
      teleportPlayer(l.zone, p, e.move.x + 2, e.move.z + 2); listen(200); e.credit.add(p.id); die(l.zone, e, p.id); listen(1000);
      expect(l.bosses.get(boss)!.state, boss).toBe('down');
    }
    expect(wire()?.status, 'it counts').toBe('ready');
    // He ties up the bell as well, and climbs out by its rope.
    touch('bell', 45_000); touch('way_up', 600);
    expect(p.zoneId).toBe('continent');
    const ender = enderOf(tale, 'warrior'); meet(ender); const at = wire()!.goals[0]!;
    expect(Math.hypot(at.x - PEOPLE[ender].x, at.z - PEOPLE[ender].z)).toBeLessThan(1);
    const bag = p.inv.bag.length; say({ t: 'quest', action: 'turnin', questId: id }); listen(400);
    expect(wire()).toBeUndefined(); expect(p.tales.done).toContain(id); expect(p.inv.bag.length).toBe(bag + 1);
  }, 240_000);
});
