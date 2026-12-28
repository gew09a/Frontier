import { beforeAll, describe, expect, it } from 'vitest';
import { CONTINENT, collisionForZone, contHeight, createMoveState, giants, installLand, landInstalled, regionAt, settleRealm, stepMovement, type CollisionWorld, type Land, type MoveState } from '../src/index.ts';

/** On the real ground. The files are read by server code, which this package must not be compiled against. */
const { installRealLand } = await import(/* @vite-ignore */ new (globalThis as unknown as { URL: new (a: string, b: string) => { href: string } }).URL('../../server/src/world/land.ts', (import.meta as unknown as { url: string }).url).href) as { installRealLand(): Land };
if (!landInstalled()) installLand(installRealLand());

describe('the giants of Jadewater', () => {
  let world: CollisionWorld, f: giants.Form;
  beforeAll(() => { settleRealm(); world = collisionForZone(CONTINENT); f = giants.giantForms()[0]!; }, 60_000);
  /** Runs towards a place by the rule of the feet, and says how near one got. */
  const run = (s: MoveState, x: number, z: number, most = 900): number => { let d = Infinity; for (let n = 0; n < most; n++) { d = Math.hypot(x - s.x, z - s.z); if (d < 0.8) break; stepMovement(s, { seq: n, mx: (x - s.x) / d, mz: (z - s.z) / d, yaw: 0, jump: false }, 7, world); } return d; };
  const upTo = (s: MoveState, to = Infinity): void => { const r = f.runner!; for (let a = r.from; a < Math.min(r.to, to); a += 0.1) { const o = giants.runnerOut(r, a); expect(run(s, f.giant.x + Math.sin(a) * o, f.giant.z + Math.cos(a) * o), `at ${Math.round(a * 57.3)} degrees`).toBeLessThan(1); } };
  const start = (): MoveState => { const r = f.runner!, a = r.from - 0.15; return createMoveState(f.giant.x + Math.sin(a) * 41, f.giant.z + Math.cos(a) * 41, 0, world); };

  it('stand on one list, all sixty-one, in their country and out of each other’s way', () => {
    expect(giants.GIANTS.length).toBe(61); expect(new Set(giants.GIANTS.map((g) => g.id)).size).toBe(61);
    for (const g of giants.GIANTS) if (g.id !== 'sea') expect(regionAt(g.x, g.z), g.id).toBe('jadewater');
    const up = giants.GIANTS.filter((g) => g.high > 0); for (const a of up) for (const b of up) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThan(110);
  });
  it('come out of the ground, close into a trunk and end as limbs, whichever of them it is', () => {
    for (const g of giants.GIANTS) { if (!g.high) continue; const o = giants.formOf(g, contHeight); expect(o.strands.length).toBeGreaterThanOrEqual(8); for (const s of o.strands) { expect(s.closes).toBeLessThan(s.leaves); for (const k of s.knots) { expect(Number.isFinite(k.x + k.y + k.z + k.r), g.id).toBe(true); expect(k.y - o.y).toBeLessThan(g.high * 1.06); } } }
  });
  it('one walks up to the shelf, and nobody who only walks falls off it', () => {
    const s = start(), { shelf } = f.runner!; upTo(s); expect(run(s, shelf.x + Math.sin(shelf.view) * 8, shelf.z + Math.cos(shelf.view) * 8)).toBeLessThan(1); expect(s.y).toBeCloseTo(shelf.y, 1);
    for (let i = 0; i < 12; i++) { const q = { ...s }, a = (i / 12) * Math.PI * 2; run(q, shelf.x + Math.sin(a) * 70, shelf.z + Math.cos(a) * 70, 500); expect(q.y, `out at ${i * 30} degrees`).toBeGreaterThan(f.runner!.low - 2); }
  });
  it('nor off the road, on either side: where rock lies against it one may step over on to that', () => {
    for (const to of [3.0, 3.25, 3.5, 3.75, 4.0, 4.2, 4.35]) for (const side of [1, -1]) {
      const s = start(); upTo(s, to); const a = Math.atan2(s.x - f.giant.x, s.z - f.giant.z), x = s.x + Math.sin(a) * side * 30, z = s.z + Math.cos(a) * side * 30; let from = s.y, worst = 0;
      for (let n = 0; n < 260; n++) { const d = Math.hypot(x - s.x, z - s.z); if (d < 0.8) break; stepMovement(s, { seq: n, mx: (x - s.x) / d, mz: (z - s.z) / d, yaw: 0, jump: false }, 7, world); if (s.grounded) from = s.y; worst = Math.max(worst, from - s.y); }
      expect(worst, `${to} ${side}`).toBeLessThan(2);
    }
  });
  it('one goes in at one gate and out at the other, and what one runs into is where a leg stands', () => {
    const { x, z } = f.giant, s = createMoveState(x + 58, z - 62, 0, world); expect(run(s, x + 4, z - 2, 1500)).toBeLessThan(1); expect(run(s, x - 34, z + 58, 1500)).toBeLessThan(1);
    for (const c of giants.collidersOf(f)) { expect(c.k === 'circle' && c.r > 0 && c.r < 16 && Number.isFinite(c.x + c.z)).toBe(true); expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThan(20); }
  });
  it('the trodden way from the stone can be walked, down to her and up again', () => {
    const way = [...giants.giantWays()], end = way.findIndex((p, i) => i > 0 && Math.hypot(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z) > 8), line = way.slice(0, end), first = line[0]!, last = line[line.length - 1]!;
    expect(Math.hypot(first.x - 1101, first.z - 2003)).toBeLessThan(3); expect(Math.hypot(last.x - 776, last.z - 2392)).toBeLessThan(5);
    for (const [name, l] of [['down', line], ['up', [...line].reverse()]] as const) { const s = createMoveState(l[0]!.x, l[0]!.z, 0, world); for (const p of l) expect(run(s, p.x, p.z, 200), `${name}, ${Math.round(p.x)}/${Math.round(p.z)}`).toBeLessThan(1); }
  });
});
