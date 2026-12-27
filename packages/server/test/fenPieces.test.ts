import { CONTINENT, planOf, resolveCollisions, waterAt, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { extrasOf, runningPieces, tryPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { FENPLAY } from '../src/world/realm/pieces/fenplay.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
installRealLand();
const last = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
function called(name: string): { a: Arena; s: SimPlayer; run: Run } {
  const a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), at = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square;
  s.p.god = true; teleportPlayer(a.zone, s.p, at.x, at.z + 4); a.run(1500); s.p.level = 15;
  expect(tryPiece(a.zone, s.p, name)).toMatch(/begins/); a.run(400);
  return { a, s, run: runningPieces(a.zone).find((r) => r.piece.id === `piece:${name}`)! };
}
/** Walks to wherever the board points, at a person's pace, and stands still when it is told to. */
function plays(a: Arena, s: SimPlayer, run: Run, ms: number, does: (run: Run) => boolean = () => true): void {
  a.run(ms, () => {
    if (run.step < 0) return true;
    const to = run.aim ?? null, d = to ? Math.hypot(to.x - s.p.move.x, to.z - s.p.move.z) : 0;
    if (!to || d < 0.9 || /Stand still/.test(run.text) || !does(run)) { s.halt(); return false; }
    s.input.yaw = Math.atan2(to.x - s.p.move.x, to.z - s.p.move.z); s.walkTo(to.x, to.z); return false;
  });
}

describe('what one can lend a hand with in the Sallowfen', () => {
  it.each(FENPLAY.map((p) => [p.id.slice(6), p.title] as const))('%s comes to a good end for one alone who does what the board says, and leaves nobody behind', (name, title) => {
    const { a, s, run } = called(name), coins = s.p.inv.coins, xp = s.p.self.xp, cast = new Set(run.cast);
    // Everybody in it stands on ground one can stand on.
    for (const e of extrasOf(a.zone, run)) { const o = resolveCollisions(a.zone.collision, e.move.x, e.move.z, 0.3); expect(Math.hypot(o.x - e.move.x, o.z - e.move.z), `${name}: ${e.name} at ${e.move.x.toFixed(0)}, ${e.move.z.toFixed(0)}`).toBeLessThan(0.6); expect(waterAt(e.move.x, e.move.z)?.depth ?? 0, `${name}: ${e.name} in the water`).toBeLessThan(0.9); }
    plays(a, s, run, 190_000, () => { for (const id of run.cast) cast.add(id); return true; });
    expect(last(s), `${run.text}, step ${run.step}, ${run.done} of ${run.of}, at ${s.p.move.x.toFixed(0)}, ${s.p.move.z.toFixed(0)}, aim ${JSON.stringify(run.aim)}`).toMatchObject({ title, end: 'good' });
    expect(s.p.inv.coins).toBeGreaterThan(coins); expect(s.p.self.xp !== xp || s.p.level > 15).toBe(true);
    a.run(500); expect([...cast].filter((id) => a.zone.npcs.has(id))).toEqual([]);
  }, 240_000);
  it.each(FENPLAY.map((p) => [p.id.slice(6)] as const))('%s ends by itself when nobody lifts a finger', (name) => {
    const { a, s, run } = called(name);
    plays(a, s, run, 200_000, () => false);
    expect(run.step).toBeLessThan(0); expect(last(s)).toMatchObject({ end: 'bad' });
  }, 240_000);
  it('hush: whoever moves while he looks goes back to the last row', () => {
    const { a, s, run } = called('hush'); let sent = false;
    a.run(60_000, () => { const to = run.aim; if (run.step < 0) return true; if (/He has seen you/.test(run.text)) { sent = true; return true; } if (to) { s.input.yaw = Math.atan2(to.x - s.p.move.x, to.z - s.p.move.z); s.walkTo(to.x + (Math.floor(a.now / 700) % 2) * 6 - 3, to.z); } return false; });
    expect(sent).toBe(true);
  }, 240_000);
});
