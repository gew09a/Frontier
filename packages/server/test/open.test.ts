import { BOOKS, CELL_M, CONTINENT, ENEMIES, ENTRY_NEAR_M, ENTRY_OFF_M, ENTRY_RING_M, FOOTPRINTS, OPEN_CAMPS, PEOPLE, PLAYER_SPEED, SHAPED, TICK_MS, aggroReach, askedFor, collisionForZone, contRoadDistance, contSlope, createMoveState, depthAt, edgeAt, lengthOf, lowestOf, onFoot, planOf, regionAt, realmCell, stepMovement, toEntry, type RealmSpawn } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import { installRealLand } from '../src/world/land.ts';

/** The second layer of life in the open country: shared/src/realm/open.ts. */
beforeAll(() => { installRealLand(); });
const cellsOf = (region: string): [number, number][] => { const out: [number, number][] = [], hub = [...planOf(region as never)!.places.values()].find((p) => p.hub)!; const x = Math.floor(hub.outline.x / CELL_M), z = Math.floor(hub.outline.z / CELL_M); for (let i = -9; i <= 9; i++) for (let k = -9; k <= 9; k++) out.push([x + i, z + k]); return out; };
const layer = (region: string): RealmSpawn[] => cellsOf(region).flatMap(([x, z]) => realmCell(x, z).spawns.filter((s) => s.camp >= OPEN_CAMPS));

describe.each(BOOKS.map((b) => b.id))('the open country of %s', (region) => {
  it('is lived in, by several kinds, and nobody stands where nobody may', () => {
    const all = layer(region), camps = new Map<number, RealmSpawn[]>(), wrong: string[] = [];
    for (const s of all) camps.set(s.camp, [...(camps.get(s.camp) ?? []), s]);
    expect(camps.size).toBeGreaterThan(60);
    expect(new Set(all.map((s) => s.enemy)).size).toBeGreaterThanOrEqual(6);
    expect(all.filter((s) => s.mild).length / all.length).toBeGreaterThan(0.35);
    const people = Object.values(PEOPLE).filter((p) => p.id.includes(':'));
    for (const [id, c] of camps) {
      const s = c[0]!, at = `${s.enemy} at ${Math.round(s.x)} ${Math.round(s.z)}`;
      if (c.length > 3) wrong.push(`${at}: ${c.length} of them`);
      if (new Set(c.map((q) => q.mild)).size > 1) wrong.push(`${at}: of two minds`);
      if (ENEMIES[s.enemy].rank !== 'normal') wrong.push(`${at}: too much for one`);
      if (depthAt(s.x, s.z) > 1 || contSlope(s.x, s.z, 3) > (c.length === 1 ? 1.05 : 1)) wrong.push(`${at}: no place to stand`);
      const road = contRoadDistance(s.x, s.z);
      if (road < 2) wrong.push(`${at}: on the road`);
      if (road < 20 && !s.mild) wrong.push(`${at}: waits beside the road`);
      for (const p of people) if (Math.hypot(p.x - s.x, p.z - s.z) < 21) wrong.push(`${at}: beside ${p.id}`);
      for (const [other, o] of camps) if (other !== id && Math.hypot(o[0]!.x - s.x, o[0]!.z - s.z) < 12) wrong.push(`${at}: on top of ${o[0]!.enemy}`);
    }
    expect(wrong).toEqual([]);
  });
  it.skipIf(!SHAPED.includes(region))('has nobody on a ledge one does not get up to', () => {
    const feet = onFoot(region), up = layer(region).filter((s) => regionAt(s.x, s.z) === region && !feet.reach(s.x, s.z, 3)).map((s) => `${s.enemy} at ${Math.round(s.x)} ${Math.round(s.z)}`);
    expect(up).toEqual([]);
  });
  it('is the same tomorrow', () => { const a = JSON.stringify(layer(region).slice(0, 80)); for (let i = 0; i < 1000; i++) realmCell(i - 500, 77); expect(JSON.stringify(layer(region).slice(0, 80))).toBe(a); });
});

describe('those who start nothing', () => {
  it('look on when somebody comes, and fight, alone, when they are hit', () => {
    const world = createWorld([CONTINENT], 5, 0, { start: 'continent' }), zone = world.zones.get('continent')!, p = spawnPlayer(zone, 'Una', 'warrior');
    p.god = true;
    let now = 0;
    const run = (ms: number): void => { for (let t = 0; t < ms; t += TICK_MS) tickWorld(world, now += TICK_MS); };
    const herd = layer('hollowdown').find((s, _i, l) => s.mild && l.filter((o) => o.camp === s.camp).length > 1)!;
    p.level = herd.level;
    teleportPlayer(zone, p, herd.x + 2, herd.z + 2); run(4000);
    const mine = [...zone.enemies.values()].filter((e) => e.slot?.spawn.mild && Math.hypot(e.home.x - herd.x, e.home.z - herd.z) < 9);
    expect(mine.length).toBeGreaterThan(1);
    expect(mine.every((e) => aggroReach(e.def, e.level, p.level) > 5)).toBe(true);
    expect(mine.every((e) => e.threat.entries.size === 0)).toBe(true);
    damage(zone, snapshotAttacker(p), mine[0]!, { base: 1, coeff: 0, school: 'physical', abil: null, kind: 'direct' }); run(1500);
    expect(mine[0]!.target).toBe(p.id);
    expect(mine.slice(1).every((e) => e.target === null)).toBe(true);
  }, 60_000);
  it('put nobody into a wall, a rock or a house', () => {
    const stuck: string[] = []; let n = 0;
    for (const id of ['hollowdown', 'dawnreach', 'highmarch'] as const) for (const { outline: o } of planOf(id)!.places.values()) for (let cx = Math.floor((o.x - o.r) / 64); cx <= Math.floor((o.x + o.r) / 64); cx++) for (let cz = Math.floor((o.z - o.r) / 64); cz <= Math.floor((o.z + o.r) / 64); cz++) {
      const c = realmCell(cx, cz);
      for (const s of c.spawns) { n++; for (const t of c.structures) { const f = FOOTPRINTS[t.kind]; if (f.k !== 'box' && f.k !== 'circle') continue; const dx = s.x - t.x, dz = s.z - t.z, right = dx * Math.cos(t.yaw) - dz * Math.sin(t.yaw), before = dx * Math.sin(t.yaw) + dz * Math.cos(t.yaw); if (f.k === 'circle' ? Math.hypot(dx, dz) < f.r * t.s : Math.abs(right) < f.hx * t.s && Math.abs(before) < f.hz) stuck.push(`${s.enemy} in ${t.kind} at ${s.x.toFixed(0)}/${s.z.toFixed(0)}`); } }
    }
    expect(n).toBeGreaterThan(3000);
    // Between two walls that touch there is sometimes no way out: that may happen once in a thousand.
    expect(stuck.length / n, stuck.slice(0, 5).join('; ')).toBeLessThan(0.001);
  });
  it('stand neither on a cart track nor in wait beside it, and one walks it dry and free from one end to the other', () => {
    const wrong: string[] = [], land = collisionForZone(CONTINENT); let n = 0, over = 0;
    for (const b of BOOKS) for (const lane of planOf(b.id)!.lanes) {
      // Those of the authors are long; the shortest one from a camp to the road goes round a tent and no farther (realm/approach.ts).
      expect(lengthOf(lane), b.id).toBeGreaterThan(20);
      const cells = new Set(lane.flatMap((q) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((k) => `${Math.floor(q.x / CELL_M) + i},${Math.floor(q.z / CELL_M) + k}`)))), here = [...cells].flatMap((c) => { const [cx, cz] = c.split(',').map(Number) as [number, number]; return realmCell(cx, cz).spawns; });
      // Somebody walks it, with the feet of a player and nothing else.
      const move = createMoveState(lane[0]!.x, lane[0]!.z, 0, land); let seq = 0;
      for (const q of lane) {
        n++; const at = `${b.id} ${q.x.toFixed(0)}/${q.z.toFixed(0)}`, wet = land.water?.(q.x, q.z)?.depth ?? 0; if (depthAt(q.x, q.z) > 0.4 && wet === 0) over++;
        if (wet > 0.4) wrong.push(`${at}: ${wet.toFixed(1)} m of water`);
        for (const s of here) { const d = Math.hypot(s.x - q.x, s.z - q.z); if (d < 5 && !s.route) wrong.push(`${at}: ${s.enemy} on it`); else if (d < 20 && !s.mild && !s.named) wrong.push(`${at}: ${s.enemy} attacks from ${d.toFixed(0)} m`); }
        let there = false; for (let i = 0; i < 90 && !there; i++) { const dx = q.x - move.x, dz = q.z - move.z, l = Math.hypot(dx, dz); there = l < 1.2; if (!there) stepMovement(move, { seq: seq++, mx: dx / l, mz: dz / l, yaw: 0, jump: false }, PLAYER_SPEED, land); }
        if (!there) { wrong.push(`${at}: one does not get there, but stands at ${move.x.toFixed(0)}/${move.z.toFixed(0)}`); break; }
      }
    }
    expect(n).toBeGreaterThan(50); expect(over, 'points on a bridge').toBeGreaterThan(2);
    expect(wrong).toEqual([]);
  }, 60_000);
  it('leave the places of a much weaker neighbour in peace', () => {
    const wrong: string[] = []; let seen = 0;
    for (const b of BOOKS) for (const [id, q] of planOf(b.id)!.places) {
      const top = q.row.levels ? q.row.levels[1] : q.hub ? b.def.levels[0] + 2 : Infinity, o = q.outline, R = Math.ceil((o.r * 1.3 + 60) / CELL_M);
      for (let i = -R; i <= R; i++) for (let k = -R; k <= R; k++) for (const s of realmCell(Math.floor(o.x / CELL_M) + i, Math.floor(o.z / CELL_M) + k).spawns) {
        if (s.named || s.enemy.startsWith(`${b.id}:`) || s.level < top + 5 || Math.hypot(s.x - o.x, s.z - o.z) > edgeAt(o, Math.atan2(s.x - o.x, s.z - o.z)) + 60) continue;
        seen++; if (!s.mild) wrong.push(`${s.enemy} ${s.level} attacks beside ${id}`);
      }
    }
    expect(seen).toBeGreaterThan(50);
    expect(wrong).toEqual([]);
  }, 120_000);
  it.each(BOOKS.map((b) => b.id))('let newcomers into %s: nobody strong and nobody in wait along the way in', (id) => {
    const plan = planOf(id)!, lo = lowestOf(plan.book), cells = new Set<string>(), wrong: string[] = []; let n = 0;
    expect(plan.entry.length, 'a way in').toBeGreaterThan(4);
    expect(lo).toBeLessThanOrEqual(plan.book.def.levels[0] + 1);
    for (const q of plan.entry) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) cells.add(`${Math.floor(q.x / CELL_M) + i},${Math.floor(q.z / CELL_M) + k}`);
    for (const c of cells) { const [cx, cz] = c.split(',').map(Number) as [number, number]; const here = realmCell(cx, cz).spawns, wanted = new Set(here.filter((s) => s.mild && askedFor(plan.book, s.area, [s.enemy])).map((s) => s.camp)); for (const s of here) {
      const d = toEntry(plan.entry, s.x, s.z), most = d < ENTRY_NEAR_M ? lo : d < ENTRY_RING_M ? lo + 1 : Infinity;
      if (d < ENTRY_NEAR_M) n++;
      if (d < ENTRY_OFF_M - 6 && !s.mild) wrong.push(`${s.enemy} attacks ${d.toFixed(0)} m from the road at ${s.x.toFixed(0)}/${s.z.toFixed(0)}`);
      // Across the border live others, and whoever has a name keeps their strength. So does the group a tale sends one here for, if it lets people pass.
      if (s.level > most && !s.named && !(s.mild && d >= ENTRY_NEAR_M && wanted.has(s.camp)) && (s.enemy.startsWith(`${id}:`) || (d < ENTRY_NEAR_M && s.level > most + 6))) wrong.push(`${s.enemy} is level ${s.level}, ${d.toFixed(0)} m from the road at ${s.x.toFixed(0)}/${s.z.toFixed(0)}, ${most} at most`);
    } }
    // Not empty either. The way into the Pale Waste is sixty metres long and ends in a town: round so short a one there is room for fewer.
    expect(n).toBeGreaterThan(lengthOf(plan.entry) < 100 ? 10 : 15);
    expect(wrong).toEqual([]);
  }, 60_000);
});
