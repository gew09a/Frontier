import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { TICK_MS, mulberry32, type ClassId, type ProvingClientMsg, type ServerMsg, type TreeId } from '@frontier/shared';
import { COUNTDOWN_MS, PAUSE_MS, PIT, USUAL_LINE_UP, usualKit, type ModeId, type Side } from '@frontier/shared/proving';
import { hurt } from './provingHelp.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { createWorld, despawnPlayer, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import { createZone } from '../src/sim/zone.ts';
import { isBlade, isMender } from '../src/world/proving/bots/view.ts';
import { openProving } from '../src/world/proving/mode.ts';

function bench() {
  const world = createWorld([PIT], 5, 1000), zone = world.startZone, proving = openProving(world, zone), heard = new Map<PlayerEntity, ServerMsg[]>();
  const run = (ms: number, until?: () => boolean): void => { for (let i = 0; i < ms / TICK_MS && !until?.(); i++) { tickWorld(world, world.now + TICK_MS); for (const f of zone.faults.splice(0)) throw new Error(f.what, { cause: f.err }); zone.events.length = 0; for (const p of zone.players.values()) { heard.set(p, [...heard.get(p) ?? [], ...p.outbox]); p.outbox.length = 0; } } };
  const join = (classId: ClassId, name = classId as string): PlayerEntity => { const p = spawnPlayer(zone, name, classId); proving.enter(p); return p; };
  const ask = (p: PlayerEntity, m: ProvingClientMsg): void => { proving.ask(p, m); run(TICK_MS); };
  const noBots = (p: PlayerEntity): void => ask(p, { t: 'proving', do: 'bots', fill: false, skill: 'good', lineUp: USUAL_LINE_UP });
  const mode = (p: PlayerEntity, m: ModeId): void => ask(p, { t: 'proving', do: 'mode', mode: m });
  const side = (p: PlayerEntity, s: Side | null): void => ask(p, { t: 'proving', do: 'side', side: s });
  return { world, zone, proving, run, join, ask, noBots, mode, side, heard, start: (p: PlayerEntity) => ask(p, { t: 'proving', do: 'start' }) };
}
const people = (b: ReturnType<typeof bench>) => b.proving.state.people;

describe('the match in the pit', () => {
  it('puts two people on two sides, behind shut gates, full of health, and lets them go after five seconds', () => {
    const b = bench(), a = b.join('warrior'), c = b.join('mage'); b.noBots(a);
    expect(people(b).map((o) => o.side)).toEqual([0, 1]);
    b.start(a);
    expect(b.proving.match.phase).toBe('countdown'); expect(b.proving.state.shut).toBe(true);
    expect(a.move.x).toBeLessThan(-31); expect(c.move.x).toBeGreaterThan(31); expect(a.hp).toBe(a.stats.maxHp);
    expect(b.zone.duel!.rivals(a.id, c.id)).toBe(false);
    b.run(COUNTDOWN_MS);
    expect(b.proving.match.phase).toBe('fighting'); expect(b.proving.state.shut).toBe(false); expect(b.zone.duel!.rivals(a.id, c.id)).toBe(true);
  });
  it('plays best of three, changes gates, stands everybody up again and tells what everybody did', () => {
    const b = bench(), a = b.join('warrior'), c = b.join('mage'); b.noBots(a); b.start(a); b.run(COUNTDOWN_MS);
    hurt(b.zone, a, c); b.run(TICK_MS);
    expect(b.proving.match).toMatchObject({ phase: 'pause', won: [1, 0] }); expect(c.state).toBe('dead');
    const told = b.heard.get(c)!.find((m) => m.t === 'provingReport');
    expect(told).toMatchObject({ round: 1, end: { winner: 0, why: 'fell' } }); expect(told!.t === 'provingReport' && told!.reports.length).toBe(2);
    b.run(PAUSE_MS);
    expect(b.proving.match).toMatchObject({ phase: 'countdown', round: 2 }); expect(c.state).toBe('idle'); expect(c.hp).toBe(c.stats.maxHp); expect(a.move.x).toBeGreaterThan(31);
    b.run(COUNTDOWN_MS); hurt(b.zone, a, c); b.run(TICK_MS);
    expect(b.proving.match).toMatchObject({ phase: 'over', won: [2, 0], result: { winner: 0 } });
    b.run(3200); expect(c.state).not.toBe('dead');
  });
  it('fills every empty place with a bot, and sends them home again', () => {
    const b = bench(), a = b.join('mage'); b.mode(a, 'pit_3'); b.start(a);
    const bots = people(b).filter((o) => o.bot);
    expect(bots.map((o) => o.side).sort()).toEqual([0, 0, 1, 1, 1]);
    // He is a mage, so nobody else of his side is one.
    expect(bots.filter((o) => o.side === 0).map((o) => o.kit.classId).sort()).toEqual(['ranger', 'warrior']);
    expect(a.party?.members.length).toBe(3);
    b.ask(a, { t: 'proving', do: 'stop' });
    expect(people(b)).toHaveLength(1); expect(a.party).toBeNull(); expect(b.zone.players.size).toBe(1);
  });
  it('lets somebody become another class at once, and in a fight from the next round on', () => {
    const b = bench(), a = b.join('warrior'), c = b.join('mage'); b.noBots(a);
    const became: [PlayerEntity, PlayerEntity][] = []; b.world.onBecame = (o, n) => became.push([o, n]);
    b.ask(a, { t: 'proving', do: 'kit', kit: usualKit('ranger', 'packbond') });
    const r = became[0]![1]; expect(r.classId).toBe('ranger'); expect(r.name).toBe(a.name); expect(b.zone.players.has(a.id)).toBe(false); expect(r.build.known.call_hound).toBeDefined();
    b.start(r); b.run(COUNTDOWN_MS);
    b.ask(r, { t: 'proving', do: 'kit', kit: usualKit('mage') }); expect(became).toHaveLength(1);
    hurt(b.zone, c, r); b.run(PAUSE_MS + 2 * TICK_MS);
    expect(became).toHaveLength(2); expect(became[1]![1].classId).toBe('mage');
    expect(b.proving.match.fighters.map((f) => f.id)).toContain(became[1]![1].id); expect(b.zone.players.size).toBe(2);
  });
  it('whoever watches has no hand in it, and whoever leaves has lost', () => {
    const b = bench(), a = b.join('warrior'), c = b.join('mage'), w = b.join('mage', 'third'); b.noBots(a); b.side(w, null); b.start(a); b.run(COUNTDOWN_MS);
    expect(b.zone.duel!.watches(w.id)).toBe(true); expect(b.zone.duel!.rivals(a.id, w.id)).toBe(false);
    b.proving.leave(c); despawnPlayer(b.zone, c); b.run(TICK_MS);
    expect(b.proving.match).toMatchObject({ phase: 'over', result: { winner: 0, why: 'left' } });
  });
  it('lets somebody who lost his line fight on from the next round, in the place a bot has or nobody', () => {
    const b = bench(), a = b.join('warrior'), c = b.join('mage'); b.mode(a, 'pit_3'); b.start(a); b.run(COUNTDOWN_MS);
    b.proving.leave(c); despawnPlayer(b.zone, c); b.run(TICK_MS);
    expect(b.proving.match.phase).toBe('fighting');
    const back = b.join('mage', 'back'); b.run(TICK_MS);
    expect(people(b).find((o) => o.id === back.id)).toMatchObject({ side: 1, in: false });
    b.run(300_000, () => b.proving.match.round === 2);
    expect(people(b).find((o) => o.id === back.id)).toMatchObject({ side: 1, in: true });
    expect(b.proving.match.fighters.filter((f) => f.side === 1)).toHaveLength(3);
    const d = b.join('ranger'); b.side(d, 1); b.run(300_000, () => b.proving.match.round === 3 || b.proving.match.phase === 'over');
    if (b.proving.match.round === 3) { expect(people(b).find((o) => o.id === d.id)!.in).toBe(true); expect(b.proving.match.fighters.filter((f) => f.side === 1)).toHaveLength(3); expect(b.zone.players.size).toBe(6); }
  });
  it('plays several matches at the same time, each in a ground of its own', () => {
    const b = bench(), two = createZone(PIT, mulberry32(9), b.zone.nextId, b.world.now, 'proving_pit#2'); b.world.zones.set('proving_pit#2', two);
    const other = openProving(b.world, two), a = b.join('warrior'), c = spawnPlayer(two, 'elsewhere', 'mage'); other.enter(c);
    b.start(a); b.run(COUNTDOWN_MS);
    expect(b.proving.match.phase).toBe('fighting'); expect(other.match.phase).toBe('waiting'); expect(other.state.people).toHaveLength(1);
    other.ask(c, { t: 'proving', do: 'start' }); b.run(1000);
    expect(other.match.phase).toBe('countdown'); expect(other.state.shut).toBe(true); expect(b.proving.state.shut).toBe(false);
    expect(b.zone.duel!.rivals(a.id, c.id)).toBe(false); expect(two.players.size).toBe(2);
  });
  it('does not begin where there is nobody to fight, and says so', () => {
    const b = bench(), a = b.join('warrior'); b.noBots(a); b.start(a);
    expect(b.proving.match.phase).toBe('waiting'); expect(b.heard.get(a)!.some((m) => m.t === 'notice' && m.kind === 'error')).toBe(true);
  });
  it('stops when the last person has gone, and the next one finds it empty', () => {
    const b = bench(), a = b.join('warrior'); b.start(a); b.run(COUNTDOWN_MS + 500);
    b.proving.leave(a); despawnPlayer(b.zone, a); b.run(TICK_MS);
    expect(b.zone.players.size).toBe(0); expect(b.proving.match.phase).toBe('waiting');
  });
  it('bots fight each other to an end, by their own feet and keys', () => {
    const b = bench(), a = b.join('warrior'); b.side(a, null); b.start(a);
    b.run(200_000, () => b.proving.match.rounds.length > 0);
    expect(b.proving.match.rounds[0]).toMatchObject({ why: 'fell' });
  });
  it('bots play what they have learned: a healer mends, and a ranger with a knife uses it', () => {
    const b = bench(), a = b.join('warrior'), kit = (c: ClassId, tree: TreeId) => usualKit(c, tree); b.side(a, null); b.mode(a, 'pit_3');
    const side = [kit('mage', 'hearthkeeper'), kit('ranger', 'briarfoot'), kit('warrior', 'red_harvest')];
    b.ask(a, { t: 'proving', do: 'bots', fill: true, skill: 'good', lineUp: [side, side] }); b.start(a);
    const all = [...b.zone.players.values()].filter((p) => p !== a);
    expect(all.filter(isMender)).toHaveLength(2); expect(all.filter((p) => isBlade(p) && p.classId === 'ranger')).toHaveLength(2);
    b.run(200_000, () => b.proving.match.rounds.length > 0);
    const told = b.heard.get(a)!.find((m) => m.t === 'provingReport')!, deeds = told.t === 'provingReport' ? told.reports.flatMap((r) => r.deeds) : [], sum = (id: string, k: 'uses' | 'healing'): number => deeds.filter((d) => d.abil === id).reduce((t, d) => t + d[k], 0);
    expect(sum('long_knife', 'uses')).toBeGreaterThan(0); expect(sum('arcane_mend', 'healing') + sum('banked_embers', 'healing')).toBeGreaterThan(200);
  });
});
