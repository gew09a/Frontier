import { AREAS, BRIARVALE, GOODS, INVENTORY_SIZE, VENDORS, itemWorth, lineOfSightBlocked, SANDBOX, TALES, rollItem, vendorGood, type VendorId, type Collider, type EnemyId, type ServerMsg } from '@frontier/shared';
import { CRAFT_NODES, GATHER_MS, MATERIAL_LIST, NODE_GIVES, NODE_REACH, NODE_REST_MS, REACH_SLACK, NO_CRAFTS, OPEN_TRADES, PATTERN_LIST, RECIPE_CHANCE, RECIPE_LIST, TRADES, WORK_REACH, billOf, cutsFor, handOf, madeItem, materialOf, patternOf, pointsFor, stuffOf, valeStations, workshopFee, type TradeId } from '@frontier/shared/crafts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { die } from '../src/sim/combat/death.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { lootCorpse, rollDrops } from '../src/sim/combat/loot.ts';
import { itemProblem } from '../src/db/rows.ts';
import { goodsFrom } from '../src/db/tales.ts';
import { openShop, trade } from '../src/world/vale/trade.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import type { EnemyEntity, NpcEntity } from '../src/sim/entities.ts';
import { interactMeta } from '../src/world/interact.ts';
import { canSkin } from '../src/world/crafts/gather.ts';
import { acceptTale, setTale } from '../src/world/vale/tales.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

type Crafts = Extract<ServerMsg, { t: 'crafts' }>;
function setup(classId: 'warrior' | 'mage' | 'ranger' = 'warrior', others = 0): { a: Arena; s: SimPlayer; more: SimPlayer[] } {
  const a = createArena(BRIARVALE, 3), s = a.join(classId), more = Array.from({ length: others }, () => a.join('ranger'));
  a.run(100);
  for (const e of a.zone.enemies.values()) e.state = e.state === 'dead' ? 'dead' : e.state;
  return { a, s, more };
}
function put(a: Arena, s: SimPlayer, x: number, z: number): void { s.p.move.x = x; s.p.move.z = z; s.p.move.y = a.zone.collision.height(x, z); s.p.move.vx = s.p.move.vz = 0; a.zone.grid.update(s.p); a.run(50); }
const nodeOf = (a: Arena, material: string, i = 0): NpcEntity => [...a.zone.npcs.values()].filter((e) => e.craft?.node?.material.id === material)[i]!;
const station = (a: Arena, t: TradeId): NpcEntity => [...a.zone.npcs.values()].find((e) => e.craft?.station?.trade === t)!;
const person = (a: Arena, id: string): NpcEntity => [...a.zone.npcs.values()].find((e) => e.person?.id === id)!;
const last = (s: SimPlayer): Crafts => s.messages.findLast((m): m is Crafts => m.t === 'crafts')!;
const notices = (s: SimPlayer): string[] => s.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
const stock = (s: SimPlayer, goods: Record<string, number>, coins = 9999): void => { s.p.inv = { ...s.p.inv, goods, coins }; };
const master = (s: SimPlayer, t: TradeId, hand: number): void => { s.p.crafts = { ...NO_CRAFTS, now: [t], trades: { [t]: pointsFor(hand) } }; };
/** Nobody in the way of what is being tried. */
const calm = (a: Arena): void => { for (const e of a.zone.enemies.values()) { e.home.x = 5000; e.mild = true; e.move.x = 310; e.move.z = 310; a.zone.grid.update(e); } };
function atAnvil(o: { hand?: number; trade?: TradeId; goods?: Record<string, number> } = {}): { a: Arena; s: SimPlayer; e: NpcEntity } {
  const { a, s } = setup(), t = o.trade ?? 'smith', e = station(a, t);
  calm(a); master(s, t, o.hand ?? 1); stock(s, o.goods ?? { bloom: 40, thin_hide: 40, nettle: 40, lark_ash: 40 });
  put(a, s, e.move.x + Math.sin(e.move.yaw) * 1.3, e.move.z + Math.cos(e.move.yaw) * 1.3);
  return { a, s, e };
}
const sword = { pattern: 'smith:sword', of: 'bloom', cut: 'quarry' } as const;
afterEach(() => { vi.useRealTimers(); });

describe('at a vein', () => {
  it('two at once for whoever stands there, and it is still there for the next one', () => {
    const { a, s, more } = setup('warrior', 1), n = nodeOf(a, 'bloom'), o = more[0]!;
    calm(a);
    put(a, s, n.move.x + 1.2, n.move.z); put(a, o, n.move.x - 1.2, n.move.z);
    expect(interactMeta(a.zone, s.p, n)).toMatchObject({ use: 'gather', usable: true, ms: GATHER_MS, node: n.craft!.node!.id });
    s.do({ t: 'interact', id: n.id }); o.do({ t: 'interact', id: n.id });
    a.run(GATHER_MS - 200); expect(s.p.inv.goods).toEqual({});
    a.run(400);
    expect(s.p.inv.goods).toEqual({ bloom: NODE_GIVES }); expect(o.p.inv.goods).toEqual({ bloom: NODE_GIVES });
    expect(a.events('loot').at(-1)).toMatchObject({ from: 'node', goods: { bloom: NODE_GIVES }, items: [] });
    expect(interactMeta(a.zone, s.p, n)).toMatchObject({ use: null, usable: false });
    expect(last(s).taken[n.craft!.node!.id]).toBeGreaterThan(NODE_REST_MS - 5000);
    // Pressed again: nothing, and told why.
    s.do({ t: 'interact', id: n.id }); a.run(GATHER_MS + 200);
    expect(s.p.inv.goods.bloom).toBe(NODE_GIVES); expect(notices(s).at(-1)).toMatch(/Come back later/);
  });
  it('has grown again after a while, by the clock on the wall, and not by coming back', () => {
    const { a, s } = setup(), n = nodeOf(a, 'nettle'); calm(a);
    put(a, s, n.move.x + 1, n.move.z); s.do({ t: 'interact', id: n.id }); a.run(GATHER_MS + 200);
    expect(interactMeta(a.zone, s.p, n).use).toBeNull();
    const real = Date.now(); vi.spyOn(Date, 'now').mockReturnValue(real + NODE_REST_MS + 1000);
    expect(interactMeta(a.zone, s.p, n).use).toBe('gather');
    s.do({ t: 'interact', id: n.id }); a.run(GATHER_MS + 200);
    expect(s.p.inv.goods.nettle).toBe(NODE_GIVES * 2);
    vi.restoreAllMocks();
  });
  it('gives nothing from afar, on the move, dead, or twice for one bar', () => {
    const { a, s } = setup(), n = nodeOf(a, 'bloom'); calm(a);
    put(a, s, n.move.x + 9, n.move.z); s.do({ t: 'interact', id: n.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods).toEqual({});
    put(a, s, n.move.x + 1, n.move.z); s.do({ t: 'interact', id: n.id }); a.run(600);
    // Away in the middle of it.
    put(a, s, n.move.x + 30, n.move.z); a.run(GATHER_MS); expect(s.p.inv.goods).toEqual({});
    put(a, s, n.move.x + 1, n.move.z); for (let i = 0; i < 4; i++) s.do({ t: 'interact', id: n.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods).toEqual({ bloom: NODE_GIVES });
    const o = nodeOf(a, 'bloom', 1); put(a, s, o.move.x + 1, o.move.z); s.do({ t: 'interact', id: o.id }); a.run(300); die(a.zone, s.p, null); a.run(GATHER_MS); expect(s.p.inv.goods).toEqual({ bloom: NODE_GIVES });
  });
  it('is not taken from across the road, nor through the palisade it grows along', () => {
    const { a, s } = setup(), n = nodeOf(a, 'bloom'); calm(a);
    put(a, s, n.move.x + 4.3, n.move.z); s.do({ t: 'interact', id: n.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods).toEqual({}); expect(notices(s).at(-1)).toMatch(/Too far/);
    // The test puts up a palisade of its own: where the map has one is the map's business. The same step with and without it.
    const world = a.zone.collision, v = [...a.zone.npcs.values()].find((e) => e.craft?.node?.material.family === 'metal' && !lineOfSightBlocked(world, e.move.x + 2.3, e.move.z, e.move.x, e.move.z))!, wall: Collider = { k: 'box', x: v.move.x + 1.2, z: v.move.z, hx: 0.2, hz: 4, yaw: 0, h: 2.6 };
    Object.assign(a.zone, { collision: { ...world, query: (x: number, z: number, r: number) => [...world.query(x, z, r), wall] } });
    put(a, s, v.move.x + 2.3, v.move.z); expect(Math.hypot(s.p.move.x - v.move.x, s.p.move.z - v.move.z)).toBeLessThan(NODE_REACH + REACH_SLACK);
    s.do({ t: 'interact', id: v.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods).toEqual({}); expect(notices(s).at(-1)).toMatch(/something in the way/);
    Object.assign(a.zone, { collision: world }); s.do({ t: 'interact', id: v.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods).toEqual({ [v.craft!.node!.material.id]: NODE_GIVES });
  });
  it('a blow in between, and the work is for nothing', () => {
    const { a, s } = setup(), n = nodeOf(a, 'candle_iron'); calm(a);
    put(a, s, n.move.x + 1, n.move.z); s.p.hp = s.p.stats.maxHp = 1e6; s.do({ t: 'interact', id: n.id }); a.run(500);
    expect(s.p.casting).not.toBeNull();
    const wolf = a.enemy('wolf'); damage(a.zone, snapshotAttacker(wolf), s.p, { base: 5, coeff: 0, school: 'physical', abil: null, kind: 'auto' });
    a.run(GATHER_MS); expect(s.p.inv.goods).toEqual({});
  });
  it('can be reached: somebody can stand beside every one of them', () => {
    const { a } = setup(), w = a.zone.collision; let shut = 0;
    for (const n of CRAFT_NODES.filter((x) => x.zone === 'briarvale')) if (![0, 1, 2, 3, 4, 5, 6, 7].some((k) => { const x = n.x + Math.sin(k * 0.785) * 1.5, z = n.z + Math.cos(k * 0.785) * 1.5; return Math.abs(w.height(x, z) - w.height(n.x, n.z)) < 1.4 && w.query(x, z, 0.4).every((c) => (c.k === 'circle' ? Math.hypot(c.x - x, c.z - z) > c.r + 0.4 : true)); })) shut++;
    expect(shut).toBeLessThanOrEqual(2);
  });
});

describe('a hide', () => {
  const slay = (a: Arena, s: SimPlayer, id: EnemyId, others: readonly SimPlayer[] = []): EnemyEntity => { const e = [...a.zone.enemies.values()].find((x) => x.def.id === id && x.state !== 'dead')!; for (const x of [s, ...others]) e.credit.add(x.p.id); put(a, s, e.move.x + 1, e.move.z); die(a.zone, e, s.p.id); a.run(50); return e; };
  it('is not offered to whoever has never asked for one: then a body goes as it always went', () => {
    const { a, s } = setup(); const e = slay(a, s, 'boar');
    expect(e.hides).toBeNull(); s.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods.thin_hide).toBeUndefined();
    s.do({ t: 'loot', id: e.id }); a.run(4600); expect(a.zone.enemies.has(e.id)).toBe(false);
  });
  it('comes after the loot, one for everybody who fought, and the body waits for it', () => {
    const { a, s, more } = setup('warrior', 1), o = more[0]!; master(s, 'smith', 1); master(o, 'leatherworker', 1);
    const e = slay(a, s, 'boar', [o]); put(a, o, e.move.x - 1, e.move.z);
    e.loot = new Map([[s.p.id, { items: [], coins: 3, goods: {} }]]);
    expect(canSkin(e, s.p.id)).toBe(false); s.do({ t: 'loot', id: e.id }); a.run(50); expect(canSkin(e, s.p.id)).toBe(true);
    a.run(6000); expect(a.zone.enemies.has(e.id)).toBe(true);
    s.do({ t: 'skin', id: e.id }); s.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 200);
    expect(s.p.inv.goods.thin_hide).toBe(1); s.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods.thin_hide).toBe(1);
    o.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 200); expect(o.p.inv.goods.thin_hide).toBe(1);
    a.run(3000); expect(a.zone.enemies.has(e.id)).toBe(false);
  });
  it('is not there on what has none, for strangers, or from afar', () => {
    const { a, s, more } = setup('warrior', 1), o = more[0]!; master(s, 'smith', 1); master(o, 'smith', 1);
    expect(slay(a, s, 'cutthroat').hides).toBeNull();
    const e = slay(a, s, 'wolf'); e.loot = null; put(a, o, e.move.x - 1, e.move.z); o.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 200); expect(o.p.inv.goods).toEqual({});
    put(a, s, e.move.x + 20, e.move.z); s.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 200); expect(s.p.inv.goods.thin_hide).toBeUndefined();
  });
});

describe('at the anvil', () => {
  it('makes what the window has shown, with the maker\'s name on it, for its price and once', () => {
    const { a, s, e } = atAnvil(), shown = madeItem(patternOf('smith:sword')!, materialOf('bloom')!, 'quarry', 1, s.p.name);
    expect(interactMeta(a.zone, s.p, e)).toMatchObject({ use: 'craft', station: 'smith' });
    s.do({ t: 'interact', id: e.id }); a.run(50); expect(s.messages.at(-1)).toBeDefined(); expect(s.messages.some((m) => m.t === 'workshop' && m.npc === e.id && m.trade === 'smith')).toBe(true);
    s.do({ t: 'craft', do: 'make', npc: e.id, ...sword }); a.run(TRADES.smith.ms - 200); expect(s.p.inv.bag).toEqual([]);
    a.run(400);
    expect(s.p.inv.bag).toHaveLength(1);
    const { uid, ...thing } = s.p.inv.bag[0]!, { uid: _, ...was } = shown; void _;
    expect(uid).not.toBe('made'); expect(thing).toEqual(was); expect(thing.made).toEqual({ by: s.p.name, of: 'bloom', cut: 'quarry' });
    expect(s.p.inv.goods).toEqual({ bloom: 33, thin_hide: 38, nettle: 40, lark_ash: 40 }); expect(s.p.inv.coins).toBe(9999 - workshopFee(shown));
    expect(a.events('crafted')).toMatchObject([{ first: true, points: 10, trade: 'smith' }]); expect(last(s)).toMatchObject({ trades: { smith: 10 }, made: ['smith:sword/bloom'] });
  });
  it('takes nothing and makes nothing for whoever goes away, falls, or is hit in the middle of it', () => {
    for (const how of ['away', 'dead', 'hit', 'stop'] as const) {
      const { a, s, e } = atAnvil(), had = s.p.inv.goods; s.p.hp = s.p.stats.maxHp = 1e6;
      s.do({ t: 'craft', do: 'make', npc: e.id, ...sword }); a.run(1200); expect(s.p.casting, how).not.toBeNull();
      if (how === 'away') put(a, s, e.move.x + 40, e.move.z); else if (how === 'dead') die(a.zone, s.p, null); else if (how === 'stop') s.do({ t: 'stopCast' }); else damage(a.zone, snapshotAttacker(a.enemy('wolf')), s.p, { base: 5, coeff: 0, school: 'physical', abil: null, kind: 'auto' });
      a.run(3000);
      expect(s.p.inv.bag, how).toEqual([]); expect(s.p.inv.goods, how).toEqual(had); expect(s.p.inv.coins, how).toBe(9999); expect(s.p.crafts.made, how).toEqual([]);
    }
  });
  it('asks again when the hammer has come down: what has gone meanwhile is not there', () => {
    const { a, s, e } = atAnvil({ goods: { bloom: 7, thin_hide: 2 } });
    s.do({ t: 'craft', do: 'make', npc: e.id, ...sword }); a.run(1000); stock(s, { bloom: 6, thin_hide: 2 }); a.run(2000);
    expect(s.p.inv.bag).toEqual([]); expect(s.p.inv.goods).toEqual({ bloom: 6, thin_hide: 2 }); expect(notices(s).at(-1)).toMatch(/short of Red Bloom/);
    // The bag has filled up in between.
    stock(s, { bloom: 7, thin_hide: 2 }); s.do({ t: 'craft', do: 'make', npc: e.id, ...sword }); a.run(1000);
    s.p.inv = { ...s.p.inv, bag: Array.from({ length: INVENTORY_SIZE }, (_, i) => rollItem('ring', 3, 'common', () => 0.5, `r${i}`)) }; a.run(2000);
    expect(s.p.inv.bag).toHaveLength(INVENTORY_SIZE); expect(s.p.inv.goods).toEqual({ bloom: 7, thin_hide: 2 }); expect(notices(s).at(-1)).toMatch(/bag is full/);
  });
  it('a second wish while the first is on the anvil changes nothing', () => {
    const { a, s, e } = atAnvil();
    s.do({ t: 'craft', do: 'make', npc: e.id, ...sword }); a.run(300); s.do({ t: 'craft', do: 'make', npc: e.id, ...sword, pattern: 'smith:maul' }); s.do({ t: 'craft', do: 'leave', trade: 'smith' }); a.run(TRADES.smith.ms);
    expect(s.p.inv.bag.map((i) => i.base)).toEqual(['sword']); expect(s.p.crafts.now).toEqual(['smith']);
  });
  it('has rules, and says which', () => {
    const { a, s, e } = atAnvil(), ask = (more: object, npc = e.id): string | undefined => { const n = notices(s).length; s.do({ t: 'craft', do: 'make', npc, ...sword, ...more } as never); a.run(TRADES.smith.ms + 200); return notices(s)[n]; };
    expect(ask({ of: 'candle_iron' })).toMatch(/better hand/); expect(ask({ pattern: 'leatherworker:cloak', of: 'thin_hide', cut: 'quarry' })).toMatch(/Nobody here knows/); expect(ask({ cut: 'lantern' })).toMatch(/Nobody here knows/);
    expect(ask({ tale: 'tale:gloves' })).toMatch(/waiting for that/);
    s.p.inv = { ...s.p.inv, coins: 0 }; expect(ask({})).toMatch(/Coal/); s.p.inv = { ...s.p.inv, coins: 999 };
    s.p.crafts = NO_CRAFTS; expect(ask({})).toMatch(/take up smithing/); master(s, 'smith', 1);
    // Beside the smith, and not at his anvil: he lets one look, and no more.
    const b = person(a, 'borin'); put(a, s, b.move.x + 0.8, b.move.z); expect(Math.hypot(s.p.move.x - e.move.x, s.p.move.z - e.move.z)).toBeGreaterThan(WORK_REACH + 0.6);
    s.do({ t: 'service', npc: b.id, what: 'craft' }); a.run(50); expect(s.messages.some((m) => m.t === 'workshop' && m.npc === b.id)).toBe(true); expect(ask({}, b.id)).toMatch(/Step up to an anvil/);
    put(a, s, 0, 120); expect(ask({})).toMatch(/stand at the work/); expect(ask({}, 999_999)).toMatch(/stand at the work/);
    expect(s.p.inv.bag).toEqual([]);
  });
  it('has anvil and bench, and one can walk up to them from whoever teaches there', () => {
    for (const t of ['smith', 'leatherworker'] as const) {
      const { a, s, e } = atAnvil({ trade: t, goods: {} }), who = [...a.zone.npcs.values()].find((x) => x.person?.craft === t), w = a.zone.collision; expect(who, t).toBeDefined();
      // On a fine grid, by feet that need a third of a metre: from his side to within reach of the work.
      const G = 0.15, free = (x: number, z: number): boolean => w.query(x, z, 0.32).every((c) => (c.k === 'circle' ? Math.hypot(c.x - x, c.z - z) >= c.r + 0.32 : Math.abs((x - c.x) * Math.cos(c.yaw) - (z - c.z) * Math.sin(c.yaw)) >= c.hx + 0.32 || Math.abs((x - c.x) * Math.sin(c.yaw) + (z - c.z) * Math.cos(c.yaw)) >= c.hz + 0.32));
      const todo: [number, number][] = [[who!.move.x, who!.move.z]], been = new Set<string>(); let near = Infinity;
      while (todo.length && near > 1.3) {
        const [x, z] = todo.shift()!; near = Math.min(near, Math.hypot(x - e.move.x, z - e.move.z));
        for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const q: [number, number] = [x + i * G, z + k * G], key = `${Math.round(q[0] * 20)},${Math.round(q[1] * 20)}`; if (been.has(key) || Math.hypot(q[0] - e.move.x, q[1] - e.move.z) > 45 || !free(q[0], q[1])) continue; been.add(key); todo.push(q); }
      }
      expect(near, `${t}: nearest one gets to it`).toBeLessThan(1.6);
      // And there one can take it up and make something.
      s.p.crafts = NO_CRAFTS; s.do({ t: 'craft', do: 'take', npc: e.id, trade: t }); a.run(50); expect(last(s).now, t).toEqual([t]);
      const p = PATTERN_LIST.find((x) => x.trade === t)!; stock(s, { bloom: 20, thin_hide: 20, nettle: 20, lark_ash: 20 });
      s.do({ t: 'craft', do: 'make', npc: e.id, pattern: p.id, of: MATERIAL_LIST.find((m) => m.family === p.bill[0]![0])!.id, cut: cutsFor(p)[0]!.id }); a.run(TRADES[t].ms + 300);
      expect(s.p.inv.bag.map((i) => i.base), t).toEqual([p.base]);
    }
  });
  it('has somebody for weaving and somebody for woodwork, who say where one goes to work', () => {
    for (const t of OPEN_TRADES.filter((x) => TRADES[x].where)) {
      const { a, s } = setup(), who = [...a.zone.npcs.values()].find((x) => x.person?.craft === t)!; calm(a); expect(who, t).toBeDefined(); expect(station(a, t), t).toBeUndefined();
      put(a, s, who.move.x + 1.2, who.move.z); s.do({ t: 'craft', do: 'take', npc: who.id, trade: t }); a.run(50); expect(last(s).now, t).toEqual([t]);
      const p = PATTERN_LIST.find((x) => x.trade === t)!; stock(s, { bloom: 20, thin_hide: 20, nettle: 20, lark_ash: 20 });
      s.do({ t: 'craft', do: 'make', npc: who.id, pattern: p.id, of: MATERIAL_LIST.find((m) => m.family === p.bill[0]![0])!.id, cut: cutsFor(p)[0]!.id }); a.run(TRADES[t].ms + 300);
      expect(s.p.inv.bag, t).toEqual([]); expect(notices(s).at(-1), t).toMatch(/There is one in the storehouse of Wethercross, in Hollowdown/);
    }
  });
  it('teaches whoever asks there, two trades at most', () => {
    const { a, s, e } = atAnvil(); s.p.crafts = NO_CRAFTS;
    s.do({ t: 'craft', do: 'take', npc: e.id, trade: 'leatherworker' }); a.run(50); expect(s.p.crafts.now).toEqual([]);
    s.do({ t: 'craft', do: 'take', npc: e.id, trade: 'smith' }); a.run(50); expect(last(s).now).toEqual(['smith']);
    s.p.crafts = { ...s.p.crafts, now: ['weaver', 'woodwright'] }; s.do({ t: 'craft', do: 'take', npc: e.id, trade: 'smith' }); a.run(50); expect(s.p.crafts.now).toEqual(['weaver', 'woodwright']); expect(notices(s).at(-1)).toMatch(/Two trades/);
    s.do({ t: 'craft', do: 'leave', trade: 'weaver' }); a.run(50); s.do({ t: 'craft', do: 'take', npc: e.id, trade: 'smith' }); a.run(50); expect(s.p.crafts.now).toEqual(['woodwright', 'smith']);
  });
});

describe('the first order', () => {
  it('shows a newcomer how it goes, from the wolves to the gloves, and leaves him something for himself', () => {
    const { a, s } = setup('ranger'); setLevel(a.zone, s.p, 4); setTale(s.p, 'tale:pelts', 'done'); calm(a);
    const greta = person(a, 'greta'), bench = station(a, 'leatherworker'), t = TALES['tale:gloves']!;
    stock(s, { ...TALES['tale:pelts']!.rewards.goods }, 0);
    put(a, s, greta.move.x + 0.8, greta.move.z + 0.8);
    expect(acceptTale(s.p, 'greta', t.id)).toBe(true); expect(s.p.tales.active.at(-1)!.parts).toEqual([2, 0, 0]);
    a.run(1100);
    // Where the arrow points, something grows.
    const wire = () => s.messages.findLast((m): m is Extract<ServerMsg, { t: 'tales' }> => m.t === 'tales')!.log.find((x) => x.id === t.id)!;
    const to = wire().goals.find((g) => g.g === 1)!, bed = [...a.zone.npcs.values()].find((e) => e.craft?.node && Math.hypot(e.move.x - to.x, e.move.z - to.z) < 0.3)!;
    expect(bed.craft!.node!.material.id).toBe('nettle'); expect(Math.hypot(to.x - AREAS.larkwell.x, to.z - AREAS.larkwell.z)).toBeLessThan(75);
    put(a, s, bed.move.x + 1, bed.move.z); s.do({ t: 'interact', id: bed.id }); a.run(GATHER_MS + 200); expect(s.p.tales.active.at(-1)!.parts).toEqual([2, 2, 0]);
    // On the quest one is asked about hides, though one has no trade yet.
    for (let i = 0; i < 2; i++) { const e = [...a.zone.enemies.values()].find((x) => x.def.id === 'boar' && x.state !== 'dead')!; e.credit.add(s.p.id); put(a, s, e.move.x + 1, e.move.z); die(a.zone, e, s.p.id); e.loot = null; a.run(50); s.do({ t: 'skin', id: e.id }); a.run(GATHER_MS + 250); }
    expect(s.p.tales.active.at(-1)!.parts).toEqual([4, 2, 0]);
    put(a, s, bench.move.x + Math.sin(bench.move.yaw) * 1.3, bench.move.z + Math.cos(bench.move.yaw) * 1.3); a.run(1100);
    expect(wire().goals[0]).toMatchObject({ g: 2 }); expect(Math.hypot(wire().goals[0]!.x - bench.move.x, wire().goals[0]!.z - bench.move.z)).toBeLessThan(0.3);
    s.do({ t: 'craft', do: 'take', npc: bench.id, trade: 'leatherworker' }); a.run(50);
    s.do({ t: 'craft', do: 'make', npc: bench.id, pattern: 'leatherworker:leather_hands', of: 'thin_hide', cut: 'quarry', tale: t.id }); a.run(TRADES.leatherworker.ms + 200);
    // It is his, not mine, and he does not pay for the coal.
    expect(s.p.inv.bag).toEqual([]); expect(s.p.inv.goods).toEqual({}); expect(wire().status).toBe('ready'); expect(a.events('crafted')[0]).toMatchObject({ tale: t.id, up: true });
    expect(handOf(s.p.crafts.trades.leatherworker!).hand).toBeGreaterThan(1);
    put(a, s, greta.move.x + 0.8, greta.move.z + 0.8); s.do({ t: 'quest', action: 'turnin', questId: t.id }); a.run(50);
    expect(s.p.tales.done).toContain(t.id); expect(s.p.inv.goods).toEqual(t.rewards.goods);
    // And what is left over is enough for something of his own.
    put(a, s, bench.move.x + Math.sin(bench.move.yaw) * 1.3, bench.move.z + Math.cos(bench.move.yaw) * 1.3);
    s.do({ t: 'craft', do: 'make', npc: bench.id, pattern: 'leatherworker:leather_waist', of: 'thin_hide', cut: 'whetstone' }); a.run(TRADES.leatherworker.ms + 200);
    expect(s.p.inv.bag).toHaveLength(1); s.do({ t: 'equip', uid: s.p.inv.bag[0]!.uid }); a.run(50); expect(s.p.inv.gear.waist).toMatchObject({ made: { by: s.p.name }, bound: true });
  });
});

it('nothing of all this stands on the training ground, and every material is somewhere', () => {
  expect([...createArena(SANDBOX, 1).zone.npcs.values()].some((e) => e.craft)).toBe(false);
  // A country whose places have not been laid yet has none at all; one that has them has them for everything.
  const laid = new Set<string>(CRAFT_NODES.map((n) => n.country)); expect(laid.has('briarvale') && laid.has('hollowdown')).toBe(true);
  for (const m of MATERIAL_LIST) if (m.region && laid.has(m.region)) expect(CRAFT_NODES.some((n) => n.material === m), m.id).toBe(true);
  expect(valeStations().length).toBe(2);
});

describe('a recipe on somebody who should not have it', () => {
  const from = (a: Arena, def: EnemyId): EnemyEntity => [...a.zone.enemies.values()].find((e) => e.def.id === def)!;
  /** How often it is with him, of so many. */
  const tries = (a: Arena, s: SimPlayer, e: EnemyEntity, good: string, n: number): number => { let had = 0; for (let i = 0; i < n; i++) { e.loot = null; rollDrops(a.zone, e, [s.p]); if (e.loot && (e.loot as Map<number, { goods: Record<string, number> }>).get(s.p.id)?.goods[good]) had++; } return had; };
  const r = RECIPE_LIST[0]!;
  it('is there as often as it says, for whoever practises the trade and has none', () => {
    const { a, s } = setup(), e = from(a, 'cutthroat'); calm(a);
    expect(tries(a, s, e, r.good, 500)).toBe(0);
    master(s, 'weaver', 9); expect(tries(a, s, e, r.good, 500)).toBe(0);
    master(s, 'smith', 1);
    const share = tries(a, s, e, r.good, 8000) / 8000;
    expect(share).toBeGreaterThan(RECIPE_CHANCE.normal! * 0.75); expect(share).toBeLessThan(RECIPE_CHANCE.normal! * 1.25);
    stock(s, { [r.good]: 1 }); expect(tries(a, s, e, r.good, 500)).toBe(0);
  });
  it('is taken off him with the coins, once, and then the thing can be made', () => {
    const { a, s, e: anvil } = atAnvil({ hand: 1 }), wish = { t: 'craft', do: 'make', npc: anvil.id, pattern: r.pattern, of: 'bloom', cut: 'quarry' } as const;
    s.do(wish); a.run(100); expect(notices(s).at(-1)).toMatch(/Nobody teaches that/); expect(s.p.casting).toBeFalsy();
    const e = from(a, 'cutthroat'), at = { x: s.p.move.x, z: s.p.move.z };
    e.move.x = at.x; e.move.z = at.z; e.move.y = s.p.move.y;
    // Two bodies with the same page: it is still one.
    for (let i = 0; i < 2; i++) { e.loot = new Map([[s.p.id, { items: [], coins: 1, goods: { [r.good]: 1 } }]]); lootCorpse(a.zone, s.p, e.id, true); }
    expect(s.p.inv.goods[r.good]).toBe(1);
    const metal = s.p.inv.goods.bloom!;
    s.do(wish); a.run(TRADES.smith.ms + 400);
    expect(s.p.inv.bag.at(-1)).toMatchObject({ name: 'Bloom Redsash Knife of the Quarry', rarity: 'rare', base: 'dagger' });
    expect(s.p.inv.goods).toMatchObject({ [r.good]: 1, bloom: metal - 7 }); expect(s.p.crafts.made).toEqual([`${r.pattern}/bloom`]);
  });
  it('cannot be sold', () => {
    const { s, a } = setup(); stock(s, { [r.good]: 1 }, 0);
    const shop = [...a.zone.npcs.values()].find((e) => e.person?.vendor)!;
    calm(a); put(a, s, shop.move.x + 1, shop.move.z); openShop(a.zone, s.p, shop.id, shop.person!.vendor!);
    trade(a.zone, s.p, 'sell', r.good, 1); a.run(100);
    expect(s.p.inv.goods[r.good]).toBe(1); expect(s.p.inv.coins).toBe(0); expect(notices(s).at(-1)).toMatch(/could read it/);
  });
});

describe('everything there is to make', () => {
  const all = PATTERN_LIST.flatMap((p) => MATERIAL_LIST.filter((m) => m.family === p.bill[0]![0]).flatMap((m) => [m.needs, 50].flatMap((hand) => cutsFor(p).map((c) => ({ p, m, item: madeItem(p, m, c.id, hand, 'Hild') })))));
  it('is read again from the database as what it is, and so is what one has found written down', () => {
    expect(all.length).toBeGreaterThan(1000);
    const bad = all.flatMap(({ item }) => { const why = itemProblem({ ...item, location: 'bag' }); return why ? [`${item.name}: ${why}`] : []; });
    expect(bad).toEqual([]);
    const pages = Object.fromEntries(RECIPE_LIST.map((r) => [r.good, 1])); expect(goodsFrom(pages)).toEqual(pages);
  });
  it('is no way to print money: the stuff is not for sale, and a merchant pays little more for the thing than for a few hands full of it', () => {
    for (const m of MATERIAL_LIST) for (const v of Object.keys(VENDORS) as VendorId[]) expect(vendorGood(v, m.id), `${m.id} at ${v}`).toBeFalsy();
    for (const { p, m, item } of all) {
      const stuff = stuffOf(billOf(p, m, Object.fromEntries(MATERIAL_LIST.map((x) => [x.id, 99])))), raw = Object.entries(stuff).reduce((n, [id, k]) => n + GOODS[id]!.worth * k, 0);
      expect((itemWorth(item) - workshopFee(item)) / raw, `${item.name}, ${item.ilvl}`).toBeLessThan(4);
    }
  });
});
