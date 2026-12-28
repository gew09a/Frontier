import { CONTINENT, planOf, type ServerMsg } from '@frontier/shared';
import { expect } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { runningPieces, tryPiece, type Run } from '../src/world/vale/pieces.ts';

export type Scene = Extract<ServerMsg, { t: 'scene' }>;
export const lastScene = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
/** Somebody of this level has it called, and stands where one stands for it. */
export function called(name: string, level: number): { a: Arena; s: SimPlayer; run: Run } {
  const a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), at = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square;
  s.p.god = true; teleportPlayer(a.zone, s.p, at.x, at.z + 4); a.run(1500); s.p.level = level;
  expect(tryPiece(a.zone, s.p, name)).toMatch(/begins/); a.run(400);
  return { a, s, run: runningPieces(a.zone).find((r) => r.piece.id === `piece:${name}`)! };
}
/** Walks to wherever the board points, at a person's pace, and stands still when it is told to. */
export function playsAlong(a: Arena, s: SimPlayer, run: Run, ms: number, does: (run: Run) => boolean = () => true): void {
  a.run(ms, () => {
    if (run.step < 0) return true;
    const to = run.aim ?? null, d = to ? Math.hypot(to.x - s.p.move.x, to.z - s.p.move.z) : 0;
    if (!to || d < 0.9 || /[Ss]tand still/.test(run.text) || !does(run)) { s.halt(); return false; }
    s.input.yaw = Math.atan2(to.x - s.p.move.x, to.z - s.p.move.z); s.walkTo(to.x, to.z); return false;
  });
}
