import { AREAS, BOOKS, collisionForZone, contSlope, createMoveState, INPUT_DT, PEOPLE, planOf, PLAYER_SPEED, settleRealm, SPOTS, stepMovement, townDistance, valeRoadDistance, ZONES, type PersonId } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { aldermarkGround, valeGround } from '../src/ui/logic/route/grounds.ts';
import { createGuide } from '../src/ui/logic/route/guide.ts';
import { CELLS, createPasses } from '../src/ui/logic/route/passes.ts';
import { createSearch, PRICE, ROAD, WILD, WORST, type Ground, type Point, type Search } from '../src/ui/logic/route/search.ts';

/** By its address, so that this package's typecheck stays without the server. */
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void };

const find = (s: Search, a: Point, b: Point, level = 50): Point[] => { s.begin(a, b, level); for (;;) { const w = s.step(1000); if (w) return w; } };
const long = (l: readonly Point[]): number => l.reduce((n, p, i) => (i ? n + Math.hypot(p.x - l[i - 1]!.x, p.z - l[i - 1]!.z) : 0), 0);
/** A meadow drawn in letters, ten metres each: `=` road, `#` wall, `!` somewhere for people of level 9. */
function drawn(rows: string[]): Ground {
  const w = rows[0]!.length, h = rows.length, all = rows.join(''), of = (f: (c: string) => number): Uint8Array => Uint8Array.from(all, f);
  const feet = of((c) => (c === '=' ? ROAD : 0));
  return { cell: 10, x: 0, z: 0, w, h, feet, aside: new Int8Array(w * h * 2), level: of((c) => (c === '!' ? 9 : 0)), price: of((c) => (c === '=' ? PRICE[ROAD] : c === '#' ? WORST : WILD + 2)), high: new Int16Array(w * h), narrow: new Uint8Array(w * h), built: new Uint8Array(w * h), open: () => true, climb: 1, rides: new Map(), survey: (i) => WILD + 2 + i * 0, write: () => false };
}
const at = (x: number, z: number): Point => ({ x: x * 10 + 5, z: z * 10 + 5 });

describe('the way there', () => {
  it('goes round by the road where that is easier, and by the gate of a wall', () => {
    const road = find(createSearch(drawn(['..........', '=========.', '..........', '..........'])), at(0, 2), at(9, 2)); expect(road.filter((p) => p.z === 15).length).toBeGreaterThan(5);
    const gate = find(createSearch(drawn(['....#.....', '....#.....', '....#.....', '..........'])), at(1, 0), at(8, 0)); expect(gate.some((p) => p.z === 35)).toBe(true); expect(gate.every((p) => !(p.x === 45 && p.z < 30))).toBe(true);
  });
  it('keeps out of what is too strong for me, and goes through it when I am strong enough', () => {
    const g = drawn(['..........', '...!!!!...', '...!!!!...', '...!!!!...', '..........']), s = createSearch(g), there = (l: Point[]): number => l.filter((p) => g.level[Math.floor(p.z / 10) * 10 + Math.floor(p.x / 10)]).length;
    expect(there(find(s, at(0, 2), at(9, 2), 7))).toBe(0); expect(there(find(s, at(0, 2), at(9, 2), 8))).toBeGreaterThan(0);
    // Somebody who is sent in there is led there all the same.
    expect(there(find(s, at(0, 2), at(5, 2), 3))).toBeGreaterThan(0);
  });
  it('goes round a camp of theirs even where the road runs through it, but to whoever is in it by the road', () => {
    const g = drawn(['...........', '...........', '...........', '===========', '...........', '...........', '...........']), camp = (p: Point): boolean => Math.hypot(p.x - 55, p.z - 35) < 22, s = createSearch(g), at1 = Uint16Array.from({ length: g.w * g.h }, (_, i) => (camp({ x: (i % g.w) * 10 + 5, z: Math.floor(i / g.w) * 10 + 5 }) ? 1 : 0)); g.danger = { at: at1, more: Uint8Array.of(0, 70) };
    expect(find(s, at(0, 3), at(10, 3)).filter(camp)).toEqual([]); expect(find(s, at(0, 3), at(5, 3)).every((p) => p.z === 35)).toBe(true);
    // Whoever stands in it is led out of it, and once it is nobody's any more the road is a road again.
    expect(find(s, at(5, 3), at(10, 3)).length).toBeGreaterThan(2); at1.fill(0); expect(find(s, at(0, 3), at(10, 3)).every((p) => p.z === 35)).toBe(true);
  });
});

/** Somebody with real feet between real walls, who does nothing but walk where the arrow points, and hops when he is held up. Metres he has walked; Infinity if he never gets there. */
function follow(g: Ground, zone: 'briarvale' | 'continent', from: Point, to: Point, level: number): number {
  const guide = createGuide(g), world = collisionForZone(ZONES[zone]), me = createMoveState(from.x, from.z, 0, world); let now = 1000, gone = 0, best = Infinity, since = 0;
  for (let i = 0; i < 20_000; i++, now += INPUT_DT * 1000) {
    guide.work(50, now); const l = guide.lead('t', me, level, to, now); if (!guide.way('t')) continue; if (Math.hypot(to.x - me.x, to.z - me.z) < 5) return gone; if (l.away < best - 1) { best = l.away; since = i; }
    const dx = l.x - me.x, dz = l.z - me.z, d = Math.hypot(dx, dz) || 1, { x, z } = me; stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: Math.atan2(dx, dz), jump: i - since > 30 && i % 20 === 0, ability: null, target: null, dtMs: 50 } as never, PLAYER_SPEED, world); gone += Math.hypot(me.x - x, me.z - z);
  } return Infinity;
}

describe('between walls', () => {
  /** Squares of eight metres over a land of `high`: is there a way from the top row to the bottom one? */
  const through = (high: (x: number, z: number) => number): boolean => {
    const n = 22, p = createPasses(n), m = n * CELLS + 1; for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) p.corners[r * m + c] = high(c * 2, r * 2); p.wall.fill(0.756); p.track.fill(-1); p.look(2);
    const seen = new Set<number>(), queue: number[] = []; for (let c = 1; c < n - 1; c++) if (p.mask[n + c]) { seen.add(n + c); queue.push(n + c); }
    const by = [1, n + 1, n, n - 1], inside = (i: number): boolean => i % n > 0 && i % n < n - 1 && i >= n && i < n * (n - 1);
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (let d = 0; d < 8; d++) { const k = d < 4 ? i + by[d]! : i - by[d - 4]!; if (!inside(k) || seen.has(k) || !p.mask[k] || ((d < 4 ? p.shut(i) >> d : p.shut(k) >> (d - 4)) & 1)) continue; seen.add(k); queue.push(k); }
    return [...seen].some((i) => Math.floor(i / n) === n - 2);
  };
  const pass = (wide: number, lean: number, shift: number) => (x: number, z: number): number => Math.max(0, Math.abs(x - shift - z * lean) / Math.hypot(1, lean) - wide / 2) * 2.5 + z * 0.3;
  it('finds a pass of fourteen metres wherever it lies and however it runs, and none where there is none', () => {
    for (const lean of [0, 0.3, 0.6, 0.8]) for (const shift of [18, 20, 22, 23, 25]) { expect(through(pass(14, lean, shift)), `${lean} ${shift}`).toBe(true); expect(through((x, z) => pass(14, lean, shift)(x, z) + (z > 70 ? 9 : 0)), 'a step of nine metres across it').toBe(false); }
    expect(through((x) => x * 2)).toBe(false);
  });
});

describe('Briarvale', () => {
  it('brings somebody from Goldmeadow through the gate of Larkwell to whoever waits there, and up into the castle', () => {
    const g = valeGround(); for (const who of ['hobb', 'greta', 'alda'] as PersonId[]) { const p = PEOPLE[who]; expect(follow(g, 'briarvale', AREAS.goldmeadow, p, 4), who).toBeLessThan(Math.hypot(p.x - AREAS.goldmeadow.x, p.z - AREAS.goldmeadow.z) * 1.25); }
    expect(follow(g, 'briarvale', PEOPLE.hobb, AREAS.thornkeep, 9)).toBeLessThan(480);
  });
  it('leads from Larkwell along the roads and out of the gate, wherever somebody has work for me', () => {
    const s = createSearch(valeGround()), town = AREAS.larkwell; const from = { x: town.x, z: town.z - 6 };
    for (const id of ['goldmeadow', 'stillmere', 'northwatch', 'thornkeep'] as const) {
      const way = find(s, from, AREAS[id], 1), out = way.filter((p) => townDistance(p.x, p.z) > 6); expect(way.length, id).toBeGreaterThan(10);
      expect(out.filter((p) => valeRoadDistance(p.x, p.z) < 3).length / out.length, id).toBeGreaterThan(0.75);
      const gate = way.find((p) => townDistance(p.x, p.z) > -1)!; expect(valeRoadDistance(gate.x, gate.z), `${id}: through the palisade`).toBeLessThan(2);
    }
  });
});

describe('the Aldermark', () => {
  let search: Search, ground: Ground; beforeAll(() => { installRealLand(); ground = aldermarkGround(); search = createSearch(ground); });
  const spot = (region: 'elderwood', name: string): Point => { const p = planOf(region)!.places.get(`${region}:${name}`)!; return p.hub?.square ?? p.outline; };
  const lowest = (l: readonly Point[]): number => Math.max(...l.map((p) => ground.level[Math.floor((p.z - ground.z) / ground.cell) * ground.w + Math.floor((p.x - ground.x) / ground.cell)]!));

  it('sends nobody of level fourteen or fifteen from the Ringed Acre through the Listening Stones', () => { for (const level of [14, 15]) expect(lowest(find(search, spot('elderwood', 'ringed_acre'), spot('elderwood', 'rootholm'), level))).toBeLessThan(level + 2); });

  it('knows a way from every hub to every place of its country within a kilometre, and only where there is water, fire or a chasm in between is it much longer than the straight line', () => {
    const none: string[] = [], far: string[] = []; let ways = 0, looked = 0;
    for (const b of BOOKS) { const all = [...planOf(b.id)!.places.values()]; for (const h of all) if (h.hub) for (const p of all) { const d = Math.hypot(h.hub.square.x - p.outline.x, h.hub.square.z - p.outline.z); if (p.hub || d > 1000) continue; ways++; const w = find(search, h.hub.square, p.outline); looked = Math.max(looked, search.looked); const name = `${h.row.id} > ${p.row.id}`; if (!w.length) none.push(name); else if (long(w) > d * 4 + 1000) far.push(`${name} ${Math.round(long(w))} for ${Math.round(d)}`); } }
    expect(ways).toBeGreaterThan(400); expect(none).toEqual([]); expect(far).toEqual([]);
  });

  it('leads out of every town by each of its gates, and never round by another one', () => {
    const round: string[] = []; let gates = 0;
    for (const b of BOOKS) for (const p of planOf(b.id)!.places.values()) if (p.hub) { const c = p.hub.square; for (const g of p.hub.gates) { const l = Math.hypot(g.x - c.x, g.z - c.z), far = l + 6, to = { x: c.x + ((g.x - c.x) / l) * far, z: c.z + ((g.z - c.z) / l) * far }; /* Some open on to a wall of rock. */ if (contSlope(to.x, to.z, 3) > 0.6) continue; gates++; const w = long(find(search, c, to)); if (!(w > 0 && w <= far * 2.5 + 40)) round.push(`${p.row.id} by ${Math.round(g.x)}, ${Math.round(g.z)}: ${Math.round(w)} m for ${Math.round(far)}`); } }
    expect(gates).toBeGreaterThan(150); expect(round).toEqual([]);
  });

  it('brings somebody there who does nothing but follow the arrow', () => {
    const g = createGuide(ground), me = { ...spot('elderwood', 'ringed_acre') }, to = spot('elderwood', 'rootholm'); let now = 1000, gone = 0, first = 0, turns = 0, was = NaN, strong = 0;
    for (; gone < 6000 && Math.hypot(to.x - me.x, to.z - me.z) > 10; now += 50) {
      g.work(50, now); const l = g.lead('t', me, 15, to, now); if (!g.way('t')) continue; first ||= l.away;
      const yaw = Math.atan2(l.x - me.x, l.z - me.z), by = Math.abs(Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was))); if (by > 0.6) turns++; was = yaw;
      me.x += Math.sin(yaw) * 0.35; me.z += Math.cos(yaw) * 0.35; gone += 0.35; strong = Math.max(strong, lowest([me]));
    }
    expect(gone).toBeLessThan(first * 1.02 + 20); expect(strong).toBeLessThan(17); expect(turns, 'sharp turns in twelve hundred metres').toBeLessThan(12);
  });

  it('brings somebody with real feet into a town by its gate and between its houses', () => {
    settleRealm(); const at = (r: 'hollowdown', n: string): Point => planOf(r)!.places.get(`${r}:${n}`)!.outline; for (const [from, who, most] of [['long_hedges', 'dorrie', 650], ['millrace', 'penn', 620]] as const) expect(follow(ground, 'continent', at('hollowdown', from), PEOPLE[`hollowdown:${who}` as PersonId], 11), `${from} to ${who}`).toBeLessThan(most);
  });
  it('says how far it is to what nobody has asked the way to, and looks for that last', () => {
    const g = createGuide(ground), me = spot('elderwood', 'ringed_acre'); let now = 1000, first = ''; const oda = spot('elderwood', 'rootholm'), glade = spot('elderwood', 'thornglade');
    for (let i = 0; i < 4000 && (g.far('far:a') === null || !g.way('t')); i++, now += 50) { g.lead('far:a', me, 15, oda, now, true); if (i >= 1) g.lead('t', me, 15, glade, now); if (i >= 1) g.work(1, now); first ||= g.way('t') ? 't' : g.far('far:a') !== null ? 'far' : ''; }
    expect(first).toBe('t'); expect(g.far('far:a')!).toBeGreaterThan(Math.hypot(oda.x - me.x, oda.z - me.z) * 1.1); expect(g.far('nobody')).toBeNull();
  });
  it('finds it as well where there is a picture every two seconds', () => {
    const g = createGuide(ground), me = spot('elderwood', 'ringed_acre'), to = spot('elderwood', 'rootholm'); let now = 1000; for (let i = 0; i < 200 && !g.way('t'); i++, now += 2000) { g.work(30, now); g.lead('t', me, 15, to, now + 40); }
    expect(g.way('t')?.line.length).toBeGreaterThan(20);
  });
  it('goes over a chasm in a basket where feet cannot', () => {
    const rope = SPOTS.wyrmspine!.filter((q) => q[0] === 'rope'), a = rope[0]!, b = rope.find((q) => q[1] === a[6])!; const way = find(search, { x: a[2] - Math.sin(a[4]) * 4, z: a[3] - Math.cos(a[4]) * 4 }, { x: b[2], z: b[3] });
    expect(ground.rides.size).toBeGreaterThan(10); expect(way.length).toBeGreaterThan(0); expect(long(way)).toBeLessThan(Math.hypot(a[2] - b[2], a[3] - b[3]) + 60);
  });
});
