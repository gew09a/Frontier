import { CONTINENT, contSlope, planOf, resolveCollisions, waterAt, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { extrasOf, startPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { JADEPLAY } from '../src/world/realm/pieces/jadeplay.ts';
import { JADESIDE } from '../src/world/realm/pieces/jadeside.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
installRealLand();
const last = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
const gap = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** There already before he is of an age for it, so that nothing begins before one looks. */
function out(name: string, level = 30): { a: Arena; s: SimPlayer; run: Run; seen: Set<number> } {
  const piece = [...JADEPLAY, ...JADESIDE].find((p) => p.id === `piece:${name}`)!, a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), o = resolveCollisions(a.zone.collision, piece.at.x, piece.at.z, 0.6);
  s.p.god = true; s.p.level = 24; teleportPlayer(a.zone, s.p, o.x, o.z); a.run(1500); s.p.level = level;
  const run = startPiece(a.zone, piece); a.run(400); return { a, s, run, seen: new Set() };
}
const cast = (run: Run, seen: Set<number>): void => { for (const id of run.cast) seen.add(id); };
const gone = (a: Arena, seen: ReadonlySet<number>): void => { a.run(500); expect(seen.size).toBeGreaterThan(0); expect([...seen].filter((id) => a.zone.npcs.has(id))).toEqual([]); };

describe('a sweeper of stone', () => {
  /** Stands where he is, and leaves the ground whenever it is told to. */
  const swept = (jumps: (near: boolean, now: number) => boolean): ReturnType<typeof out> => {
    const o = out('sweeps'), { a, s, run, seen } = o;
    a.run(130_000, () => { cast(run, seen); if (run.step < 0) return true; const e = extrasOf(a.zone, run, 'sweeper')[0]!; s.input.jump = run.step === 1 && jumps(gap(e.move, s.p.move) < 2.35, a.now); return false; }); return o;
  };
  it('goes on under whoever lifts his feet for him, four times, and is content', () => {
    const { a, s, run, seen } = swept((near, now) => near && now % 1600 < 100); expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ title: 'Mind the Broom', end: 'good' }); expect(run.done).toBe(4); expect(s.p.hp).toBe(s.p.stats.maxHp); gone(a, seen);
  }, 180_000);
  it('sweeps round whoever does not, and is not to be had by jumping at him from afar', () => {
    for (const jumps of [() => false, (near: boolean, now: number) => !near && now % 1600 < 100]) { const { a, s, run, seen } = swept(jumps); expect(run.done).toBeLessThan(3); expect(last(s)).toMatchObject({ end: 'bad' }); gone(a, seen); }
  }, 240_000);
});

describe('a lamplighter who is late', () => {
  it('has all six lit by whoever keeps under his umbrella', () => {
    const { a, s, run, seen } = out('ascent'), coins = s.p.inv.coins;
    a.run(160_000, () => { cast(run, seen); if (run.step < 0) return true; const m = run.step === 1 ? run.aim : null; if (m && gap(m, s.p.move) > 1.2) s.walkTo(m.x, m.z); else s.halt(); return false; });
    expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ title: 'Nobody Need Know', end: 'good' }); expect(run.done).toBe(6); expect(s.p.inv.coins).toBeGreaterThan(coins);
    expect(a.log.some((e) => e.e === 'say' && e.text === 'Then I\'m EARLY. Nobody\'s going to know what to do.')).toBe(true); gone(a, seen);
  }, 200_000);
  it('has it go out over whoever runs on without him, and begins again from the last one that burns', () => {
    const { a, s, run, seen } = out('ascent'); let ran = false, lost = 0, held = 0;
    a.run(170_000, () => {
      cast(run, seen); if (run.step < 0) return true; const m = run.step === 1 ? run.aim : null; if (!m) { s.halt(); return false; }
      if (run.part.has(-2) && !lost) { lost = a.now; held = run.done; }
      // Once, after the third of them, he is off and away.
      if (run.done >= 3 && !lost) { ran = true; s.walkTo(m.x + 14, m.z + 14); return false; } if (gap(m, s.p.move) > 1.2) s.walkTo(m.x, m.z); else s.halt(); return false;
    });
    expect(ran).toBe(true); expect(lost).toBeGreaterThan(0); expect(held).toBeGreaterThanOrEqual(3); expect(last(s), `${run.done} of ${run.of}`).toMatchObject({ end: 'good' }); gone(a, seen);
  }, 200_000);
  it('goes up again alone when nobody comes with him', () => { const { a, s, run, seen } = out('ascent'); a.run(170_000, () => { cast(run, seen); return run.step < 0; }); expect(run.done).toBeLessThan(6); expect(last(s)).toMatchObject({ end: 'bad' }); gone(a, seen); }, 200_000);
});

describe('where they are met', () => {
  it('each has the way to himself, on dry ground and out of reach of whatever lives there', () => {
    const plan = planOf('jadewater')!, hubs = [...plan.places.values()].flatMap((p) => (p.hub ? [p.hub.square] : [])), bites = plan.spawns.filter((s) => !s.mild), mine = [...JADESIDE, ...JADEPLAY];
    expect(mine).toHaveLength(22); expect(new Set(mine.map((m) => m.id)).size).toBe(22);
    for (const m of mine) {
      for (const h of hubs) expect(gap(h, m.at), m.id).toBeGreaterThan(m.r * 1.5);
      for (const o of REALM_PIECES) if (o.id !== m.id) expect(gap(o.at, m.at), `${m.id} and ${o.id}`).toBeGreaterThan(o.r + m.r);
      expect(waterAt(m.at.x, m.at.z), m.id).toBeFalsy(); expect(contSlope(m.at.x, m.at.z), m.id).toBeLessThan(0.45); expect(Math.min(...bites.map((s) => gap(s, m.at))), m.id).toBeGreaterThan(20);
    }
  });
  it('there is somebody left for every stretch of the way', () => {
    const at = (level: number): number => JADESIDE.filter((m) => m.roams && m.meant({ level, self: { combat: false } } as Parameters<typeof m.meant>[0])).length;
    expect([25, 26, 27, 28, 29, 30, 31].map(at)).toEqual([4, 5, 8, 12, 16, 19, 20]);
  });
  it('what they have with them goes with them', () => {
    for (const [name, body] of [['aminute', 'umbrella'], ['front', 'carried_door'], ['cheese', 'seed_sack'], ['freshrain', 'hand_cart']] as const) { const { a, run } = out(name); a.run(4000); const it = extrasOf(a.zone, run, 'with')[0]!, who = extrasOf(a.zone, run, 'comes')[0]!; expect(JSON.stringify(it.wire), name).toContain(body); expect(gap(it.move, who.move), name).toBeLessThan(1.5); }
  }, 60_000);
});
