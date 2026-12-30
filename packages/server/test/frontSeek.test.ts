import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { ServerMsg, WireSeeker } from '@frontier/shared';
import type { PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';

/** Whoever cannot do it alone finds those who are after the same place. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), world: await import('../src/sim/world.ts'), party: await import('../src/world/party/parties.ts') });
let m: Awaited<ReturnType<typeof load>>, war: string, alone: string;
beforeAll(async () => { m = await load(); const all = Object.values(m.s.TALES); war = all.find((d) => d.front && (d.group ?? 0) >= 5)!.id; alone = all.find((d) => d.front && !d.group)!.id; }, 60_000);

function yard(...names: string[]): { world: World; ps: PlayerEntity[]; run(ms: number): void; heard(p: PlayerEntity): ServerMsg[]; list(p: PlayerEntity): readonly WireSeeker[] } {
  const world = m.world.createWorld([{ ...m.s.SANDBOX, spawns: [] }], 3, 1000), ps = names.map((n) => m.world.spawnPlayer(world.startZone, n, 'warrior')), said = new Map<PlayerEntity, ServerMsg[]>();
  const heard = (p: PlayerEntity): ServerMsg[] => { const l = [...(said.get(p) ?? []), ...p.outbox.splice(0)]; said.set(p, l); return l; };
  for (const p of ps) p.tales = { ...p.tales, active: [{ id: war, parts: m.s.TALES[war]!.goals.map(() => 0) }, { id: alone, parts: m.s.TALES[alone]!.goals.map(() => 0) }] as never };
  return { world, ps, heard, run: (ms) => { for (let t = 0; t < ms; t += 50) m.world.tickWorld(world, world.now + 50); }, list: (p) => heard(p).filter((x) => x.t === 'seekers').at(-1)?.list ?? [] };
}

describe('looking for players', () => {
  it('is heard by everybody, and whoever comes is with him at once', () => {
    const g = yard('Anna', 'Bert', 'Cid'), [a, b, c] = g.ps as [PlayerEntity, PlayerEntity, PlayerEntity], say = (p: PlayerEntity, cmd: Parameters<typeof m.party.partyCommand>[2]) => m.party.partyCommand(g.world, p, cmd);
    say(a, { k: 'seek', tale: alone }); expect(g.list(b)).toEqual([]);
    say(a, { k: 'seek', tale: war });
    expect(g.list(b)).toEqual([{ id: a.id, name: 'Anna', classId: 'warrior', tale: war, us: 1 }]);
    const calls = (p: PlayerEntity) => g.heard(p).filter((x) => x.t === 'chat' && x.text.includes('looking for players')).length;
    expect([calls(a), calls(b)]).toEqual([0, 1]);
    // Off and on again is no way to shout.
    say(a, { k: 'seek', tale: null }); expect(g.list(b)).toEqual([]); say(a, { k: 'seek', tale: war }); expect(calls(b)).toBe(1);
    say(b, { k: 'join', id: a.id });
    expect(a.party?.members.map((x) => x.name)).toEqual(['Anna', 'Bert']); expect(b.party).toBe(a.party); expect(g.list(c)[0]!.us).toBe(2);
    // He is led now, and cannot open somebody else's door.
    say(b, { k: 'seek', tale: war }); expect(g.list(c)).toHaveLength(1);
    say(c, { k: 'join', id: b.id }); expect(c.party).toBeNull(); say(c, { k: 'join', id: a.id }); expect(a.party?.members).toHaveLength(3);
  });

  it('ends when he has it behind him, goes, or has looked long enough', () => {
    const g = yard('Anna', 'Bert'), [a, b] = g.ps as [PlayerEntity, PlayerEntity];
    m.party.partyCommand(g.world, a, { k: 'seek', tale: war }); g.run(2000); expect(g.list(b)).toHaveLength(1);
    a.tales = { ...a.tales, active: [] }; g.run(1100); expect(g.list(b)).toEqual([]);
    a.tales = { ...b.tales }; m.party.partyCommand(g.world, a, { k: 'seek', tale: war }); expect(g.list(b)).toHaveLength(1);
    m.world.despawnPlayer(g.world.startZone, a); g.run(1100); expect(g.list(b)).toEqual([]);
  });

  it('does not reach whoever has blocked him, in either direction', () => {
    const g = yard('Anna', 'Bert'), [a, b] = g.ps as [PlayerEntity, PlayerEntity];
    g.world.parties.manner = (p, o) => (p === a && o === b ? 'mute' : null);
    m.party.partyCommand(g.world, a, { k: 'seek', tale: war }); g.run(1100);
    expect(g.heard(b).filter((x) => x.t === 'chat')).toEqual([]); expect(g.list(b)).toEqual([]);
    m.party.partyCommand(g.world, b, { k: 'seek', tale: war }); g.run(1100); expect(g.list(a).filter((s) => s.name === 'Bert')).toEqual([]);
    m.party.partyCommand(g.world, a, { k: 'join', id: b.id }); m.party.partyCommand(g.world, b, { k: 'join', id: a.id }); expect([a.party, b.party]).toEqual([null, null]);
  });
});
