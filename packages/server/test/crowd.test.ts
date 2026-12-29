import { expect, test } from 'vitest';
import { BEATS, readPoses, type EntityFull, type SnapMsg } from '@frontier/shared';
import { createArena, emptyField, type Arena } from '../../../tests/bots/arena.ts';
import { THRONG } from '../src/net/crowd.ts';
import { buildSnapshot, createView, primeView, type ClientView } from '../src/net/snapshots.ts';
import { armyOf, callArmy, dismissArmy } from '../src/dev/army.ts';
import { removeEntity } from '../src/sim/zone.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';

/** A battle of hundreds as one of those in it is told of it (net/crowd.ts). */
interface Page { view: ClientView; me: PlayerEntity; known: Map<number, EntityFull>; /** Id → tick of the last word about its feet, and how many steps apart these words are. */ heard: Map<number, { at: number; beat: number }>; bytes: number; feet: number[] }
const open = (me: PlayerEntity): Page => { const view = createView(); primeView(view, me); return { view, me, known: new Map([[me.id, structuredClone(me.wire)]]), heard: new Map(), bytes: 0, feet: [0, 0, 0, 0] }; };
function tell(a: Arena, p: Page): SnapMsg {
  const text = buildSnapshot(p.view, a.zone, p.me), m = JSON.parse(text) as SnapMsg; p.bytes = text.length; p.feet = [0, 0, 0, 0];
  for (const e of m.enter ?? []) { p.known.set(e.id, e); p.heard.set(e.id, { at: m.tick, beat: 1 }); }
  m.mv?.forEach((t, i) => readPoses(t, (id, x, z, h, yaw) => {
    p.feet[i]!++; const e = p.known.get(id); expect(e, `feet of ${id}, who is not known`).toBeDefined(); Object.assign(e!, { x, z, h, yaw }); p.heard.set(id, { at: m.tick, beat: BEATS[i]! });
  }));
  for (const u of m.upd ?? []) { const e = p.known.get(u.id); expect(e, `news of ${u.id}, who is not known`).toBeDefined(); Object.assign(e!, u); }
  for (const id of m.leave ?? []) { p.known.delete(id); p.heard.delete(id); }
  return m;
}
const field = (foes: number, come: boolean): { a: Arena; page: Page; army: EnemyEntity[] } => {
  const a = createArena(emptyField([], 400), 5), s = a.join('warrior', 0, 0); s.p.god = true;
  // Every other one is after somebody else, who stands a little behind him.
  const friend = a.join('mage', 0, -6); friend.p.god = true;
  const army = callArmy(a.zone, { x: 0, z: 0, yaw: 0 }, foes, { come, foes: [s.p.id, friend.p.id], ahead: 12 });
  return { a, page: open(s.p), army };
};

test('with few about everything is said as ever', () => {
  const { a, page } = field(40, true);
  for (let i = 0; i < 100; i++) { a.run(50); expect(tell(a, page).mv).toBeUndefined(); }
  expect(page.view.crowd).toBeNull();
});

test('of three hundred who run at him everything but their feet is known in the same step, and of their feet it is known how old the news is', () => {
  const { a, page } = field(300, true); let coarse = 0, worst = 0, most = 0;
  const trail = new Map<number, { x: number; z: number }[]>();
  for (let i = 0; i < 240; i++) {
    a.run(50); const m = tell(a, page); if (i > 90) most = Math.max(most, page.bytes);
    for (const e of a.zone.enemies.values()) {
      const t = trail.get(e.id) ?? []; trail.set(e.id, t); t.push({ x: e.wire.x, z: e.wire.z });
      const k = page.known.get(e.id); if (!k) continue;
      const { x, z, h: _h, yaw, spd: _s, loot: _l, hide: _d, ...rest } = k as EntityFull & { loot?: boolean; hide?: boolean }, { x: rx, z: rz, h: _rh, yaw: ryaw, spd: _rs, ...real } = e.wire;
      expect(rest).toEqual(real);
      const heard = page.heard.get(e.id)!; if (heard.beat > 1) coarse++;
      // Where he was at most so many steps ago.
      const late = [...t].reverse().findIndex((q) => q.x === x && q.z === z); expect(late, `${e.id} in tick ${m.tick}`).toBeGreaterThanOrEqual(0); worst = Math.max(worst, late);
      if (page.view.known.get(e.id)!.beat === 0) expect([x - rx, z - rz, yaw - ryaw].every((v) => v === 0)).toBe(true);
    }
  }
  expect(page.view.crowd).not.toBeNull(); expect(coarse).toBeGreaterThan(1000); expect(worst).toBeLessThan(8);
  expect(most).toBeLessThan(9000);
});

test('whoever is after me, or is my target, is told of in every step', () => {
  const { a, page, army } = field(400, false), mine = army.at(-1)!;
  page.me.target = mine.id;
  for (let i = 0; i < 200; i++) { for (const e of army) { e.roam = 6; e.awakeUntil = Infinity; } a.run(50); tell(a, page); }
  const { crowd, known } = page.view; expect(crowd).not.toBeNull();
  if (known.has(mine.id)) expect(known.get(mine.id)!.beat).toBe(0);
  const after = army.filter((e) => e.target === page.me.id && known.has(e.id)); expect(after.length).toBeGreaterThan(5);
  for (const e of after) expect(known.get(e.id)!.beat).toBeLessThanOrEqual(Math.hypot(e.wire.x - page.me.wire.x, e.wire.z - page.me.wire.z) < 29 ? 0 : 1);
});

test('when they have gone, or stand still, everybody is where he is', () => {
  const { a, page, army } = field(300, true);
  for (let i = 0; i < 160; i++) { a.run(50); tell(a, page); }
  // Rooted to the spot.
  for (const e of army) { e.def = { ...e.def, still: true }; e.ai.wishPace = e.ai.pace = 0; e.move.vx = e.move.vz = 0; e.move.dashT = 0; e.state = 'dead'; e.corpseUntil = Infinity; }
  for (let i = 0; i < 12; i++) { a.run(50); tell(a, page); }
  for (const e of army) { const k = page.known.get(e.id); if (k) expect([k.x + 0, k.z + 0, k.yaw + 0]).toEqual([e.wire.x + 0, e.wire.z + 0, e.wire.yaw + 0]); }
  for (const e of army) removeEntity(a.zone, e.id);
  callArmy(a.zone, { x: 0, z: 0, yaw: 0 }, 9, {}); expect(dismissArmy(a.zone)).toBe(9); expect(armyOf(a.zone)).toHaveLength(0);
  callArmy(a.zone, { x: 0, z: 0, yaw: 0 }, 20, { ahead: 12 });
  for (let i = 0; i < 30; i++) { a.run(50); tell(a, page); }
  expect(page.view.crowd).toBeNull(); expect(THRONG.until).toBeLessThan(THRONG.from);
  for (const e of armyOf(a.zone)) { const k = page.known.get(e.id)!; expect([k.x + 0, k.z + 0, k.yaw + 0]).toEqual([e.wire.x + 0, e.wire.z + 0, e.wire.yaw + 0]); }
});

test('in a war a hundred round one person stand in rows, and those behind wait their turn', () => {
  const { a, page, army } = field(100, true); a.zone.front = { here: new Set() };
  for (const e of army) { e.threat.entries.clear(); e.threat.target = null; e.threat.entries.set(page.me.id, 1); }
  a.run(16_000); a.log.length = 0; a.run(6000);
  const melee = army.filter((e) => e.def.preferredRange < 6), by = new Set(a.events('fire').filter((f) => f.target === page.me.id).map((f) => f.src)), apart = (p: { move: { x: number; z: number } }, q: { move: { x: number; z: number } }): number => Math.hypot(p.move.x - q.move.x, p.move.z - q.move.z);
  expect(melee.length).toBeGreaterThan(50);
  expect(melee.filter((e) => by.has(e.id)).length).toBeLessThan(24);
  expect(melee.filter((e) => by.has(e.id)).length).toBeGreaterThan(5);
  expect(melee.filter((e) => apart(e, page.me) < 3).length).toBeLessThan(16);
  // And nobody stands in another's boots.
  let pairs = 0; for (const e of melee) for (const o of melee) if (o.id > e.id && apart(e, o) < (e.radius + o.radius) * 0.6) pairs++;
  expect(pairs).toBeLessThan(melee.length * 0.3);
});
