import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Shared from '@frontier/shared';
import type * as Front from '@frontier/shared/frontline';

/** The zones round the coast, chosen by place (docs/worldgen.md, "Land by place"): off it is today's game, on nobody feels where one file ends and the next begins. */
interface Game { s: typeof Shared; f: typeof Front; land: typeof import('../src/world/land.ts') }
const was = { WORLD: process.env.WORLD, NEAR: process.env.NEAR };
async function game(near: string): Promise<Game> { vi.resetModules(); process.env.WORLD = 'frontline'; process.env.NEAR = near; const g = { s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts') }; g.land.installRealLand(); g.f.settleFrontline(); return g; }
let off: Game, on: Game; type P = { x: number; z: number };
beforeAll(async () => { off = await game('0'); on = await game('1'); }, 120_000);
afterAll(() => { for (const [k, v] of Object.entries(was)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
const spots = (n: number, x0: number, x1: number, z0: number, z1: number): P[] => Array.from({ length: n }, (_, i) => ({ x: x0 + ((i * 0.7548776662) % 1) * (x1 - x0), z: z0 + ((i * 0.5698402910) % 1) * (z1 - z0) }));

describe('without the switch', () => {
  it('there is the coast alone, in the frame it always had', () => {
    expect(off.f.NEAR_LANDS).toEqual([]); expect(off.s.CONTINENT_BOUNDS.maxX).toBe(5120); expect(off.s.UNDER_M).toBe(12288); expect('arrive' in off.s.theLand()).toBe(false); expect(off.f.WALKED).toBe(off.s.CONTINENT_BOUNDS);
    expect(off.s.REGION_IDS).not.toContain('f_eastwood'); expect(off.f.frontCell(Math.floor(2855 / 64), Math.floor(555 / 64)).structures.some((q) => q.kind === 'old_shut_gate')).toBe(true);
  });
});

describe('Eastwood Vale behind Eastgate', () => {
  const vale = () => on.f.NEAR_LANDS[0]!, inside = (p: P): boolean => on.f.nearAt(p.x, p.z) !== null;
  it('leaves the coast as it is to the bit, before its ground is there and after', async () => {
    const at = spots(3000, -4000, 4000, -4000, 4000), same = (): void => { for (const p of at) if (!inside(p)) { expect(on.s.contHeight(p.x, p.z)).toBe(off.s.contHeight(p.x, p.z)); expect(on.s.regionAt(p.x, p.z)).toBe(off.s.regionAt(p.x, p.z)); expect(on.s.biomeAt(p.x, p.z)).toBe(off.s.biomeAt(p.x, p.z)); } };
    const sites = on.s.contSites(), roads = on.s.contRoads(); same(); expect(on.f.neighborHere('eastwood')).toBe(false);
    for (const n of on.f.NEAR_LANDS) { expect(on.f.neighborHere(n.id)).toBe(false); on.f.nearArrives(n.id, await on.land.fetchNeighbor(n.id)); } expect(on.f.neighborHere('eastwood')).toBe(true); same();
    // Everybody who keeps something worked out from the land asks these two whether it is still the same.
    expect(on.s.contSites()).toBe(sites); expect(on.s.contRoads()).toBe(roads); expect(on.s.regionAt(3600, 700)).toBe('f_eastwood');
    const read = on.land.readNeighbor('eastwood'); for (const p of spots(300, 3800, 6500, -1000, 2000)) if (on.f.NEAR_LANDS.every((n) => n.id === 'eastwood' || on.f.metersTo(n, p.x, p.z) > 100)) expect(on.s.contHeight(p.x, p.z)).toBe(read.height(p.x - vale().at[0], p.z - vale().at[1]));
  });
  it('has no step along its whole border, nor have the others', () => {
    let worst = 0, where = ''; for (const { area: l } of on.f.NEAR_LANDS)
    l.forEach(([ax, az], i) => { const [bx, bz] = l[(i + 1) % l.length]!, m = Math.hypot(bx - ax, bz - az), nx = (bz - az) / m, nz = -(bx - ax) / m; for (let t = 0; t < m; t += l === vale().area ? 11 : 101) { const x = ax + ((bx - ax) * t) / m, z = az + ((bz - az) * t) / m; for (const d of [0, on.s.BLEND_M]) for (const side of [1, -1]) { const by = Math.abs(on.s.contHeight(x + nx * (d * side + 1e-4), z + nz * (d * side + 1e-4)) - on.s.contHeight(x + nx * (d * side - 1e-4), z + nz * (d * side - 1e-4))); if (by > worst) { worst = by; where = `${x},${z} at ${d * side}`; } } } });
    if (worst > 0.02) console.log(where);
    // A cliff of the land itself falls by that much in a fifth of a millimetre.
    expect(worst).toBeLessThan(0.02);
  });
  it('is drawn as it is walked on: at the border and beyond it the corners of the picture are the ground', () => {
    const n = 65, h = new Float32Array(n * n), road = new Float32Array(n * n), waterLevel = new Float32Array(n * n), biomeIds = new Uint8Array(3 * n * n), biomeWeights = new Float32Array(3 * n * n), names = on.s.theLand().biomeNames!;
    for (const [x0, z0] of [[2816, 512], [3200, -128], [4992, -256]] as const) { on.s.theLand().sampleGrid!(x0, z0, 2, n, { height: h, road, waterLevel, biomeIds, biomeWeights }); for (let i = 0; i < n * n; i += 7) { const x = x0 + (i % n) * 2, z = z0 + Math.floor(i / n) * 2; expect(h[i]).toBeCloseTo(on.s.contHeight(x, z), 4); expect(road[i]).toBeCloseTo(on.s.theLand().road(x, z), 3); expect(Number.isNaN(waterLevel[i]!)).toBe(on.s.waterAt(x, z) === null); expect(names[biomeIds[3 * i]!]).toBeDefined(); expect(biomeWeights[3 * i]! + biomeWeights[3 * i + 1]! + biomeWeights[3 * i + 2]!).toBeCloseTo(1, 4); } }
  });
  it('is entered by an open gate, on a road that goes on, and the other neighbors have theirs', () => {
    const at = on.f.EXITS.find((e) => e.id === vale().exit)!, kinds = on.f.EXITS.map((e) => on.f.frontCell(Math.floor(e.x / 64), Math.floor(e.z / 64)).structures.filter((q) => q.kind === 'old_gate' || q.kind === 'old_shut_gate').map((q) => q.kind).join()); expect(kinds.filter((k) => k === 'old_gate')).toHaveLength(on.f.NEAR_LANDS.filter((n) => n.exit).length);
    const all = on.s.contRoads(), first = all.length - on.s.theLand().roads.length + off.s.contRoads().length, theirs = all.slice(first).find((r) => Math.hypot(r.points[0]!.x - at.x, r.points[0]!.z - at.z) < 20)!.points, coast = all.slice(0, first).find((r) => r.points.some((p) => Math.hypot(p.x - at.x, p.z - at.z) < 6))!.points, near = (p: P): boolean => Math.hypot(p.x - theirs[0]!.x, p.z - theirs[0]!.z) < 60;
    // Where the coast's ends, a few steps behind the line, the neighbor's is under it already.
    const last = (Math.hypot(coast[0]!.x - theirs[0]!.x, coast[0]!.z - theirs[0]!.z) < 60 ? [...coast].reverse() : coast).filter((p) => near(p) && !inside(p)), way = [...last, ...theirs.filter((p, i) => i < 110 && inside(p))]; for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, m = Math.hypot(b.x - a.x, b.z - a.z); expect(m).toBeLessThan(14); expect(Math.abs(on.s.contHeight(b.x, b.z) - on.s.contHeight(a.x, a.z)) / Math.max(1, m), `${b.x},${b.z}`).toBeLessThan(0.62); expect(on.s.contRoadDistance(b.x, b.z)).toBeLessThan(0.5); }
  });
  it('has trees where they are drawn, none on the road, and beasts of its own', async () => {
    const life = await import('../src/world/frontline/wild/life.ts');
    let trees = 0, beasts = 0; for (let cx = 44; cx < 96; cx += 2) for (let cz = -16; cz < 30; cz += 2) { for (const p of on.s.cellGround(cx, cz).scatter) { trees++; expect(Math.floor(p.x / 64) === cx && Math.floor(p.z / 64) === cz).toBe(true); if (inside(p) && p.r > 0.4) expect(on.s.contRoadDistance(p.x, p.z)).toBeGreaterThan(0); } if (inside({ x: cx * 64 + 32, z: cz * 64 + 32 })) beasts += life.groupsIn(cx, cz, { dark: false, ours: false }).length; }
    expect(trees).toBeGreaterThan(1500); expect(beasts).toBeGreaterThan(20); expect(on.f.wildPower(3600, 700, 'f_eastwood')).toBeGreaterThanOrEqual(150);
  });
  it('has walls of loose stone on the sheep hills of the Western Cape: one stands before them, and none is on a road', () => {
    const cape = on.f.NEAR_LANDS.find((n) => n.id === 'westcape')!, [ox, oz] = cape.at, walls: P[] = []; let solid = 0;
    for (let cx = Math.floor((ox - 1600) / 64); cx < (ox + 1400) / 64; cx += 2) for (let cz = Math.floor((oz - 1600) / 64); cz < (oz + 2800) / 64; cz += 2) { const here = on.f.frontCell(cx, cz).structures.filter((q) => q.kind === 'low_wall'); expect(on.f.frontCell(cx, cz)).toBe(on.f.frontCell(cx, cz)); if (here.length) { walls.push(...here); if (on.s.cellGround(cx, cz).colliders.length >= here.length) solid++; else solid = -1e9; } }
    expect(walls.length).toBeGreaterThan(300); expect(solid).toBeGreaterThan(20); for (const w of walls) { expect(on.s.contRoadDistance(w.x, w.z)).toBeGreaterThan(2); expect(on.f.nearAt(w.x, w.z)?.id).toBe('westcape'); }
    expect(off.f.frontCell(Math.floor(walls[0]!.x / 64), Math.floor(walls[0]!.z / 64)).structures).toHaveLength(0);
  });
  it('leaves the net of the outposts as it is, so that a saved front goes on; and no outpost of the coast lies on its ground', () => {
    const a = on.f.outpostNet(on.f.FRONT_PLAN), b = off.f.outpostNet(off.f.FRONT_PLAN); expect(a.key).toBe(b.key); expect(a.links.map((l) => l.m)).toEqual(b.links.map((l) => l.m)); expect(a.sites.filter((s) => s.post && inside(s))).toEqual([]);
  });
  it('is theirs, far behind their lines, and the war on the coast does not know that it is there', () => {
    const { FRONT_PLAN: plan } = on.f, war = on.f.newWar(plan, 0); expect(on.f.whose(plan, war, 3600, 700)).toBe('theirs'); expect(on.f.cutOff(plan, war, 3600, 700)).toBe(true); expect(on.f.groundOf(plan, 3600, 700)).toBeNull();
    const a = on.f.groundsFor(plan), b = off.f.groundsFor(off.f.FRONT_PLAN); expect([a.n, a.x0, a.z0]).toEqual([b.n, b.x0, b.z0]); expect(Buffer.from(a.owner.buffer).equals(Buffer.from(b.owner.buffer))).toBe(true);
  });
  it('goes again, and the coast is what it was', () => { for (const n of on.f.NEAR_LANDS) on.f.nearLeaves(n.id); expect(on.f.neighborHere('eastwood')).toBe(false); expect(on.s.contHeight(3600, 700)).toBe(off.s.contHeight(3600, 700)); });
  it('comes when somebody walks up to it, is under whoever is put right into it, and whoever falls there wakes up on the coast', async () => {
    const { createArena } = await import('../../../tests/bots/arena.ts'), { teleportPlayer } = await import('../src/sim/teleport.ts'), { frontWake } = await import('../src/world/frontline/settle.ts');
    const a = createArena(on.s.CONTINENT, 1, { start: 'continent' }), who = a.join('warrior'), { zone } = a; a.run(1000); expect(on.f.neighborHere('eastwood')).toBe(false);
    teleportPlayer(zone, who.p, 2200, 560); a.run(1000); for (let i = 0; i < 100 && !on.f.neighborHere('eastwood'); i++) { await new Promise((r) => { setTimeout(r, 20); }); a.run(100); } expect(on.f.neighborHere('eastwood')).toBe(true);
    on.f.nearLeaves('eastwood'); teleportPlayer(zone, who.p, 3600, 760); expect(on.f.neighborHere('eastwood')).toBe(true); who.p.god = true; a.run(1500); expect(Math.abs(who.p.move.y - on.s.contHeight(who.p.move.x, who.p.move.z))).toBeLessThan(0.3); expect(on.s.regionAt(who.p.move.x, who.p.move.z)).toBe('f_eastwood');
    expect([...zone.enemies.values()].some((e) => on.f.nearAt(e.move.x, e.move.z) !== null)).toBe(true);
    const wakes = frontWake(zone, who.p.move.x, who.p.move.z, who.p)!; expect(on.f.nearAt(wakes.x, wakes.z)).toBeNull();
  }, 60_000);
});
