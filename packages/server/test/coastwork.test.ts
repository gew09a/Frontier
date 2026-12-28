// What happens by itself on the Skerrow coast: played through by somebody who does what the board says, and by somebody who only stands there.
import { CONTINENT, contSlope, holdOn, onFoot, planOf, regionAt, waterAt, type TaleId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { COASTSIDE } from '../src/world/realm/pieces/coastside.ts';
import { COASTWORK } from '../src/world/realm/pieces/coastwork.ts';
import { runningPieces, tryPiece, type Piece, type Run } from '../src/world/vale/pieces.ts';

installRealLand();
const tale = (...x: string[]): TaleId[] => x.map((n) => `tale:skerrow:${n}` as TaleId), HEARD = tale('stones', 'two_sails', 'rum', 'what_time');
interface End { t: string; tale?: string; end?: string }
interface Out { a: Arena; s: SimPlayer; run(): Run | undefined; end(): End | undefined; go(to: { x: number; z: number }, pace?: number): void }
function out(piece: Piece, level: number, heard: readonly TaleId[] = HEARD): Out {
  const a = createArena(CONTINENT, 5, { start: 'continent' }), s = a.join('warrior'), from = piece.stand ?? piece.at;
  s.p.god = true; s.p.level = level; s.p.tales = { active: [], done: [...heard] }; teleportPlayer(a.zone, s.p, from.x, from.z);
  return {
    a, s, run: () => runningPieces(a.zone).find((r) => r.piece === piece), end: () => (s.messages as End[]).filter((m) => m.t === 'scene' && m.tale === piece.id && !!m.end).at(-1),
    // As fast as somebody runs, and no faster. `run` is called five times a second.
    go: (to, pace = 6) => { const dx = to.x - s.p.move.x, dz = to.z - s.p.move.z, d = Math.hypot(dx, dz), k = Math.min(d, pace * 0.2); if (d > 0.2) teleportPlayer(a.zone, s.p, s.p.move.x + (dx / d) * k, s.p.move.z + (dz / d) * k); },
  };
}
const named = (id: string): Piece => COASTWORK.find((p) => p.id === `piece:${id}`)!;
/** Plays it to its end: `act` is what he does, five times a second. */
function play(o: Out, act?: (r: Run) => void): string | undefined { for (let i = 0; i < 900 && !o.end(); i++) { o.a.run(200); const r = o.run(); if (r) act?.(r); } return o.end()?.end; }

describe('what happens by itself on the Skerrow coast', () => {
  it('stands on its own ground: dry, level, in the country, and away from everything else that happens', () => {
    const feet = onFoot('skerrow'), from = { x: COASTSIDE[0]!.at.x, z: COASTSIDE[0]!.at.z }, walk = feet.walk(from);
    for (const m of [...COASTSIDE, ...COASTWORK]) {
      const { x, z } = m.at; expect(regionAt(x, z), m.id).toBe('skerrow');
      if (m.id !== 'piece:postbag') { expect(waterAt(x, z), m.id).toBeNull(); expect(contSlope(x, z), m.id).toBeLessThan(0.55); expect(walk(x, z), m.id).toBeLessThan(4000); }
      // Nobody waits for one inside a fort, or in the middle of a camp.
      expect(holdOn(x, z, 25), m.id).toBeNull(); if (COASTSIDE.includes(m)) expect(planOf('skerrow')!.spawns.filter((c) => Math.hypot(c.x - x, c.z - z) < 30).length, m.id).toBe(0);
      for (const q of REALM_PIECES) if (q !== m) expect(Math.hypot(q.at.x - x, q.at.z - z), `${m.id} and ${q.id}`).toBeGreaterThan(60);
    }
    expect(new Set(REALM_PIECES.map((p) => p.id)).size).toBe(REALM_PIECES.length);
  }, 120_000);
  it.each([['fresh', 18], ['postbag', 18], ['nobody', 21]] as const)('%s: whoever goes where the arrow points brings it to a good end, whoever stands there does not, and nothing stays behind', (id, level) => {
    for (const helps of [true, false]) {
      const o = out(named(id), level), cast = new Set<number>(), at = { x: o.s.p.move.x + 9, z: o.s.p.move.z }; let best = 0;
      const how = play(o, (r) => { for (const c of r.cast) cast.add(c); best = Math.max(best, r.done); if (helps && r.aim) o.go(r.aim, id === 'nobody' ? 4 : 6); else if (!helps && r.step === 0) o.go(at, 7); });
      expect(how, `${id}, ${best} done`).toBe(helps ? 'good' : 'bad'); expect(cast.size).toBeGreaterThan(4);
      o.a.run(2000); expect([...cast].filter((c) => o.a.zone.npcs.has(c))).toEqual([]);
    }
  }, 240_000);
  it('is for whoever has heard of it, and is of the level', () => {
    for (const m of COASTWORK) for (const [l, h] of [[10, HEARD], [30, HEARD], [20, []]] as const) { const o = out(m, l, h); o.a.run(3000); expect(o.run(), `${m.id} at ${l}`).toBeUndefined(); }
  }, 120_000);
  it('is found by whoever asks for it in the chat, which lets only letters through', () => {
    for (const m of [...COASTSIDE, ...COASTWORK]) { const name = m.id.slice(6); const o = out(m, 20); expect(tryPiece(o.a.zone, o.s.p, name.replaceAll('_', '')), name).toMatch(/it begins/); }
  }, 120_000);
  it('is over when the ship has come in', () => {
    for (const id of ['postbag', 'nobody']) { const o = out(named(id), 21, [...HEARD, ...tale('lit')]); o.a.run(3000); expect(o.run(), id).toBeUndefined(); }
  }, 60_000);
});
