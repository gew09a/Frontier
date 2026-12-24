import { CONTINENT, SANDBOX, planOf, resolveCollisions, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createBot } from '../../../tests/bots/client.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { die } from '../src/sim/combat/death.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { castOf, extrasOf, runningPieces, tryPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { postAt, ramOf } from '../src/world/realm/pieces/tuesday.ts';
import { bootServer } from './helpers.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
const last = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
installRealLand();
function called(name: string, level = 8): { a: Arena; s: SimPlayer; run: Run } {
  const a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), fold = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square;
  // At level one nobody means them yet, and nothing begins by itself.
  s.p.god = true; teleportPlayer(a.zone, s.p, fold.x, fold.z + 4); a.run(1500);
  expect(runningPieces(a.zone)).toHaveLength(0);
  s.p.level = level;
  expect(tryPiece(a.zone, s.p, name)).toMatch(/begins/);
  return { a, s, run: runningPieces(a.zone).find((r) => r.piece.id === `piece:${name}`)! };
}
const put = (s: SimPlayer, a: Arena, x: number, z: number): void => { s.p.move.x = x; s.p.move.z = z; s.p.move.y = a.zone.collision.height(x, z); a.zone.grid.update(s.p); };

describe('the fourth milestone', () => {
  it('is stopped, pushed to Ilse, defended once more, and pays', () => {
    const { a, s, run } = called('fourth'), coins = s.p.inv.coins;
    const cart = () => extrasOf(a.zone, run, 'cart')[0]!, from = { x: cart().move.x, z: cart().move.z };
    a.run(9000);
    expect(Math.hypot(cart().move.x - from.x, cart().move.z - from.z), 'they draw it along').toBeGreaterThan(8);
    // One player: two of them, and none of them stronger than the player.
    expect(castOf(a.zone, run).map((e) => e.level)).toEqual([7, 7]);
    for (const e of castOf(a.zone, run)) die(a.zone, e, s.p.id);
    let second = 0;
    a.run(170_000, () => {
      if (!run.cast.size || run.step < 0) return true;
      const c = cart(); if (!c) return true;
      put(s, a, c.move.x + 1.6, c.move.z + 1);
      if (run.step === 2) for (const e of castOf(a.zone, run)) if (e.state !== 'dead' && Math.hypot(e.move.x - c.move.x, e.move.z - c.move.z) < 24) { second++; die(a.zone, e, s.p.id); }
      return false;
    });
    expect(second).toBe(2);
    expect(last(s)).toMatchObject({ title: 'The Fourth One', end: 'good' });
    expect(s.p.inv.coins).toBeGreaterThan(coins);
    expect(runningPieces(a.zone)).toHaveLength(0);
  }, 240_000);
  it('ends badly when nobody lifts a hand, and leaves nothing behind', () => {
    const { a, s } = called('fourth');
    a.run(285_000);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'The Fourth Milestone')).toEqual([]);
  }, 240_000);
});

describe('four dogs short', () => {
  it('goes in at the gate before somebody who walks behind the flock and sees to the wolves', () => {
    const { a, s, run } = called('drove', 9), h = planOf('hollowdown')!.places.get('hollowdown:high_fold')!.hub!, gate = [...h.gates].sort((p, q) => Math.hypot(p.x + 3150, p.z - 1868) - Math.hypot(q.x + 3150, q.z - 1868))[0]!;
    let tick = 0, most = 0;
    a.run(262_000, () => {
      if (run.step < 0) return true;
      const flock = extrasOf(a.zone, run, 'out'), foes = castOf(a.zone, run).filter((e) => e.state !== 'dead' && run.part.get(e.id) === 'hunts');
      most = Math.max(most, run.done);
      for (const e of foes) if (flock.some((o) => Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) < 9)) die(a.zone, e, s.p.id);
      if (!flock.length) return false;
      // Behind whoever is furthest from the gate, at a walker's pace, now on the left and now on the right.
      const back = flock.reduce((b, e) => (Math.hypot(e.move.x - gate.x, e.move.z - gate.z) > Math.hypot(b.move.x - gate.x, b.move.z - gate.z) ? e : b)), dx = back.move.x - gate.x, dz = back.move.z - gate.z, d = Math.hypot(dx, dz) || 1, w = Math.sin(++tick / 60) * 3;
      const to = { x: back.move.x + (dx / d) * 5 - (dz / d) * w, z: back.move.z + (dz / d) * 5 + (dx / d) * w }, mx = to.x - s.p.move.x, mz = to.z - s.p.move.z, m = Math.hypot(mx, mz);
      if (m > 0.3) { const step = Math.min(m, 0.36); put(s, a, s.p.move.x + (mx / m) * step, s.p.move.z + (mz / m) * step); }
      return false;
    });
    expect(run.done, `${run.done} in, text ${run.text}`).toBeGreaterThanOrEqual(13);
    expect(last(s)).toMatchObject({ title: 'Four Dogs Short', end: 'good' });
  }, 240_000);
  it('graze where they are when nobody drives them', () => {
    const { a, run } = called('drove', 9);
    a.run(12_000);
    expect(run.done).toBeLessThan(3);
    expect(extrasOf(a.zone, run, 'out').length).toBeGreaterThan(16);
  }, 120_000);
});

describe('the prisoner of Wethercross', () => {
  it('can be caught by one person on foot, tears herself away twice, and walks back in by herself', () => {
    const { a, s, run } = called('goose'), coins = s.p.inv.coins, bird = () => extrasOf(a.zone, run)[0]!;
    let grabs = 0, before = 0, off = 0, was = { ...bird().move };
    a.run(170_000, () => {
      if (run.step < 0) return true;
      const e = bird(); if (!e) return true;
      // She never leaves the town, never jumps, and never runs through a wall.
      off = Math.max(off, Math.hypot(e.move.x - was.x, e.move.z - was.z)); was = { ...e.move };
      if (run.done > before) { before = run.done; grabs++; }
      const d = Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
      s.input.yaw = Math.atan2(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
      if (d > 1.1) s.walkTo(e.move.x, e.move.z); else s.halt();
      return false;
    });
    expect(grabs).toBe(3);
    expect(off).toBeLessThan(1.2);
    expect(last(s)).toMatchObject({ title: 'At Large', end: 'good' });
    expect(s.p.inv.coins).toBeGreaterThan(coins);
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'The Prisoner')).toEqual([]);
  }, 240_000);
  it('is let go when nobody runs', () => {
    const { a, s } = called('goose');
    a.run(150_000);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'The Prisoner')).toEqual([]);
  }, 240_000);
});

describe('the man with one boot', () => {
  it('gets to Wethercross when somebody gets between them and him', () => {
    const { a, s, run } = called('hue', 9), man = () => extrasOf(a.zone, run)[0]!, from = { ...man().move };
    let struck = 0, held = false;
    a.run(210_000, () => {
      if (run.step < 0) return true;
      const m = man(); if (!m) return true;
      put(s, a, m.move.x + 1.4, m.move.z);
      held ||= run.text.startsWith('They have him');
      // Whoever lays hands on him gets something else to think about, and falls.
      for (const e of castOf(a.zone, run)) if (e.state !== 'dead' && Math.hypot(e.move.x - m.move.x, e.move.z - m.move.z) < 1.8) { struck++; die(a.zone, e, s.p.id); }
      return false;
    });
    expect(struck).toBeGreaterThanOrEqual(4);
    expect(held).toBe(true);
    expect(Math.hypot(s.p.move.x - from.x, s.p.move.z - from.z), 'he has come a long way').toBeGreaterThan(90);
    expect(last(s)).toMatchObject({ title: 'One Short', end: 'good' });
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'A Man With One Boot')).toEqual([]);
  }, 240_000);
  it('is taken back when nobody does, and nobody is hit for standing aside', () => {
    const { a, s } = called('hue', 9);
    s.p.god = false; const hp = s.p.hp;
    a.run(150_000);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect(s.p.hp).toBeGreaterThanOrEqual(hp * 0.99);
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'A Man With One Boot')).toEqual([]);
  }, 240_000);
});

describe('since tuesday', () => {
  /** In front of the post, as he sees it; and out of the way as soon as he has made up his mind. */
  const play = (steps: boolean, from?: { x: number; z: number }): { s: SimPlayer; run: Run; a: Arena; slowed: number } => {
    const { a, s, run } = called('post', 9), at = postAt(a.zone); let slowed = 0;
    if (from) { const ram = extrasOf(a.zone, run, 'ram')[0]!; ram.move.x = from.x; ram.move.z = from.z; }
    put(s, a, at.x + 6, at.z);
    a.run(185_000, () => {
      if (run.step < 0) return true;
      if (s.p.auras.some((x) => x.id === 'brute_daze')) slowed++;
      const ram = extrasOf(a.zone, run, 'ram')[0], m = ramOf(run);
      if (!ram || !m || run.step !== 1) return false;
      const dx = ram.move.x - at.x, dz = ram.move.z - at.z, d = Math.hypot(dx, dz) || 1, aside = steps && (m.does === 'warns' || m.does === 'runs') ? 3 : 0;
      put(s, a, at.x + (dx / d) * 2.6 - (dz / d) * aside, at.z + (dz / d) * 2.6 + (dx / d) * aside);
      return false;
    });
    return { a, s, run, slowed };
  };
  it('is over when he has run into the post often enough, past somebody who steps aside', () => {
    const { a, s, slowed } = play(true);
    expect(last(s)).toMatchObject({ title: 'Since Tuesday', end: 'good' });
    expect(slowed).toBe(0);
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'A Man Up a Post' || e.name === 'The Old Gentleman')).toEqual([]);
  }, 240_000);
  it('can be won from wherever he starts: he goes round a hurdle he has run into', () => {
    const { a } = called('post', 9), at = postAt(a.zone);
    const free = (p: { x: number; z: number }): boolean => { for (let k = 0; k <= 14; k++) { const x = p.x + (at.x - p.x) * (k / 18), z = p.z + (at.z - p.z) * (k / 18), q = resolveCollisions(a.zone.collision, x, z, 0.5); if (Math.hypot(q.x - x, q.z - z) > 0.2) return false; } return true; };
    // From one side in twenty-four he ran into the same thing until everybody had gone home.
    const shut = Array.from({ length: 48 }, (_, k) => (k / 48) * Math.PI * 2).map((w) => ({ x: at.x + Math.sin(w) * 9, z: at.z + Math.cos(w) * 9 })).find((p) => !free(p));
    if (shut) expect(last(play(true, shut).s)).toMatchObject({ title: 'Since Tuesday', end: 'good' });
  }, 240_000);
  it('does not get better for standing still, and nobody is hurt by it', () => {
    const { s, slowed } = play(false);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect(slowed).toBeGreaterThan(10);
    expect(s.p.hp).toBe(s.p.stats.maxHp);
  }, 240_000);
});

describe('over a real connection', () => {
  // The simulation alone does not show it: what comes along has to be told to somebody, too.
  it.each([['fourth', 'stone_cart', 1], ['goose', 'goose', 1], ['hue', 'folk_miner', 1], ['drove', 'sheep', 6], ['post', 'ram', 1]] as const)('%s is seen by whoever is there, and throws nobody out', async (name, body, n) => {
    const s = await bootServer({ zones: [SANDBOX, CONTINENT], startZone: 'continent', devCommands: true });
    try {
      const b = await createBot({ url: s.url, joinTimeoutMs: 60_000 }), before = new Set(b.entities.keys());
      b.send({ t: 'dev', cmd: { k: 'god', on: true } });
      b.send({ t: 'dev', cmd: { k: 'event', name } });
      await b.waitFor(`somebody of the ${name}`, () => [...b.entities.values()].filter((e) => !before.has(e.id) && e.d === body).length >= n, 40_000);
      // What one is told is what one sees: a man up a post is up a post, not in it.
      if (name === 'post') { const man = [...b.entities.values()].find((e) => e.n === 'A Man Up a Post'); expect(man?.h).toBeGreaterThan(1.5); }
      expect(b.closed).toBeNull();
      await b.close();
    } finally { await s.close(); }
  }, 120_000);
});
