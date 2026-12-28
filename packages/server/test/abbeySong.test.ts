import { describe, expect, it } from 'vitest';
import { clockAt, isPhase } from '@frontier/shared';
import { taleLogFrom } from '../src/db/tales.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { movePlayer, spawnPlayer, zoneOf } from '../src/sim/world.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { metaOfFixture } from '../src/world/instances/fixtures.ts';
import { happen } from '../src/world/instances/script.ts';
import { ABBEY, house, type House } from './abbeyHouse.ts';

/** What the choir sings, who walks beside whom, and what comes of it when somebody knows his part. */
const MARK = 'tale:hollowdown:forty_one#finished';
const phase = (l: DungeonLife, id: string): string => clockAt(ABBEY.clocks!.find((c) => c.id === id)!, l.clocks[id]!, l.zone.now).phase;
const until = (h: House, ok: () => boolean, most = 120_000): void => { for (let t = 0; t < most && !ok(); t += 50) h.run(50); expect(ok()).toBe(true); };
const first = (l: DungeonLife, pack: string): EnemyEntity | undefined => { for (const id of l.packs.get(pack)?.alive ?? []) return l.zone.enemies.get(id); return undefined; };
const goes = (h: House, p: PlayerEntity, mx: number, mz: number, ms: number, jump = 0): void => { let seq = p.control.ackSeq; h.run(ms, () => { enqueueCommands(p.control, [1, 2, 3].map(() => [++seq, mx, mz, 0, jump] as const), h.world.now); }); };
const worn = (p: PlayerEntity): boolean => p.activeAuras.some((a) => a.def.id === 'in_his_place');
const told = (p: PlayerEntity): string => p.outbox.flatMap((m) => (m.t === 'notice' ? [m.text] : [])).join(' | ');
/** Uses what stands there without waiting for the hour of it: the hour is what is tested. */
const take = (h: House, p: PlayerEntity, id: string): void => { const e = h.l.fixtures.get(id)!; interact(h.l.zone, p, e.id, h.world.now); h.run((ABBEY.fixtures.find((f) => f.id === id)!.ms || 0) + 200); };
/** Everything as it is when somebody has put on what lies there. */
function dressed(n: number, o: Parameters<typeof house>[1] = {}): House { const h = house(n, o); h.room(h.p, 'cloister'); h.run(600); h.use(h.p, 'scratch_bed'); h.use(h.p, 'dry_bed'); expect(worn(h.p)).toBe(true); return h; }
const toStall = (h: House, p = h.p): void => { const e = h.l.fixtures.get('last_stall')!; h.put(p, e.move.x, e.move.z + 0.9); h.run(100); take(h, p, 'last_stall'); expect(phase(h.l, 'song')).toBe('verse'); };
const sing = (h: House, p = h.p): void => { until(h, () => phase(h.l, 'song') === 'rest', 30_000); h.run(400); take(h, p, 'rest'); };

describe('the goat', () => {
  it('goes the other way at the stroke, is somewhere else afterwards, and in the end comes along', () => {
    const h = house(2), { l, p } = h; p.god = h.all[1]!.god = true; h.room(p, 'steps'); h.run(600); h.put(h.all[1]!, 83, 131);
    for (const [here, next, x, z] of [['vines', 'lane', -89, 117.5], ['lane', 'halt', 15.6, 63], ['halt', 'bed', 60, -19.4]] as const) {
      const goat = first(l, `goat_${here}`)!; expect(goat, here).toBeDefined(); until(h, () => phase(l, 'bell') === 'toll' && Math.hypot(goat.move.x - x, goat.move.z - z) < 1, 60_000);
      h.put(p, x + 1.4, z); h.run(100); expect(metaOfFixture(l, p, l.fixtures.get(`scratch_${here}`)!).prompt).toBeDefined(); take(h, p, `scratch_${here}`); expect(l.done.has(`use:scratch_${here}`)).toBe(true);
      until(h, () => phase(l, 'bell') === 'still'); h.run(8500); expect(Math.hypot(goat.move.x - x, goat.move.z - z), here).toBeGreaterThan(5); expect(metaOfFixture(l, p, l.fixtures.get(`scratch_${here}`)!).prompt).toBeUndefined();
      // Not under anybody's eyes.
      h.put(p, 83, 131); until(h, () => l.packs.has(`goat_${next}`), 100_000); expect(l.packs.has(`goat_${here}`)).toBe(false); expect(l.fixtures.has(`scratch_${here}`)).toBe(false);
    }
    const goat = first(l, 'goat_bed')!; expect(goat.move.y - l.zone.collision.height(goat.move.x, goat.move.z)).toBeGreaterThan(0.4); h.use(p, 'scratch_bed'); h.room(p, 'cloister'); h.run(9000); expect(Math.hypot(goat.move.x - p.move.x, goat.move.z - p.move.z)).toBeLessThan(5);
    // Nobody hurts it, and it hurts nobody.
    h.strike(p, goat, 500); h.run(200); expect(goat.state).not.toBe('dead'); expect(goat.hp).toBe(goat.stats.maxHp); expect(goat.threat.entries.size).toBe(0);
  }, 120_000);
  it('is in the house for whoever comes by another way, and lies on what somebody has folded', () => {
    const h = house(1), { l, p } = h; expect(l.packs.has('goat_bed')).toBe(false); h.room(p, 'refectory'); h.run(600); expect(l.packs.has('goat_bed')).toBe(true); expect(l.fixtures.has('dry_bed')).toBe(false);
    h.use(p, 'scratch_bed'); expect(l.fixtures.has('dry_bed')).toBe(true); const g = first(l, 'goat_bed')!; h.room(p, 'cloister'); h.run(3000); expect(Math.hypot(g.move.x - p.move.x, g.move.z - p.move.z)).toBeGreaterThan(6);
  });
});

describe('a habit', () => {
  it('there is one, and whoever wears it is taken for one of them for as long as he goes as they do', () => {
    const h = dressed(2), { l, p } = h, q = h.all[1]!; q.god = true; h.use(q, 'dry_bed'); expect(worn(q)).toBe(false); expect(told(q)).toContain('somebody is wearing it');
    const e = first(l, 'walk')!; q.god = false; h.put(q, 83, 131); h.put(p, e.move.x + 1.6, e.move.z); h.run(1500); expect(l.hidden.has(p.id)).toBe(true); expect(e.threat.entries.size).toBe(0); expect(worn(p)).toBe(true);
    const x = p.move.x, z = p.move.z; until(h, () => phase(l, 'bell') === 'toll', 30_000); goes(h, p, 0, 1, 1000); const m = Math.hypot(p.move.x - x, p.move.z - z); expect(m).toBeGreaterThan(1.5); expect(m).toBeLessThan(3.4); expect(worn(p)).toBe(true);
    // A jump, and for four seconds nobody has understood it yet.
    h.room(p, 'slype'); goes(h, p, 0, 0, 400, 1); h.run(100); expect(worn(p)).toBe(false); expect(l.hidden.has(p.id)).toBe(true); h.run(4200); expect(l.hidden.has(p.id)).toBe(false); expect(told(p)).toContain('slips from your shoulders');
    h.use(q, 'dry_bed'); expect(worn(q)).toBe(true);
  });
  it('stands when it rings', () => {
    const h = dressed(1), { l, p } = h; h.room(p, 'cloister'); until(h, () => phase(l, 'bell') === 'still'); h.run(4000); expect(worn(p)).toBe(true); goes(h, p, 0, 1, 700); expect(worn(p)).toBe(false);
  });
  it('is not taken along: not by the dead, not into a fight, not out of the door', () => {
    const h = dressed(2), { l, p } = h; applyAura(l.zone, p, 'dragged', snapshotAttacker(p), l.zone.now); movePlayer(h.world, p, h.world.startZone.def.id); h.run(300); expect(worn(p)).toBe(false); expect(l.guised.size).toBe(0);
    const q = h.all[1]!; h.use(q, 'dry_bed'); expect(worn(q)).toBe(true); h.strike(q, h.boss('scrivener'), 10); h.run(200); expect(worn(q)).toBe(false);
  });
  it('whoever stands beside the last of them is told that he is late', () => {
    const h = dressed(1), { l, p } = h, heard: string[] = []; until(h, () => phase(l, 'bell') === 'still'); const last = [...l.packs.get('at_the_door')!.alive].at(-1)!, e = l.zone.enemies.get(last)!;
    h.put(p, e.move.x, e.move.z + 1.2); h.run(1000, () => { for (const v of l.zone.events) if (v.ev.e === 'say') heard.push(v.ev.text); }); expect(heard).toContain('You\'re late.'); expect(e.threat.entries.size).toBe(0);
  });
});

describe('the last stall', () => {
  it('is for nobody else, and nobody is asked to sing but in the rest', () => {
    const h = dressed(2), { l } = h, q = h.all[1]!; q.god = true; const e = l.fixtures.get('last_stall')!; h.empty(); h.put(q, e.move.x, e.move.z + 0.9); h.run(100); take(h, q, 'last_stall'); expect(phase(l, 'song')).toBe('before'); expect(told(q)).toContain('never been lit');
    h.put(q, 83, 131); toStall(h); const asked = (): boolean => metaOfFixture(l, h.p, l.fixtures.get('rest')!).prompt !== undefined; expect(asked()).toBe(false); until(h, () => phase(l, 'song') === 'rest', 9000); expect(asked()).toBe(true); until(h, () => phase(l, 'song') === 'tail', 9000); expect(asked()).toBe(false); expect(l.done.has('use:rest')).toBe(false);
  });
  it('sung in the right place it goes on to its end, and nobody fights any more', () => {
    const h = dressed(3), { l, p } = h, [, a, b] = h.all as [PlayerEntity, PlayerEntity, PlayerEntity]; h.room(a, 'gallery'); h.put(b, 83, 131); a.god = true;
    // One of the others is in a fight of his own just then.
    const foe = first(l, 'watchers')!; h.strike(a, foe, 1); toStall(h); sing(h); expect(l.done.has('use:rest')).toBe(true); expect(phase(l, 'song')).toBe('whole'); until(h, () => l.done.has('boss:precentor:peace'), 40_000); h.run(6000);
    const she = h.boss('precentor'); expect(l.bosses.get('precentor')!.state).toBe('down'); expect(she.friend).toBe(true); expect(she.state).not.toBe('dead'); expect(worn(p)).toBe(false);
    for (const g of ['crypt_gate', 'great_door', 'rood_middle']) expect(l.open.has(g), g).toBe(true); expect(l.reached.has('rows')).toBe(true);
    h.run(8000); expect(foe.threat.entries.size).toBe(0); for (const run of l.packs.values()) for (const id of run.alive) expect(l.zone.enemies.get(id)!.friend).toBe(true);
    const near = first(l, 'aisle_south')!; h.put(b, near.move.x + 1.5, near.move.z); h.run(2000); expect(near.threat.entries.size).toBe(0); h.strike(b, near, 400); expect(near.hp).toBe(near.stats.maxHp);
    // The door stays open when it has rung, what she has is there for everybody, and the page for one.
    until(h, () => phase(l, 'bell') === 'toll', 100_000); expect(l.open.has('great_door')).toBe(true);
    const bags = h.all.map((q) => q.inv.bag.length); for (const q of h.all) h.use(q, 'plate'); expect(h.all.every((q, i) => q.inv.bag.length > bags[i]!)).toBe(true);
    h.use(a, 'page'); expect(a.inv.bag.some((i) => i.unique === 'the_rest')).toBe(false); h.use(p, 'page'); expect(p.inv.bag.filter((i) => i.unique === 'the_rest')).toHaveLength(1); h.use(p, 'page'); expect(p.inv.bag.filter((i) => i.unique === 'the_rest')).toHaveLength(1);
    // Somebody who comes only now finds it as it is.
    const late = spawnPlayer(h.world.startZone, 'Late', 'mage'); h.run(50); expect(zoneOf(h.world, late)).not.toBe(l.zone);
  }, 120_000);
  it('three times in the wrong place, and it is an ordinary evening with everybody on his feet', () => {
    const h = dressed(2), { l, p } = h, q = h.all[1]!; h.empty(); p.god = q.god = true; h.put(q, -30, -86); q.god = true; l.hands.set('they_sing', Infinity); h.boss('precentor').notice = 0; h.put(q, 83, 131); toStall(h); h.run(2000); take(h, p, 'rest'); expect(l.done.has('use:rest')).toBe(false);
    until(h, () => l.bosses.get('precentor')!.state === 'fight', 45_000); expect(worn(p)).toBe(false); expect(h.boss('precentor').hp).toBe(h.boss('precentor').stats.maxHp); expect(p.hp).toBe(p.stats.maxHp); h.run(500); expect(phase(l, 'song')).toBe('before'); expect(l.done.has('boss:precentor:peace')).toBe(false);
  }, 60_000);
  it('whoever lays hands on her meanwhile has chosen the ordinary evening, and it is all there', () => {
    const h = dressed(2), { l, p } = h, q = h.all[1]!; h.empty(); toStall(h); h.strike(q, h.boss('precentor'), 5); h.run(300); expect(l.bosses.get('precentor')!.state).toBe('fight'); expect(worn(p)).toBe(false); expect(phase(l, 'song')).toBe('before');
    h.fell(q, 'precentor'); h.run(300); expect(l.truce).toBe(false); expect(l.open.has('crypt_gate')).toBe(true); expect(l.fixtures.has('plate')).toBe(false); expect(l.fixtures.has('dry_bed')).toBe(false);
  }, 60_000);
  it('he who stands there dies, or goes: nothing is lost', () => {
    const h = dressed(2), { l, p } = h; h.empty(); toStall(h); movePlayer(h.world, p, h.world.startZone.def.id); h.run(400); expect(worn(p)).toBe(false); const q = h.all[1]!; q.god = true; h.room(q, 'crossing'); until(h, () => l.bosses.get('precentor')!.state === 'fight' || phase(l, 'song') === 'before', 60_000);
    expect(l.done.has('boss:precentor:peace')).toBe(false); h.fell(q, 'precentor'); expect(l.open.has('crypt_gate')).toBe(true);
  }, 60_000);
});

/** She has made her peace, and he sits alone. */
function alone(n: number): House { const h = house(n); for (const p of h.all) p.god = true; happen(h.l, 'use:rest', null, true); h.l.doers.set('use:rest', h.p.name); h.run(100); h.l.pending.push({ at: 0, acts: [{ t: 'peace', boss: 'precentor' }], next: 0, by: null, attempt: 0 }); h.run(200); h.use(h.p, 'wheel_crypt'); h.run(10_000); h.use(h.p, 'wheel_bell'); h.run(12_000); return h; }
describe('the last one, alone', () => {
  it('counts to forty and begins again; and once he need not', () => {
    const count = (h: House): string => { for (const p of h.all) p.outbox.length = 0; h.room(h.p, 'undercroft'); let all = ''; h.run(32_000, () => { all += told(h.p); h.p.outbox.length = 0; }); return all; };
    const h = house(1); h.p.god = true; h.use(h.p, 'wheel_crypt'); h.run(10_000); h.use(h.p, 'wheel_bell'); h.run(12_000); const all = count(h); expect(all).toContain('Thirty-nine'); expect(all).toContain('Forty.'); expect(all).toContain('Again.');
    const g = alone(1), one = count(g); expect(one).toContain('one voice: …forty-one'); expect(one).not.toContain('Again.'); g.run(90_000); expect(phase(g.l, 'bell')).toBe('toll');
  }, 60_000);
  it('calls, and nobody comes', () => {
    for (const quiet of [true, false]) {
      const h = quiet ? alone(3) : house(3), { l } = h, who = new Set<string>(); for (const p of h.all) p.god = true; if (!quiet) { h.use(h.p, 'wheel_crypt'); h.run(10_000); h.use(h.p, 'wheel_bell'); h.run(12_000); }
      const run = l.bosses.get('abbot')!, e = h.boss('abbot'); for (const p of h.all) h.put(p, 22, -86); h.strike(h.p, e, 5); h.run(600); e.hp = e.stats.maxHp * 0.6; h.run(8000, () => { for (const id of run.adds) who.add(l.zone.enemies.get(id)?.def.id ?? ''); }); e.hp = e.stats.maxHp * 0.3; h.run(8000, () => { for (const id of run.adds) who.add(l.zone.enemies.get(id)?.def.id ?? ''); });
      expect(who.size > 0, String(quiet)).toBe(!quiet);
    }
  }, 60_000);
  it('there are two things one can do then, and one of them stays with whoever was there', () => {
    const plain = house(1); plain.p.god = true; expect(plain.l.fixtures.has('bell_again')).toBe(false);
    const h = alone(2), { l, p } = h; h.fell(p, 'abbot'); h.run(300); expect(l.fixtures.has('bell')).toBe(true); expect(l.fixtures.has('bell_again')).toBe(true); h.use(p, 'bell_again'); expect(l.fixtures.has('bell')).toBe(false); expect(isPhase(ABBEY, l.clocks, 'after:stroke', l.zone.now)).toBe(true);
    for (const q of h.all) expect(q.tales.done.filter((d) => d === MARK)).toHaveLength(1); expect(taleLogFrom([{ tale_id: MARK, status: 'done', parts: null }]).done).toEqual([MARK]);
    // Up, all of them, to where one sees it.
    h.put(p, 22, -83.2); h.put(h.all[1]!, 22.6, -83.4); h.run(100); take(h, p, 'hands'); h.run(45_000); for (const q of h.all) expect(Math.hypot(q.move.x - 58, q.move.z - 88)).toBeLessThan(4); h.run(120_000); expect(phase(l, 'after')).toBe('evening');
    // The other way there is no second stroke.
    const g = alone(1); g.fell(g.p, 'abbot'); g.run(300); g.use(g.p, 'bell'); expect(g.l.fixtures.has('bell_again')).toBe(false); expect(g.p.tales.done).not.toContain(MARK);
  }, 120_000);
  it('somebody waits in the lodge for whoever has been there', () => {
    const h = house(1), { l, p } = h; expect(l.packs.has('goat_home')).toBe(false); p.tales = { ...p.tales, done: [...p.tales.done, MARK] }; movePlayer(h.world, p, h.world.startZone.def.id); h.run(300); movePlayer(h.world, p, 'drowned_abbey'); h.run(400);
    const n = zoneOf(h.world, p).dungeon!, g = first(n, 'goat_home')!; expect(g).toBeDefined(); h.run(200, undefined); const s = n.def.marks.sight!; for (const [x, z] of [[100, 130.4], [102.8, 118], [97.6, 109.4], [80, 100.8]] as const) { h.put(p, x, z); h.run(4500); expect(Math.hypot(g.move.x - x, g.move.z - z)).toBeLessThan(5); }
    h.put(p, s.x, s.z); h.run(12_000); expect(Math.hypot(g.move.x - s.x, g.move.z - s.z)).toBeLessThan(5); h.room(p, 'vines'); h.run(4000); expect(Math.hypot(g.move.x - s.x, g.move.z - s.z)).toBeLessThan(5);
  }, 60_000);
});
