import { CONTINENT, planOf, regionAt, resolveCollisions, waterAt, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { extrasOf, runningPieces, tryPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { FENPLAY } from '../src/world/realm/pieces/fenplay.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';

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

describe('whoever walks about the Sallowfen on his own', () => {
  const ALONE = 5.5 * 60_000;
  /** To and fro on a dry stretch, far from everybody's own spot. */
  const strolls = (a: Arena, s: SimPlayer, from: { x: number; z: number }, ms: number, until: () => boolean): void => { a.run(ms, () => { const out = Math.floor(a.now / 9000) % 2 === 0, x = from.x + (out ? 22 : -22); s.input.yaw = Math.atan2(x - s.p.move.x, 0); if (s.walkTo(x, from.z) < 1) s.halt(); return until(); }); };
  /** A stretch of forty-four metres with nothing in the way, no water, nobody near and no event's own spot. */
  function stretch(a: Arena): { x: number; z: number } {
    const { x: cx, z: cz } = planOf('sallowfen')!.places.get('sallowfen:reedwick')!.hub!.square;
    for (let i = 0; i < 4000; i++) {
      const w = i * 2.4, r = 160 + i * 0.4, x = cx + Math.sin(w) * r, z = cz + Math.cos(w) * r;
      if (regionAt(x, z) !== 'sallowfen' || REALM_PIECES.some((p) => Math.hypot(p.at.x - x, p.at.z - z) < p.r + 60) || a.zone.safe.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 45)) continue;
      let free = true;
      for (let d = -24; d <= 24 && free; d += 2) { const o = resolveCollisions(a.zone.collision, x + d, z, 0.6); free = Math.hypot(o.x - x - d, o.z - z) < 0.02 && !waterAt(x + d, z); }
      if (free && !a.zone.grid.query(x, z, 60, []).some((e) => e.kind === 'enemy' || (e.kind === 'npc' && e.person !== null))) return { x, z };
    }
    throw new Error('no such stretch');
  }
  const goes = (level: number): { a: Arena; s: SimPlayer; at: { x: number; z: number } } => { const a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'); s.p.god = true; s.p.level = level; const at = stretch(a); teleportPlayer(a.zone, s.p, at.x, at.z); return { a, s, at }; };
  it('is looked for after a while, by somebody he has not met, and not again at once', () => {
    const { a, s, at } = goes(15), began = a.now, met: { id: string; at: number }[] = [];
    const listen = (): boolean => { for (const r of runningPieces(a.zone)) if (met.at(-1)?.id !== r.piece.id) met.push({ id: r.piece.id, at: a.now - began }); return met.length >= 2 && runningPieces(a.zone).length === 0; };
    strolls(a, s, at, 2.6 * ALONE, listen);
    expect(met, 'two of them').toHaveLength(2); expect(met[0]!.id).not.toBe(met[1]!.id);
    expect(met[0]!.at).toBeGreaterThan(ALONE - 2000); expect(met[0]!.at).toBeLessThan(ALONE + 80_000); expect(met[1]!.at - met[0]!.at).toBeGreaterThan(ALONE);
    // They come to him, and are of this country.
    for (const m of met) expect(REALM_PIECES.find((p) => p.id === m.id)).toMatchObject({ roams: true });
    expect(s.messages.filter((m): m is Scene => m.t === 'scene' && !!m.end).length).toBeGreaterThan(0);
  }, 240_000);
  it('is left in peace while he stands still, and when he is not of an age for any of them', () => {
    const one = goes(15); one.s.halt(); one.a.run(ALONE + 90_000); expect(runningPieces(one.a.zone)).toEqual([]);
    const two = goes(30); let any = false; strolls(two.a, two.s, two.at, ALONE + 90_000, () => (any ||= runningPieces(two.a.zone).length > 0)); expect(any).toBe(false);
  }, 240_000);
  it('has his pause for himself: what somebody else has just been through keeps nothing from him', () => {
    const a = createArena(CONTINENT, 7, { start: 'continent' }), one = a.join('warrior'), two = a.join('mage'), acre = REALM_PIECES.find((p) => p.id === 'piece:acre')!, chair = REALM_PIECES.find((p) => p.id === 'piece:chair')!;
    for (const s of [one, two]) { s.p.god = true; s.p.level = 14; const { x, z } = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square; teleportPlayer(a.zone, s.p, x + 900, z); }
    teleportPlayer(a.zone, one.p, acre.at.x, acre.at.z); a.run(130_000, () => a.now > 3000 && runningPieces(a.zone).length === 0);
    teleportPlayer(a.zone, two.p, chair.at.x, chair.at.z); a.run(3000);
    expect(runningPieces(a.zone).map((r) => r.piece.id)).toEqual(['piece:chair']);
  }, 240_000);
});
