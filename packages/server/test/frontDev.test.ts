import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { DevCommand } from '@frontier/shared';
import type { DevRights } from '../src/dev/own.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';

/** The dev panel in the second world: what it sends, who is answered, and that going somewhere changes nothing. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; process.env.FRONT = '1'; process.env.DEEP = '1'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), foot: await import('../src/sim/footing.ts'), state: await import('../src/world/frontline/war/state.ts'), intents: await import('../src/net/intents.ts'), own: await import('../src/dev/own.ts') });
let m: Awaited<ReturnType<typeof load>>, world: World, zone: Zone, p: PlayerEntity, now = 0;
const step = (ms: number): void => { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } };
beforeAll(async () => {
  m = await load(); m.land.installRealLand();
  world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }); zone = world.startZone; p = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true; step(1500);
}, 120_000);

/** As it comes in from a page; what he was told, where he is sent. */
function gives(dev: DevRights, cmd: DevCommand): { said: string[]; to: { x: number; z: number } | null } {
  p.outbox = []; zone.departures.length = 0;
  m.intents.applyIntent({ world, player: p, now, dev, desk: { stopWatching() {}, run() {}, whom: () => '' } as never, log() {}, broadcastChat() {}, friends: {} as never, barter: {} as never }, { t: 'dev', cmd });
  return { said: p.outbox.flatMap((o) => (o.t === 'notice' ? [o.text] : [])), to: zone.departures.find((d) => d.player === p)?.at ?? null };
}
const war = () => m.state.warIn(zone)!, seen = (): string => JSON.stringify([war().war, war().fast]);
const go = (to: string): DevCommand => ({ k: 'goto', to });
const WAR: DevCommand[] = [
  { k: 'node', do: 'phase', id: 'shore.1', to: 'front' }, { k: 'node', do: 'camps', id: 'shore.2' }, { k: 'node', do: 'captain', id: 'shore.2' }, { k: 'node', do: 'siege', id: 'shore.2', n: 3 },
  { k: 'war', do: 'before', id: 'shore.8' }, { k: 'war', do: 'attack', id: 'shore.1', n: 8 }, { k: 'war', do: 'alert', n: 60 }, { k: 'war', do: 'raid' }, { k: 'war', do: 'fast', n: 10 }, { k: 'war', do: 'reset' },
  { k: 'post', do: 'ours' }, { k: 'post', do: 'them' }, { k: 'post', do: 'none' }, { k: 'post', do: 'grow' }, { k: 'post', do: 'attack', n: 6 }, { k: 'post', do: 'ring' }, { k: 'post', do: 'push', n: 12 },
  { k: 'deep', do: 'on' }, { k: 'deep', do: 'off' }, { k: 'deep', do: 'alarm', n: 2 }, { k: 'deep', do: 'run' }, { k: 'trouble', do: 'open', id: 'rift' }, { k: 'trouble', do: 'grow' }, { k: 'trouble', do: 'end' },
];
const places = (): string[] => [
  ...m.f.FRONT_PLAN.nodes.map((n) => `place:${n.id}`), ...m.f.HAUNTS.map((h) => `haunt:${h.id}`), ...m.f.FRONT_PLAN.wilds.filter((w) => w.kind !== 'cave').map((w) => `${w.kind}:${w.id}`), ...m.f.EXITS.map((e) => `exit:${e.id}`), ...m.f.HALLS.map((h) => `hall:${h.id}`),
  'strong', 'strong:1', 'gate', 'gate:1', 'post', 'camp', 'behind', 'giver:tale:shore:muster',
];
const KIT: DevCommand[] = [{ k: 'giveSet', ilvl: 15, rarity: 'rare' }, { k: 'giveItem', base: 'sword', ilvl: 19, rarity: 'legendary' }, { k: 'giveGood', id: 'strand_iron', n: 20 }, { k: 'craft', stores: 60 }, ...(['kit', 'marks', 'wear', 'arms', 'mastery', 'great', 'cave', 'hour'] as const).map((d): DevCommand => ({ k: 'front', do: d, n: 1 })), { k: 'tale', id: 'tale:shore:muster', state: 'active' }];

describe('the dev panel in The Crossing', () => {
  it('answers no stranger, whatever his page sends', () => {
    const before = seen(), inv = JSON.stringify(p.inv), tales = JSON.stringify(p.tales);
    for (const cmd of [...WAR, ...KIT, ...places().map(go), go('inside:lamp'), go('goal:tale:shore:muster'), go('patrol'), go('wagon'), go('wargate')]) {
      const r = gives('none', cmd); expect(r.to, JSON.stringify(cmd)).toBeNull(); expect(r.said).toEqual(['Dev commands are disabled on this server.']);
    }
    expect([seen(), JSON.stringify(p.inv), JSON.stringify(p.tales)]).toEqual([before, inv, tales]);
  });
  it('lets the owner go anywhere online, and never move the war the others play in', () => {
    const before = seen();
    for (const cmd of WAR) { expect(m.own.mayRun('own', cmd.k)).toBe(false); expect(gives('own', cmd).said[0]).toMatch(/^Not here/); }
    let most = 0;
    for (const to of places()) {
      const t = performance.now(), r = gives('own', go(to)); most = Math.max(most, performance.now() - t);
      expect(r.to, `${to}: ${r.said.join()}`).not.toBeNull(); const { x, z } = r.to!, { bounds } = zone.def; expect(x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ, to).toBe(true);
      const g = m.foot.sureGround(zone, x, z); expect(g && Math.hypot(g.x - x, g.z - z), to).toBeLessThan(4);
    }
    console.log(`slowest way: ${most.toFixed(0)} ms`);
    // Whether anybody is on the road just now is another question: he is told so, or goes there.
    for (const to of ['patrol', 'wagon', 'wargate']) { const r = gives('own', go(to)); expect(r.to !== null || r.said[0]!.length > 0).toBe(true); }
    expect(seen()).toBe(before);
    expect(gives('own', go('haunt:nowhere')).said[0]).toBe('There is no such place.'); expect(gives('own', go('sawmill')).to).not.toBeNull();
  }, 120_000);
  it('goes to where a quest is given and done', () => {
    expect(gives('own', go('goal:tale:shore:muster')).to).toBeNull();
    gives('own', { k: 'tale', id: 'tale:shore:muster', state: 'active' }); const r = gives('own', go('goal:tale:shore:muster')), who = (m.s.PEOPLE as unknown as Record<string, { x: number; z: number }>)['front:quartermaster']!;
    expect(Math.hypot(r.to!.x - who.x, r.to!.z - who.z)).toBeLessThan(12);
  });
  it('moves the war on a server for building the game', async () => {
    const f = war(), ours = (id: string): boolean => m.f.isOurs(f.war.nodes[id as 'shore.1']);
    gives('all', { k: 'node', do: 'phase', id: 'shore.1', to: 'front' }); expect(ours('shore.1')).toBe(true); gives('all', { k: 'node', do: 'phase', id: 'shore.1', to: 'enemy' }); expect(ours('shore.1')).toBe(false);
    gives('all', { k: 'war', do: 'before', id: 'shore.8' }); expect(ours('shore.1') && ours('shore.7') && !ours('shore.8')).toBe(true);
    gives('all', { k: 'war', do: 'alert', n: 60 }); expect(f.war.lands.shore!.alert).toBe(60); gives('all', { k: 'war', do: 'fast', n: 10 }); expect(f.fast).toBe(10);
    for (const [cmd, by] of [['ours', /ours/], ['them', /Vhar/], ['none', /nobody/]] as const) expect(gives('all', { k: 'post', do: cmd }).said[0]).toMatch(by);
    // A push made by hand, once as it comes off the wire: what they make of it is said, and they gather.
    { const net = m.f.outpostNet(m.f.FRONT_PLAN), d = net.sites.filter((q) => q.post && !m.f.isHomely(m.f.FRONT_PLAN, net, m.f.siteNo(net, q.id)) && f.war.front!.posts[q.post.id]!.by === 'theirs' && net.near[m.f.siteNo(net, q.id)]!.some((j) => f.war.front!.posts[net.sites[j]!.id as `o${number}`]?.by === 'ours'))[2]!, look = { k: 'post', do: 'push' } as const, make = { ...look, n: 12 } as const; expect((await import('@frontier/shared/validation')).clientMsgSchema.safeParse({ t: 'dev', cmd: make }).success).toBe(true);
      for (const q of net.sites) if (q.post && Math.hypot(q.x - d.x, q.z - d.z) < 230) { p.move.x = q.x; p.move.z = q.z; gives('all', { k: 'post', do: 'ours' }); } p.move.x = d.x; p.move.z = d.z; expect(gives('all', make).said[0]).toMatch(/strength \d.*12 of us.*They dig in at/); gives('all', { k: 'war', do: 'fast', n: 20 }); step(40_000); expect(gives('all', look).said[0]).toMatch(/About \d+ gather at|They gather next in/); }
    gives('all', { k: 'deep', do: 'off' }); expect(m.f.deepOn()).toBe(false); gives('all', { k: 'deep', do: 'on' }); expect(m.f.deepOn()).toBe(true);
    expect(gives('all', { k: 'trouble', do: 'open', id: 'rift' }).said[0]).toMatch(/war gate/); expect(gives('all', go('wargate')).to).not.toBeNull();
    gives('all', { k: 'war', do: 'reset' }); expect(f.fast).toBe(1); expect(ours('shore.7')).toBe(false);
  });
});
