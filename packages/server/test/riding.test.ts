import { BRIARVALE, GOODS, HORSES, PEOPLE, PLAYER_SPEED, RIDE, SANDBOX, STEEDS, SWIMMING, VENDORS, isSteed, lakeAt, resolveCollisions, type CollisionWorld, type GoodDef } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createBot } from '../../../tests/bots/client.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { nobody } from '../src/sim/combat/model.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import { getMoveSpeed } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { changePurse } from '../src/world/purse.ts';
import { openShop } from '../src/world/vale/trade.ts';
import { bootServer } from './helpers.ts';

const [BROWN] = STEEDS as [typeof STEEDS[number]], HORSE = GOODS[BROWN.good]!;
const said = (s: SimPlayer): string[] => s.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
function field(spawns: Parameters<typeof emptyField>[0] = [], level = 10): { a: Arena; s: SimPlayer } {
  const a = createArena(emptyField(spawns), 3), s = a.join('warrior'); setLevel(a.zone, s.p, level); s.p.inv = changePurse(s.p.inv, 0, { [HORSE.id]: 1 }); a.run(200); return { a, s };
}
const call = (s: SimPlayer, d: GoodDef = HORSE): void => s.do({ t: 'useGood', id: d.id });
/** On it, the way one gets on it. */
function up(a: Arena, s: SimPlayer): void { s.halt(); a.run(300); call(s); a.run(RIDE.climbMs + 200); expect(s.p.mount).toBe(BROWN.body); }
const hit = (a: Arena, s: SimPlayer, share: number, kind: 'spell' | 'dot' = 'spell'): void => { damage(a.zone, nobody(1), s.p, { base: s.p.stats.maxHp * share, coeff: 0, school: 'arcane', abil: null, kind: kind as never }); };

describe.runIf(HORSES)('horses', () => {
  it('are sold in Larkwell and in Wethercross to whoever is ten, one of each, for what one of ten has', () => {
    expect(PEOPLE.hettie.vendor).toBe('stables'); expect(PEOPLE['hollowdown:ned' as keyof typeof PEOPLE].vendor).toBe('stables'); expect(VENDORS.stables.goods).toEqual(STEEDS.map((h) => h.good));
    const a = createArena(BRIARVALE, 5, { start: 'briarvale' }), s = a.join('mage'), at = PEOPLE.hettie, buy = (id: string): void => { s.do({ t: 'trade', action: 'buy', id, n: 3 }); a.run(100); };
    // She stands where one can stand before her.
    const free = resolveCollisions(a.zone.collision, at.x, at.z, 0.4); expect(Math.hypot(free.x - at.x, free.z - at.z), 'in the way').toBeLessThan(0.05);
    teleportPlayer(a.zone, s.p, at.x + Math.sin(at.yaw) * 2, at.z + Math.cos(at.yaw) * 2); s.p.inv = changePurse(s.p.inv, 11_000 - s.p.inv.coins); a.run(200);
    openShop(a.zone, s.p, [...a.zone.npcs.values()].find((e) => e.person?.id === 'hettie')!.id, 'stables');
    setLevel(a.zone, s.p, 9); buy(HORSE.id); expect(s.p.inv.goods[HORSE.id]).toBeUndefined(); expect(said(s).at(-1)).toContain('level 10');
    setLevel(a.zone, s.p, 10); buy(HORSE.id); expect(s.p.inv.goods[HORSE.id]).toBe(1); expect(s.p.inv.coins).toBe(11_000 - BROWN.price);
    buy(HORSE.id); expect(s.p.inv.goods[HORSE.id]).toBe(1); expect(s.p.inv.coins).toBe(11_000 - BROWN.price);
    s.do({ t: 'trade', action: 'sell', id: HORSE.id, n: 1 }); a.run(100); expect(s.p.inv.goods[HORSE.id]).toBe(1);
    // Behind the last boar of Briarvale there are 100 silver in every purse and more.
    expect(BROWN.price).toBeLessThan(2000);
  });
  it('are climbed in a second and a half, standing still, run 60 in a hundred faster, and are left by the same key', () => {
    const { a, s } = field(), before = s.p.inv.goods[HORSE.id];
    call(s); a.run(RIDE.climbMs - 300); expect(s.p.mount).toBeNull(); expect(s.p.cast?.abil).toBe('mount_up'); a.run(500); expect(isSteed(s.p.mount)).toBe(true); expect(s.p.inv.goods[HORSE.id], 'not eaten').toBe(before);
    // The client has been told of the new speed before it counts.
    const ran = (): number => { const from = { x: s.p.move.x, z: s.p.move.z }; s.input.mx = 1; a.run(600); const at = s.p.move.x; a.run(2000); const v = (s.p.move.x - at) / 2; s.halt(); a.run(400); teleportless(from); return v; };
    const teleportless = (to: { x: number; z: number }): void => { s.p.move.x = to.x; s.p.move.z = to.z; };
    expect(getMoveSpeed(s.p)).toBeCloseTo(PLAYER_SPEED * RIDE.pace, 5); expect(ran()).toBeCloseTo(PLAYER_SPEED * RIDE.pace, 1);
    call(s); a.run(100); expect(s.p.mount).toBeNull(); a.run(400); expect(ran()).toBeCloseTo(PLAYER_SPEED, 1);
  });
  it('are not climbed by somebody who walks off, who is in a fight, or who is not ten', () => {
    const { a, s } = field(); call(s); a.run(600); s.input.mx = 1; a.run(300); s.halt(); a.run(2000); expect(s.p.mount).toBeNull();
    hit(a, s, 0.02); a.run(100); expect(s.p.self.combat).toBe(true); call(s); a.run(2000); expect(s.p.mount).toBeNull(); expect(said(s).at(-1)).toContain('in combat');
    const young = field([], 9); call(young.s); young.a.run(2000); expect(young.s.p.mount).toBeNull();
    // A blow in between.
    const b = field(); call(b.s); b.a.run(700); hit(b.a, b.s, 0.02); b.a.run(2000); expect(b.s.p.mount).toBeNull();
  });
  it('are left by whoever raises a hand: the blow lands all the same', () => {
    const { a, s } = field([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]); up(a, s);
    const e = [...a.zone.enemies.values()][0]!; s.p.move.x = e.move.x; s.p.move.z = e.move.z + 2; a.zone.grid.update(s.p); s.face(e.id); s.p.target = e.id; const hp = e.hp;
    const req = s.cast('savage_strike', e.id); a.run(400); expect(s.p.mount).toBeNull(); expect(s.result(req)).toBeNull(); expect(e.hp).toBeLessThan(hp);
  });
  it('throw one after three blows, or after the first one when one is weak; what only burns throws nobody', () => {
    const one = field(); up(one.a, one.s); for (let i = 0; i < 6; i++) hit(one.a, one.s, 0.01, 'dot'); hit(one.a, one.s, 0.03); hit(one.a, one.s, 0.03); expect(isSteed(one.s.p.mount)).toBe(true); hit(one.a, one.s, 0.03); expect(one.s.p.mount).toBeNull();
    const two = field(); up(two.a, two.s); two.s.p.hp = two.s.p.stats.maxHp * 0.45; hit(two.a, two.s, 0.02); expect(two.s.p.mount).toBeNull(); two.a.run(100); expect(said(two.s).at(-1)).toContain('had enough');
    // Between two fights it calms down.
    const three = field(); up(three.a, three.s); hit(three.a, three.s, 0.03); hit(three.a, three.s, 0.03); three.a.run(12_000); expect(three.s.p.self.combat).toBe(false); hit(three.a, three.s, 0.03); expect(isSteed(three.s.p.mount)).toBe(true);
  });
  it('go neither into a house nor into deep water, and are led through a gate by the bridle', () => {
    const a = createArena(BRIARVALE, 5, { start: 'briarvale' }), s = a.join('ranger'); setLevel(a.zone, s.p, 10); s.p.inv = changePurse(s.p.inv, 0, { [HORSE.id]: 1 }); s.p.god = true;
    const inn = PEOPLE.posy, out = PEOPLE.pip; const at = (x: number, z: number): void => { teleportPlayer(a.zone, s.p, x, z); a.run(300); };
    at(inn.x + 1.5, inn.z + 1.5); call(s); a.run(2000); expect(s.p.mount, 'in the inn').toBeNull(); expect(said(s).at(-1)).toContain('floor');
    at(out.x + 2, out.z + 2); up(a, s); s.p.move.x = inn.x + 1.5; s.p.move.z = inn.z + 1.5; a.run(200); expect(s.p.mount, 'ridden in').toBeNull();
    at(out.x + 2, out.z + 2); up(a, s); at(out.x + 3, out.z + 3); expect(s.p.mount, 'put somewhere else').toBeNull();
    // The middle of Stillmere.
    let deep = { x: 0, z: 0, v: 9 }; for (let x = -300; x < 300; x += 6) for (let z = -300; z < 300; z += 6) { const v = lakeAt(x, z); if (v < deep.v) deep = { x, z, v }; }
    const wet = a.zone.collision.water?.(deep.x, deep.z);
    if (wet) { at(out.x + 2, out.z + 2); up(a, s); s.p.move.x = deep.x; s.p.move.z = deep.z; s.p.move.y = wet.level; a.run(400); if (s.p.move.mode === SWIMMING) expect(s.p.mount, 'swimming').toBeNull(); }
  }, 60_000);
  it('clear the same fences as people do, and come down behind them', () => {
    // A fence across the way, as high as they come, and nothing else for a long while.
    const def = emptyField([]), a = createArena({ ...def, colliders: [{ k: 'box', x: 0, z: 0, hx: 12, hz: 0.15, yaw: 0, h: 1.5, tag: 'fence' }] } as never, 3), s = a.join('warrior'); setLevel(a.zone, s.p, 10); s.p.inv = changePurse(s.p.inv, 0, { [HORSE.id]: 1 });
    const over = (): number => { let crossed = 0; s.p.move.x = 0; s.p.move.z = 14; a.zone.grid.update(s.p); s.halt(); a.run(400); s.input.mz = -1; a.run(4000, () => { s.input.jump = s.p.move.z < 3.4 && s.p.move.z > 0.4; if (s.p.move.z < -1.5) crossed = 1; return crossed === 1; }); s.halt(); s.input.jump = false; a.run(500); return crossed; };
    expect(over(), 'on foot').toBe(1); up(a, s); expect(over(), 'on horseback').toBe(1); expect(isSteed(s.p.mount)).toBe(true);
    const world: CollisionWorld = a.zone.collision; expect(s.p.move.y).toBeCloseTo(world.height(s.p.move.x, s.p.move.z), 2);
  });
  it('are seen by everybody', async () => {
    const s = await bootServer({ zones: [SANDBOX], devCommands: true });
    try {
      const me = await createBot({ url: s.url }), other = await createBot({ url: s.url }), p = [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((q) => q.id === me.id)!;
      p.inv = changePurse(p.inv, 0, { [HORSE.id]: 1 }); p.level = 10; me.send({ t: 'useGood', id: HORSE.id });
      await other.waitFor('a rider', () => [...other.entities.values()].some((e) => e.meta?.mount === BROWN.body), 10_000);
      me.send({ t: 'useGood', id: HORSE.id }); await other.waitFor('somebody on foot', () => ![...other.entities.values()].some((e) => e.meta?.mount), 10_000);
      await me.close(); await other.close();
    } finally { await s.close(); }
  }, 40_000);
});
