import { describe, expect, it } from 'vitest';
import {
  ABILITIES, AREAS, AREA_IDS, AURAS, BRIARVALE, CLASS_IDS, ENEMIES, ENEMY_ABILITIES, FOOTPRINTS, GOODS, LAKE, LESSONS, LOOT_TABLES, PEOPLE, VALE_PERSON_IDS as PERSON_IDS, PLAYER_RADIUS, SPOILS, STARTING_ABILITIES, TALES, VALE_TALES, THINGS, TOWN, VALE_BOUNDS, VALE_CLIMB, VALE_GUARDS, VALE_RESPAWNS, VALE_ROADS,
  QUARRY, GALLERY, MAGE, OAK_STAIR, PLAYER_SPEED, STAIR, createMoveState, galleryDistance, isValeRare, onFloor, stepMovement, valeLand, roomOf, quarryDistance, VALE_ENEMIES, VALE_SPAWN, VALE_STRUCTURES, beyondBeginners, VALE_VILLAGERS, VENDORS, canEquip, collisionForZone, enderOf, goalCountOf, itemPrice, itemWorth, lakeAt, rollSpoils, mulberry32, resolveCollisions, taleGear, valeGround, valeHeight, valeRoadDistance, valeScatter, valeSlope, VALE_STRAW, valeSpawns, valeThings, vendorGear, type VendorId,
} from '../src/index.ts';

/** Those of Briarvale. The regions have their own tests. */
const TALE_IDS = VALE_TALES.map((t) => t.id);

const world = collisionForZone(BRIARVALE);
const CELL = 1;
const cols = (VALE_BOUNDS.maxX - VALE_BOUNDS.minX) / CELL;
const cellOf = (x: number, z: number) => Math.floor((z - VALE_BOUNDS.minZ) / CELL) * cols + Math.floor((x - VALE_BOUNDS.minX) / CELL);

/**
 * On a one metre grid: everywhere a player can walk to from where they begin, cliffs stop them going up
 * but not down; and everywhere they can walk home from. A place in the first but not the second is a trap.
 */
const [reachable, homeward] = (() => {
  const open = new Uint8Array(cols * cols), high = new Float32Array(cols * cols);
  for (let i = 0; i < open.length; i++) {
    const x = VALE_BOUNDS.minX + (i % cols) + 0.5, z = VALE_BOUNDS.minZ + Math.floor(i / cols) + 0.5, p = resolveCollisions(world, x, z, PLAYER_RADIUS);
    open[i] = Math.hypot(p.x - x, p.z - z) < 0.45 ? 1 : 0; high[i] = valeHeight(x, z);
  }
  // A little under what feet can do, for a grid is coarser than feet are.
  const up = VALE_CLIMB * 0.95;
  return [1, -1].map((way) => {
    const seen = new Uint8Array(cols * cols), queue = [cellOf(VALE_SPAWN.x, VALE_SPAWN.z)];
    seen[queue[0]!] = 1;
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (const n of [i - 1, i + 1, i - cols, i + cols]) if (open[n] && !seen[n] && (high[n]! - high[i]!) * way <= up) { seen[n] = 1; queue.push(n); }
    return seen;
  }) as [Uint8Array, Uint8Array];
})();
/** Can somebody get within `reach` metres of it? */
const near = (x: number, z: number, reach: number): boolean => { for (let dx = -reach; dx <= reach; dx++) for (let dz = -reach; dz <= reach; dz++) { const c = cellOf(x + dx, z + dz); if (Math.hypot(dx, dz) <= reach && reachable[c] && homeward[c]) return true; } return false; };

describe('the lie of the land', () => {
  it('is the size of a real starting zone', () => {
    expect(VALE_BOUNDS.maxX - VALE_BOUNDS.minX).toBeGreaterThanOrEqual(600);
    expect(valeScatter().length).toBeGreaterThan(1200);
  });
  it('towns stand on level ground, the lake lies below its shore, and nothing is a cliff on a road', () => {
    for (const [dx, dz] of [[0, 0], [30, 0], [-30, 10], [0, 35], [12, -30]] as const) expect(Math.abs(valeHeight(TOWN.x + dx, TOWN.z + dz) - valeHeight(TOWN.x, TOWN.z))).toBeLessThan(0.6);
    expect(valeHeight(LAKE.x, LAKE.z)).toBeLessThan(-2);
    for (const r of VALE_ROADS) for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1]!, b = r.points[i]!;
      expect(Math.abs(valeHeight(a.x, a.z) - valeHeight(b.x, b.z)) / Math.hypot(a.x - b.x, a.z - b.z), `${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).toBeLessThan(0.6);
    }
  });
  it('every road can be walked from end to end', () => {
    for (const r of VALE_ROADS) for (const p of r.points) if (Math.abs(p.x) < 318) expect(near(p.x, p.z, 2), `${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true);
  });
  it('has hills to climb and cliffs that have to be walked around, but no hole one cannot get out of', () => {
    let lo = Infinity, hi = -Infinity, steep = 0, trapped = 0, open = 0, n = 0, where = '';
    for (let i = 0; i < reachable.length; i++) {
      const x = VALE_BOUNDS.minX + (i % cols) + 0.5, z = VALE_BOUNDS.minZ + Math.floor(i / cols) + 0.5, h = valeHeight(x, z);
      n++; lo = Math.min(lo, h); hi = Math.max(hi, h);
      if (valeSlope(x, z) > VALE_CLIMB) steep++;
      if (reachable[i]) { open++; if (!homeward[i]) { trapped++; if (trapped % 40 === 1) where += ` ${x},${z}`; } }
    }
    expect(hi - lo).toBeGreaterThan(50);
    expect(steep / n).toBeGreaterThan(0.015); expect(steep / n).toBeLessThan(0.08);
    // Gaps between two trunks may be a metre too narrow on the grid. Nowhere is there a whole pit of them.
    expect(open / n).toBeGreaterThan(0.75); expect(trapped, where).toBeLessThan(60);
  });
  it('the three countries lie one above the other, and none of them is a scrap', () => {
    const sum = { forest: 0, pine: 0, heath: 0 }, height = { forest: 0, pine: 0, heath: 0 };
    for (let x = -300; x <= 300; x += 6) for (let z = -300; z <= 300; z += 6) { const g = valeGround(x, z), h = valeHeight(x, z); for (const k of ['forest', 'pine', 'heath'] as const) { sum[k] += g[k]; height[k] += g[k] * h; } }
    const all = 101 * 101;
    expect(sum.forest / all).toBeGreaterThan(0.2); expect(sum.pine / all).toBeGreaterThan(0.12); expect(sum.heath / all).toBeGreaterThan(0.05);
    expect(height.pine / sum.pine).toBeGreaterThan(height.forest / sum.forest + 10);
  });
  it('the woods are woods: old trees stand far over one\'s head, and there are many of them', () => {
    const old = valeScatter().filter((p) => p.h > 12);
    expect(old.length).toBeGreaterThan(1400);
    expect(old.filter((p) => p.h > 22).length).toBeGreaterThan(1200);
    // Leaves at eye level only where nobody fights: there the camera would hang in them.
    for (const p of valeScatter()) if (p.kind === 'tree' || p.kind === 'pine') expect(valeSlope(p.x, p.z) >= 0.55 || Math.min(320 - Math.abs(p.x), 320 - Math.abs(p.z)) <= 30, `${p.kind} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true);
  });
  it('no two buildings stand in each other, and none on a road', () => {
    const solid = VALE_STRUCTURES.filter((s) => { if (s.kind === 'cut_face') return false; /* rock, step upon step, like cliffs */ const f = FOOTPRINTS[s.kind]; return f.k === 'box' && f.hx > 2.4 && f.hz > 1.3 || (f.k === 'circle' && f.r > 1.8 && s.kind !== 'cliff'); });
    const r = (s: (typeof solid)[number]) => { const f = FOOTPRINTS[s.kind]; return f.k === 'circle' ? f.r * s.s : f.k === 'box' ? Math.min(f.hx * s.s, f.hz) : 0; };
    for (const [i, a] of solid.entries()) for (const b of solid.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.kind} and ${b.kind} at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`).toBeGreaterThan(r(a) + r(b) + 0.4);
    for (const s of solid) if (!['mine_entrance'].includes(s.kind)) expect(valeRoadDistance(s.x, s.z), `${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBeGreaterThan(r(s) - 0.2);
  });
});

describe('who and what is where', () => {
  it('everybody can be walked up to, and stands on free ground', () => {
    for (const id of PERSON_IDS) {
      const p = PEOPLE[id], at = resolveCollisions(world, p.x, p.z, 0.5);
      expect(Math.hypot(at.x - p.x, at.z - p.z), id).toBeLessThan(0.05);
      expect(near(p.x, p.z, 3), id).toBe(true);
    }
    for (const g of [...VALE_GUARDS, ...VALE_VILLAGERS, ...VALE_RESPAWNS]) { const at = resolveCollisions(world, g.x, g.z, 0.5); expect(Math.hypot(at.x - g.x, at.z - g.z), `${g.x}, ${g.z}`).toBeLessThan(0.05); }
    for (const r of VALE_RESPAWNS) expect(near(r.x, r.z, 1)).toBe(true);
  });
  it('nobody who goes from haunt to haunt lies in wait where people learn to fight', () => {
    const roam = valeSpawns().filter((s) => s.haunts && !s.mild); expect(roam.length).toBeGreaterThan(2);
    for (const s of roam) { expect(s.haunts!.length, s.enemy).toBeGreaterThan(1); for (const h of s.haunts!) expect(beyondBeginners(h.x, h.z, s.level ?? 1, 1), `${s.enemy} at ${h.x.toFixed(0)}, ${h.z.toFixed(0)}`).toBe(false); }
  });
  it('on the far shore they stand on the shingle, and those who throw stand apart, back at the cliff', () => {
    const all = valeSpawns().filter((s) => s.area === 'farshore'), callers = all.filter((s) => s.enemy === 'bogling_caller');
    expect(all).toHaveLength(9); expect(callers).toHaveLength(3);
    for (const s of all) expect(BRIARVALE.height(s.x, s.z), `${s.enemy} ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBeLessThan(4);
    for (const a of callers) for (const b of callers) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(20);
  });
  it('a house with an open door can be walked into, and out of again', () => {
    let rooms = 0;
    for (const s of VALE_STRUCTURES) {
      const r = roomOf(s); if (!r || s.kind === 'mage_tower') continue; rooms++;
      const k = s.kind === 'windmill' ? 2 : s.kind === 'broken_tower' ? 1.4 : 1, c = Math.cos(s.yaw), n = Math.sin(s.yaw), out = Math.max(...r.floor.map((f) => f[3])) + 1.6, at = (v: number): [number, number] => [s.x + (r.door[0] * c + v * n) * k, s.z + (-r.door[0] * n + v * c) * k];
      // The way in, a hand's breadth at a time.
      let [x, z] = at(s.kind === 'inn' ? 4.8 : out);
      for (let i = 0; i < 60; i++) { const [tx, tz] = at(s.kind === 'windmill' ? 1.15 : 1.1), l = Math.hypot(tx - x, tz - z); if (l < 0.1) break; const q = resolveCollisions(world, x + ((tx - x) / l) * Math.min(l, 0.15), z + ((tz - z) / l) * Math.min(l, 0.15), 0.5); x = q.x; z = q.z; }
      expect(onFloor(s, r, x, z), `${s.kind} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBe(true);
    }
    expect(rooms).toBeGreaterThan(20);
  });
  it('the watch stair is climbed on foot, the docks carry somebody out over the lake, and the first gallery goes into the hill', () => {
    const walk = (from: readonly [number, number], to: readonly (readonly [number, number])[]) => { const s = createMoveState(from[0], from[1], 0, world); let n = 0; for (const [x, z] of to) for (; n < 3000; n++) { const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz); if (l < 0.35) break; stepMovement(s, { seq: n, mx: dx / l, mz: dz / l, yaw: 0, jump: false }, PLAYER_SPEED, world); } return s; };
    const t = VALE_STRUCTURES.find((s) => s.kind === 'stair_tower')!, m = (STAIR.core + STAIR.out) / 2, up = walk([t.x - 7, t.z + m], [[t.x + m, t.z + m], [t.x + m, t.z - m], [t.x - m, t.z - m], [t.x - m, t.z + 1.7], [t.x, t.z]]);
    expect(up.y - valeLand(t.x, t.z)).toBeCloseTo(STAIR.top, 1); expect(Math.hypot(up.x - t.x, up.z - t.z)).toBeLessThan(0.6);
    const o = VALE_STRUCTURES.find((s) => s.kind === 'oak_stair')!, round = (a: number, q: number): [number, number] => [o.x + Math.sin(a + o.yaw) * q, o.z + Math.cos(a + o.yaw) * q], top = walk(round(0.05, 4.2), Array.from({ length: 24 }, (_, i) => round(0.35 + i * 0.24, 4.1)));
    expect(top.y - valeLand(o.x, o.z)).toBeGreaterThan(OAK_STAIR.top - 0.8);
    const q = VALE_STRUCTURES.find((s) => s.kind === 'mage_tower')!, turn = (a: number, r: number): [number, number] => [q.x + Math.sin(a + q.yaw) * r, q.z + Math.cos(a + q.yaw) * r], study = walk(turn(0.3, 4.4), [...Array.from({ length: 22 }, (_, i) => turn(0.6 + i * 0.23, 4.4)), turn(5.63, 3.6), turn(5.63, 1.9)]);
    expect(onFloor(q, roomOf(q)!, study.x, study.z)).toBe(true); expect(study.y - valeLand(q.x, q.z)).toBeCloseTo(MAGE.up, 1);
    for (const d of VALE_STRUCTURES.filter((s) => s.kind === 'dock')) { const at = (v: number) => [d.x + Math.sin(d.yaw) * v, d.z + Math.cos(d.yaw) * v] as const, s = walk(at(-7), [at(6.6)]); expect(Math.hypot(s.x - at(6.6)[0], s.z - at(6.6)[1]), `dock at ${d.x.toFixed(0)}, ${d.z.toFixed(0)}`).toBeLessThan(0.6); expect(s.y).toBeGreaterThan(0.3); const on = walk(at(6.6), [at(20)]); expect(lakeAt(on.x, on.z), 'off the end one wades, and gets no further than from the shore').toBeGreaterThan(0.7); expect(on.y).toBeGreaterThan(-1.4); const side = (u: number, v: number) => [d.x + Math.cos(d.yaw) * u + Math.sin(d.yaw) * v, d.z - Math.sin(d.yaw) * u + Math.cos(d.yaw) * v] as const, back = [2.4, -2.4].map((u) => walk([on.x, on.z], [side(u, 7.6), side(u, 0), side(u, -6)])); expect(Math.max(...back.map((b) => b.y)), 'and back to land').toBeGreaterThan(0.1); const off = walk(at(6.6), [[at(6)[0] + 9 * Math.cos(d.yaw), at(6)[1] - 9 * Math.sin(d.yaw)]]); expect(lakeAt(off.x, off.z)).toBeGreaterThan(0.6); expect(off.y).toBeGreaterThan(-1.4); }
    const [mouth, ...rest] = GALLERY.way, deep = walk([mouth[0] + 4, mouth[1] + 3], [mouth, ...rest]); expect(galleryDistance(deep.x, deep.z)).toBeLessThan(-2); expect(deep.y).toBeCloseTo(valeHeight(QUARRY.x, QUARRY.z), 0);
  });
  it('people do not stand on each other', () => {
    for (const [i, a] of PERSON_IDS.entries()) for (const b of PERSON_IDS.slice(i + 1)) expect(Math.hypot(PEOPLE[a].x - PEOPLE[b].x, PEOPLE[a].z - PEOPLE[b].z), `${a}, ${b}`).toBeGreaterThan(3.5);
  });
  it('enemies: many, reachable, out of the water, of the level the map promises, and away from people', () => {
    const list = valeSpawns();
    expect(list.length).toBeGreaterThan(200);
    for (const s of list) {
      const name = `${s.enemy} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`, [lo, hi] = s.area ? AREAS[s.area].levels! : isValeRare(s.enemy) ? [1, 10] : [1, 9];
      expect(near(s.x, s.z, 3), name).toBe(true);
      expect(lakeAt(s.x, s.z), name).toBeGreaterThan(0.85);
      expect(s.level!, name).toBeGreaterThanOrEqual(lo);
      expect(s.level!, name).toBeLessThanOrEqual(hi);
      expect(s.level!, name).toBeGreaterThanOrEqual(ENEMIES[s.enemy].level);
      expect(Math.hypot(s.x - TOWN.x, s.z - TOWN.z), name).toBeGreaterThan(TOWN.safe + 10);
      for (const id of PERSON_IDS) expect(Math.hypot(s.x - PEOPLE[id].x, s.z - PEOPLE[id].z), `${name} and ${id}`).toBeGreaterThan(ENEMIES[s.enemy].aggroRadius + (s.roam ?? 0) + 2);
    }
    // One fight at a time: groups are further apart than anybody hears. Those of the night walk past all of them.
    for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) if (a.camp !== b.camp && !a.night && !b.night) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(6.5);
  });
  it('the first enemies on every road out of town are for beginners', () => {
    for (const s of valeSpawns()) if (Math.hypot(s.x - TOWN.x, s.z - TOWN.z) < 95) expect(s.level, `${s.enemy} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBeLessThanOrEqual(2);
  });
  it('those who stand in twos have room round them: two groups at once is what kills people', () => {
    const list = valeSpawns().filter((s) => !s.night && !s.habit && !s.route && !s.haunts), size = new Map<number, number>(); for (const s of list) size.set(s.camp, (size.get(s.camp) ?? 0) + 1);
    const pairs = list.filter((s) => size.get(s.camp)! > 1); let close = 0;
    for (const a of pairs) if (pairs.some((b) => b.camp !== a.camp && Math.hypot(a.x - b.x, a.z - b.z) < 15)) close++;
    expect(pairs.length).toBeGreaterThan(50); expect(close / pairs.length).toBeLessThan(0.05);
  });
  it('leaves beginners alone: nobody strong near the farm, nets out of reach of two, one at a time at the foot of the ramp', () => {
    const list = valeSpawns(), size = (camp: number) => list.filter((o) => o.camp === camp).length;
    // Whoever starts nothing may be as strong as he likes: one walks past him.
    // And whoever is down in the pit is down in the pit.
    for (const s of list) expect(!s.mild && quarryDistance(s.x, s.z) > -4 && beyondBeginners(s.x, s.z, s.level!, 1) && !VALE_ENEMIES[s.enemy as keyof typeof VALE_ENEMIES]?.crowd, `${s.enemy} ${s.level} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBe(false);
    const nets = valeThings().filter((t) => t.id === 'fishing_net'), kegs = valeThings().filter((t) => t.id === 'powder_keg');
    // The quest asks for five.
    expect(nets.length).toBeGreaterThanOrEqual(6); expect(kegs.length).toBe(8);
    for (const t of nets) for (const s of list) { const d = Math.hypot(t.x - s.x, t.z - s.z); if (s.enemy === 'mudwallow') expect(d).toBeGreaterThan(29); else if (size(s.camp) > 1) expect(d, `net at ${t.x.toFixed(0)}, ${t.z.toFixed(0)}`).toBeGreaterThan(12.5); }
    for (const s of list) if (quarryDistance(s.x, s.z) < -4 && Math.hypot(s.x - QUARRY.x - QUARRY.mouth[0], s.z - QUARRY.z - QUARRY.mouth[1]) < 28) expect(size(s.camp), `${s.enemy} at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`).toBe(1);
  });
  it('things for quests can be reached', () => { for (const t of valeThings()) expect(near(t.x, t.z, 2), `${t.id} at ${t.x.toFixed(0)}, ${t.z.toFixed(0)}`).toBe(true); });
});

describe('tales', () => {
  it('there are about thirty, and each can be finished', () => {
    expect(TALE_IDS.length).toBeGreaterThanOrEqual(28);
    const spawns = [...valeSpawns(), ...VALE_STRAW.map((s) => ({ ...s, area: 'larkwell' as const }))], things = valeThings();
    for (const id of TALE_IDS) {
      const t = TALES[id]!;
      for (const a of t.after) expect(TALES[a], `${id} after ${a}`).toBeDefined();
      for (const c of CLASS_IDS) { expect(PEOPLE[enderOf(t, c)], id).toBeDefined(); const g = taleGear(t, c); if (g) expect(canEquip(g, c), id).toBe(true); }
      for (const g of Object.keys(t.rewards.goods ?? {})) expect(GOODS[g], `${id}: ${g}`).toBeDefined();
      for (const g of t.goals) {
        if (g.t === 'use') { expect(THINGS[g.thing]).toBeDefined(); expect(things.filter((x) => x.id === g.thing).length, `${id}: ${g.thing}`).toBeGreaterThanOrEqual(g.count); }
        if (g.t === 'kill' || g.t === 'collect') {
          const there = spawns.filter((s) => (g.t === 'kill' ? g.enemies : g.from).includes(s.enemy) && s.area === g.area).length;
          // Nobody should have to stand about waiting for the next one.
          expect(there, `${id}: ${g.label}`).toBeGreaterThanOrEqual(goalCountOf(g) === 1 ? 1 : Math.min(9, goalCountOf(g)));
        }
      }
    }
  });
  it('every place is wanted by somebody, and work lies round whoever asks for it, further off than the next hedge', () => {
    const wanted = new Set<string>(), away: number[] = [];
    for (const id of TALE_IDS) {
      const t = TALES[id]!, from = PEOPLE[t.giver];
      let far = 0;
      for (const g of t.goals) {
        const who = g.t === 'talk' ? PEOPLE[g.who ?? enderOf(t, 'warrior')] : null, area = who ? who.area : g.t === 'escort' ? g.to : 'area' in g ? g.area : null;
        if (area) wanted.add(area);
        const at = g.t === 'use' || g.t === 'defend' ? valeThings().filter((x) => x.id === g.thing) : who && !who.id.includes(':') ? [who] : area && Object.hasOwn(AREAS, area) ? [AREAS[area as keyof typeof AREAS]] : [];
        for (const p of at) far = Math.max(far, Math.hypot(p.x - from.x, p.z - from.z));
      }
      if (far > 0) away.push(far);
    }
    expect(AREA_IDS.filter((a) => !wanted.has(a))).toEqual([]);
    away.sort((a, b) => a - b);
    expect(away[away.length >> 1]!).toBeGreaterThan(60); expect(away[away.length >> 1]!).toBeLessThan(170);
  });
  it('nothing waits for itself, and everything hangs together from the first quest on', () => {
    const done = new Set<string>();
    for (let before = -1; before !== done.size;) { before = done.size; for (const id of TALE_IDS) if (TALES[id]!.after.every((a) => done.has(a))) done.add(id); }
    expect(TALE_IDS.filter((id) => !done.has(id))).toEqual([]);
  });
  it('texts are there and hold nothing the font or a sentence should not', () => { for (const id of TALE_IDS) { const t = TALES[id]!; for (const s of [t.text, t.wait, t.done]) { expect(s.length, id).toBeGreaterThan(15); expect(s, id).not.toMatch(/[—–]|[^\S\n]\n|TODO/); } } });
});

describe('money, goods and lessons', () => {
  it('enemies, tables, auras and abilities all exist', () => {
    for (const e of Object.values(ENEMIES)) { expect(LOOT_TABLES[e.loot], e.id).toBeDefined(); expect(SPOILS[e.spoils], e.id).toBeDefined(); for (const a of e.abilities) expect(ENEMY_ABILITIES[a], a).toBeDefined(); }
    for (const a of Object.values(ENEMY_ABILITIES)) for (const f of a.effects) { if (f.t === 'aura') expect(AURAS[f.aura], f.aura).toBeDefined(); if (f.t === 'summon') expect(Object.hasOwn(ENEMIES, f.enemy)).toBe(true); }
    for (const s of Object.values(SPOILS)) for (const [g] of s.goods) expect(GOODS[g], g).toBeDefined();
    for (const g of Object.values(GOODS)) if (g.effect?.t === 'aura') expect(AURAS[g.effect.aura]).toBeDefined();
    const rng = mulberry32(3);
    for (let i = 0; i < 200; i++) { const s = rollSpoils('bandit', 6, rng); expect(Number.isInteger(s.coins)).toBe(true); expect(s.coins).toBeGreaterThan(0); }
  });
  it('nobody gets rich by carrying things from one counter to the next', () => {
    for (const g of Object.values(GOODS)) if (g.price > 0) expect(g.worth * 3).toBeLessThan(g.price);
    for (const v of Object.keys(VENDORS) as VendorId[]) for (const c of CLASS_IDS) for (const i of vendorGear(v, c)) { expect(canEquip(i, c)).toBe(true); expect(itemPrice(i)).toBeGreaterThan(itemWorth(i) * 3); }
  });
  it('a trainer has something for every level of the zone, and two abilities to begin with', () => {
    for (const c of CLASS_IDS) {
      expect(STARTING_ABILITIES[c]).toHaveLength(2);
      for (const level of [2, 3, 4, 5, 6, 7]) expect(LESSONS[c].filter((l) => l.level === level).length, `${c} at ${level}`).toBeGreaterThan(0);
      for (const a of Object.values(ABILITIES).filter((x) => x.classId === c && !x.talent)) { const first = LESSONS[c].find((l) => l.abil === a.id && l.rank === 1); if (first) expect(first.level).toBeGreaterThanOrEqual(a.levelReq); else expect(STARTING_ABILITIES[c]).toContain(a.id); }
    }
  });
  it('areas do not swallow each other', () => { for (const [i, a] of AREA_IDS.entries()) for (const b of AREA_IDS.slice(i + 1)) expect(Math.hypot(AREAS[a].x - AREAS[b].x, AREAS[a].z - AREAS[b].z), `${a}, ${b}`).toBeGreaterThan(Math.max(AREAS[a].r, AREAS[b].r)); });
});
