import { beforeAll, describe, expect, it, vi } from 'vitest';

/** What the Vhar and the elves have put up in the Giant Forest (shared/frontline/near/sights/forestPlaces.ts): it stands on the land as it is, one gets everywhere on it and away again, and who lives there is who he is said to be. */
type S = typeof import('@frontier/shared'); type F = typeof import('@frontier/shared/frontline');
let s: S, f: F, life: typeof import('../src/world/frontline/tales/forest.ts');
beforeAll(async () => {
  vi.resetModules(); process.env.WORLD = 'frontline'; process.env.NEAR = '1'; s = await import('@frontier/shared'); f = await import('@frontier/shared/frontline'); const land = await import('../src/world/land.ts'); land.installRealLand(); f.settleFrontline();
  for (const id of ['eastwood', 'southcape', 'forest']) f.nearArrives(id, land.readNeighbor(id)); life = await import('../src/world/frontline/tales/forest.ts');
}, 120_000);
const walk = (line: readonly (readonly [number, number])[], fast: number): string[] => {
  const world = s.collisionForZone(s.ZONES.continent), me = s.createMoveState(line[0]![0], line[0]![1], 0, world), stuck: string[] = []; let n = 0;
  for (const [x, z] of line.slice(1)) { let t = 0; for (; t < 160; t++) { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d < 1.4 * fast) break; s.stepMovement(me, { seq: n++, mx: dx / d, mz: dz / d, yaw: 0, jump: false, ability: null, target: null, dtMs: 50 } as never, s.PLAYER_SPEED * fast, world); } if (t === 160) { stuck.push(`${Math.round(x)},${Math.round(z)}`); break; } }
  return stuck;
};

describe('who lives in the Giant Forest', () => {
  it('has its houses, lamps and piles on the ground or on the boards (scripts/worldgen/forest-places.ts, last of all)', () => {
    for (const [x, y, z] of [...f.held.HOUSES, ...f.held.LAMPS, ...f.held.STACKS]) { const floor = f.galleryFloor(x, z), g = floor > -1e9 ? Math.max(floor, s.contHeight(x, z)) : s.contHeight(x, z); expect(Math.abs(g - y), `${x}, ${z}`).toBeLessThan(1.5); expect(f.nearAt(x, z)?.id).toBe('forest'); }
  });
  it('lets one walk round the eldest tree and out on the piers, on foot and on a horse, both ways', () => {
    const G = f.GALLERY, ring = Array.from({ length: 69 }, (_, i) => { const a = ((-20 + i * 3) * Math.PI) / 180; return [G.x + Math.sin(a) * G.out, G.z + Math.cos(a) * G.out] as const; });
    for (const fast of [1, 1.7]) { expect(walk(ring, fast)).toEqual([]); expect(walk([...ring].reverse(), fast)).toEqual([]); }
    for (const p of f.PIERS) { const line = Array.from({ length: 22 }, (_, i) => -22 + i * 5).filter((v) => v < p.long - 2).map((v) => [p.x + Math.sin(p.yaw) * v, p.z + Math.cos(p.yaw) * v] as const); expect(walk(line, 1)).toEqual([]); expect(walk([...line].reverse(), 1)).toEqual([]); }
  });
  it('leaves every road free, also through the felled giant', () => {
    const solids = f.forestSights().solids, bad: string[] = [];
    for (const r of s.contRoads()) for (const p of r.points) if (f.nearAt(p.x, p.z)?.id === 'forest') for (const c of solids) { const reach = c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz); if (Math.hypot(c.x - p.x, c.z - p.z) < reach + 2.5) { bad.push(`${Math.round(p.x)},${Math.round(p.z)} ${c.tag}`); break; } }
    expect(bad).toEqual([]);
  });
  it('keeps beasts out of camps and villages', () => {
    for (const [x, , z] of f.held.HOUSES) expect(f.THE_GROUND.free(x + 9, z, false), `${x}, ${z}`).toBe(false); for (const [x, z, r] of f.held.CLEARS) expect(f.THE_GROUND.free(x + r + 10, z, false)).toBe(false);
  });
  it('puts nobody into a wall, and knows all whom it names', () => {
    const world = s.collisionForZone(s.ZONES.continent), inWall: string[] = []; let n = 0, mild = 0; const names = new Set<string>();
    for (let cx = 66; cx < 126; cx++) for (let cz = 18; cz < 92; cz++) for (const q of life.forestFolk.cell(cx, cz, null as never)?.spawns ?? []) { n++; if (q.mild) mild++; names.add(q.enemy); const at = s.resolveCollisions(world, q.x, q.z, 0.45); if (Math.hypot(at.x - q.x, at.z - q.z) > 2) inWall.push(`${q.enemy} ${Math.round(q.x)},${Math.round(q.z)}`); }
    expect(n).toBe(f.held.FOES.length + f.held.ELVES.length + f.held.PATROLS.reduce((m, p) => m + p.foes.length, 0)); expect(mild).toBe(f.held.ELVES.length); for (const e of names) expect(s.ENEMIES[e as keyof typeof s.ENEMIES], e).toBeDefined(); expect(inWall).toEqual([]);
  });
});
