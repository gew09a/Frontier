import { CONTINENT, contSlope, planOf, resolveCollisions, waterAt, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { extrasOf, startPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { AMBERPLAY } from '../src/world/realm/pieces/amberplay.ts';
import { AMBERSIDE } from '../src/world/realm/pieces/amberside.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
type P = { x: number; z: number };
installRealLand();
const last = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
/** There already before he is of an age for it, so that nothing begins before one looks. */
function out(name: string, level = 28): { a: Arena; s: SimPlayer; run: Run; seen: Set<number> } {
  const piece = [...AMBERPLAY, ...AMBERSIDE].find((p) => p.id === `piece:${name}`)!, a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), o = resolveCollisions(a.zone.collision, piece.at.x, piece.at.z, 0.6);
  s.p.god = true; s.p.level = 22; teleportPlayer(a.zone, s.p, o.x, o.z); a.run(1500); s.p.level = level;
  const run = startPiece(a.zone, piece); a.run(400); return { a, s, run, seen: new Set() };
}
const cast = (run: Run, seen: Set<number>): void => { for (const id of run.cast) seen.add(id); };
const gone = (a: Arena, seen: ReadonlySet<number>): void => { a.run(500); expect(seen.size).toBeGreaterThan(0); expect([...seen].filter((id) => a.zone.npcs.has(id))).toEqual([]); };
const go = (s: SimPlayer, to: P, near = 0.5): void => { if (gap(to, s.p.move) > near) s.walkTo(to.x, to.z); else s.halt(); };

describe('a line before nothing', () => {
  it('has whoever keeps his place at the front in the end', () => {
    const { a, s, run, seen } = out('whatfor'), coins = s.p.inv.coins; a.run(140_000, () => { cast(run, seen); if (run.step < 0) return true; if (run.aim) go(s, run.aim); else s.halt(); return false; });
    expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ title: 'What Is It For?', end: 'good' }); expect(run.done).toBe(5); expect(s.p.inv.coins).toBeGreaterThan(coins); gone(a, seen);
  }, 180_000);
  it('has somebody get in when one leaves it, once, and then one is after her', () => {
    const { a, s, run, seen } = out('whatfor'); let left = false, late = false;
    a.run(170_000, () => {
      cast(run, seen); if (run.step < 0) return true; if (extrasOf(a.zone, run, 'late').length) late = true;
      if (run.step === 1 && run.done === 2 && !late) { left = true; s.walkTo(s.p.move.x + 2, s.p.move.z + 2); return false; } if (run.aim) go(s, run.aim); else s.halt(); return false;
    });
    expect(left).toBe(true); expect(late).toBe(true); expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ end: 'good' }); gone(a, seen);
  }, 200_000);
  it('closes up when one goes away altogether', () => { const { a, s, run, seen } = out('whatfor'); a.run(120_000, () => { cast(run, seen); if (run.step < 0) return true; if (run.step === 0 && run.aim) go(s, run.aim); else s.halt(); if (run.step === 1 && run.done >= 1 && run.aim && gap(run.aim, s.p.move) < 9) s.walkTo(s.p.move.x + 2, s.p.move.z); return false; }); expect(last(s)).toMatchObject({ end: 'bad' }); gone(a, seen); }, 160_000);
});

describe('the second stamp', () => {
  /** Goes to the next one, treads on it, steps off, and on again; or treads once and runs on to the next. */
  const stamps = (twice: boolean): ReturnType<typeof out> => {
    const o = out('stamp', 26), { a, s, run, seen } = o; let off = 0, i = 0;
    a.run(100_000, () => {
      cast(run, seen); if (run.step < 0) return true; const all = extrasOf(a.zone, run).filter((e) => run.part.get(e.id)?.startsWith('fire:')).sort((x, y) => x.id - y.id); if (run.step !== 1 || !run.aim) { s.halt(); return false; }
      if (!twice) { const f = all[i % all.length]!; if (gap(f.move, s.p.move) < 1) i++; go(s, f.move, 0.4); return false; }
      if (a.now < off) { s.walkTo(s.p.move.x + 3, s.p.move.z); return false; } if (gap(run.aim, s.p.move) < 0.7) { off = a.now + 900; return false; } go(s, run.aim, 0.4); return false;
    }); return o;
  };
  it('has them out for whoever does it', () => { const { a, s, run, seen } = stamps(true); expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ title: 'The Second Stamp', end: 'good' }); expect(run.done).toBeGreaterThanOrEqual(5); expect(s.p.hp).toBe(s.p.stats.maxHp); gone(a, seen); }, 140_000);
  it('is what people never do: whoever runs from one to the next has them all again', () => { const { a, s, run, seen } = stamps(false); expect(run.done).toBeLessThan(5); expect(last(s)).toMatchObject({ end: 'bad' }); gone(a, seen); }, 140_000);
});

describe('a horse who has never won', () => {
  const race = (kind: boolean): ReturnType<typeof out> => {
    const o = out('race'), { a, s, run, seen } = o; let from: P | null = null, to: P | null = null;
    a.run(110_000, () => {
      cast(run, seen); if (run.step < 0) return true; if (run.step === 0) { from = run.aim ?? null; if (run.aim) go(s, run.aim); return false; } if (run.step === 1) to = run.aim ?? null; if (!from || !to) return false;
      const horse = extrasOf(a.zone, run, 'horse')[0]!; if (run.step === 1 && kind && gap(horse.move, to) > gap(s.p.move, to) - 3) { s.halt(); return false; } go(s, run.step === 1 ? to : horse.move, run.step === 1 ? 0.5 : 2); return false;
    }); return o;
  };
  it('wins, if one lets him', () => { const { a, s, run, seen } = race(true); expect(last(s)).toMatchObject({ title: 'He Has Never Won', end: 'good' }); expect(a.log.some((e) => e.e === 'say' && e.text === 'He\'s WON! He\'s WON! Did you SEE him?')).toBe(true); void run; gone(a, seen); }, 150_000);
  it('is beaten by whoever runs', () => { const { a, s, seen } = race(false); expect(last(s)).toMatchObject({ end: 'bad', text: 'He was only looking at the view, the boy says. He could have, if he had liked.' }); gone(a, seen); }, 150_000);
});

describe('where they are met', () => {
  const mine = [...AMBERSIDE, ...AMBERPLAY];
  it('each has the way to himself, on dry ground and out of reach of whatever lives there', () => {
    const plan = planOf('amberveldt')!, hubs = [...plan.places.values()].flatMap((p) => (p.hub ? [p.hub.square] : [])), bites = plan.spawns.filter((s) => !s.mild).flatMap((s) => [{ x: s.x, z: s.z }, ...(s.haunts ?? [])]);
    expect(mine).toHaveLength(23); expect(new Set(mine.map((m) => m.id)).size).toBe(23);
    for (const m of mine) {
      for (const h of hubs) expect(gap(h, m.at), m.id).toBeGreaterThan(m.r * 1.4); for (const o of REALM_PIECES) if (o.id !== m.id) expect(gap(o.at, m.at), `${m.id} and ${o.id}`).toBeGreaterThan(o.r + m.r);
      expect(waterAt(m.at.x, m.at.z), m.id).toBeFalsy(); expect(contSlope(m.at.x, m.at.z), m.id).toBeLessThan(0.45); expect(Math.min(...bites.map((s) => gap(s, m.at))), m.id).toBeGreaterThan(20);
    }
  });
  it('there is somebody left for every stretch of the way', () => {
    const at = (level: number): number => AMBERSIDE.filter((m) => m.roams && m.meant({ level, self: { combat: false } } as Parameters<typeof m.meant>[0])).length;
    expect([24, 25, 26, 27, 28, 29, 30].map(at)).toEqual([3, 7, 10, 13, 16, 19, 20]);
  });
});
