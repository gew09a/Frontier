import { afterEach, describe, expect, it } from 'vitest';
import { DUNGEONS, NOBODY_HOLDS, NOBODY_MENDS, SANDBOX, SCALING, dungeonScale, enemyStats, paceScale, type ClassId, type ServerMsg, type TreeId } from '@frontier/shared';
import { damage, giveHealth } from '../src/sim/combat/damage.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { abandonPlayer } from '../src/sim/reclaim.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { shareOf } from '../src/world/instances/share.ts';
import { partyCommand } from '../src/world/party/parties.ts';
import { refreshBuild, takeTree } from '../src/world/talents.ts';

/** For how many a fight is measured, who has earned what lies there afterwards, and the ways to cheat about it. */
const YARD = { ...SANDBOX, spawns: [] }, ABBEY = DUNGEONS.drowned_abbey;
let world: World;
const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) tickWorld(world, world.now + 50); };
const life = (p: PlayerEntity): DungeonLife => zoneOf(world, p).dungeon!;
/** So many in one party, `inside` of them in the dungeon. Nobody can be hurt: this is about counting. */
function party(n: number, inside = n, level = 14, classOf: ClassId | ((i: number) => ClassId) = 'warrior'): PlayerEntity[] {
  world = createWorld([YARD], 5, 1000);
  const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(world.startZone, `P${i}`, typeof classOf === 'string' ? classOf : classOf(i)); setLevel(world.startZone, p, level); recalcStats(p); p.hp = p.stats.maxHp; p.god = true; return p; });
  for (const p of all.slice(1)) { partyCommand(world, all[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
  for (const p of all.slice(0, inside)) movePlayer(world, p, 'drowned_abbey');
  run(2500);
  return all;
}
const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zoneOf(world, p), p, x, z, 0);
const boss = (l: DungeonLife, id: string): EnemyEntity => l.zone.enemies.get(l.bosses.get(id)!.entity!)!;
/** So much of its health, whatever it is measured for by then. */
const hit = (p: PlayerEntity, e: EnemyEntity, share: number): void => { const to = e.hp / e.stats.maxHp - share; for (let i = 0; i < 40 && e.state !== 'dead' && e.hp > to * e.stats.maxHp + 1; i++) damage(life(p).zone, { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: Math.max(1, e.hp - to * e.stats.maxHp), coeff: 0, school: 'arcane', abil: null, kind: 'direct' }); };
const kill = (p: PlayerEntity, e: EnemyEntity): void => { for (let i = 0; i < 60 && e.state !== 'dead'; i++) hit(p, e, 1); };
const beside = (l: DungeonLife, id: string, ...ps: PlayerEntity[]): EnemyEntity => { const e = boss(l, id); ps.forEach((p, i) => put(p, e.move.x + 2.5 + (i % 3) * 0.7, e.move.z + 2.5 + Math.floor(i / 3) * 0.7)); return e; };
const items = (e: EnemyEntity, p: PlayerEntity): number => e.loot?.get(p.id)?.items.length ?? 0;
const alone = (e: EnemyEntity): number => enemyStats(e.def, e.level).maxHp;
const errors = (p: PlayerEntity): string => p.outbox.splice(0).flatMap((m: ServerMsg) => (m.t === 'notice' && m.kind === 'error' ? [m.text] : [])).join();
const open = (p: PlayerEntity, id: string): void => { const f = ABBEY.fixtures.find((q) => q.id === id)!, l = life(p), { move } = l.fixtures.get(id)!; put(p, move.x + Math.sin(move.yaw) * 1.2, move.z + Math.cos(move.yaw) * 1.2); run(100); interact(l.zone, p, l.fixtures.get(id)!.id, world.now); run(f.ms + 200); };
/** Lie down dead, whoever was a god a moment ago. */
const fall = (p: PlayerEntity, e: EnemyEntity): void => { p.god = false; damage(zoneOf(world, p), snapshotAttacker(e), p, { base: 1e6, coeff: 0, school: 'shadow', abil: null, kind: 'direct', sure: true }); expect(p.state).toBe('dead'); };
afterEach(() => { world = undefined as unknown as World; });

describe('a fight is measured when it begins', () => {
  it('for one to five, and once more when it is lost', () => {
    for (let n = 1; n <= 5; n++) {
      const all = party(n), l = life(all[0]!), e = beside(l, 'gudgeon', ...all);
      hit(all[0]!, e, 0.01);
      expect(l.bosses.get('gudgeon')!.fight.size).toBe(n);
      expect(e.stats.maxHp).toBe(Math.round(alone(e) * dungeonScale(n, e.def.rank, l.bosses.get('gudgeon')!.fight.without).health));
      expect(l.pace(e)).toBe(paceScale(n, e.def.rank));
    }
  });
  it('and gets no easier for whoever leaves, dies or is gone in the middle of it', () => {
    const [a, b, c, d] = party(4) as [PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity], l = life(a), e = beside(l, 'gudgeon', a, b, c, d);
    for (const p of [a, b, c, d]) hit(p, e, 0.1);
    const hp = e.stats.maxHp, power = e.stats.power, pace = l.pace(e), cost = l.cost(a, 0.4, e.measuredFor);
    movePlayer(world, b, 'sandbox'); abandonPlayer(l.zone, c); fall(d, e);
    run(3000);
    expect(l.size).toBe(3);
    expect([e.stats.maxHp, e.stats.power, l.pace(e), l.cost(a, 0.4, e.measuredFor)]).toEqual([hp, power, pace, cost]);
    // They have done their share, and what is there is what four have earned.
    expect(shareOf(l.bosses.get('gudgeon')!.fight, a)).toBe(4);
    kill(a, e);
    expect(items(e, a)).toBeGreaterThan(0); expect(items(e, d)).toBeGreaterThan(0);
  });
  it('as one with somebody who holds and somebody who mends, and gentler from three on where nobody does', () => {
    const start = (n: number, trees: readonly (TreeId | null)[]): { l: DungeonLife; all: PlayerEntity[]; e: EnemyEntity } => {
      const all = party(n, n, 14, (i) => (trees[i] === 'hearthkeeper' ? 'mage' : 'warrior')), l = life(all[0]!), e = beside(l, 'gudgeon', ...all);
      all.forEach((p, i) => { if (trees[i]) { takeTree(l.zone, p, trees[i]!); refreshBuild(p); } });
      hit(all[0]!, e, 0.01);
      return { l, all, e };
    };
    const seen = ({ l, all, e }: ReturnType<typeof start>): number[] => [e.stats.maxHp / alone(e), l.cost(all[0]!, 0.4, e.measuredFor, e.without) / l.cost(all[0]!, 0.4, 1), l.autoOf(e)!.base / e.def.auto.base];
    for (const n of [1, 2]) { const [hp, cost, blow] = seen(start(n, [])); expect(hp).toBeCloseTo(SCALING.health.champion[n - 1]!, 2); expect(cost).toBeCloseTo(SCALING.mistake[n - 1]!, 5); expect(blow).toBeCloseTo(SCALING.blow[n - 1]!, 5); }
    const both = seen(start(3, ['bulwark', 'hearthkeeper'])), held = seen(start(3, ['bulwark'])), mended = seen(start(3, [null, 'hearthkeeper'])), none = seen(start(3, []));
    expect(both[0]).toBeCloseTo(SCALING.health.champion[2], 2); expect(both[1]).toBeCloseTo(SCALING.mistake[2], 5); expect(both[2]).toBeCloseTo(SCALING.blow[2], 5);
    // Nobody mends: mistakes and time. Nobody holds: blows.
    expect(held[0]).toBeLessThan(both[0]!); expect(held[1]).toBeLessThan(both[1]!); expect(held[2]).toBeCloseTo(both[2]!, 5);
    expect(mended[0]).toBeCloseTo(both[0]!, 5); expect(mended[1]).toBeCloseTo(both[1]!, 5); expect(mended[2]).toBeLessThan(both[2]!);
    expect(none).toEqual([held[0], held[1], mended[2]]);
  });
  it('and somebody who mends and joins in later makes it what it is meant to be, for good', () => {
    const all = party(4, 4, 14, (i) => (i === 3 ? 'mage' : 'warrior')), l = life(all[0]!), healer = all[3]!, e = beside(l, 'gudgeon', ...all.slice(0, 3)), { fight } = l.bosses.get('gudgeon')!;
    takeTree(l.zone, healer, 'hearthkeeper'); refreshBuild(healer);
    abandonPlayer(l.zone, healer);
    hit(all[0]!, e, 0.01);
    expect([fight.size, fight.without]).toEqual([3, NOBODY_HOLDS | NOBODY_MENDS]);
    hit(healer, e, 0.01);
    expect([fight.size, fight.without, e.without]).toEqual([4, NOBODY_HOLDS, NOBODY_HOLDS]);
    fall(healer, e);
    hit(all[1]!, e, 0.01);
    expect(fight.without).toBe(NOBODY_HOLDS);
  });
  it('not for a body whose line is down, but for its owner as soon as he strikes', () => {
    const [a, b] = party(2) as [PlayerEntity, PlayerEntity], l = life(a), e = beside(l, 'gudgeon', a, b), { fight } = l.bosses.get('gudgeon')!;
    abandonPlayer(l.zone, b);
    hit(a, e, 0.05);
    expect(fight.size).toBe(1);
    const share = e.hp / e.stats.maxHp;
    hit(b, e, 0.05);
    expect(fight.size).toBe(2);
    expect(e.stats.maxHp).toBe(Math.round(alone(e) * dungeonScale(2, e.def.rank).health));
    expect(e.hp / e.stats.maxHp).toBeCloseTo(share - 0.05, 1);
  });
});

describe('nobody gets rich by a trick', () => {
  it('five go in and one fights: measured for five, and he finds what one finds', () => {
    const all = party(5), [a] = all as [PlayerEntity], l = life(a), e = beside(l, 'gudgeon', ...all), { fight } = l.bosses.get('gudgeon')!;
    kill(a, e);
    expect(fight.size).toBe(5);
    expect(shareOf(fight, a)).toBe(1);
    for (const p of all.slice(1)) { expect(shareOf(fight, p)).toBeNull(); expect(items(e, p)).toBe(0); }
    // Experience, and the coins everybody of that kind has, are for everybody there.
    expect(all.every((p) => (e.loot?.get(p.id)?.coins ?? 0) > 0)).toBe(true);
  });
  it('one clears it alone and four come in for the chest', () => {
    const all = party(5, 1), [a, b] = all as [PlayerEntity, PlayerEntity], l = life(a), pack = l.packs.get('polishers')!, foes = [...pack.alive].map((id) => l.zone.enemies.get(id)!);
    open(a, 'chest_tombs');
    expect(errors(a)).toContain('owners');
    put(a, foes[0]!.move.x + 2, foes[0]!.move.z);
    for (const e of foes) kill(a, e);
    for (const p of all.slice(1)) movePlayer(world, p, 'drowned_abbey');
    run(100);
    expect(l.size).toBe(5);
    open(b, 'chest_tombs');
    expect(errors(b)).toContain('fought');
    expect(b.inv.coins).toBe(0);
    expect(pack.fight.size).toBe(1);
    const bag = a.inv.bag.length;
    open(a, 'chest_tombs');
    // One piece, as for one alone.
    expect(a.inv.bag.length).toBe(bag + 1);
    expect(a.inv.bag.at(-1)!.rarity).toBe('uncommon');
  });
  it('somebody of level 50 takes a small one through: what one alone finds, for both', () => {
    const [big, small] = party(2) as [PlayerEntity, PlayerEntity], l = life(big), e = beside(l, 'gudgeon', big, small), { fight } = l.bosses.get('gudgeon')!;
    hit(small, e, 0.03);
    kill(big, e);
    expect(fight.size).toBe(2);
    expect(shareOf(fight, big)).toBe(1); expect(shareOf(fight, small)).toBe(1);
  });
  it('friends who come when it is half done make it harder, and nobody richer', () => {
    const all = party(4, 4), [a, b, c, d] = all as [PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity], l = life(a), pack = l.packs.get('pickers')!, e = l.zone.enemies.get([...pack.alive][0]!)!;
    // The others stand in the choir, far off.
    { const far = l.inRoom('choir', false)!; for (const p of [b, c, d]) put(p, far.x, far.z); }
    put(a, e.move.x + 2, e.move.z);
    hit(a, e, 0.2);
    expect(pack.fight.size).toBe(1);
    run(11_000);
    for (const p of [b, c, d]) { put(p, e.move.x + 2, e.move.z + 1); hit(p, e, 0.15); }
    expect(pack.fight.size).toBe(4);
    expect(e.measuredFor).toBe(4);
    for (const p of all) expect(shareOf(pack.fight, p)).toBe(1);
  });
  it('healing is work, one\'s own wounds are not', () => {
    const all = party(3), [a, b, c] = all as [PlayerEntity, PlayerEntity, PlayerEntity], l = life(a), e = beside(l, 'gudgeon', a, b, c), { fight } = l.bosses.get('gudgeon')!;
    hit(a, e, 0.3);
    for (let i = 0; i < 12; i++) { a.hp = c.hp = 1; giveHealth(l.zone, snapshotAttacker(b), a, 1e5, 'arcane_mend', 'direct'); giveHealth(l.zone, snapshotAttacker(c), c, 1e5, 'potion', 'direct'); }
    a.hp = c.hp = 500;
    expect(shareOf(fight, b)).toBe(2); expect(shareOf(fight, a)).toBe(2);
    expect(shareOf(fight, c)).toBeNull();
  });
  it('and somebody alone never finds the best of it, however often', () => {
    const [a] = party(1) as [PlayerEntity], l = life(a), e = beside(l, 'precentor', a);
    kill(a, e);
    const got = Array.from({ length: 400 }, () => l.spoils(e, a)!.items).flat();
    expect(got.length).toBe(400);
    expect(got.every((i) => i.unique === undefined && i.rarity !== 'epic')).toBe(true);
  });
});
