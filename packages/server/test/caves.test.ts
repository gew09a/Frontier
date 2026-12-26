import { CONTINENT, TICK_MS, caveFloor, isUnder, joined, lineOfSightBlocked, onSheet, sheetOf, trueDx, trueX, underlandOf, contHeight, type EntityFull, type PersonId, type WireCommand } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { captureState } from '../src/db/state.ts';
import { buildSnapshot, createView, primeView } from '../src/net/snapshots.ts';
import { die, respawn } from '../src/sim/combat/death.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import { caveWay } from '../src/sim/ai/caveWay.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnCharacter, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import { installRealLand } from '../src/world/land.ts';
import { mountUp } from '../src/world/riding.ts';
import { play } from './realmPlay.ts';

beforeAll(() => { installRealLand(); }, 120_000);

const MOUTH = { x: -3792, z: 2290 }, OUT = { x: -3792.5, z: 2283.5 };
/** The way one walks: true places, from the grass before the mouth to the water under her heart. */
const WAY = [[-3792.5, 2283.5], [-3792, 2288], [-3791, 2299], [-3796.5, 2310], [-3810, 2317.5], [-3823, 2326], [-3831, 2335], [-3830, 2349], [-3825.5, 2363], [-3833, 2375], [-3846, 2381], [-3861, 2379], [-3872, 2390], [-3879, 2402], [-3891, 2411], [-3904, 2424], [-3917, 2437]] as const;
const CRAWL = [[-3836, 2341], [-3843, 2347], [-3851, 2356], [-3856, 2366], [-3860, 2376]] as const;

function world() {
  const w = createWorld([CONTINENT], 11, 0, { start: 'continent' }), zone = w.zones.get('continent')!;
  let now = 0;
  const run = (ms: number): void => { for (let t = 0; t < ms; t += TICK_MS) tickWorld(w, now += TICK_MS); };
  /** With the keys, as a client sends them, until he is there. Says how many ms it took, or null. */
  const walk = (p: PlayerEntity, way: readonly (readonly [number, number])[], each?: () => void): number | null => {
    const from = now;
    for (const [tx, tz] of way) {
      let left = 600;
      while (Math.hypot(tx - trueX(p.move.x), tz - p.move.z) > 0.7) {
        if (left-- === 0) return null;
        const dx = tx - trueX(p.move.x), dz = tz - p.move.z, d = Math.hypot(dx, dz), cmds: WireCommand[] = [];
        for (let k = 1; k <= 3; k++) cmds.push([p.control.receivedSeq + k, dx / d, dz / d, Math.atan2(dx, dz), 0]);
        enqueueCommands(p.control, cmds, now); run(TICK_MS); p.outbox.length = 0; each?.();
      }
    }
    return now - from;
  };
  return { w, zone, run, walk, now: () => now };
}
const calm = (zone: Zone): void => { for (const e of zone.enemies.values()) if (isUnder(e.move.x)) { e.stats.maxHp = e.hp = 1e9; } };

describe('the Underfold', () => {
  it('can be walked with the keys from the grass to the heart and out again, by the long way and by the crawl', () => {
    const { zone, walk } = world(), p = spawnPlayer(zone, 'Una', 'warrior'); p.god = true;
    teleportPlayer(zone, p, OUT.x, OUT.z);
    let top = 0; const spd = () => { top = Math.max(top, p.spd); };
    const inside = walk(p, WAY, spd);
    expect(inside, `got as far as ${trueX(p.move.x).toFixed(1)}, ${p.move.z.toFixed(1)}`).not.toBeNull();
    expect(sheetOf(p.move.x)).toBe(1);
    // Half a minute and a little for somebody who only runs, and never faster than one runs.
    expect(inside!).toBeGreaterThan(20_000); expect(inside!).toBeLessThan(50_000); expect(top).toBeLessThan(8);
    expect(walk(p, [...WAY.slice(11).reverse(), ...[...CRAWL].reverse(), ...WAY.slice(0, 7).reverse()], spd), `got back as far as ${trueX(p.move.x).toFixed(1)}, ${p.move.z.toFixed(1)}`).not.toBeNull();
    expect(sheetOf(p.move.x)).toBe(0); expect(top).toBeLessThan(8);
    expect(zone.faults).toEqual([]);
  }, 120_000);

  it('has everybody in it who should be there, on the floor, and nobody else, before one is inside', () => {
    const { zone, run } = world(), p = spawnPlayer(zone, 'Una', 'warrior'); p.god = true;
    teleportPlayer(zone, p, OUT.x, OUT.z); run(3000);
    const below = [...zone.enemies.values()].filter((e) => isUnder(e.move.x)), cave = underlandOf('continent', contHeight)!.caves[0]!;
    expect(below.length).toBeGreaterThan(3);
    teleportPlayer(zone, p, onSheet(-3861, 1), 2378); run(3000);
    // A ram from the hill may have come after him; it does not live there.
    const all = [...zone.enemies.values()].filter((e) => isUnder(e.home.x));
    expect(all.map((e) => e.def.id).sort()).toEqual(cave.def.life!.spawns.map((s) => s.enemy).sort());
    for (const e of all) { expect(zone.collision.rock!(e.move.x, e.move.z), `${e.def.name} at ${trueX(e.move.x)}, ${e.move.z}`).toBe(false); expect(Math.abs(e.move.y - caveFloor(cave.sheet, trueX(e.move.x), e.move.z))).toBeLessThan(0.6); }
    expect([...zone.npcs.values()].filter((e) => isUnder(e.move.x)).map((e) => e.person?.id ?? e.thing?.id).sort()).toEqual([...cave.def.life!.people!, ...cave.def.life!.things!].map((s) => s.id).sort());
    expect(zone.faults).toEqual([]);
  }, 120_000);

  it('lets a fight go through its mouth: they come out after one, and go home again', () => {
    const { zone, run, walk } = world(), p = spawnPlayer(zone, 'Una', 'warrior'); p.god = true;
    teleportPlayer(zone, p, OUT.x, OUT.z); run(2500); calm(zone);
    expect(walk(p, WAY.slice(0, 5))).not.toBeNull();
    const bat = [...zone.enemies.values()].find((e) => e.def.id === 'hollowdown:gallery_bat' && e.move.z < 2330)!;
    for (let i = 0; i < 100 && bat.target !== p.id; i++) run(100);
    expect(bat.target).toBe(p.id);
    // Out, and a little further: it comes after him.
    expect(walk(p, WAY.slice(0, 5).reverse())).not.toBeNull();
    let hit = false; for (let i = 0; i < 80 && !hit; i++) { run(100); hit = !isUnder(bat.move.x) && bat.ai.state === 'attack' && Math.hypot(bat.move.x - p.move.x, bat.move.z - p.move.z) < 4; }
    expect(hit).toBe(true);
    // He is gone: home, through the mouth, to where it hangs.
    teleportPlayer(zone, p, OUT.x - 60, OUT.z + 40); p.god = false; for (let i = 0; i < 400 && !(bat.state === 'idle' && isUnder(bat.move.x) && Math.hypot(bat.move.x - bat.home.x, bat.move.z - bat.home.z) < 6); i++) run(100);
    expect(isUnder(bat.move.x)).toBe(true); expect(Math.hypot(bat.move.x - bat.home.x, bat.move.z - bat.home.z)).toBeLessThan(6);
    expect(zone.faults).toEqual([]);
  }, 120_000);

  it('shows those on one side to those on the other, both ways, and to nobody through the hill', () => {
    const { zone, run } = world(), a = spawnPlayer(zone, 'Ann', 'warrior'), b = spawnPlayer(zone, 'Bob', 'mage'), c = spawnPlayer(zone, 'Cis', 'ranger');
    for (const q of [a, b, c]) q.god = true;
    // Before the line, behind it, and on the grass right over the hall.
    teleportPlayer(zone, a, -3792, 2287); teleportPlayer(zone, b, onSheet(-3791.8, 1), 2296); teleportPlayer(zone, c, -3917, 2437); run(500);
    const sees = (me: PlayerEntity): string[] => { const v = createView(); primeView(v, me); const s = JSON.parse(buildSnapshot(v, zone, me)) as { enter?: EntityFull[]; afar?: { enter?: EntityFull[] } }; return [...(s.enter ?? []), ...(s.afar?.enter ?? [])].filter((e) => e.k === 'player' && e.id !== me.id).map((e) => e.n).sort(); };
    expect(sees(a)).toContain('Bob'); expect(sees(b)).toContain('Ann');
    expect(lineOfSightBlocked(zone.collision, a.move.x, a.move.z, b.move.x, b.move.z)).toBe(false); expect(lineOfSightBlocked(zone.collision, b.move.x, b.move.z, a.move.x, a.move.z)).toBe(false);
    teleportPlayer(zone, b, onSheet(-3917, 1), 2437); run(300);
    expect(joined(b.move.x, b.move.z, c.move.x, c.move.z)).toBe(false); expect(sees(c)).not.toContain('Bob'); expect(sees(b)).toEqual([]);
  }, 60_000);

  it('leads everybody out: from every place in it there is a way to the mouth, and through the crawl as well', () => {
    const { zone } = world(), cave = zone.underland!.caves[0]!;
    for (const s of [...cave.def.life!.spawns, ...cave.def.life!.people!, ...cave.def.life!.things!]) {
      let x = onSheet(s.x, 1), z = s.z, n = 0;
      for (; n < 400 && isUnder(x); n++) { const w = caveWay(zone, x, z, OUT.x, OUT.z); if (!w) break; const dx = trueDx(x, w.x), dz = w.z - z, d = Math.hypot(dx, dz) || 1, step = Math.min(1, d); const nx = x + (dx / d) * step, nz = z + (dz / d) * step; x = nx + zone.collision.seam!(x, z, nx, nz); z = nz; }
      expect(isUnder(x), `${'enemy' in s ? s.enemy : s.id} at ${s.x}, ${s.z} stands at ${trueX(x).toFixed(1)}, ${z.toFixed(1)} after ${n}`).toBe(false);
    }
  }, 60_000);

  it('gives back whoever dies in it, and whoever comes back finds himself where he was, or before the mouth if there is rock now', () => {
    const { w, zone, run } = world(), p = spawnPlayer(zone, 'Una', 'warrior'), at = (x: number, z: number) => { p.move.x = x; p.move.z = z; const { player } = spawnCharacter(w, { id: `c${x}`, name: 'Una', classId: 'warrior', lease: 'x', version: 1, rewards: [], state: { ...captureState(p), hp: 50 } }); return player.move; };
    teleportPlayer(zone, p, onSheet(-3917, 1), 2437); run(200);
    let q = at(onSheet(-3917, 1), 2437); expect([q.x, q.z]).toEqual([onSheet(-3917, 1), 2437]); expect(q.y).toBeCloseTo(zone.collision.height(q.x, q.z), 3);
    // Forty metres into the rock; and in a cave that has never been.
    q = at(onSheet(-3870, 1), 2320); expect(isUnder(q.x)).toBe(false); expect(Math.hypot(q.x - MOUTH.x, q.z - MOUTH.z)).toBeLessThan(6);
    q = at(onSheet(-2000, 1), 1500); expect(isUnder(q.x)).toBe(false);
    teleportPlayer(zone, p, onSheet(-3917, 1), 2437); run(200); p.hp = 1; die(zone, p, null); run(300); respawn(zone, p);
    expect(p.state).toBe('idle'); expect(isUnder(p.move.x)).toBe(false); expect(Math.hypot(p.move.x + 3917, p.move.z - 2437)).toBeLessThan(900);
    // No wings and no horses below.
    teleportPlayer(zone, p, onSheet(-3917, 1), 2437); run(200); mountUp(zone, p); expect(p.mount).toBeNull();
  }, 60_000);

  it('holds a dozen who run in on each other\'s heels: nobody is held up, not by one who stands in the crawl either, and nobody is lost to the others', () => {
    const { zone, run } = world(), all = Array.from({ length: 12 }, (_, i) => spawnPlayer(zone, `P${i}`, 'warrior')), next = all.map(() => 0), way = [...WAY.slice(0, 7), ...CRAWL, ...WAY.slice(11)];
    for (const [i, p] of all.entries()) { p.god = true; teleportPlayer(zone, p, OUT.x + 0.4 * (i % 3), OUT.z - 1.2 * i); }
    run(1000);
    const stands = spawnPlayer(zone, 'Stone', 'mage'); stands.god = true; teleportPlayer(zone, stands, onSheet(-3851, 1), 2356);
    let now = 1000, lost = 0;
    for (let t = 0; t < 1400 && next.some((n) => n < way.length); t++) {
      for (const [i, p] of all.entries()) {
        const to = way[Math.min(next[i]!, way.length - 1)]!, dx = to[0] - trueX(p.move.x), dz = to[1] - p.move.z, far = Math.hypot(dx, dz), d = far || 1;
        if (far < 0.9) next[i]!++;
        enqueueCommands(p.control, [1, 2, 3].map((k): WireCommand => [p.control.receivedSeq + k, dx / d, dz / d, Math.atan2(dx, dz), 0]), now);
      }
      run(TICK_MS); now += TICK_MS;
      for (const p of all) p.outbox.length = 0;
      // Whoever runs behind somebody through the mouth has him before his eyes all the way.
      if (t % 5 === 0) for (let i = 1; i < all.length; i++) { const a = all[i - 1]!.move, b = all[i]!.move; if (Math.hypot(trueDx(a.x, b.x), a.z - b.z) < 12 && !joined(a.x, a.z, b.x, b.z)) lost++; }
    }
    expect(next.map((n, i) => (n < way.length ? `${all[i]!.name} at ${trueX(all[i]!.move.x).toFixed(1)}, ${all[i]!.move.z.toFixed(1)}` : 'in')).filter((x) => x !== 'in')).toEqual([]);
    expect(lost).toBe(0); expect(zone.faults).toEqual([]);
  }, 180_000);
});

describe('its two quests', () => {
  it.each(['warrior', 'mage', 'ranger'] as const)('can be told from the notes to the scythe by a %s', (classId) => {
    const g = play('hollowdown', classId);
    g.p.level = 11; g.p.tales = { ...g.p.tales, done: [...g.p.tales.done, 'tale:hollowdown:chalk_ewe'] };
    for (const id of ['notes_stop', 'whose_turn']) {
      const full = `tale:hollowdown:${id}`;
      g.meet((id === 'notes_stop' ? 'hollowdown:frye' : 'hollowdown:lisle') as PersonId); g.accept(full);
      expect(g.wire(full), `${id}: ${g.notices.at(-1)}`).toBeDefined();
      expect(g.fulfil(full)).toBeNull();
      expect(g.wire(full)!.status).toBe('ready');
      const at = g.wire(full)!.goals[0]!; expect(isUnder(at.x)).toBe(true);
      const bag = g.p.inv.bag.length; g.meet('hollowdown:lisle' as PersonId); g.handIn(full);
      expect(g.wire(full)).toBeUndefined(); expect(g.p.inv.bag.length).toBe(bag + 1);
    }
    expect(g.zone.faults).toEqual([]);
  }, 180_000);
});
