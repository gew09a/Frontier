import { describe, expect, it } from 'vitest';
import { PLAYER_SPEED, apart, band, buildNav, collisionForZone, copyNav, createMoveState, dungeonZone, groundFor, lineOfSightBlocked, mendNav, mulberry32, navField, onSheet, rect, sheetOf, sheetOfTier, stepMovement, strip, trueX, wayLength, wayPoint, wind, type DungeonDef, type FloorPiece, type MoveState, type NavField } from '../src/index.ts';
import { DUNGEONS } from '../src/dungeons/index.ts';

const none: DungeonDef = { ...DUNGEONS.drowned_abbey, gates: [], pools: [], props: [], fixtures: [], packs: [], traps: [], bosses: [], rules: [], marks: {}, turns: [], pans: [], checkpoints: [{ id: 'in', name: '', x: 0, z: -50, yaw: 0 }] };
const room = (id: string): DungeonDef['rooms'][number] => ({ id, name: id, storey: 0, top: 12, roof: 'open', style: 'church' });
const VALLEY = [[-40, -60], [35, -60], [44, 0], [38, 55], [-20, 62], [-44, 20]] as const, TERRACE = [[-60, -30], [-18, -30], [-16, 10], [-24, 30], [-60, 30]] as const;
/** A valley that falls from north to south, a terrace in it with a ramp, a street, a stack of rock, a house, and a walk over the street. */
const DEF: DungeonDef = {
  ...none, rooms: ['valley', 'terrace', 'house', 'walk', 'tower', 'far'].map(room),
  lands: [{
    room: 'valley', outline: VALLEY, y: 4, paving: 'grass',
    forms: [
      { k: 'slope', shape: VALLEY, from: [0, -60], to: [0, 60], y: [8, -4], bank: 0 },
      { k: 'rough', amp: 0.3, wave: 14 },
      { k: 'level', shape: TERRACE, y: 11, bank: 0, paving: 'orchard' },
      { k: 'way', line: [[-10, 30, -1], [-22, 24, 5], [-30, 12, 11]], wide: 5, bank: 1.5 },
      { k: 'way', line: [[0, -58, 8], [6, -10, 3], [0, 40, -2]], wide: 8, bank: 3, paving: 'cobble' },
      { k: 'rock', shape: [[14, 20], [22, 18], [24, 28], [16, 30]] },
    ],
    places: [{ room: 'terrace', shape: TERRACE }],
  }],
  floors: [
    { room: 'house', shape: rect(18, -40, 30, -28), y: 6 },
    { room: 'walk', shape: rect(26, -12, 40, 0), y: 11 },
    { room: 'walk', tier: 'walk', shape: strip(-17.5, -6, 26, -6, 3), y: 11, edge: 'parapet', sides: { 0: 'open' } },
    { room: 'far', shape: rect(60, -80, 90, -40), y: 0 },
    ...wind(75, -60, 6, 3, 0, 0.9, 0, 14, { room: 'tower', tier: 'stair', edge: 'open' }),
    { room: 'tower', tier: 'top', shape: strip(71.47, -55.15, 77.94, -50.44, 3), y: 14, edge: 'kerb' },
  ],
};
const ground = groundFor(DEF), world = collisionForZone(dungeonZone(DEF)), at = (x: number, z: number, tier?: string): MoveState => createMoveState(tier ? onSheet(x, sheetOfTier(DEF, tier)) : x, z, 0, world);
/** Walks towards a place for so long. */
function walk(m: MoveState, x: number, z: number, seconds = 20, jump = false): MoveState {
  for (let i = 0; i < seconds * 60; i++) { const dx = x - trueX(m.x), dz = z - m.z, l = Math.hypot(dx, dz); if (l < 0.3) break; stepMovement(m, { seq: i, mx: dx / l, mz: dz / l, yaw: 0, jump: jump && i % 40 === 5 }, PLAYER_SPEED, world); }
  for (let i = 0; i < 90 && !m.grounded; i++) stepMovement(m, { seq: i, mx: 0, mz: 0, yaw: 0, jump: false }, PLAYER_SPEED, world);
  return m;
}
const near = (m: MoveState, x: number, z: number): number => Math.hypot(trueX(m.x) - x, m.z - z);

describe('land', () => {
  it('is what is written: slopes, streets, terraces; every place has its room and its cover', () => {
    const g = ground.tiers[0]!;
    expect(g.height(0, 40)).toBeCloseTo(-2, 0); expect(g.height(6, -10)).toBeCloseTo(3, 1);
    expect(g.height(-40, 0)).toBe(11); expect(g.at(-40, 0)).toMatchObject({ paving: 'orchard', room: { id: 'terrace' } });
    expect(g.at(5, -14)).toMatchObject({ paving: 'cobble', room: { id: 'valley' } }); expect(g.at(24, -34)).toMatchObject({ y: 6, room: { id: 'house' }, land: null });
    expect(g.inside(19, 24)).toBe(false); expect(g.at(100, 0)).toBeNull();
    expect(new Set(g.walls.map((w) => w.kind))).toEqual(new Set(['rock', 'wall']));
  });
  it('one walks up the street and the ramp, not up the terrace, and jumps down from it', () => {
    expect(near(walk(at(0, 40), 6, -10), 6, -10)).toBeLessThan(1);
    const up = walk(walk(at(-6, 30), -22, 24), -31, 11); expect(up.y).toBeCloseTo(11, 1);
    const wall = walk(at(-8, -20), -30, -20, 8, true); expect(wall.y).toBeLessThan(9);
    const down = walk(at(-24, -20), 0, -20, 8); expect(down.y).toBeLessThan(7); expect(near(down, 0, -20)).toBeLessThan(1);
  });
  it('nobody gets out of it, however he runs and jumps', () => {
    const rng = mulberry32(4);
    for (let n = 0; n < 60; n++) {
      const m = at(-30 + rng() * 60, -40 + rng() * 80); if (!ground.inside(m.x, m.z)) continue;
      let a = rng() * 7; for (let i = 0; i < 600; i++) { if (i % 90 === 0) a = rng() * 7; stepMovement(m, { seq: i, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: rng() < 0.05 }, PLAYER_SPEED * 1.3, world); }
      expect(sheetOf(m.x) !== 0 || ground.inside(m.x, m.z), `${m.x.toFixed(1)}, ${m.z.toFixed(1)}`).toBe(true);
    }
  });
});

describe('one above the other', () => {
  const sheet = (tier: string): number => sheetOfTier(DEF, tier);
  it('over the walk from end to end, and under it along the street', () => {
    const m = walk(walk(at(-24, -6), 4, -6, 8), 32, -6, 8); expect(near(m, 32, -6)).toBeLessThan(1); expect(m.y).toBeCloseTo(11, 2); expect(m.x).toBeLessThan(100);
    const on = walk(at(-24, -6), 4, -6, 8); expect(sheetOf(on.x)).toBe(sheet('walk')); expect(on.y).toBe(11);
    const under = walk(at(4, -20), 4, 8, 8); expect(sheetOf(under.x)).toBe(0); expect(under.y).toBeLessThan(5); expect(near(under, 4, 8)).toBeLessThan(1);
  });
  it('off its open side one falls into the street; over the parapet nobody gets', () => {
    const side = (z: number): MoveState => walk(at(4, -6, 'walk'), 4, z, 4, true), a = side(-14), b = side(2), [open, shut] = a.y < 8 ? [a, b] : [b, a];
    expect(sheetOf(open.x)).toBe(0); expect(open.y).toBeLessThan(5); expect(open.grounded).toBe(true);
    expect(sheetOf(shut.x)).toBe(sheet('walk')); expect(shut.y).toBe(11);
  });
  it('whoever comes down onto it lands on it', () => {
    const m = at(4, -6); m.y = 20; m.grounded = false; walk(m, 4, -6, 1); for (let i = 0; i < 120; i++) stepMovement(m, { seq: i, mx: 0, mz: 0, yaw: 0, jump: false }, PLAYER_SPEED, world);
    expect(m.y).toBe(11); expect(sheetOf(m.x)).toBe(sheet('walk'));
  });
  it('a stair winds round a tower and up onto its top, and down again', () => {
    const m = at(75, -52), round = (k: number): MoveState => { const a = (k / 24) * Math.PI * 2; return walk(m, 75 + Math.sin(a) * 6, -60 + Math.cos(a) * 6, 5); };
    for (let k = 1; k <= 20; k++) round(k);
    expect(m.y).toBeGreaterThan(12); expect(sheetOf(m.x)).toBe(sheet('stair'));
    round(21.6); walk(m, 75, -52.6, 3); expect(m.y).toBe(14); expect(sheetOf(m.x)).toBe(sheet('top'));
    for (let k = 21.6; k >= 0; k -= 0.9) round(k);
    walk(m, 75, -48, 3); expect(m.y).toBeCloseTo(0, 1); expect(sheetOf(m.x)).toBe(0);
  });
  it('tells whoever draws it where one can fall, and onto what', () => {
    const w = ground.tiers.find((t) => t.id === 'walk')!;
    expect(w.drops.length).toBeGreaterThan(0); expect(w.drops.every((d) => d.hiA > d.loA + 4)).toBe(true); expect(new Set(w.drops.map((d) => d.to))).toEqual(new Set(['ground']));
    expect(w.walls.map((v) => v.kind)).toEqual(w.walls.map(() => 'parapet'));
  });
});

describe('sight and reach', () => {
  const on = (x: number, _z: number, tier?: string): number => (tier ? onSheet(x, sheetOfTier(DEF, tier)) : x), sees = (a: readonly [number, number, string?], b: readonly [number, number, string?]): boolean => !lineOfSightBlocked(world, on(...a), a[1], on(...b), b[1]);
  it('from the walk down into the street and back up, but not through its floor', () => {
    expect(sees([4, -6, 'walk'], [4, 10])).toBe(true); expect(sees([4, 10], [4, -6, 'walk'])).toBe(true);
    expect(sees([4, -6, 'walk'], [5, -5])).toBe(false); expect(sees([5, -5], [4, -6, 'walk'])).toBe(false);
    expect(sees([4, -20], [4, 10]), 'along the street, under it').toBe(true);
  });
  it('over the edge of a terrace, and not into the foot of it; not through a stack of rock', () => {
    expect(sees([-18.6, -10], [0, -10])).toBe(true); expect(sees([-30, -10], [-16.5, -10])).toBe(false);
    expect(sees([10, 24], [30, 24])).toBe(false); expect(sees([10, 40], [30, 40])).toBe(true);
  });
  it('how far it is counts the height, from one floor to another', () => {
    const p = at(4, -6, 'walk'), q = at(4, -6); expect(apart(p, q)).toBeCloseTo(p.y - q.y - 1.5, 5); expect(apart(at(-24, -6), at(-17, -6, 'walk'))).toBeCloseTo(7, 5);
  });
});

describe('ways', () => {
  const nav = buildNav(world, ground.inside), on = (x: number, tier: string): number => onSheet(x, sheetOfTier(DEF, tier));
  /** Goes where the field sends one, by the same step as everybody. */
  const follow = (m: MoveState, f: NavField, seconds: number): MoveState => { for (let i = 0; i < seconds * 60; i++) { const p = wayPoint(f, m.x, m.z); if (!p) break; const dx = p.x - m.x, dz = p.z - m.z, l = Math.hypot(dx, dz) || 1; stepMovement(m, { seq: i, mx: dx / l, mz: dz / l, yaw: 0, jump: false }, PLAYER_SPEED, world); } return m; };
  it('from the street up onto the walk by the ramp and the terrace, and never up its side', () => {
    const f = navField(nav, on(4, 'walk'), -6, 400), m = follow(at(4, 5), f, 60);
    expect(wayLength(f, 4, 5)).toBeGreaterThan(60); expect(near(m, 4, -6)).toBeLessThan(1.6); expect(sheetOf(m.x)).toBe(sheetOfTier(DEF, 'walk'));
  });
  it('across the walk to the house on the other side is nearer than round by the street, for whoever is up there', () => {
    expect(wayLength(navField(nav, 33, -6, 400), -24, -6)).toBeLessThan(62);
  });
  it('up a stair that winds round a tower, and down again', () => {
    const top = navField(nav, on(75, 'top'), -52.6, 400), foot = navField(nav, 75, -48, 400), m = follow(at(70, -45), top, 40);
    expect(m.y).toBe(14); follow(m, foot, 40); expect(m.y).toBeCloseTo(0, 1); expect(near(m, 75, -48)).toBeLessThan(1.6);
  });
  it('is mended round a gate as if it had been made anew', () => {
    const bar = { k: 'box' as const, x: 0, z: -40, hx: 8, hz: 0.5, yaw: 0, h: 4 }, mine = copyNav(nav), shut = collisionForZone(dungeonZone(DEF), [bar]);
    mendNav(mine, shut, ground.inside, 0, -40, 11); const anew = buildNav(shut, ground.inside);
    expect(mine.links).toEqual(anew.links); expect(mine.free).toEqual(anew.free); expect(nav.links).not.toEqual(anew.links);
    mendNav(mine, world, ground.inside, 0, -40, 11); expect(mine.links).toEqual(nav.links);
  });
});

describe('floors for ways that bend', () => {
  it('meet without a gap and without a step', () => {
    const way: FloorPiece[] = band([[0, 0, 0], [10, 0, 2], [16, 8, 4], [16, 20, 4]], 4, { room: 'far' });
    way.slice(1).forEach((b, i) => { const a = way[i]!; expect(b.shape[0]).toEqual(a.shape[3]); expect(b.shape[1]).toEqual(a.shape[2]); expect(b.y).toBe(a.rise); });
  });
});
