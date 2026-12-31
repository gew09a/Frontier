import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import { CLASS_IDS, ENEMIES, ENEMY_ABILITIES, type EnemyId } from '@frontier/shared';
import { BLOWS, DEEP, DEEP_ABILITIES, FRONT_PLAN, GAP, answerFor, blowOf, blowWorth, chanceOf, deed, deepOn, gapMult, gapWords, graspedFor, idsOf, isCaught, menAt, newWar, onFeet, openFor, roleIn, sendersFor, setDeep, setsOutIn, standsTo, strengthFor, whoRuns, type Fellow } from '@frontier/shared/frontline';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { PLAYERS, oneOf, twoOf } from '../../../tests/bots/frontDeep.ts';
import { raids } from '../../../tests/bots/frontRaids.ts';
import { dress, fight } from '../../../tests/bots/frontPower.ts';

/** "Behind the lines" (shared frontline/deep): with the switch off everything is what it was; with it on skill may beat power, somebody runs for help, and the answer goes by how many we are. */
beforeEach(() => { setDeep(true); });
afterEach(() => { setDeep(false); });
const spear = (id = 'front:spear') => ENEMIES[id as EnemyId];

describe('the switch', () => {
  it('is off until somebody says so, and then today\'s rules hold', () => {
    setDeep(false); expect(DEEP.byDefault).toBe(false); expect(deepOn()).toBe(false);
    expect(gapMult(strengthFor(100), strengthFor(130))).toBeCloseTo(1 - 3 * GAP.per10); expect(standsTo(145, 100).word).toBe('Impossible');
  });
  it('off: nobody winds up for a heavy blow, however far he is above me', () => {
    setDeep(false); const drawn = (on: boolean): number => { setDeep(on); const a = createArena(emptyField([{ enemy: 'front:spear' as EnemyId, x: 0, z: 0, roam: 0, respawnMs: 1e9, level: strengthFor(165) }]), 3), s = a.join('warrior', 0, 3); s.p.god = true; a.run(20_000, () => { s.attack(a.enemy('front:spear' as EnemyId).id); }); return a.events('tele').length; };
    expect(drawn(false)).toBe(0); expect(drawn(true)).toBeGreaterThan(2);
  });
});

describe('what lies between two', () => {
  it('between equals nothing has changed, and a gap is small and the same both ways', () => {
    expect(gapMult(13, 13)).toBe(1);
    for (const d of [10, 30, 60]) { const up = gapMult(strengthFor(100 + d), strengthFor(100)) - 1, down = 1 - gapMult(strengthFor(100), strengthFor(100 + d)); expect(up).toBeCloseTo(down); expect(up).toBeLessThanOrEqual(0.3); expect(up).toBeLessThan((d / 10) * GAP.per10); }
  });
  it('nothing is called impossible any more', () => { for (let d = -60; d <= 90; d += 5) expect(`${standsTo(100 + d, 100).word} ${gapWords(100 + d, 100)}`).not.toMatch(/impossible/i); expect(standsTo(165, 100).id).toBe('skull'); });
});

describe('the heavy blow', () => {
  it('everybody has the one that fits how he fights, or one of his own already', () => {
    const drawn = (id: string): boolean => spear(id).abilities.some((a) => ENEMY_ABILITIES[a]?.telegraph !== undefined);
    expect([['front:spear', false], ['front:axe', false], ['front:slinger', false], ['front:singer', false], ['front:hound', true]].map(([id, legs]) => blowOf(spear(id as string), drawn(id as string), legs as boolean))).toEqual(['d_heavy', null, 'd_aimed', 'd_burst', 'd_leap']);
    expect(blowOf(spear('front:breaker'), false, false)).toBeNull();
    // Whoever plays has the time to read it and to get out of it, whichever it is.
    for (const id of Object.keys(DEEP_ABILITIES)) { const a = ENEMY_ABILITIES[id]!; expect([id, a.castMs >= 1200, a.telegraph !== undefined]).toEqual([id, true, true]); }
  });
  it('is worth more the further he is above me, and so is the moment after it', () => { for (let d = 2; d < 8; d += 0.5) { expect(blowWorth(d + 0.5)).toBeGreaterThanOrEqual(blowWorth(d)); expect(openFor(d + 0.5)).toBeGreaterThanOrEqual(openFor(d)); } expect(blowWorth(9)).toBe(1); });
  const once = (away: boolean): { hit: boolean; open: boolean } => {
    const a = createArena(emptyField([{ enemy: 'front:spear' as EnemyId, x: 0, z: 0, roam: 0, respawnMs: 1e9, level: strengthFor(165) }]), 5), s = a.join('warrior', 0, 3), e = a.enemy('front:spear' as EnemyId); dress(s, { power: 100, rank: 1 }, 1); let open = false, hit = false;
    a.run(20_000, () => { s.p.hp = s.p.stats.maxHp; const t = a.events('tele').at(-1); if (!t) { s.attack(e.id); return false; } if (away) teleportPlayer(a.zone, s.p, e.move.x + 9, e.move.z); hit ||= a.events('dmg').some((d) => d.abil === 'd_heavy' && d.amt > 0); open ||= e.activeAuras.some((x) => x.def.id === BLOWS.open); return hit || open || a.now > t.end + 600; });
    return { hit, open };
  };
  it('strikes whoever stays, and leaves him off balance if it strikes nobody', () => { expect(once(false)).toEqual({ hit: true, open: false }); expect(once(true)).toEqual({ hit: false, open: true }); });
});

// tests/bots/frontDeep.ts prints the whole table, with more seeds.
describe('how far skill carries', () => {
  it('in crude gear against the far end of the land: somebody very good may win against one, nobody against two, and somebody ordinary loses', () => {
    const w = { power: 100, rank: 1 }, mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / l.length, of = (who: string, foes: ReturnType<typeof oneOf>, n: number): number => mean(CLASS_IDS.map((c) => fight(c, w, foes, n, PLAYERS[who]!).wins));
    expect(of('very good', oneOf(165), 24)).toBeGreaterThan(0.35); expect(of('ordinary', oneOf(165), 24)).toBeLessThan(0.05); expect(of('very good', twoOf(165), 9)).toBe(0);
    for (const c of CLASS_IDS) expect([c, fight(c, w, oneOf(165), 16, PLAYERS['very good']!).seconds > 15]).toEqual([c, true]);
  }, 120_000);
  it('an even fight is the same fight', () => {
    for (const c of CLASS_IDS) { const run = (on: boolean) => { setDeep(on); return fight(c, { power: 140, rank: 6 }, oneOf(140), 9); }, off = run(false), on = run(true); expect([c, on.wins, Math.round(on.seconds), Math.round(on.left * 10)]).toEqual([c, off.wins, Math.round(off.seconds), Math.round(off.left * 10)]); }
  }, 60_000);
});

describe('who runs for help', () => {
  const man = (id: number, far: number, more: Partial<Fellow> = {}): Fellow => ({ id, far, can: true, scout: false, ...more });
  it('one of a squad, the furthest from us, and not always', () => {
    const squad = [man(1, 9), man(2, 14), man(3, 11), man(4, 30, { can: false })];
    expect(whoRuns(squad, 0)).toBe(2); expect(whoRuns(squad, 0.99)).toBeNull(); expect(whoRuns([man(1, 5, { can: false })], 0)).toBeNull();
    expect(chanceOf([man(1, 5)])).toBeLessThan(chanceOf([man(1, 5), man(2, 5)])); expect(chanceOf([man(1, 5)])).toBeLessThan(chanceOf([man(1, 5, { scout: true })])); expect(chanceOf(squad.map((f) => ({ ...f, scout: true })))).toBeLessThan(1);
  });
  it('somebody at his back for a moment has him, and nobody who only runs past', () => {
    let held = 0; for (let t = 0; t < DEEP.run.graspMs; t += 50) { expect(isCaught(held)).toBe(false); held = graspedFor(held, 1.5, 50); } expect(isCaught(held)).toBe(true);
    held = graspedFor(graspedFor(0, 1, 200), 9, 200); expect(held).toBe(0);
    // On bare feet one gains on him, but not much: whoever sees him at once and hesitates does not simply have him.
    expect(DEEP.run.mps).toBeLessThan(6.6); expect(DEEP.run.mps).toBeGreaterThan(5.5);
  });
});

describe('who comes', () => {
  it('goes by how many of us were seen: a patrol, hounds, a column, an army', () => {
    expect([1, 3, 5, 10, 14, 20, 40].map((n) => answerFor(n).kind)).toEqual(['patrol', 'patrol', 'hunters', 'column', 'column', 'army', 'army']);
    let last = 0; for (let n = 1; n <= 40; n++) { const { men } = answerFor(n); expect(men).toBeGreaterThanOrEqual(last); expect(men).toBeGreaterThan(n); last = men; }
    expect(Array.from({ length: 13 }, (_, i) => roleIn('hunters', i)).filter((r) => r === 'beast').length).toBeGreaterThanOrEqual(3);
  });
  it('they come from places that have them, the nearest first, and no place gives a whole army', () => {
    const from = [{ id: 'a', spare: 60, far: 400 }, { id: 'b', spare: 60, far: 900 }, { id: 'c', spare: 60, far: 1500 }, { id: 'd', spare: 60, far: 9000 }], army = sendersFor(answerFor(20), from);
    expect(army.reduce((n, s) => n + s.men, 0)).toBe(answerFor(20).men); expect(army.length).toBeGreaterThan(1); expect(army.some((s) => s.id === 'd')).toBe(false); expect(sendersFor(answerFor(2), from).map((s) => s.id)).toEqual(['a']);
    // Men are not without end.
    expect(sendersFor(answerFor(20), [{ id: 'a', spare: 11, far: 400 }]).map((s) => s.men)).toEqual([11]); expect(sendersFor(answerFor(5), [{ id: 'a', spare: 2, far: 100 }])).toEqual([]);
  });
  it('and nobody is there before one has had a moment to get away', () => { for (const far of [60, 300, 800]) expect(setsOutIn(far) + (far / DEEP.answer.mps) * 1000).toBeGreaterThanOrEqual(DEEP.answer.soonestMs); });
  it('whoever goes out is missing at home, and there again when he is back', () => {
    const w = newWar(FRONT_PLAN, 0, 1), id = idsOf(FRONT_PLAN).find((n) => w.nodes[n].phase === 'enemy')!, had = menAt(w, id), up = onFeet(w.nodes[id]), out = deed(FRONT_PLAN, w, { t: 'sent', node: id, men: 20 }).war;
    expect(menAt(out, id)).toBe(had - 20); expect(onFeet(out.nodes[id])).toBeCloseTo(up - 20); for (const c of out.nodes[id].camps) expect(c.men).toBeGreaterThan(0);
    expect(menAt(deed(FRONT_PLAN, out, { t: 'back', node: id, men: 20, fell: 0 }).war, id)).toBe(had); expect(menAt(deed(FRONT_PLAN, w, { t: 'back', node: id, men: 20, fell: 0 }).war, id)).toBe(had);
  });
  it('raids weaken a place for hours and never empty a land: ten groups day and night, and nobody who comes for them goes home', () => {
    const r = raids(2, 10, 5, 6); expect(r.fell).toBeGreaterThan(500);
    expect(r.lowest.share).toBeGreaterThanOrEqual(1 - DEEP.men.share - 0.02); expect(r.mean).toBeGreaterThan(1 - DEEP.men.share - 0.02); expect(r.backH).toBeLessThanOrEqual(DEEP.men.mendsMs / 3_600_000 + 0.1);
  }, 60_000);
});
