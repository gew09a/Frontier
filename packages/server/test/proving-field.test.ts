import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
import { ENEMY_ABILITIES, TICK_MS, type ClassId, type GameEvent, type ProvingClientMsg, type ServerMsg } from '@frontier/shared';
import { COUNTDOWN_MS, FIELD, FIELD_ORDER, GUARDED, MENDING, PIT, RAGE_AURA, USUAL_FOES, usualKit, type FoeChoice, type ModeId } from '@frontier/shared/proving';
import { die } from '../src/sim/combat/death.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { stopCasting } from '../src/sim/combat/stopCasting.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import { openProving } from '../src/world/proving/mode.ts';

function bench() {
  const world = createWorld([PIT, FIELD], 5, 1000, { start: 'proving_pit' }), pit = world.zones.get('proving_pit')!, field = world.zones.get('proving_field')!;
  openProving(world, pit); openProving(world, field);
  const heard: ServerMsg[] = [], log: GameEvent[] = [];
  const run = (ms: number, until?: () => boolean): void => { for (let i = 0; i < ms / TICK_MS && !until?.(); i++) { tickWorld(world, world.now + TICK_MS); for (const z of [pit, field]) { for (const f of z.faults.splice(0)) throw new Error(f.what, { cause: f.err }); if (z === field) log.push(...z.events.map((e) => e.ev)); z.events.length = 0; for (const p of z.players.values()) heard.push(...p.outbox.splice(0)); } } };
  const ask = (p: PlayerEntity, m: ProvingClientMsg): void => { (field.players.has(p.id) ? field : pit).proving!.ask(p, m); run(TICK_MS); };
  const join = (classId: ClassId, name: string = classId): PlayerEntity => { const p = spawnPlayer(pit, name, classId); pit.proving!.enter(p); return p; };
  const begin = (p: PlayerEntity, mode: ModeId, foes: Partial<FoeChoice> = {}, fill = false): void => { ask(p, { t: 'proving', do: 'mode', mode }); ask(p, { t: 'proving', do: 'bots', fill, skill: 'good', lineUp: [FIELD_ORDER, FIELD_ORDER] }); ask(p, { t: 'proving', do: 'foes', foes: { ...USUAL_FOES, ...foes } }); ask(p, { t: 'proving', do: 'start' }); run(COUNTDOWN_MS); };
  const foes = (): EnemyEntity[] => [...field.enemies.values()].filter((e) => e.state !== 'dead');
  return { world, pit, field, run, ask, join, begin, foes, heard, log, boss: () => foes().find((e) => e.def.rank === 'boss')! };
}
/** Nothing can kill him: for looking at what a boss does. */
const hardy = (p: PlayerEntity): void => { p.stats = { ...p.stats, maxHp: 1e7 }; p.hp = 1e7; };

describe('the field', () => {
  it('takes everybody along from the pit and back, each with what he was, and whoever comes later too', () => {
    const b = bench(), a = b.join('mage'), c = b.join('warrior'); b.run(TICK_MS);
    b.ask(a, { t: 'proving', do: 'kit', kit: usualKit('mage', 'hearthkeeper') }); b.ask(c, { t: 'proving', do: 'side', side: null });
    b.ask(a, { t: 'proving', do: 'mode', mode: 'boss_5' });
    expect([a.zoneId, c.zoneId]).toEqual(['proving_field', 'proving_field']); expect(b.pit.players.size).toBe(0);
    const s = b.field.proving!.state; expect(s.mode).toBe('boss_5'); expect(s.people.map((p) => [p.name, p.side, p.kit.tree])).toEqual([['mage', 0, 'hearthkeeper'], ['warrior', null, 'red_harvest']]);
    const late = b.join('ranger'); b.run(2 * TICK_MS); expect(late.zoneId).toBe('proving_field'); expect(b.field.proving!.state.mode).toBe('boss_5'); expect(b.field.proving!.state.people).toHaveLength(3);
    b.ask(late, { t: 'proving', do: 'mode', mode: 'pit_3' }); expect(late.zoneId).toBe('proving_field');
    b.ask(a, { t: 'proving', do: 'mode', mode: 'pit_3' });
    b.run(TICK_MS); expect(b.field.players.size).toBe(0); expect(b.pit.players.size).toBe(3); expect(b.pit.proving!.state.mode).toBe('pit_3');
  });
  it('puts up a boss who does nothing before it begins, comes by himself when nobody goes to him, and is gone afterwards', () => {
    const b = bench(), a = b.join('warrior'); b.ask(a, { t: 'proving', do: 'mode', mode: 'boss_3' }); b.ask(a, { t: 'proving', do: 'bots', fill: false, skill: 'good', lineUp: [FIELD_ORDER, FIELD_ORDER] }); b.ask(a, { t: 'proving', do: 'start' });
    expect(b.boss().name).toBe('Stone Golem'); expect(b.boss().friend).toBe(true);
    b.run(COUNTDOWN_MS + 5000); expect(b.boss().friend).toBe(false); expect(b.boss().threat.entries.size).toBe(0); expect(a.hp).toBe(a.stats.maxHp);
    b.run(60_000, () => a.state === 'dead');
    expect(a.state).toBe('dead'); b.run(TICK_MS);
    expect(b.field.proving!.match).toMatchObject({ phase: 'over', result: { winner: 1, why: 'fell' } }); expect(b.boss().friend).toBe(true);
    const told = b.heard.find((m) => m.t === 'provingReport'); expect(told?.t === 'provingReport' && told.foes.map((f) => f.name)).toEqual(['Stone Golem']);
    b.run(3200); expect(b.field.enemies.size).toBe(0); expect(a.state).not.toBe('dead'); expect(a.hp).toBe(a.stats.maxHp);
  });
  it('is won when the boss falls, and nobody earns anything for it', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'boss_5'); const xp = a.self.xp, coins = a.inv.coins, bag = a.inv.bag.length;
    b.boss().credit.add(a.id); const e = b.boss(); die(b.field, e, a.id); b.run(TICK_MS);
    expect(b.field.proving!.match.result).toEqual({ winner: 0, why: 'fell' }); expect([a.self.xp, a.inv.coins, a.inv.bag.length]).toEqual([xp, coins, bag]); expect(e.loot).toBeNull();
  });
  it('never hurts whoever only watches', () => {
    const b = bench(), a = b.join('warrior'), w = b.join('mage'); b.ask(w, { t: 'proving', do: 'side', side: null }); b.begin(a, 'boss_5', { boss: 'storm' }); hardy(a);
    b.run(60_000);
    expect(a.hp).toBeLessThan(1e7); expect(w.hp).toBe(w.stats.maxHp); expect(b.log.some((e) => e.e === 'dmg' && e.dst === w.id)).toBe(false);
  });
  it.each(['golem', 'warchief', 'storm'] as const)('the %s does everything that stands in his timetable', (boss) => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'boss_10', { boss }); hardy(a);
    b.run(75_000);
    const done = new Set(b.log.flatMap((e) => (e.e === 'tele' || e.e === 'castStart' ? [e.abil] : [])));
    for (const id of Object.keys(ENEMY_ABILITIES).filter((k) => k.startsWith('proving:') && ({ golem: ['fist', 'crush', 'quake', 'rocks', 'mend'], warchief: ['cleave', 'call', 'spears', 'roar'], storm: ['bolt', 'clap', 'eye', 'gale', 'static'] })[boss].includes(k.slice(8)))) expect(done, id).toContain(id);
  });
  it('guards the warchief as long as his helpers stand', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'boss_5', { boss: 'warchief' }); hardy(a);
    const has = (): boolean => b.boss().activeAuras.some((x) => x.def.id === GUARDED);
    b.run(60_000, () => b.foes().length > 1); b.run(TICK_MS); expect(b.foes().length).toBe(4); expect(has()).toBe(true);
    for (const e of b.foes()) if (e.def.rank !== 'boss') die(b.field, e, a.id);
    b.run(2 * TICK_MS); expect(has()).toBe(false); expect(b.field.proving!.match.phase).toBe('fighting');
  });
  it('lets the golem mend himself unless somebody breaks it off', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'boss_5'); hardy(a); const e = b.boss(); e.hp = e.stats.maxHp / 2;
    b.run(90_000, () => e.casting?.def.id === 'proving:mend'); expect(e.casting?.def.interruptible).toBe(true);
    stopCasting(b.field, e, 'interrupted', a.id); const hp = e.hp; b.run(8000); expect(e.hp).toBeLessThanOrEqual(hp);
    applyAura(b.field, e, MENDING, snapshotAttacker(e), b.field.now); b.run(6000); expect(e.hp).toBeGreaterThan(hp);
  });
  it('makes him furious when somebody tries to wait him out', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'boss_3'); hardy(a); const e = b.boss(); e.stats = { ...e.stats, maxHp: 1e8 }; e.hp = 1e8;
    b.run(8 * 60_000 * 0.8 + 30_000, () => e.activeAuras.some((x) => x.def.id === RAGE_AURA)); expect(e.activeAuras.some((x) => x.def.id === RAGE_AURA)).toBe(true);
  }, 20_000);
  it('fills ten places with bots who have two that hold and two that mend, five to a party', () => {
    const b = bench(), a = b.join('ranger'); b.begin(a, 'boss_10', {}, true); const all = b.field.proving!.state.people;
    expect(all).toHaveLength(10); expect(all.filter((p) => p.kit.tree === 'bulwark')).toHaveLength(2); expect(all.filter((p) => p.kit.tree === 'hearthkeeper')).toHaveLength(2); expect(a.party?.members).toHaveLength(5);
  });
  it('sends one wave after the other, and is won with the last', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'alone', { group: 'waves' }); hardy(a); let most = 0;
    for (let i = 0; i < 10; i++) { most = Math.max(most, b.field.proving!.state.wave?.n ?? 0); expect(b.field.proving!.match.phase).toBe('fighting'); for (const e of b.foes()) die(b.field, e, a.id); b.run(2 * TICK_MS); }
    expect(most).toBe(10); expect(b.field.proving!.match.result?.winner).toBe(0);
  });
  it('puts up any enemy, as many as asked, as strong as asked', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'alone', { group: 'any', kind: 'front:hound', count: 4, power: 100 });
    expect(b.foes().map((e) => [e.def.id, e.level])).toEqual(Array.from({ length: 4 }, () => ['front:hound', 12]));
  });
  it('can be begun anew in the middle of a fight, with other enemies and nothing left of the old ones', () => {
    const b = bench(), a = b.join('warrior'); b.begin(a, 'boss_5', { boss: 'storm' }); hardy(a); b.run(30_000);
    b.ask(a, { t: 'proving', do: 'foes', foes: { ...USUAL_FOES, boss: 'warchief' } }); expect(b.boss().name).toBe('Storm Elemental');
    b.ask(a, { t: 'proving', do: 'start' }); expect([...b.field.enemies.values()].map((e) => e.name)).toEqual(['Vhar Warchief']); expect(b.field.telegraphs).toHaveLength(0);
  });
  it('a group of bots beats a boss', () => {
    const b = bench(), a = b.join('ranger'); b.ask(a, { t: 'proving', do: 'side', side: null }); b.begin(a, 'boss_5', { boss: 'storm' }, true); b.ask(a, { t: 'proving', do: 'bots', fill: true, skill: 'best', lineUp: [FIELD_ORDER, FIELD_ORDER] }); b.ask(a, { t: 'proving', do: 'start' });
    b.run(8 * 60_000, () => b.field.proving!.match.phase === 'over'); expect(b.field.proving!.match.result?.winner).toBe(0);
  }, 60_000);
});
