import { AREAS, BRIARVALE, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { die } from '../src/sim/combat/death.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { castOf, runningPieces } from '../src/world/vale/pieces.ts';
import { setTale } from '../src/world/vale/tales.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
const scenes = (s: SimPlayer): Scene[] => s.messages.filter((m): m is Scene => m.t === 'scene');
function yard(dx = 3, dz = 6): { a: Arena; s: SimPlayer } {
  const a = createArena(BRIARVALE, 3, { start: 'briarvale' }), s = a.join('warrior');
  teleportPlayer(a.zone, s.p, AREAS.goldmeadow.x + dx, AREAS.goldmeadow.z + dz);
  s.p.god = true;
  a.run(500);
  return { a, s };
}

describe('the stampede at Goldmeadow', () => {
  it('leaves somebody alone who has done nothing about the boars yet', () => {
    const { a, s } = yard();
    a.run(20_000);
    expect(runningPieces(a.zone)).toHaveLength(0);
    expect(scenes(s)).toEqual([]);
  });

  it('comes when the boars are handed in, turns at a blow, ends with Agnes and pays once in full', () => {
    const { a, s } = yard();
    setTale(s.p, 'tale:boars', 'done');
    a.run(2000);
    expect(runningPieces(a.zone)).toHaveLength(1);
    expect(scenes(s).at(-1)).toMatchObject({ title: 'Out of Sowhollow', text: 'The ground is shaking' });
    const run = runningPieces(a.zone)[0]!, xp = s.p.self.xp, level = s.p.level, coins = s.p.inv.coins;
    let most = 0;
    a.run(60_000, () => {
      const all = castOf(a.zone, run).filter((e) => e.state !== 'dead');
      most = Math.max(most, all.length);
      // One scratch each, as soon as they reach the yard.
      for (const e of all) if (e.def.id === 'boar' && run.part.get(e.id) === 'runs' && Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) < 12) e.hp -= 1;
      return all.some((e) => e.def.id === 'old_sow' && !e.march);
    });
    expect(most).toBeGreaterThan(5);
    expect(run.done).toBe(12);
    const sow = castOf(a.zone, run).find((e) => e.def.id === 'old_sow')!;
    expect(Math.hypot(sow.move.x - AREAS.goldmeadow.x, sow.move.z - AREAS.goldmeadow.z)).toBeLessThan(40);
    die(a.zone, sow, s.p.id);
    a.run(1000);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
    expect(s.p.level > level || s.p.self.xp > xp).toBe(true);
    expect(s.p.inv.coins).toBeGreaterThan(coins);
    expect(runningPieces(a.zone)).toHaveLength(0);
    // Nothing of it stays behind, and it does not come again at once.
    expect([...a.zone.enemies.values()].filter((e) => e.slot === null && e.state !== 'dead')).toEqual([]);
    a.run(120_000);
    expect(runningPieces(a.zone)).toHaveLength(0);
  });

  it('runs through the yard when nobody does anything, and hurts nobody who only looks', () => {
    const { a, s } = yard(20, -20);
    s.p.god = false;
    setTale(s.p, 'tale:boars', 'done');
    a.run(46_000);
    const run = runningPieces(a.zone)[0]!;
    expect(run.done).toBe(0);
    expect([...run.part.values()].filter((w) => w === 'gone').length).toBeGreaterThan(8);
    expect(s.p.state).not.toBe('dead');
    a.run(150_000);
    expect(scenes(s).at(-1)?.end ?? null).not.toBe('good');
  });
});
