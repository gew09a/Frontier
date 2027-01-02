import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';

/** The country itself: what lives there and belongs to nobody. The world has to be named before the first module of the game is loaded. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), crafts: await import('@frontier/shared/crafts'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), night: await import('../src/world/vale/night.ts'), life: await import('../src/world/frontline/wild/life.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
const NOON = 24 * 60_000, MIDNIGHT = 0;

function game() {
  const world: World = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone: Zone = world.startZone, p: PlayerEntity = m.world.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true;
  let now = 0;
  const g = {
    zone, p,
    step(ms: number) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    to(x: number, z: number) { m.tele.teleportPlayer(zone, p, x, z); },
    wild: (r = 120): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && m.f.isWild(e.def.id) && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < r),
  };
  return g;
}
/** Somewhere in the open, away from places: halfway along each road of the first land, and a walk to the side of it. */
const spots = (): { x: number; z: number }[] => m.f.FRONT_PLAN.lands[0]!.ways.flatMap((w) => { const i = Math.floor(w.points.length / 2), [ax, az] = w.points[i]!, [bx, bz] = w.points[i + 1]!, l = Math.hypot(bx - ax, bz - az) || 1; for (const q of [70, 95, 120, -70, -95, -120]) { const x = ax + ((bz - az) / l) * q, z = az - ((bx - ax) / l) * q; if (m.f.THE_GROUND.free(x, z, true) && m.f.FRONT_PLAN.nodes.every((n) => Math.hypot(n.x - x, n.z - z) > n.r + 60)) return [{ x, z }]; } return []; });

describe('the list of what lives there', () => {
  it('has six kinds and more for every sort of country by day, others by night, and a name for everybody', () => {
    const { WILD_KINDS } = m.f, sorts = new Set(WILD_KINDS.flatMap((k) => k.in));
    expect(new Set(WILD_KINDS.map((k) => k.id)).size).toBe(WILD_KINDS.length); expect(new Set(WILD_KINDS.map((k) => k.draft.name)).size).toBe(WILD_KINDS.length);
    for (const n of sorts) {
      const here = WILD_KINDS.filter((k) => k.in.includes(n)), byDay = here.filter((k) => k.when !== 'night');
      expect(byDay.length, n).toBeGreaterThanOrEqual(6); expect(here.length - byDay.length, `${n} by night`).toBeGreaterThanOrEqual(2);
      for (const way of ['herd', 'pack', 'swarm', 'flock', 'lone', 'ambush', 'water', 'stones', 'giant', 'back'] as const) expect(byDay.some((k) => k.way === way), `${n}: ${way}`).toBe(true);
    }
    for (const k of WILD_KINDS) { const d = m.s.ENEMIES[k.enemy as never] as import('@frontier/shared').EnemyDef; expect(d, k.id).toBeDefined(); for (const a of d.abilities) expect(m.s.ENEMY_ABILITIES[a], `${k.id}: ${a}`).toBeDefined(); expect(k.mild).toBe(k.way === 'herd' || k.way === 'flock'); }
  });
  it('grows stronger with the way from the portal, and beside it is weaker than whoever has just come through', () => {
    const { x, z } = m.f.FRONT_PLAN.portal, c = m.s.regionAt(x, z)!, at = (d: number): number => { let s = 0; for (let i = 0; i < 12; i++) s += m.f.wildPower(x + Math.sin(i * 0.52) * d, z + Math.cos(i * 0.52) * d, c) / 12; return s; };
    expect(at(100)).toBeLessThan(100); for (const [a, b] of [[100, 500], [500, 1000]] as const) expect(at(b)).toBeGreaterThanOrEqual(at(a));
    const seat = m.f.FRONT_PLAN.lands[0]!.nodes.find((n) => n.ring === 4)!; expect(m.f.wildPower(seat.x, seat.z + 200, m.s.regionAt(seat.x, seat.z)!)).toBeGreaterThan(148);
  });
});

describe('the country', () => {
  it('has something living nearly everywhere, of several kinds, on ground one can stand on, and nobody in a stone or in the sea', () => {
    m.night.wallClock.now = () => NOON; const g = game(), counts: number[] = [], kinds: number[] = []; g.step(100);
    for (const at of spots().slice(0, 8)) {
      g.to(at.x, at.z); g.step(6000); const w = g.wild(); counts.push(w.length); kinds.push(new Set(w.map((e) => e.def.id)).size);
      for (const e of w) { expect(Math.abs(e.move.y - g.zone.collision.height(e.move.x, e.move.z)), e.def.name).toBeLessThan(2.5); expect(m.s.waterAt(e.home.x, e.home.z)?.depth ?? 0, e.def.name).toBeLessThan(0.6); }
    }
    counts.sort((a, b) => a - b); expect(counts[Math.floor(counts.length / 2)], `${counts}`).toBeGreaterThanOrEqual(10); expect(kinds.filter((k) => k >= 3).length, `${kinds}`).toBeGreaterThanOrEqual(kinds.length - 2);
  }, 120_000);
  it('has others about by night, and nobody close by is seen to change', () => {
    m.night.wallClock.now = () => NOON; const g = game(), at = spots()[2]!; g.step(100); g.to(at.x, at.z); g.step(6000);
    const near = g.wild(60).map((e) => e.id), dayKinds = new Set(g.wild().map((e) => e.def.id)), byNight = new Set(m.f.WILD_KINDS.filter((k) => k.when === 'night').map((k) => k.enemy as string));
    expect([...dayKinds].some((k) => byNight.has(k))).toBe(false);
    m.night.wallClock.now = () => MIDNIGHT; g.step(12_000);
    for (const id of near) expect(g.zone.enemies.has(id)).toBe(true);
    // Whoever goes away and comes back in the dark meets the others.
    let met = 0; for (const s of spots().slice(3, 9)) { g.to(s.x, s.z); g.step(5000); met += g.wild().filter((e) => byNight.has(e.def.id)).length; } expect(met).toBeGreaterThan(6);
    m.night.wallClock.now = () => Date.now();
  }, 120_000);
  it('turns over a few cells at a time when night falls, and all of them within seconds', () => {
    m.night.wallClock.now = () => NOON; const g = game(), at = spots()[2]!; g.step(100); g.to(at.x, at.z); g.step(6000);
    const looks = () => new Map([...g.zone.life!.cells].map(([k, c]) => [k, [...c.slots.keys()].filter((s) => s.startsWith('front-wild/')).sort().join()] as const));
    m.night.wallClock.now = () => MIDNIGHT; let was = looks(), most = 0, all = 0, last = 0;
    for (let t = 0; t < 30_000; t += 50) { g.step(50); const now = looks(); let n = 0; for (const [k, v] of now) if (was.has(k) && was.get(k) !== v) n++; most = Math.max(most, n); all += n; if (n > 0) last = t; was = now; }
    expect(all).toBeGreaterThan(6); expect(most).toBeLessThanOrEqual(m.life.TURN_PER_TICK); expect(last).toBeLessThan(15_000);
    m.night.wallClock.now = () => Date.now();
  }, 120_000);
  it('sits at the edge of the firelight after dark, and looks in', () => {
    m.night.wallClock.now = () => MIDNIGHT; const g = game(), h = m.f.FRONT_PLAN.nodes.find((n) => n.ring === 0)!; g.step(6000);
    const eyes = g.wild(260).filter((e) => { const d = Math.hypot(e.home.x - h.x, e.home.z - h.z); return d > h.r + 10 && d < h.r + 34 && e.slot?.spawn.habit?.doing === 'watch'; }); expect(eyes.length).toBeGreaterThanOrEqual(3); g.step(20_000); for (const e of eyes) expect(e.state, e.def.name).toBe('idle');
    m.night.wallClock.now = () => NOON; const day = game(); day.step(6000); expect(day.wild(260).some((e) => e.slot?.spawn.habit?.doing === 'watch')).toBe(false); m.night.wallClock.now = () => Date.now();
  }, 60_000);
  it('goes after its own: a pack beside a herd does not wait for a player to be there to eat', () => {
    m.night.wallClock.now = () => NOON; const g = game(); g.step(100); let hunts = 0;
    for (const s of spots()) { g.to(s.x, s.z); g.step(5000); const pack = g.wild(110).find((e) => m.f.WILD_KINDS.some((k) => k.way === 'pack' && k.enemy === e.def.id)); if (!pack) continue; g.to(pack.home.x + 38, pack.home.z); for (let i = 0; i < 90 && hunts === 0; i++) { g.step(1000); if ([...g.zone.enemies.values()].some((e) => e.ai.state === 'hunt')) hunts++; } if (hunts) break; }
    expect(hunts).toBe(1); m.night.wallClock.now = () => Date.now();
  }, 180_000);
  it('fills up again where no army is any more, with some that are seen nowhere else', () => {
    const { WILD_KINDS, wildTile, THE_GROUND } = m.f, back = new Set(WILD_KINDS.filter((k) => k.way === 'back').map((k) => k.id)); let theirs = 0, ours = 0, rare = 0;
    for (let i = -14; i < 14; i++) for (let j = -12; j < 8; j++) { const a = wildTile(i, j, false, THE_GROUND), b = wildTile(i, j, false, THE_GROUND, true); expect(b.slice(0, a.length).map((g) => g.id)).toEqual(a.map((g) => g.id)); theirs += a.reduce((s, g) => s + g.ones.length, 0); ours += b.reduce((s, g) => s + g.ones.length, 0); rare += b.filter((g) => back.has(g.kind.id)).length; expect(a.some((g) => back.has(g.kind.id))).toBe(false); }
    expect(ours).toBeGreaterThan(theirs * 1.08); expect(rare).toBeGreaterThan(10);
  });
  it('has meat, bones and what it is made of on it, thinly, and the stores take it', async () => {
    const { wildSpoils } = await import('../src/world/frontline/wild/spoils.ts'), { mulberry32, ENEMIES } = m.s, rng = mulberry32(3);
    const of = (id: string, /** 130 of power: the second step of stuff begins at 126 (gear/materials.ts). */ level = 15): Record<string, number> => { const sum: Record<string, number> = {}; for (let i = 0; i < 400; i++) for (const [g, n] of Object.entries(wildSpoils({ def: ENEMIES[`front:wild_${id}` as never], level, credit: new Set([1]), move: { x: -800, z: 200 } } as never, rng))) sum[g] = (sum[g] ?? 0) + n / 400; return sum; };
    const goat = of('tide_goat'); expect(goat.game_meat).toBeGreaterThan(0.4); expect(goat.game_meat).toBeLessThan(1.2); expect(goat.beast_bone).toBeGreaterThan(0.1);
    expect(Object.keys(of('grass_widow'))).toEqual([m.f.frontMaterial('fibre', 1, 'f_longgrass').id]); expect(of('good_wood')[m.f.frontMaterial('timber', 1, 'f_longgrass').id]).toBeGreaterThan(2.5);
    expect(m.f.asGood('game_meat', undefined)).toEqual({ good: 'grain', pieces: 3 }); expect(m.f.asGood('camp_roast', undefined)).toBeNull();
  });
  it('tells whoever wants hides where the next herd is, and that herd is there', () => {
    m.night.wallClock.now = () => NOON; const g = game(), { x, z } = m.f.FRONT_PLAN.portal, hide = m.f.frontMaterial('hide', 0, m.s.regionAt(x, z)).id, at = m.life.herdFor([hide], x, z, 60)!; expect(at).not.toBeNull();
    g.step(100); g.to(at.x, at.z); g.step(4000); expect(g.wild(40).filter((e) => m.crafts.hideOf(e.def, e.level, m.s.regionAt(at.x, at.z))?.id === hide).length).toBeGreaterThanOrEqual(3); m.night.wallClock.now = () => Date.now();
  }, 60_000);
});

describe('the great ones', () => {
  it('each have a way of their own over ground they can walk, a good way long, away from places and the portal', () => {
    const { GREAT_ONES, FRONT_PLAN, layTrail, natureOf } = m.f, laid = GREAT_ONES.map((g) => { const it = layTrail(g); let r = it.next(); while (!r.done) r = it.next(); return { g, way: r.value }; });
    // Every one that is about has a country here; the others rest (great.ts).
    expect(laid.length).toBeGreaterThanOrEqual(4); for (const l of laid) expect(l.way, l.g.id).not.toBeNull();
    for (const { g, way } of laid) {
      if (!way) { console.log(`${g.id}: no country for it in this land`); continue; }
      let long = 0, own = 0; way.forEach((p, i) => { const q = way[(i + 1) % way.length]!, d = Math.hypot(q.x - p.x, q.z - p.z); long += d; expect(d, g.id).toBeLessThan(80); if (g.in.includes(natureOf(m.s.regionAt(p.x, p.z)!, m.s.biomeAt(p.x, p.z)))) own++; expect(Math.hypot(p.x - FRONT_PLAN.portal.x, p.z - FRONT_PLAN.portal.z)).toBeGreaterThan(240); for (const n of FRONT_PLAN.nodes) expect(Math.hypot(p.x - n.x, p.z - n.z), g.id).toBeGreaterThan(n.r + 30); });
      expect(long, g.id).toBeGreaterThan(900); expect(own / way.length, g.id).toBeGreaterThan(0.2);
      console.log(`${g.id}: ${Math.round(long)} m round`);
    }
  }, 60_000);
  it('none of them stands anywhere for good', async () => {
    const { greatNow, wakeGreat } = await import('../src/world/frontline/wild/great.ts'), g = game(); for (let k = 0; k < 900 && !greatNow(g.zone).every((o) => o.laid); k++) g.step(1000);
    for (const [i, o] of greatNow(g.zone).entries()) {
      if (!o.laid) continue; const at = wakeGreat(g.zone, i)!; g.to(at.x + 150, at.z); g.step(3000);
      let gone = 0, was = greatNow(g.zone)[i]!; for (let k = 0; k < 90; k++) { g.step(1000); const now = greatNow(g.zone)[i]!; gone += Math.hypot(now.x - was.x, now.z - was.z); was = now; } expect(gone, at.name).toBeGreaterThan(25);
    }
  }, 240_000);
  it('walk there when somebody comes, walk on, are on the map, fall once, and leave something to everybody who was there', async () => {
    const { greatNow, wakeGreat, greatSpoils } = await import('../src/world/frontline/wild/great.ts'), { die } = await import('../src/sim/combat/death.ts');
    // At an hour at which the first of them is not about by itself: called, it comes all the same, and stays.
    let away = Date.now(); while (m.f.greatAbout(m.f.GREAT_ONES[0]!, away).about) away += 600_000; const clock = vi.spyOn(Date, 'now').mockImplementation(() => away);
    const g = game(); let i = -1; for (let k = 0; k < 400 && i < 0; k++) { g.step(2000); i = greatNow(g.zone).findIndex((o) => o.laid); } expect(i).toBeGreaterThanOrEqual(0);
    const at = wakeGreat(g.zone, i)!; g.to(at.x + 45, at.z); g.step(6000);
    const e = [...g.zone.enemies.values()].find((o) => o.def.id.startsWith('front:great_'))!; expect(e, at.name).toBeDefined(); expect(e.def.rank).toBe('boss'); expect(e.def.crowd).toBeUndefined();
    g.to(at.x + 160, at.z); let gone = 0, was = { ...e.move }; for (let k = 0; k < 40; k++) { g.step(1000); gone += Math.hypot(e.move.x - was.x, e.move.z - was.z); was = { ...e.move }; } expect(gone, `${at.name} ${e.ai.state} ${e.state}`).toBeGreaterThan(12);
    expect(g.p.outbox.some((o) => o.t === 'great' && o.list.length > 0)).toBe(true);
    const { items, goods } = greatSpoils(e, g.p, () => 0)!; expect(items[0]!.name).toBe(m.f.greatOf(e.def.id)!.keeps.warrior[1]); expect(items[0]!.rarity).toBe('legendary'); expect(Object.keys(goods).length).toBeGreaterThanOrEqual(3);
    e.credit.add(g.p.id); die(g.zone, e, g.p.id); g.step(3000);
    clock.mockRestore(); expect(g.p.outbox.some((o) => o.t === 'notice' && /has been killed in .* by Orla/.test(o.text))).toBe(true); expect(greatNow(g.zone)[i]!.about).toBe(false); expect([...g.zone.enemies.values()].some((o) => o.def.id === e.def.id && o.state !== 'dead')).toBe(false);
  }, 120_000);
});

describe('a camp of one\'s own', () => {
  const pitched = async () => {
    const { isCutOff } = await import('../src/world/frontline/line/part.ts');
    const { consumeGood, changePurse } = await import('../src/world/purse.ts'), g = game(), { frontMaterial, whyNoCamp } = m.f; m.night.wallClock.now = () => NOON; g.step(200);
    const good = spots().filter((s) => whyNoCamp(s.x, s.z, []) === null && m.s.contSlope(s.x, s.z, 3) < 0.2), home = m.f.FRONT_PLAN.portal, /* Where the front moves the middle of every road is theirs on the first morning: inside their ring, then. */ near = Array.from({ length: 160 }, (_, i) => { const a = i * 2.4, r = 170 + (i % 8) * 25; return { x: home.x + Math.sin(a) * r, z: home.z + Math.cos(a) * r }; }).filter((s) => m.f.THE_GROUND.free(s.x, s.z, true) && whyNoCamp(s.x, s.z, []) === null && m.s.contSlope(s.x, s.z, 3) < 0.2), at = [...good, ...near].find((s) => !isCutOff(g.zone, s))!, deep = good.find((s) => isCutOff(g.zone, s))!; g.to(at.x, at.z); g.step(3000);
    // The country is full: whoever wants to sleep there clears the ground first. Here it is only told to be quiet.
    const quiet = () => { for (const e of g.zone.enemies.values()) { e.def = { ...e.def, aggroRadius: 0 } as never; e.mild = true; e.threat.entries.clear(); } g.step(9000); }; quiet();
    const say = () => { const t = g.p.outbox.flatMap((o) => (o.t === 'notice' ? [o.text] : [])); g.p.outbox.length = 0; return t; };
    return { ...g, at, deep, say, quiet, kit: () => consumeGood(g.zone, g.p, 'camp_kit', g.zone.now), give: (goods: Record<string, number>) => { g.p.inv = changePurse(g.p.inv, 0, goods); }, hide: frontMaterial('hide', 0, 'f_strand').id, wood: frontMaterial('timber', 0, 'f_strand').id };
  };
  it('takes hides and timber, stands outside the places, and there is one for each', async () => {
    const g = await pitched(); expect(g.p.inv.goods.camp_kit).toBe(1); g.say();
    g.kit(); expect(g.say().join()).toMatch(/You need 6 hides and 4 timber/);
    // Behind their line as well.
    g.to(g.deep.x, g.deep.z); g.step(1500); g.quiet(); g.say(); g.kit(); expect(g.say().join()).toMatch(/You need 6 hides/); g.to(g.at.x, g.at.z); g.step(1500); g.quiet(); g.say();
    g.give({ [g.hide]: 14, [g.wood]: 9 }); g.kit(); expect(g.p.inv.goods[g.hide]).toBe(8); expect(g.p.inv.goods[g.wood]).toBe(5); expect(g.p.inv.goods.camp_kit).toBe(1);
    const beds = () => [...g.zone.npcs.values()].filter((e) => e.wire.d === 'own_camp'); expect(beds().length).toBe(1); expect(g.p.outbox.some((o) => o.t === 'own_camp' && o.camp !== null)).toBe(true);
    // With a bench to work at, as good as the one at the portal, and one only.
    const benches = () => [...g.zone.npcs.values()].filter((e) => e.craft?.station?.id.startsWith('camp:')); expect(benches().length).toBe(1); expect(benches()[0]!.craft!.station!.plain).toBe(true);
    g.kit(); expect(beds().length).toBe(1); expect(benches().length).toBe(1); expect(g.p.inv.goods[g.hide]).toBe(2);
    const { portal, nodes } = m.f.FRONT_PLAN; expect(m.f.whyNoCamp(portal.x + 20, portal.z, [])).toMatch(/Portal Camp/); expect(m.f.whyNoCamp(nodes[2]!.x, nodes[2]!.z, [])).toMatch(/Too close to a settlement/);
  }, 60_000);
  it('gives one his breath back, roasts what one has shot, wakes one up, and is packed up again', async () => {
    const { frontUse, frontFinish, frontMeta, frontWake } = await import('../src/world/frontline/settle.ts'), g = await pitched(); g.give({ [g.hide]: 6, [g.wood]: 4, game_meat: 5 }); g.kit();
    const fire = [...g.zone.npcs.values()].find((e) => e.wire.d === 'heath_fire')!, bed = [...g.zone.npcs.values()].find((e) => e.wire.d === 'own_camp')!; expect(fire).toBeDefined();
    g.p.hp = 10; g.step(10_000); expect(g.p.hp).toBeGreaterThan(g.p.stats.maxHp * 0.3);
    expect(frontMeta(g.zone, g.p, fire)?.prompt).toBe('Cook meat'); expect(frontUse(g.zone, g.p, fire, g.zone.now)).toBe(true); expect(g.p.casting?.def.id).toBe('use_camp_cook'); expect(frontFinish(g.zone, g.p, fire)).toBe(true); expect(g.p.inv.goods.camp_roast).toBe(2); expect(g.p.inv.goods.game_meat).toBe(1); g.p.casting = null;
    const wakes = frontWake(g.zone, g.at.x + 60, g.at.z, g.p)!; expect(Math.hypot(wakes.x - g.at.x, wakes.z - g.at.z)).toBeLessThan(12); const other = frontWake(g.zone, g.at.x + 60, g.at.z, null); expect(other === null || Math.hypot(other.x - g.at.x, other.z - g.at.z) > 60).toBe(true);
    expect(frontMeta(g.zone, g.p, bed)?.prompt).toBe('Pack up'); expect(frontFinish(g.zone, g.p, bed)).toBe(true); expect(g.p.inv.goods[g.hide]).toBe(3); expect([...g.zone.npcs.values()].some((e) => e.wire.d === 'own_camp')).toBe(false);
  }, 60_000);
  it('by night draws something large, and says so', async () => {
    const { drawGuest } = await import('../src/world/frontline/wild/camp.ts'), g = await pitched(); g.give({ [g.hide]: 6, [g.wood]: 4 }); g.kit(); m.night.wallClock.now = () => MIDNIGHT; g.step(1000); expect(drawGuest(g.zone, g.p)).toBe(true); g.say(); g.step(1000);
    expect(g.say().join()).toMatch(/large beast has noticed your campfire/); const giants = new Set(m.f.WILD_KINDS.filter((k) => k.way === 'giant').map((k) => k.enemy as string)), e = [...g.zone.enemies.values()].find((o) => giants.has(o.def.id) && o.march)!; expect(e).toBeDefined();
    const far = Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z); g.step(20_000); expect(Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z)).toBeLessThan(far * 0.7); m.night.wallClock.now = () => Date.now();
  }, 60_000);
});

describe('the caves', () => {
  it('can each be walked with the keys from the grass to the end, everybody in them stands on ground with room round him, and whoever sits there leaves his hoard once', async () => {
    const all = m.f.theDelves(); if (all.length === 0) { console.log('no caves in this land'); return; }
    const { enqueueCommands } = await import('../src/sim/control.ts'), { delveFell, delveSpoils } = await import('../src/world/frontline/wild/delves.ts'), g = game(), { zone, p } = g, { trueX, isUnder, sheetOf, onSheet } = m.s; g.step(200);
    const calm = (): void => { for (const e of zone.enemies.values()) if (isUnder(e.move.x)) { e.stats.maxHp = e.hp = 1e9; e.def = { ...e.def, aggroRadius: 0 } as never; e.mild = true; } };
    const walk = (way: readonly (readonly [number, number])[]): string | null => { for (const [tx, tz] of way) { let left = 500; while (Math.hypot(tx - trueX(p.move.x), tz - p.move.z) > 0.9) { if (left-- === 0) return `${trueX(p.move.x).toFixed(1)}, ${p.move.z.toFixed(1)} on the way to ${tx.toFixed(1)}, ${tz.toFixed(1)}`; const dx = tx - trueX(p.move.x), dz = tz - p.move.z, d = Math.hypot(dx, dz); enqueueCommands(p.control, [1, 2, 3].map((k) => [p.control.receivedSeq + k, dx / d, dz / d, Math.atan2(dx, dz), 0]) as never, zone.now); calm(); g.step(50); p.outbox.length = 0; } } return null; };
    let done = 0;
    for (const d of all) {
      const q = d.plan.mouths[0]!, s = Math.sin(q.yaw), c = Math.cos(q.yaw); g.to(q.x - s * 9, q.z - c * 9); g.step(2500); calm();
      expect(sheetOf(p.move.x), d.def.id).toBe(0); expect(walk([[q.x - s * 3, q.z - c * 3], [q.x + s * 3, q.z + c * 3], ...d.plan.line.slice(1, -1), [d.plan.rooms.heart.x + (d.plan.line.at(-2)![0] - d.plan.rooms.heart.x) * 0.25, d.plan.rooms.heart.z + (d.plan.line.at(-2)![1] - d.plan.rooms.heart.z) * 0.25]]), d.def.id).toBeNull(); expect(sheetOf(p.move.x), d.def.id).toBe(1); g.step(3000);
      // Those of the one before may still be there: two caves can be of one kind.
      const { heart } = d.plan.rooms, here = [...zone.enemies.values()].filter((e) => isUnder(e.move.x) && Math.hypot(trueX(e.move.x) - heart.x, e.move.z - heart.z) < 200); expect(here.length, d.def.id).toBeGreaterThan(4 + d.people); for (const e of here) expect(zone.underland!.open(e.home.x, e.home.z) && !zone.underland!.rock(e.home.x, e.home.z), `${d.def.id}: ${e.def.name}`).toBe(true);
      const last = here.find((e) => e.def.id === m.f.lastId(d.nature, d.people))!; expect(last, d.def.id).toBeDefined();
      delveFell(zone, last, [p]); expect(p.front!.did!.cave, d.def.id).toBe(++done); const one = delveSpoils(last, p, () => 0)!, two = delveSpoils(last, p, () => 0)!, sum = (o: typeof one) => Object.values(o.goods).reduce((a, v) => a + v, 0); expect(sum(one), d.def.id).toBeGreaterThanOrEqual(5); expect(one.items.length).toBe(1); expect(sum(two)).toBe(1); expect(two.items).toEqual([]);
      g.to(onSheet(d.plan.rooms.side.x, 1), d.plan.rooms.side.z); g.step(200); expect(zone.underland!.rock(p.move.x, p.move.z), `${d.def.id}: side`).toBe(false);
    }
  }, 280_000);
});
