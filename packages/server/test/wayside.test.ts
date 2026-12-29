import { BRIARVALE, CONTINENT, ENEMIES, VALE_ROADS, WAYSIDES, contRoads, valeRoadDistance, type WaysideDef, OUT_OF_SIGHT_M, lineOfSightBlocked } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { worldDevSchemas } from '../../shared/src/validation/worldserver.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { installRealLand } from '../src/world/land.ts';
import { happenings, startWayside, tryWayside } from '../src/world/wayside/index.ts';
import { foesOf, folkOf, type Happening } from '../src/world/wayside/plots.ts';
import { fits, foesAt, idle, quietAt, spotOn, type Spot } from '../src/world/wayside/spots.ts';
import { MEETINGS } from '../src/world/vale/pieces/meetings.ts';

type Land = 'briarvale' | 'hollowdown';
const roads = (land: Land): readonly { points: readonly { x: number; z: number }[]; half?: number }[] => (land === 'briarvale' ? VALE_ROADS : contRoads());
let lands: Record<Land, { a: Arena; s: SimPlayer }>;
const make = (land: Land): { a: Arena; s: SimPlayer } => { const a = createArena(land === 'briarvale' ? BRIARVALE : CONTINENT, 7, { start: land === 'briarvale' ? 'briarvale' : 'continent' }), s = a.join('warrior'); s.p.god = true; s.p.level = 30; return { a, s }; };
beforeAll(() => {
  installRealLand();
  lands = { briarvale: make('briarvale'), hollowdown: make('hollowdown') };
}, 120_000);

/** The nth piece of road where this may happen, with whoever watches put down so far behind it: near enough for all of them to be awake (sim/systems/sleep.ts). */
function by(land: Land, def: WaysideDef, n = 0, away = 30): { a: Arena; s: SimPlayer; spot: Spot } {
  const { a, s } = lands[land], { zone } = a, all: Spot[] = [];
  for (const { points, half } of roads(land)) for (let i = 3; i < points.length - 3; i += 3) { const q = spotOn(zone, points, i, 1, half); if (q && q.land === land && foesAt(def, land, q.level) && fits(zone, q.x, q.z, []) && (def.plot !== 'quiet' || quietAt(zone, q.x, q.z))) all.push(q); }
  expect(all.length, `${def.id} in ${land}`).toBeGreaterThan(def.plot === 'quiet' ? 0 : 3);
  const spot = all[(n * 7) % all.length]!; teleportPlayer(zone, s.p, spot.x - Math.sin(spot.yaw) * away, spot.z - Math.cos(spot.yaw) * away); s.halt(); a.run(100);
  return { a, s, spot };
}
/** To the far side of the land: the vale ends six hundred metres from where it begins. */
const leave = (a: Arena, s: SimPlayer, spot: Spot): void => { teleportPlayer(a.zone, s.p, spot.x + (spot.x > 0 ? -300 : 300), spot.z + 10); };
const everything = (h: Happening): number[] => [...h.folk, ...h.foes, ...(h.prop === null ? [] : [h.prop]), ...h.beasts];
/** Where somebody means harm, and where nobody does. */
const QUIET = WAYSIDES.filter((d) => d.plot === 'quiet');
const each: [Land, WaysideDef][] = (['briarvale', 'hollowdown'] as const).flatMap((l) => WAYSIDES.filter((d) => d.foes[l] && d.plot !== 'quiet').map((d): [Land, WaysideDef] => [l, d]));

describe('things by the wayside', () => {
  it('are made of enemies that exist, and of words', () => {
    for (const d of WAYSIDES) {
      for (const rows of Object.values(d.foes)) for (const r of rows!) for (const id of r.who) expect(ENEMIES, id).toHaveProperty(id);
      if (d.plot === 'quiet') { expect(d.play!.length, d.id).toBeGreaterThan(5); expect(d.passer!.length, d.id).toBeGreaterThan(1); for (const b of d.play!) { expect(d.folk[b.by], d.id).toBeDefined(); expect(b.ms, b.say).toBeGreaterThan(1200 + (b.say?.length ?? 0) * 30); } } else if (d.folk.length) expect(Math.min(d.says.on.length, d.says.helped.length, d.says.badly.length)).toBeGreaterThan(1);
      for (const t of [...d.says.on, ...d.says.helped, ...d.says.well, ...d.says.badly, ...d.foesSay ?? [], ...d.passer ?? [], ...(d.play ?? []).map((b) => b.say ?? '')]) { expect(t.length, t).toBeLessThan(90); expect(t).not.toMatch(/[\u2013\u2014]/); }
    }
  });

  it.each(each.map(([l, d]) => [l, d.id, d] as const))('in %s end by themselves, one way or the other: %s', (land, _id, def) => {
    for (const n of def.plot === 'drive' || def.plot === 'haul' ? [1, 2, 3, 4, 5] : [1, 2]) {
      const lucky = n === 1, { a, spot } = by(land, def, n), h = startWayside(a.zone, def, spot)!; h.lucky = lucky;
      expect(foesOf(a.zone, h).length).toBeGreaterThan(0);
      const was = everything(h).map((id) => ({ ...a.zone.entities.get(id)!.move })); let far = 0, apart = 0;
      a.run((def.lasts + 45) * 1000, () => { far = Math.max(far, ...everything(h).map((id, i) => { const e = a.zone.entities.get(id); return e ? Math.hypot(e.move.x - was[i]!.x, e.move.z - was[i]!.z) : 0; })); if ((def.plot === 'drive' || def.plot === 'haul') && a.world.now - h.began > 6000) { const lead = foesOf(a.zone, h)[0]!, m = def.plot === 'drive' ? folkOf(a.zone, h)[0]! : a.zone.npcs.get(h.prop!)!; apart = Math.max(apart, Math.hypot(lead.move.x - m.move.x, lead.move.z - m.move.z)); } return h.how !== 'on'; });
      // Nobody rescues whoever is led away, and nobody stops a thief, but somebody who was passing.
      expect(h.how, `${def.id} ${lucky} at ${spot.x.toFixed(0)}, ${spot.z.toFixed(0)}`).toBe(lucky && ['stand', 'siege', 'stop'].includes(def.plot) ? 'well' : 'badly');
      if (def.plot !== 'stand' && def.plot !== 'stop') expect(far, 'something has moved').toBeGreaterThan(8);
      // Nobody is lost on the way: a farmer once stuck at a gatepost while those who led him away walked on.
      expect(apart, `${def.id} at ${spot.x.toFixed(0)}, ${spot.z.toFixed(0)}`).toBeLessThan(6.5);
      expect(h.helpers.size).toBe(0);
      // Left alone it is as if it had never been.
      leave(a, lands[land].s, spot); a.run(12_000);
      expect(happenings(a.zone)).toHaveLength(0); for (const id of everything(h)) expect(a.zone.entities.get(id)?.state ?? 'dead').toBe('dead');
    }
  }, 60_000);

  it.each(QUIET.map((d) => [d.id, d] as const))('where nobody is in trouble say what they have to say, in order, to whoever is near enough: %s', (_id, def) => {
    for (const n of [1, 2]) {
      const { a, s, spot } = by('briarvale', def, n, 60), from = a.events('say').length, h = startWayside(a.zone, def, spot)!, words = (): string[] => a.events('say').slice(from).map((e) => e.text), all = def.play!.map((b) => b.say!);
      for (const id of everything(h)) { const e = a.zone.entities.get(id)!; expect(Math.hypot(e.move.x - spot.x, e.move.z - spot.z), e.name).toBeLessThan(6); expect(valeRoadDistance(e.move.x, e.move.z), e.name).toBeGreaterThan(0.4); }
      // From sixty metres nobody hears it, so nobody says it.
      a.run(9000); expect(words().filter((t) => all.includes(t))).toHaveLength(0); expect(h.how).toBe('on');
      teleportPlayer(a.zone, s.p, h.at.x - Math.sin(spot.yaw) * 5, h.at.z - Math.cos(spot.yaw) * 5); s.halt(); a.run((def.lasts + 12) * 1000, () => h.how !== 'on');
      expect(h.how).toBe('well'); expect(words().filter((t) => all.includes(t))).toEqual(all); expect(words().filter((t) => def.passer!.includes(t)), 'one word to whoever stands beside them').toHaveLength(1);
      const stood = folkOf(a.zone, h).map((e) => ({ x: e.move.x, z: e.move.z })); a.run(20_000);
      folkOf(a.zone, h).forEach((e, i) => { const went = Math.hypot(e.move.x - stood[i]!.x, e.move.z - stood[i]!.z); if (def.leaves === 'stay') expect(went, e.name).toBeLessThan(1); else expect(went, e.name).toBeGreaterThan(9); });
      if (def.leaves === 'apart') { const [p, q] = folkOf(a.zone, h); expect(Math.hypot(p!.move.x - q!.move.x, p!.move.z - q!.move.z)).toBeGreaterThan(30); }
      if (def.prop?.goes) { const c = a.zone.npcs.get(h.prop!)!; expect(Math.hypot(c.move.x - spot.x, c.move.z - spot.z), 'the cart comes along').toBeGreaterThan(8); }
      // Home, or as far as one sees them go: off the road, out of everybody's yard, and not all on one spot.
      if (def.leaves !== 'stay') {
        for (let i = 0; i < 14; i++) { const e = folkOf(a.zone, h)[0]; if (!e) break; teleportPlayer(a.zone, s.p, e.move.x + 9, e.move.z + 9); s.halt(); a.run(10_000); }
        const all = everything(h).filter((id) => id !== h.prop).map((id) => a.zone.entities.get(id)).filter((e) => e !== undefined && (e as { spd: number }).spd === 0);
        for (const [i, e] of all.entries()) { expect(valeRoadDistance(e!.move.x, e!.move.z), `${def.id}: ${e!.name} at ${e!.move.x.toFixed(0)}, ${e!.move.z.toFixed(0)}`).toBeGreaterThan(0); for (const q of a.zone.npcs.values()) if (q.person) expect(Math.hypot(q.move.x - e!.move.x, q.move.z - e!.move.z), `${def.id} by ${q.person.id}`).toBeGreaterThan(8); for (const o of all.slice(i + 1)) expect(Math.hypot(o!.move.x - e!.move.x, o!.move.z - e!.move.z), `${e!.name} and ${o!.name}`).toBeGreaterThan(0.3); }
      }
      leave(a, s, spot); a.run(9000); expect(happenings(a.zone)).toHaveLength(0);
    }
  }, 120_000);

  it('keep away from the six who come up to people, and from whatever somebody is sent to pick up', () => {
    const { a } = lands.briarvale; let some = 0;
    for (const { points, half } of roads('briarvale')) for (let i = 1; i < points.length - 1; i++) { const q = spotOn(a.zone, points, i, 1, half); if (!q || !fits(a.zone, q.x, q.z, [])) continue; some++; for (const m of MEETINGS) expect(Math.hypot(m.at.x - q.x, m.at.z - q.z), m.id).toBeGreaterThan(40); for (const e of a.zone.npcs.values()) if (e.thing) expect(Math.hypot(e.move.x - q.x, e.move.z - q.z), e.name).toBeGreaterThan(12); }
    expect(some).toBeGreaterThan(40);
  });

  it.each(each.map(([l, d]) => [l, d.id, d] as const))('in %s thank whoever has helped, once and a little: %s', (land, _id, def) => {
    const { a, s, spot } = by(land, def, 3, 16), h = startWayside(a.zone, def, spot)!, coins = s.p.inv.coins; const said = a.events('say').length;
    a.run(3000);
    for (const e of foesOf(a.zone, h)) damage(a.zone, snapshotAttacker(s.p), e, { base: 1e6, coeff: 0, school: 'physical', abil: null, kind: 'direct' });
    a.run(1500);
    expect(h.how).toBe('helped'); expect(s.p.inv.coins).toBeGreaterThan(coins);
    const paid = s.p.inv.coins; if (folkOf(a.zone, h).length) expect(a.events('say').slice(said).some((e) => def.says.helped.some((t) => e.text === t.replaceAll('$', s.p.name)))).toBe(true);
    // They go their way, and once nobody is near they are gone.
    const stood = folkOf(a.zone, h).map((e) => ({ x: e.move.x, z: e.move.z })); a.run(14_000);
    for (const id of h.beasts) expect(a.zone.npcs.get(id)?.spd ?? 1, 'the beasts go on, too').toBeGreaterThan(0);
    // Some first look round for a while.
    a.run(4000);
    folkOf(a.zone, h).forEach((e, i) => expect(Math.hypot(e.move.x - stood[i]!.x, e.move.z - stood[i]!.z), e.name).toBeGreaterThan(3));
    // Whoever was led away goes back the way he came, not on along it.
    if (def.plot === 'drive') { const m = folkOf(a.zone, h)[0]!; expect((m.move.x - stood[0]!.x) * Math.sin(spot.yaw) + (m.move.z - stood[0]!.z) * Math.cos(spot.yaw)).toBeLessThan(0); }
    expect(s.p.inv.coins).toBe(paid);
    leave(a, s, spot); a.run(9000); expect(happenings(a.zone)).toHaveLength(0);
  }, 60_000);

  it.each(['briarvale'] as const)('meet whoever walks the roads of %s: some, never two together, never in anybody\'s way', (land) => {
    // A quarter of an hour in a world nobody has used before: after forty other tests it would be their dice that are counted.
    lands[land] = make(land);
    const { a, s, spot } = by(land, WAYSIDES[0]!, 0, 0), { points } = spot, met: { def: string; t: number }[] = []; let i = spot.i, dir = 1; const known = new Set<Happening>();
    a.run(15 * 60_000, () => {
      // Whoever is chased is not disturbed on top of it, so he defends himself, as anybody would.
      if (s.p.self.combat && a.world.now % 1000 === 0) for (const e of a.zone.enemies.values()) if (e.threat.entries.has(s.p.id)) damage(a.zone, snapshotAttacker(s.p), e, { base: 1e6, coeff: 0, school: 'physical', abil: null, kind: 'direct' });
      const to = points[i]!; if (s.walkTo(to.x, to.z) < 3) { if (!points[i + dir] || !points[i + dir * 6]) dir = -dir; i += dir; }
      for (const h of happenings(a.zone)) if (!known.has(h)) {
        known.add(h); met.push({ def: h.def.id, t: a.now });
        expect(idle(a.zone, s.p)).toBe(true);
        for (const o of happenings(a.zone)) if (o !== h) expect(Math.hypot(o.at.x - h.at.x, o.at.z - h.at.z)).toBeGreaterThan(149);
        const d = Math.hypot(h.spot.x - s.p.move.x, h.spot.z - s.p.move.z); expect(d).toBeGreaterThan(62); expect(d).toBeLessThan(OUT_OF_SIGHT_M + 34);
        // Behind something, beyond what one sees, or so far off that he is a speck.
        expect(d > 100 || lineOfSightBlocked(a.zone.collision, s.p.move.x, s.p.move.z, h.spot.x, h.spot.z), `${h.def.id} begins ${d.toFixed(0)} m off, in plain sight`).toBe(true);
        // Nobody comes out of thin air, no wolf either.
        for (const id of everything(h)) { const e = a.zone.entities.get(id)!; expect(Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z), `${h.def.id}: ${e.name}`).toBeGreaterThan(h.def.plot === 'siege' ? 45 : 58); }
      }
    });
    expect(met.length, JSON.stringify(met)).toBeGreaterThanOrEqual(2); expect(met.length).toBeLessThanOrEqual(6);
    for (let n = 1; n < met.length; n++) expect(met[n]!.t - met[n - 1]!.t).toBeGreaterThan(150_000);
  }, 120_000);

  it.each(['briarvale', 'hollowdown'] as const)('do not stop at the end of the road in %s, however long somebody follows them', (land) => {
    for (const id of ['taken_along', 'carried_home', 'the_ram_will_not']) for (const n of [2, 5]) {
      const def = WAYSIDES.find((d) => d.id === id)!, { a, s, spot } = by(land, def, n), h = startWayside(a.zone, def, spot)!; h.lucky = false; let stood = 0, lead = foesOf(a.zone, h)[0]!;
      if (def.plot === 'siege') a.run((def.lasts + 2) * 1000);
      for (let t = 0; t < 18; t++) { lead = foesOf(a.zone, h)[0]!; expect(lead, `${id} is still there`).toBeDefined(); const { x, z } = lead.move; teleportPlayer(a.zone, s.p, x + 18, z); a.run(10_000); if (Math.hypot(lead.move.x - x, lead.move.z - z) < 7) stood++; expect(lead.state, `${id} after ${t * 10} s at ${lead.move.x.toFixed(0)}, ${lead.move.z.toFixed(0)}`).toBe('idle'); }
      // A wolf may come to the edge of the vale, and rests there.
      if (def.plot !== 'siege') expect(stood, `${id} at ${spot.x.toFixed(0)}, ${spot.z.toFixed(0)}`).toBeLessThan(3); if (def.plot === 'drive') expect(Math.hypot(folkOf(a.zone, h)[0]!.move.x - lead.move.x, folkOf(a.zone, h)[0]!.move.z - lead.move.z)).toBeLessThan(6.5);
      leave(a, s, spot); a.run(9000);
    }
  }, 80_000);

  it('come when they are called, as the chat sends their names, and near enough to be seen', () => {
    const { a, s } = by('briarvale', WAYSIDES[2]!, 1, 8), ids = new Set(happenings(a.zone));
    for (const d of WAYSIDES.filter((q) => q.foes.briarvale)) {
      const name = d.id.replace(/[^a-z]/g, ''); expect(worldDevSchemas.some((q) => q.safeParse({ k: 'event', name }).success), name).toBe(true);
      expect(tryWayside(a.zone, s.p, name), name).toContain(d.id); const h = happenings(a.zone).find((q) => !ids.has(q))!; ids.add(h); expect(Math.hypot(h.spot.x - s.p.move.x, h.spot.z - s.p.move.z)).toBeLessThan(32);
    }
    expect(tryWayside(a.zone, s.p, 'nobodyknowsthis')).toBeNull(); teleportPlayer(a.zone, s.p, 0, 240); a.run(9000);
  }, 60_000);

  it.each(WAYSIDES.filter((d) => d.foes.briarvale).map((d) => [d.id, d] as const))('leave the road to whoever travels, and him alone: %s', (_id, def) => {
    for (const n of [0, 2, 4]) {
      const { a, s, spot } = by('briarvale', def, n, 40), h = startWayside(a.zone, def, spot)!; s.p.hp = s.p.stats.maxHp;
      for (const id of everything(h)) { const e = a.zone.entities.get(id)!; expect(valeRoadDistance(e.move.x, e.move.z), `${def.id}: ${e.name}`).toBeGreaterThan(0.4); }
      // Up and down the middle of the road, past all of it.
      for (const way of [1, -1]) for (let i = Math.max(0, spot.i - way * 6), k = 0; k < 12 && spot.points[i]; i += way, k++) { const p = spot.points[i]!; for (let t = 0; t < 40 && s.walkTo(p.x, p.z) > 2; t++) a.run(100); }
      expect(foesOf(a.zone, h).some((e) => e.threat.entries.has(s.p.id)), `${def.id} went for somebody who only passed`).toBe(false);
      // This one: on so much road the next may have begun by itself.
      leave(a, s, spot); a.run(9000); expect(happenings(a.zone)).not.toContain(h);
    }
  }, 60_000);

  it('stay away by themselves where nobody has watched them yet', () => {
    const { a, s, spot } = by('hollowdown', WAYSIDES[0]!, 0, 0), { points } = spot; let i = spot.i, dir = 1;
    a.run(6 * 60_000, () => { const to = points[i]!; if (s.walkTo(to.x, to.z) < 3) { if (!points[i + dir] || !points[i + dir * 6]) dir = -dir; i += dir; } });
    expect(happenings(a.zone)).toHaveLength(0);
  }, 60_000);

  it('leave somebody alone who stands about', () => {
    const { a } = by('briarvale', WAYSIDES[0]!, 4, 5); a.run(5 * 60_000); expect(happenings(a.zone)).toHaveLength(0);
  }, 60_000);
});
