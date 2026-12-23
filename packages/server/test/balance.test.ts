import { NODES, initialNodeStates, nodeSpawns, type ClassId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { dps, duel, manaSeconds, raid } from '../../../tests/bots/balance.ts';
import { LEVELS, PARTIES } from '../../../tests/bots/frontierBalance.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { playKiter } from '../../../tests/bots/kiting.ts';
import { CARELESS, GOOD } from '../../../tests/bots/rotations.ts';
import { fightMorghul } from '../../../tests/bots/siegeBalance.ts';

/**
 * The feel of a level 1 fight, pinned down. Wide bands on purpose: tuning is welcome, accidents
 * are not. Details: npx tsx tests/bots/balance.ts
 */
const CLASSES: ClassId[] = ['warrior', 'mage', 'ranger'];
const RUNS = 15;

describe('balance at level 1 without gear', () => {
  it.each(CLASSES)('%s beats a skirmisher in 6-10 s with health to spare, and a cultist in 5-9 s', (c) => {
    const skirmisher = duel(c, 'skirmisher', GOOD, RUNS);
    expect(skirmisher.kills).toBe(1);
    expect(skirmisher.seconds).toBeGreaterThan(5.5);
    expect(skirmisher.seconds).toBeLessThan(10);
    expect(skirmisher.hpLeft).toBeGreaterThan(0.45);
    const cultist = duel(c, 'cultist', GOOD, RUNS);
    expect(cultist.kills).toBe(1);
    expect(cultist.seconds).toBeGreaterThan(5);
    expect(cultist.seconds).toBeLessThan(9);
  });

  it.each(CLASSES)('%s beats a brute only by dodging', (c) => {
    const careful = duel(c, 'brute', GOOD, RUNS);
    expect(careful.kills).toBeGreaterThan(0.9);
    expect(careful.seconds).toBeGreaterThan(17);
    expect(careful.seconds).toBeLessThan(30);
    expect(duel(c, 'brute', CARELESS, RUNS).kills).toBeLessThan(0.3);
  });

  it('the champion kills every soloist, falls to a careful trio, and wipes a careless one', () => {
    for (const c of CLASSES) expect(duel(c, 'champion', GOOD, 8).kills).toBe(0);
    const careful = raid(GOOD, RUNS);
    expect(careful.wins).toBeGreaterThan(0.7);
    expect(careful.seconds).toBeGreaterThan(45);
    expect(careful.seconds).toBeLessThan(90);
    expect(raid(CARELESS, RUNS).wins).toBe(0);
  });

  it('out of the stance a warrior hits nearly as hard as the other two; mana lasts 25-40 s', () => {
    const [w, m, r] = CLASSES.map((c) => dps(c, 30, 10)) as [number, number, number];
    for (const ratio of [m / w, r / w]) { expect(ratio).toBeGreaterThan(1); expect(ratio).toBeLessThan(1.25); }
    expect(manaSeconds()).toBeGreaterThan(25);
    expect(manaSeconds()).toBeLessThan(40);
  });
});

describe('balance of the frontier, typical gear', () => {
  it.each(CLASSES)('%s takes on-level raiders at 5, 10, 15 and 20 even with nothing but the first lessons', (c) => {
    for (const level of LEVELS) {
      for (const enemy of ['skirmisher', 'cultist'] as const) {
        const d = duel(c, enemy, GOOD, 6, level);
        expect(d.kills, `${enemy} at ${level}`).toBe(1);
        expect(d.seconds, `${enemy} at ${level}`).toBeGreaterThan(3);
        // Above 10 enemies answer to lessons and talents these bots do not have (with both: 6 to 9 s, talentPower.test.ts).
        expect(d.seconds, `${enemy} at ${level}`).toBeLessThan(level > 10 ? 14 : 10);
      }
      const brute = duel(c, 'brute', GOOD, 6, level);
      expect(brute.kills).toBe(1);
      expect(brute.seconds).toBeGreaterThan(9);
      expect(brute.seconds).toBeLessThan(25);
    }
  });

  // These bots press what one learns up to level 5 and nothing after, so real groups are quicker. The healer has a healer's talents.
  it('a commander is a fight of one and a half to three minutes for 3 to 5 careful players', () => {
    for (const level of [11, 20]) for (const party of Object.values(PARTIES)) {
      const good = raid(GOOD, 5, { boss: 'commander', level, party });
      expect(good.wins).toBeGreaterThanOrEqual(0.8);
      expect(good.seconds).toBeGreaterThan(80);
      expect(good.seconds).toBeLessThan(205);
      // Five with a guard in the stance scrape through now and then. That is what guards are for.
      expect(raid(CARELESS, 8, { boss: 'commander', level, party }).wins).toBeLessThanOrEqual(0.75);
    }
  });
});

describe('the first minutes', () => {
  const spawns = nodeSpawns('dawnhold', initialNodeStates()), camps = [...new Set(spawns.map((s) => s.camp))].map((no) => spawns.filter((s) => s.camp === no));
  const away = (c: readonly { x: number; z: number }[]): number => Math.hypot(c.reduce((n, s) => n + s.x, 0) / c.length - NODES.dawnhold.x, c.reduce((n, s) => n + s.z, 0) / c.length - NODES.dawnhold.z);

  it('the raiders closest to Dawnhold come one by one, and groups of three only far out', () => {
    const near = camps.sort((a, b) => away(a) - away(b));
    console.log(near.map((c) => `${away(c).toFixed(0)} m: ${c.length} of level ${c[0]!.level}`).join(', '));
    expect(near.length).toBeGreaterThanOrEqual(8);
    for (const c of near.slice(0, 4)) { expect(c).toHaveLength(1); expect(c[0]!.level).toBe(1); }
    for (const c of near) if (c.length > 2) expect(near.indexOf(c)).toBeGreaterThanOrEqual(near.length * 0.7);
    // Nobody calls the next camp to help.
    for (const [i, a] of near.entries()) for (const b of near.slice(i + 1)) for (const x of a) for (const y of b) expect(Math.hypot(x.x - y.x, x.z - y.z)).toBeGreaterThan(8);
  });

  it.each(CLASSES)('a new %s who never steps out of a warning beats one of them every time', (c) => {
    for (const enemy of ['skirmisher', 'cultist'] as const) {
      const d = duel(c, enemy, CARELESS, 20, undefined, { enemyLevel: 1 });
      expect(d.kills, enemy).toBe(1);
      expect(d.worstHp, enemy).toBeGreaterThan(0.25);
    }
  });
});

describe('running away is a skill, not a strategy', () => {
  const KITERS: ClassId[] = ['mage', 'ranger'];
  const kite = { play: playKiter, distance: 22 };

  it.each(KITERS)('a level 1 %s who kites a brute perfectly still bleeds for it', (c) => {
    const d = duel(c, 'brute', GOOD, RUNS, undefined, kite);
    console.log(`${c}, level 1, kiting a brute: wins ${Math.round(d.kills * 100)}% in ${d.seconds.toFixed(0)} s with ${Math.round(d.hpLeft * 100)}% health left`);
    expect(d.kills).toBeGreaterThan(0.6);
    expect(d.hpLeft).toBeLessThan(0.75);
    expect(d.hpLeft).toBeGreaterThan(0.25);
  });

  it.each(KITERS)('a level 5 %s who kites the champion perfectly still loses, nearly always', (c) => {
    expect(duel(c, 'champion', GOOD, 16, 5, kite).kills).toBeLessThan(0.3);
  });

  it('Morghul beats most who come alone, whatever they play', () => {
    for (const c of ['warrior', 'mage', 'ranger'] as const) {
      const wins = Array.from({ length: 10 }, (_, i) => fightMorghul([c], 9, i + 1, GOOD, c === 'warrior' ? undefined : playKiter)).filter((f) => f.won).length;
      console.log(`${c}, level 9, alone against Morghul: wins ${wins} of 10`);
      expect(wins, c).toBeLessThan(5);
    }
  });

  /** Something at arm's length that has been running after them for a while. */
  function chased(c: ClassId): { a: Arena; s: SimPlayer; gap(): number; run(ms: number): void } {
    const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 20, roam: 0 }]), 3), e = a.enemy('skirmisher'), s = a.join(c, 0, 14);
    e.def = { ...e.def, abilities: [], leashRadius: 1e9 };
    s.p.god = true;
    s.p.level = 3;
    const run = (ms: number): void => a.run(ms, () => { s.input.yaw = 0; s.input.mx = 0; s.input.mz = -1; });
    a.run(100, () => { s.input.mz = 0; });
    run(9000);
    return { a, s, run, gap: () => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) };
  }

  it('nobody outruns an enemy on foot, but a nova, a step through nothing, a leap or a volley still makes room', () => {
    const plain = chased('mage'), at = plain.gap();
    expect(at).toBeLessThan(3.5);
    plain.run(5000);
    expect(plain.gap()).toBeLessThan(3.5);
    const made = (c: ClassId, abil: string, ms: number): number => { const f = chased(c); f.s.face(f.a.enemy('skirmisher').id); f.s.input.yaw = 0; f.s.cast(abil, f.a.enemy('skirmisher').id); f.run(ms); return f.gap() - at; };
    const room = { nova: made('mage', 'frost_nova', 5000), blink: made('mage', 'blink', 1000), leap: made('ranger', 'disengage', 1000), volley: made('ranger', 'volley', 3000) };
    console.log(`room made: frost nova ${room.nova.toFixed(1)} m, blink ${room.blink.toFixed(1)} m, disengage ${room.leap.toFixed(1)} m, volley ${room.volley.toFixed(1)} m`);
    expect(room.nova).toBeGreaterThan(12);
    expect(room.blink).toBeGreaterThan(9);
    expect(room.leap).toBeGreaterThan(5);
    expect(room.volley).toBeGreaterThan(3);
  });
});
