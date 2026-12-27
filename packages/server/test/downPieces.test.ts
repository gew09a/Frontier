import { CONTINENT, planOf, resolveCollisions, waterAt, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { extrasOf, runningPieces, startPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { DOWNPLAY } from '../src/world/realm/pieces/downplay.ts';
import { DOWNSIDE } from '../src/world/realm/pieces/downside.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { lay } from '../src/world/realm/pieces/lay.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
installRealLand();
const last = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
/** There already before he is of an age for it, so that nothing begins before one looks. */
function out(name: string, level = 13): { a: Arena; s: SimPlayer; run: Run } {
  const piece = [...DOWNPLAY, ...DOWNSIDE].find((p) => p.id === `piece:${name}`)!, a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), o = resolveCollisions(a.zone.collision, piece.at.x, piece.at.z, 0.6);
  s.p.god = true; teleportPlayer(a.zone, s.p, o.x, o.z); a.run(1500); s.p.level = level;
  const run = startPiece(a.zone, piece); a.run(400); return { a, s, run };
}
const cast = (run: Run, seen: Set<number>): void => { for (const id of run.cast) seen.add(id); };
const gone = (a: Arena, seen: ReadonlySet<number>): void => { a.run(500); expect([...seen].filter((id) => a.zone.npcs.has(id))).toEqual([]); };

describe('a door in the open', () => {
  it('is opened to whoever stands still before it, and nobody takes his penny', () => {
    const { a, s, run } = out('knock'), seen = new Set<number>(), coins = s.p.inv.coins; let open = false;
    a.run(90_000, () => { cast(run, seen); const d = extrasOf(a.zone, run, 'door')[0]; if (run.step === 4 && d && run.last) open = true; return run.step < 0; });
    expect(last(s)).toMatchObject({ title: 'A Door in the Open', end: 'good' }); expect(open).toBe(true); expect(run.done).toBe(0); expect(s.p.inv.coins).toBeGreaterThan(coins); gone(a, seen);
  }, 120_000);
  it('is put up again before whoever goes round it, three times, and then it is carried home', () => {
    const { a, s, run } = out('knock'), seen = new Set<number>(), stood: { d: number; off: number }[] = []; let was = 0;
    a.run(140_000, () => {
      cast(run, seen);
      if (run.step === 3 && was !== 3) { const d = extrasOf(a.zone, run, 'door')[0]!, dx = d.move.x - s.p.move.x, dz = d.move.z - s.p.move.z, l = Math.hypot(dx, dz) || 1; stood.push({ d: l, off: (dx / l) * Math.sin(s.p.move.yaw) + (dz / l) * Math.cos(s.p.move.yaw) }); }
      was = run.step; if (run.step < 0) return true;
      // Always on, to and fro over the same field, and round whatever stands there.
      const d = extrasOf(a.zone, run, 'door')[0], g = Math.floor(a.now / 7000) % 2 ? 1 : -1; if (run.step === 3 && d) { const dx = s.p.move.x - d.move.x, dz = s.p.move.z - d.move.z, l = Math.hypot(dx, dz) || 1; s.walkTo(s.p.move.x + (dx / l) * 6 + (dz / l) * 2 * g, s.p.move.z + (dz / l) * 6 - (dx / l) * 2 * g); } else if (run.step === 2) s.walkTo(s.p.move.x + g * 5, s.p.move.z + 1); else s.halt();
      return false;
    });
    // In front of him each time, wherever he had been going.
    expect(stood).toHaveLength(3); for (const { d, off } of stood) { expect(d).toBeGreaterThan(1.5); expect(d).toBeLessThan(8); expect(off).toBeGreaterThan(0.4); }
    expect(last(s)).toMatchObject({ end: 'good', text: 'He is carrying it home again. They will want to know where it has been.' }); gone(a, seen);
  }, 180_000);
});

describe('a parish in the wind', () => {
  it('is caught by one alone who runs after it, and each leaf is read out', () => {
    const { a, s, run } = out('parish'), seen = new Set<number>();
    a.run(100_000, () => { cast(run, seen); if (run.step < 0) return true; if (run.step === 1 && run.aim) s.walkTo(run.aim.x, run.aim.z); else s.halt(); return false; });
    expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ title: 'In the Wrong Order', end: 'good' }); expect(run.done).toBeGreaterThanOrEqual(5);
    const said = a.log.flatMap((e) => (e.e === 'say' ? [e.text] : [])); expect(said).toContain('A christening! He bit the vicar!'); expect(said).toContain('I think I\'ll leave it.'); gone(a, seen);
  }, 120_000);
  it('is over the hill when nobody runs', () => { const { a, s, run } = out('parish'), seen = new Set<number>(); a.run(100_000, () => { cast(run, seen); return run.step < 0; }); expect(last(s)).toMatchObject({ end: 'bad' }); gone(a, seen); }, 120_000);
});

describe('three old men who are one short', () => {
  /** Goes to the coat, and leaves the ground so many milliseconds after the third of them has. */
  const rings = (late: number, away = 0): { s: SimPlayer; run: Run; a: Arena; seen: Set<number> } => {
    const { a, s, run } = out('tenor'), seen = new Set<number>(); let third = 0, up = false;
    a.run(120_000, () => {
      cast(run, seen); if (run.step < 0) return true;
      const coat = run.aim; if (coat && Math.hypot(coat.x + away - s.p.move.x, coat.z - s.p.move.z) > 1) { s.walkTo(coat.x + away, coat.z); return false; }
      s.halt(); const m = extrasOf(a.zone, run, 'rings:2')[0]!, off = !m.move.grounded; if (off && !up) third = a.now; up = off;
      s.input.jump = run.step === 1 && third > 0 && a.now - third >= late && a.now - third < late + 100; return false;
    });
    return { a, s, run, seen };
  };
  it('have their fourth in whoever jumps when it is his turn, and are answered', () => {
    const { a, s, run, seen } = rings(820); expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ title: 'Ding, Dang, Dong', end: 'good' }); expect(a.log.some((e) => e.e === 'say' && e.text === 'He was ALWAYS early.')).toBe(true); gone(a, seen);
  }, 180_000);
  it('do not count whoever jumps with them, or somewhere else', () => { for (const o of [rings(60), rings(820, 9)]) { expect(o.run.done).toBe(0); expect(last(o.s)).toMatchObject({ end: 'bad' }); } }, 240_000);
  it('can be joined with a slow line, and by a quick hand', () => { for (const late of [560, 1250]) expect(last(rings(late).s), `${late} ms`).toMatchObject({ end: 'good' }); }, 240_000);
});

describe('where they are met', () => {
  it('sheep walk behind the bell', () => { const { a, run } = out('wether'); let flock = 0; a.run(9000, () => { flock = Math.max(flock, extrasOf(a.zone, run, 'flock').length); return false; }); expect(flock).toBe(4); const man = extrasOf(a.zone, run, 'comes')[0]!; for (const e of extrasOf(a.zone, run, 'flock')) expect(Math.hypot(e.move.x - man.move.x, e.move.z - man.move.z)).toBeLessThan(14); }, 60_000);
  it('each has the way to himself, on dry ground and out of reach of whatever lives there', () => {
    const plan = planOf('hollowdown')!, hubs = [...plan.places.values()].flatMap((p) => (p.hub ? [p.hub.square] : [])), mine = [...DOWNSIDE, ...DOWNPLAY];
    for (const m of mine) {
      for (const h of hubs) expect(Math.hypot(h.x - m.at.x, h.z - m.at.z), m.id).toBeGreaterThan(m.r * 1.5); for (const o of REALM_PIECES) if (o.id !== m.id) expect(Math.hypot(o.at.x - m.at.x, o.at.z - m.at.z), `${m.id} and ${o.id}`).toBeGreaterThan(o.r + m.r);
      expect(waterAt(m.at.x, m.at.z), m.id).toBeFalsy(); expect(Math.min(...plan.spawns.filter((s) => !s.mild).map((s) => Math.hypot(s.x - m.at.x, s.z - m.at.z))), m.id).toBeGreaterThan(15);
    }
  });
  it('make room for one another, however near together their ways are', () => {
    const { square: m } = plan().hub!, a = { x: m.x + 500, z: m.z }, b = { x: m.x + 900, z: m.z }, way = (id: string) => ({ id, r: 70, from: () => a, to: () => b, k: 0.5 }), at = lay('hollowdown', [way('one'), way('two'), way('three')], () => []), all = ['one', 'two', 'three'].map(at);
    for (const [i, p] of all.entries()) for (const q of all.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(140);
  });
});
const plan = () => planOf('hollowdown')!.places.get('hollowdown:wethercross')!;
