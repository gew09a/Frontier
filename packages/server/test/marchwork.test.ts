// What happens by itself in the Highmarch and wants somebody: played through by one who does what the board says, and by one who only stands there.
import { CONTINENT, waterAt, type TaleId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { MARCHSIDE } from '../src/world/realm/pieces/marchside.ts';
import { MARCHPLAY } from '../src/world/realm/pieces/marchplay.ts';
import { MARCHWORK as FIRST } from '../src/world/realm/pieces/marchwork.ts';
import { runningPieces, type Piece, type Run } from '../src/world/vale/pieces.ts';

installRealLand();
const MARCHWORK: readonly Piece[] = [...FIRST, ...MARCHPLAY];
const HEARD = ['nine_cows', 'umpire', 'third_verse', 'ask_the_dead', 'was_there', 'what_they_bought', 'quorum'].map((x) => `tale:highmarch:${x}` as TaleId);
interface End { t: string; tale?: string; end?: string }
interface Out { a: Arena; s: SimPlayer; run(): Run | undefined; end(): string | undefined; go(to: { x: number; z: number }, pace?: number): void }
function out(piece: Piece, level: number, heard: readonly TaleId[] = HEARD): Out {
  const a = createArena(CONTINENT, 5, { start: 'continent' }), s = a.join('warrior'), from = piece.stand ?? piece.at;
  s.p.god = true; s.p.level = level; s.p.tales = { active: [], done: [...heard] }; teleportPlayer(a.zone, s.p, from.x, from.z);
  return {
    a, s, run: () => runningPieces(a.zone).find((r) => r.piece === piece), end: () => (s.messages as End[]).filter((m) => m.t === 'scene' && m.tale === piece.id && !!m.end).at(-1)?.end,
    // As fast as somebody runs, and no faster. Five times a second.
    go: (to, pace = 7) => { const dx = to.x - s.p.move.x, dz = to.z - s.p.move.z, d = Math.hypot(dx, dz), k = Math.min(d, pace * 0.2); if (d > 0.2) teleportPlayer(a.zone, s.p, s.p.move.x + (dx / d) * k, s.p.move.z + (dz / d) * k); },
  };
}
const named = (id: string): Piece => MARCHWORK.find((p) => p.id === `piece:${id}`)!;
/** Plays it to its end: `act` is what he does, five times a second. */
function play(o: Out, act?: (r: Run) => void): string | undefined { for (let i = 0; i < 900 && !o.end(); i++) { o.a.run(200); const r = o.run(); if (r) act?.(r); } return o.end(); }

describe('what happens by itself in the Highmarch', () => {
  it('has its own ground, dry, and apart from everything else that happens', () => {
    for (const m of [...MARCHWORK, ...MARCHSIDE]) { expect(waterAt(m.at.x, m.at.z), m.id).toBeNull(); for (const q of REALM_PIECES) if (q !== m && MARCHWORK.some((w) => w === m || w === q)) expect(Math.hypot(q.at.x - m.at.x, q.at.z - m.at.z), `${m.id} and ${q.id}`).toBeGreaterThan(m.r + q.r * 0.5); }
    expect(MARCHWORK.length).toBe(5); expect(MARCHSIDE.length).toBe(23);
  });
  it.each([['duchess', 21], ['yard', 22], ['long_arms', 24], ['two_gates', 25]] as const)('%s: whoever goes where the arrow points brings it to a good end, whoever stands there does not, and nothing stays behind', (id, level) => {
    for (const helps of [true, false]) {
      const o = out(named(id), level), cast = new Set<number>(), coins = o.s.p.inv.coins; let best = 0; if (!helps) teleportPlayer(o.a.zone, o.s.p, named(id).at.x, named(id).at.z + 14);
      const how = play(o, (r) => { for (const c of r.cast) cast.add(c); best = Math.max(best, r.done); if (helps && r.aim) o.go(r.aim); });
      expect(how, `${id}, ${best} done`).toBe(helps ? 'good' : 'bad'); expect(o.s.p.inv.coins).toBeGreaterThan(coins); expect(cast.size).toBeGreaterThan(5);
      o.a.run(2000); expect([...cast].filter((c) => o.a.zone.npcs.has(c))).toEqual([]);
    }
  }, 300_000);
  it('third_verse: whoever steps aside is told what was wrong with the song, and whoever stays put is told sorry', () => {
    for (const steps of [true, false]) {
      const o = out(named('third_verse'), 23); let side = 1;
      expect(play(o, (r) => { if (!steps || !r.aim) return; if (Math.hypot(r.aim.x - o.s.p.move.x, r.aim.z - o.s.p.move.z) < 5) { if (Math.hypot(o.s.p.move.x - named('third_verse').at.x, o.s.p.move.z - named('third_verse').at.z) > 16) side = -side; o.go({ x: o.s.p.move.x + side * 6, z: o.s.p.move.z }); } }), String(steps)).toBe(steps ? 'good' : 'bad');
      expect(o.s.p.hp).toBe(o.s.p.stats.maxHp);
    }
  }, 240_000);
  it('is for whoever has heard of it, and is of the level', () => {
    for (const m of MARCHWORK) for (const [l, h] of [[14, HEARD], [35, HEARD], [23, []]] as const) { const o = out(m, l, h); o.a.run(3000); expect(o.run(), `${m.id} at ${l}`).toBeUndefined(); }
  }, 60_000);
});
