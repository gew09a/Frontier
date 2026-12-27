// What happens by itself in the Elderwood and wants hands: played through by somebody who does what the board says, and by somebody who only stands there.
import { CONTINENT, planOf, type TaleId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { WOODWORK } from '../src/world/realm/pieces/woodwork.ts';
import { extrasOf, runningPieces, type Piece, type Run } from '../src/world/vale/pieces.ts';

installRealLand();
const HEARD = ['fallen_twice', 'fish_oil', 'eleven_short', 'last_window'].map((x) => `tale:elderwood:${x}` as TaleId);
interface End { t: string; tale?: string; end?: string; text?: string | null }
interface Out { a: Arena; s: SimPlayer; run(): Run | undefined; end(): End | undefined; go(to: { x: number; z: number }, pace?: number): void }
function out(piece: Piece, level: number, heard: readonly TaleId[] = HEARD): Out {
  const a = createArena(CONTINENT, 5, { start: 'continent' }), s = a.join('warrior'), from = piece.stand ?? piece.at;
  s.p.god = true; s.p.level = level; s.p.tales = { active: [], done: [...heard] }; teleportPlayer(a.zone, s.p, from.x, from.z);
  return {
    a, s, run: () => runningPieces(a.zone).find((r) => r.piece === piece), end: () => (s.messages as End[]).filter((m) => m.t === 'scene' && m.tale === piece.id && !!m.end).at(-1),
    // As fast as somebody runs, and no faster. `run` is called five times a second.
    go: (to, pace = 7) => { const dx = to.x - s.p.move.x, dz = to.z - s.p.move.z, d = Math.hypot(dx, dz), k = Math.min(d, pace * 0.2); if (d > 0.2) teleportPlayer(a.zone, s.p, s.p.move.x + (dx / d) * k, s.p.move.z + (dz / d) * k); },
  };
}
const named = (id: string): Piece => WOODWORK.find((p) => p.id === `piece:${id}`)!;
/** Plays it to its end: `act` is what he does, five times a second. */
function play(o: Out, act?: (r: Run) => void): string | undefined { for (let i = 0; i < 900 && !o.end(); i++) { o.a.run(200); const r = o.run(); if (r) act?.(r); } return o.end()?.end; }
const aims = (o: Out) => (r: Run): void => { if (r.aim) o.go(r.aim); };

describe('what happens by itself in the Elderwood', () => {
  it('lies apart from everything else that happens, and each has its own ground', () => {
    for (const m of WOODWORK) for (const q of REALM_PIECES) if (q !== m) expect(Math.hypot(q.at.x - m.at.x, q.at.z - m.at.z), `${m.id} and ${q.id}`).toBeGreaterThan(m.r + q.r);
    expect(WOODWORK.length).toBe(4); expect(planOf('elderwood')!.places.size).toBeGreaterThan(20);
  });
  it.each([['gerald', 15], ['downhill', 17], ['window', 19]] as const)('%s: whoever goes where the arrow points brings it to a good end, whoever stands there does not, and nothing stays behind', (id, level) => {
    for (const helps of [true, false]) {
      const o = out(named(id), level), cast = new Set<number>(), coins = o.s.p.inv.coins; let best = 0;
      const how = play(o, (r) => { for (const c of r.cast) cast.add(c); best = Math.max(best, r.done); if (helps) aims(o)(r); else o.go(named(id).at, 0); });
      expect(how, `${id}, ${best} done`).toBe(helps ? 'good' : 'bad'); expect(o.s.p.inv.coins).toBeGreaterThan(coins); expect(cast.size).toBeGreaterThan(4);
      o.a.run(2000); expect([...cast].filter((c) => o.a.zone.npcs.has(c))).toEqual([]);
    }
  }, 240_000);
  it('rounds: whoever keeps still while they have stopped is well, and whoever fidgets is seen to', () => {
    for (const still of [true, false]) {
      const o = out(named('rounds'), 18); let side = 1;
      expect(play(o, (r) => { if (!still && r.step % 2 === 1) { side = -side; o.go({ x: o.s.p.move.x + side * 2, z: o.s.p.move.z }); } }), String(still)).toBe(still ? 'good' : 'bad');
    }
  }, 120_000);
  it('is for whoever has heard of it, and is of the level', () => {
    for (const m of WOODWORK) for (const [l, h] of [[10, HEARD], [30, HEARD], [18, []]] as const) { const o = out(m, l, h); o.a.run(3000); expect(o.run(), `${m.id} at ${l}`).toBeUndefined(); }
  }, 60_000);
  it('the ones who come to the window and the orderlies are shown, not fought', () => {
    const o = out(named('window'), 19); o.a.run(20_000); const r = o.run()!; expect(extrasOf(o.a.zone, r).length).toBeGreaterThan(1); expect([...r.cast].some((c) => o.a.zone.enemies.has(c))).toBe(false);
  }, 60_000);
});
