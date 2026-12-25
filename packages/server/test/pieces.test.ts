import { addThreatTo } from '../src/sim/combat/threat.ts';
import { AREAS, BRIARVALE, PEOPLE, SANDBOX, resolveCollisions, type ServerMsg } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createBot } from '../../../tests/bots/client.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { PIECE_NAMES } from '../src/world/vale/pieces.ts';
import { MEETINGS } from '../src/world/vale/pieces/meetings.ts';
import { bootServer } from './helpers.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { die } from '../src/sim/combat/death.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { castOf, extrasOf, runningPieces, startPiece, tellPieces, tryPiece } from '../src/world/vale/pieces.ts';
import { setTale } from '../src/world/vale/tales.ts';
import { setLevel } from '../src/sim/combat/progression.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
const scenes = (s: SimPlayer): Scene[] => s.messages.filter((m): m is Scene => m.t === 'scene');
function yard(dx = 3, dz = 6): { a: Arena; s: SimPlayer } {
  const a = createArena(BRIARVALE, 3, { start: 'briarvale' }), s = a.join('warrior');
  teleportPlayer(a.zone, s.p, AREAS.goldmeadow.x + dx, AREAS.goldmeadow.z + dz);
  s.p.god = true;
  a.run(500);
  return { a, s };
}

describe('the basket on the way to the orchard', () => {
  const way = (moves: boolean): { a: Arena; s: SimPlayer; last: () => Scene | undefined } => {
    const { a, s } = yard(); setTale(s.p, 'tale:bees', 'active', [1, 0]); teleportPlayer(a.zone, s.p, -90, 184);
    let n = 0; a.run(40_000, () => { if (moves && ++n % 20 === 0) s.walkTo(-84 + (n % 40 ? 8 : -8), 186); return scenes(s).some((m) => m.end !== undefined); });
    return { a, s, last: () => scenes(s).findLast((m) => m.end !== undefined) };
  };
  it('hums, and calms down when one stands still and says something nice', () => {
    const { a, s, last } = way(false), said = scenes(s).map((m) => m.text);
    expect(said).toContain('It sounds like a kettle. Stand still'); expect(said).toContain('"You\'ll like Harold. He\'s quiet."');
    expect(last()).toMatchObject({ title: 'Like a Kettle', end: 'good' }); expect(runningPieces(a.zone)).toHaveLength(0);
  });
  it('and says what it thinks to somebody who walks on', () => { expect(way(true).last()).toMatchObject({ title: 'Like a Kettle', end: 'bad' }); });
  it('is only for whoever has it in his hands', () => { const { a, s } = yard(); setTale(s.p, 'tale:bees', 'active', [0, 0]); teleportPlayer(a.zone, s.p, -90, 184); a.run(5000); expect(runningPieces(a.zone)).toHaveLength(0); });
});

describe('the moment an event begins', () => {
  it('waits until whoever is holding out against three waves has his hands free', () => {
    const { a, s } = yard(), { zone } = a, coat = [...zone.npcs.values()].find((e) => e.thing?.id === 'carters_coat')!;
    setTale(s.p, 'tale:assessor', 'active'); setTale(s.p, 'tale:wolves', 'active', [4, 1, 0, 0, 0, 0]);
    teleportPlayer(zone, s.p, coat.move.x + 1.2, coat.move.z + 1.2); a.run(500);
    s.do({ t: 'interact', id: coat.id }); a.run(6000);
    expect(zone.realm!.scenes).toHaveLength(1);
    // From here one hears the drum of the Count.
    teleportPlayer(zone, s.p, 0, -25); a.run(4000);
    expect(zone.realm!.scenes).toHaveLength(1); expect(runningPieces(zone).map((r) => r.piece.id)).not.toContain('piece:count');
    // The stones are laid. And nobody is called out of anything else he is holding out in, either.
    setTale(s.p, 'tale:wolves', 'active', [4, 1, 1, 0, 0, 0]); a.run(2000); expect(runningPieces(zone).map((r) => r.piece.id)).not.toContain('piece:count');
    zone.realm!.scenes.length = 0; a.run(4000);
    expect(runningPieces(zone).map((r) => r.piece.id)).toContain('piece:count');
  });
});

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

  it('shows where Agnes is, and she comes for whoever has turned one of hers round and stayed out on the track', () => {
    const { a, s } = yard();
    setTale(s.p, 'tale:boars', 'done');
    a.run(4000);
    // Out on the track, a good way from the yard, where one meets the herds.
    teleportPlayer(a.zone, s.p, -205, 229);
    const run = runningPieces(a.zone)[0]!, sowOf = () => castOf(a.zone, run).find((e) => e.def.id === 'old_sow');
    let hit = false;
    a.run(60_000, () => {
      const boar = castOf(a.zone, run).find((e) => e.def.id === 'boar' && run.part.get(e.id) === 'runs' && Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z) < 8);
      if (boar && !hit) { hit = true; addThreatTo(a.zone, boar, s.p.id, 5); }
      return (sowOf() && !sowOf()!.march) || false;
    });
    expect(hit).toBe(true);
    a.run(1000);
    const sow = sowOf()!, at = scenes(s).at(-1)!.at!;
    expect(Math.hypot(at.x - sow.move.x, at.z - sow.move.z), 'the arrow').toBeLessThan(3);
    expect(Math.hypot(sow.move.x - s.p.move.x, sow.move.z - s.p.move.z)).toBeGreaterThan(30);
    a.run(16_000);
    expect(sow.target).toBe(s.p.id);
    expect(Math.hypot(sow.move.x - s.p.move.x, sow.move.z - s.p.move.z), 'she has come').toBeLessThan(8);
  });

  it('goes on when somebody runs down the track to meet them', () => {
    const { a, s } = yard();
    setTale(s.p, 'tale:boars', 'done');
    a.run(4000);
    teleportPlayer(a.zone, s.p, AREAS.sowhollow.x + 6, AREAS.sowhollow.z - 4);
    a.run(9000);
    expect(runningPieces(a.zone)).toHaveLength(1);
    expect(scenes(s).at(-1)!.text).toBe('One blow turns a boar round');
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

  it('lets Agnes go home when nobody wants anything from her, and is off the board then', () => {
    const { a, s } = yard(20, -20); setTale(s.p, 'tale:boars', 'done'); a.run(3000);
    const run = runningPieces(a.zone)[0]!, sow = () => castOf(a.zone, run).find((e) => run.part.get(e.id) === 'agnes');
    a.run(60_000, () => !!sow() && !sow()!.march); const from = { ...sow()!.move }, stood = a.now; let gone = 0;
    a.run(60_000, () => { const e = sow(); if (e) gone = Math.hypot(e.move.x - from.x, e.move.z - from.z); return runningPieces(a.zone).length === 0; });
    expect(a.now - stood).toBeLessThan(34_000); expect(gone, 'nobody vanishes before one\'s eyes').toBeGreaterThan(35);
  });
});

/** Whoever would like to see one, now. */
function called(name: string): { a: Arena; s: SimPlayer } {
  const a = createArena(BRIARVALE, 5, { start: 'briarvale' }), s = a.join('mage');
  s.p.god = true;
  a.run(200);
  expect(tryPiece(a.zone, s.p, name)).toMatch(/it begins/);
  a.run(200);
  expect(runningPieces(a.zone)).toHaveLength(1);
  return { a, s };
}
const said = (a: Arena): string[] => a.events('say').map((e) => e.text);

describe('the count at the table', () => {
  it('comes out right when somebody stands in the gap', () => {
    const { a, s } = called('count'), run = runningPieces(a.zone)[0]!;
    a.run(75_000, () => run.step === 1);
    expect(run.step).toBe(1);
    // Everybody at his place, and the fifth is empty.
    const row = extrasOf(a.zone, run, 'levy'), gap = run.piece.at;
    expect(row).toHaveLength(8);
    for (const e of row) { const d = Math.hypot(e.move.x - gap.x, e.move.z - gap.z); expect(d).toBeGreaterThan(1.7); expect(d).toBeLessThan(9.5); }
    teleportPlayer(a.zone, s.p, gap.x, gap.z);
    a.run(30_000, () => runningPieces(a.zone).length === 0);
    expect(said(a)).toEqual(expect.arrayContaining(['One.', 'Four.', 'Five.', 'Nine.', 'Nine! Nine and correct!']));
    expect(a.events('say').find((e) => e.text === 'Five.')!.id).toBe(s.p.id);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
  });
  it('comes out wrong when nobody does, and is over all the same', () => {
    const { a, s } = called('count');
    teleportPlayer(a.zone, s.p, 4, -30);
    a.run(120_000, () => runningPieces(a.zone).length === 0);
    expect(said(a)).not.toContain('Five.');
    expect(scenes(s).at(-1)).toMatchObject({ end: 'bad' });
  });
});

describe('lanterns on the lake', () => {
  it('get stuck in the reeds where one can wade, go across at a push, and are counted on the other side', () => {
    const { a, s } = called('lanterns'), run = runningPieces(a.zone)[0]!;
    const stuck = () => extrasOf(a.zone, run).filter((e) => run.part.get(e.id)!.startsWith('stuck'));
    a.run(60_000, () => run.step === 2);
    a.run(12_000);
    expect(stuck().length).toBeGreaterThan(3);
    // Waded to each of them, and it goes on.
    const first = stuck()[0]!;
    teleportPlayer(a.zone, s.p, first.move.x + 1, first.move.z);
    a.run(600);
    expect(run.part.get(first.id)).toMatch(/^(over|there)/);
    a.run(110_000, () => { const e = stuck()[0]; if (e) teleportPlayer(a.zone, s.p, e.move.x + 1, e.move.z); return runningPieces(a.zone).length === 0; });
    expect(run.done).toBe(12);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
    expect([...a.zone.npcs.values()].some((e) => e.name === 'Tam')).toBe(false);
  });
});

describe('the evening service', () => {
  it('lets everybody lie down again beside whom somebody stands', () => {
    const { a, s } = called('service'), run = runningPieces(a.zone)[0]!;
    a.run(200_000, () => {
      if (runningPieces(a.zone).length === 0) return true;
      const name = /calling (.+)$/.exec(run.text)?.[1] ?? (/no name/.test(run.text) ? 'Nobody Knows' : null), e = name && extrasOf(a.zone, run).find((o) => o.name === name && o.state !== 'dead');
      if (e && a.now % 1000 < 50) teleportPlayer(a.zone, s.p, e.move.x + 1.2, e.move.z);
      return false;
    });
    expect(run.done).toBe(9);
    expect(said(a).filter((t) => t === 'Here.')).toHaveLength(8);
    // The arrow on the board goes from one to the next.
    expect(new Set(scenes(s).flatMap((m) => (m.at && m.at.r < 4 ? [`${m.at.x},${m.at.z}`] : []))).size).toBeGreaterThanOrEqual(8);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
    expect([...a.zone.npcs.values()].some((e) => e.name === 'Aldous')).toBe(false);
  });
  it('has somebody wake up beside whom nobody stands, and hushes those who live there only for as long as it lasts, and a moment longer', () => {
    const { a, s } = called('service'), run = runningPieces(a.zone)[0]!, wild = [...a.zone.enemies.values()].filter((e) => e.slot && !e.mild && Math.hypot(e.move.x - run.piece.at.x, e.move.z - run.piece.at.z) < 40);
    expect(wild.length).toBeGreaterThan(2);
    a.run(45_000);
    expect(wild.every((e) => e.mild)).toBe(true);
    expect(said(a)).toContain('I was here. I was HERE.');
    a.run(200_000, () => runningPieces(a.zone).length === 0);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'bad' });
    // Time to walk away, and then they are themselves again.
    expect(wild.every((e) => e.mild)).toBe(true);
    a.run(27_000);
    expect(wild.some((e) => e.mild)).toBe(false);
  });
});

describe('Thornkeep', () => {
  it('has two of the watch come along to the gate', () => {
    const { a, s } = called('climb'), run = runningPieces(a.zone)[0]!, way = [[-23, -170], [-20, -179], [-6, -191], [-8, -199], [-20, -208], [-33, -218], [-35.4, -221]] as const;
    let i = 0;
    a.run(90_000, () => { const [x, z] = way[Math.min(i, way.length - 1)]!, d = s.walkTo(x, z); s.input.yaw = Math.atan2(x - s.p.move.x, z - s.p.move.z); if (d < 2 && i < way.length) i++; if (i >= way.length) { s.halt(); return true; } return runningPieces(a.zone).length === 0; });
    s.halt();
    const two = extrasOf(a.zone, run);
    expect(two).toHaveLength(2);
    for (const e of two) expect(Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z)).toBeLessThan(12);
    a.run(60_000, () => runningPieces(a.zone).length === 0);
    expect(said(a)).toContain('We might.');
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
  });
  it('is relieved when somebody takes the watch', () => {
    const { a, s } = called('offduty'), run = runningPieces(a.zone)[0]!;
    a.run(90_000, () => run.step === 4);
    expect(run.step).toBe(4);
    teleportPlayer(a.zone, s.p, -36, -273);
    a.run(60_000, () => runningPieces(a.zone).length === 0);
    expect(a.events('say').find((e) => e.text === 'Stand down.')!.id).toBe(s.p.id);
    expect(said(a)).toEqual(expect.arrayContaining(['Is he gone?', 'Then who has the watch?', 'Two hundred years. My feet.']));
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
  });
});

describe('the stack at the Smoulder', () => {
  const heath = (): { a: Arena; s: SimPlayer } => { const a = createArena(BRIARVALE, 5, { start: 'briarvale' }), s = a.join('mage'); s.p.god = true; tryPiece(a.zone, s.p, 'stack'); a.run(300); return { a, s }; };
  it('begins for whoever has said yes to Bet, and for nobody else', () => {
    const a = createArena(BRIARVALE, 5, { start: 'briarvale' }), s = a.join('mage'); s.p.god = true;
    teleportPlayer(a.zone, s.p, AREAS.smoulder.x + 2, AREAS.smoulder.z + 1);
    a.run(5000);
    expect(runningPieces(a.zone)).toHaveLength(0);
    setTale(s.p, 'tale:crossed_out', 'ready');
    a.run(2500);
    expect(runningPieces(a.zone)[0]?.piece.id).toBe('piece:stack');
  });
  it('goes to sleep when its sparks are beaten out, each of them with one blow', () => {
    const { a, s } = heath(), run = runningPieces(a.zone)[0]!;
    let most = 0;
    a.run(90_000, () => {
      const burning = castOf(a.zone, run).filter((e) => e.state !== 'dead');
      most = Math.max(most, burning.length);
      // One blow a second, wherever the next one is.
      if (a.now % 1000 < 50 && burning[0]) damage(a.zone, snapshotAttacker(s.p), burning[0], { base: 5, coeff: 0, school: 'physical', abil: null, kind: 'direct' });
      return runningPieces(a.zone).length === 0;
    });
    expect(most).toBeGreaterThanOrEqual(3);
    expect(run.of).toBe(16);
    expect(run.done).toBe(16);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'good' });
    expect([...a.zone.enemies.values()].filter((e) => e.def.id === 'heath_fire' && e.state !== 'dead')).toEqual([]);
  });
  it('is seen from Thornkeep when nobody does anything, and lies where one can get at it', () => {
    const { a, s } = heath(), run = runningPieces(a.zone)[0]!, lay: { x: number; z: number }[] = [];
    a.run(90_000, () => { for (const e of castOf(a.zone, run)) if (!lay.some((p) => p.x === e.move.x)) lay.push({ x: e.move.x, z: e.move.z }); return runningPieces(a.zone).length === 0; });
    expect(lay.length).toBe(16);
    for (const p of lay) expect(lay.filter((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 0.5)).toEqual([]);
    expect(scenes(s).at(-1)).toMatchObject({ end: 'bad' });
    expect([...a.zone.npcs.values()].some((e) => e.name === 'Heather, Once')).toBe(false);
  });
});

describe('those who come up and speak', () => {
  /** Set down where one of them belongs, with the work behind him that leads there. */
  function out(name: string, tale: string, level = 8): { a: Arena; s: SimPlayer; said: () => string[]; end: () => Scene | undefined; at: { x: number; z: number } } {
    const piece = MEETINGS.find((m) => m.id === `piece:${name}`)!, a = createArena(BRIARVALE, 5, { start: 'briarvale' }), s = a.join('warrior'), lines: string[] = [];
    setLevel(a.zone, s.p, level); s.p.god = true; setTale(s.p, `tale:${tale}`, 'done');
    teleportPlayer(a.zone, s.p, piece.at.x, piece.at.z);
    return { a, s, at: piece.at, end: () => scenes(s).filter((m) => m.tale === piece.id && m.end).at(-1), said: () => { for (const e of a.log) if (e.e === 'say' && !lines.includes(e.text)) lines.push(e.text); return lines; } };
  }
  const until = (o: ReturnType<typeof out>, done: () => boolean, ms = 60_000): void => { o.a.run(ms, () => { o.said(); return done(); }); expect(done()).toBe(true); };

  it('come by themselves to whoever they are meant for, say it all to somebody who stands still, and pay once', () => {
    for (const [name, tale, last] of [['toll', 'quarry', 'Go on, then. Go ON. Before it gets about.'], ['firstday', 'north', 'Here. That\'s what I took yesterday. It was mine, I was practising.'], ['relief', 'sashes', 'Oh, it\'s easy to WALK. I\'d forgotten.'], ['boot', 'quarry', 'Tell you what. Have this, and tell people that I\'ve got a boot.'], ['late', 'barrows', 'I\'ve still got the key, look. You have it. Somebody ought to be able to get in.']] as const) {
      const o = out(name, tale), coins = o.s.p.inv.coins;
      until(o, () => o.end() !== undefined, 90_000);
      expect(o.said(), name).toContain(last); expect(o.end(), name).toMatchObject({ end: 'good' });
      if (name !== 'late') expect(o.s.p.inv.coins, name).toBeGreaterThan(coins);
      o.a.run(3000); expect(runningPieces(o.a.zone), name).toHaveLength(0); expect([...o.a.zone.npcs.values()].filter((e) => /^(Somebody (Small|Late Home)|A Highwayman|Host Sentry|A Man With a Boot)$/.test(e.name)), name).toEqual([]);
      // Not again at once.
      o.a.run(100_000); expect(runningPieces(o.a.zone).filter((r) => r.piece.id === `piece:${name}`), name).toHaveLength(0);
    }
  }, 120_000);
  it('let whoever walks on walk on, and have an answer to it', () => {
    for (const [name, tale, words] of [['toll', 'quarry', 'Nobody ever STOPS!'], ['relief', 'sashes', 'That\'s what the LAST one did!'], ['boot', 'quarry', 'It\'s a LEFT one!'], ['late', 'barrows', 'No. I\'ll ask at the next house.']] as const) {
      const o = out(name, tale), run = () => runningPieces(o.a.zone).find((r) => r.piece.id === `piece:${name}`), side = { n: 0 };
      until(o, () => { const r = run(), e = r && extrasOf(o.a.zone, r)[0]; if (r?.step === 2 && e && Math.hypot(e.move.x - o.s.p.move.x, e.move.z - o.s.p.move.z) < 5) { side.n++; teleportPlayer(o.a.zone, o.s.p, o.at.x + (side.n % 2 ? 14 : 0), o.at.z); } return o.end() !== undefined; }, 90_000);
      expect(o.said(), name).toContain(words); expect(o.end()!.text, name).not.toBe(MEETINGS.find((m) => m.id === `piece:${name}`)!.end.good);
    }
  }, 120_000);
  it('has somebody in a web follow one\'s steps as far as Elsbeth', () => {
    const o = out('webbed', 'spinners'), to = PEOPLE.elsbeth, p = o.s.p;
    until(o, () => {
      const r = runningPieces(o.a.zone).find((q) => q.piece.id === 'piece:webbed');
      // As somebody walks, and not as somebody is set down.
      if (r?.step === 2) { const d = Math.hypot(to.x - p.move.x, to.z - p.move.z); if (d > 3) o.s.walkTo(to.x + 1, to.z + 1); else o.s.halt(); }
      return o.end() !== undefined;
    }, 120_000);
    expect(o.said()).toContain('WHICH Tuesday?'); expect(o.said()).toContain('Martin? You\'ve been gone since Tuesday.'); expect(o.end()).toMatchObject({ end: 'good' });
  }, 60_000);
  it('get to where one is, wherever on the way that is, and do not take long to work out from where', () => {
    for (const m of MEETINGS) {
      const o = out(m.id.slice(6), 'farm'); let slow = 0, late = 0;
      for (let k = 0; k < 10; k++) {
        const a = k * 2.4, r = (k / 10) * m.r * 0.8, p = resolveCollisions(o.a.zone.collision, m.at.x + Math.sin(a) * r, m.at.z + Math.cos(a) * r, 0.5);
        teleportPlayer(o.a.zone, o.s.p, p.x, p.z); o.a.run(200);
        const from = performance.now(), run = startPiece(o.a.zone, m); slow = Math.max(slow, performance.now() - from);
        for (let i = 0; i < 80 && run.step === 0; i++) o.a.run(200);
        if (run.step !== 1 && run.step !== 2) late++;
        o.a.run(160_000, () => run.step < 0);
      }
      expect(late, `${m.id}: did not get there`).toBeLessThanOrEqual(1); expect(slow, `${m.id}: ms`).toBeLessThan(25);
    }
  }, 180_000);
  it('leave somebody alone who is fighting, or for whom they are not meant', () => {
    const o = out('relief', 'farm'); o.a.run(5000); expect(runningPieces(o.a.zone)).toHaveLength(0);
    const f = out('relief', 'sashes'); f.a.run(4000, () => { f.s.p.lastCombatAt = f.a.now; return false; }); expect(runningPieces(f.a.zone)).toHaveLength(0);
  });
});

describe('two at the same event', () => {
  const both = () => {
    const a = createArena(BRIARVALE, 5, { start: 'briarvale' }), [one, two] = [a.join('warrior'), a.join('mage')], m = MEETINGS.find((x) => x.id === 'piece:toll')!;
    for (const s of [one, two]) { s.p.god = true; teleportPlayer(a.zone, s.p, m.at.x, m.at.z); }
    a.run(300);
    startPiece(a.zone, m); a.run(1000);
    expect(runningPieces(a.zone)[0]!.crew.size).toBe(2);
    return { a, one, two, m };
  };
  it('who walks off has it no longer on the board, is not paid, and does not count for the other one; who comes back is part of it again', () => {
    const { a, one, two, m } = both(), run = runningPieces(a.zone)[0]!, coins = two.p.inv.coins;
    teleportPlayer(a.zone, two.p, m.at.x + 200, m.at.z);
    a.run(4000); expect(run.crew.size).toBe(2);
    a.run(6000); expect(run.crew.size).toBe(1); expect(scenes(two).at(-1)).toMatchObject({ tale: m.id, text: null });
    teleportPlayer(a.zone, two.p, m.at.x + 5, m.at.z);
    a.run(400); expect(run.crew.size).toBe(2); expect(scenes(two).at(-1)).toMatchObject({ title: 'Toll' });
    teleportPlayer(a.zone, two.p, m.at.x + 200, m.at.z);
    a.run(120_000, () => run.step < 0);
    expect(scenes(one).at(-1)!.end).toBeDefined(); expect(scenes(two).at(-1)).toMatchObject({ text: null }); expect(two.p.inv.coins).toBe(coins);
  });
  it('who lets it pass is not asked again after every breath, but when it comes round', () => {
    const { a, one, two, m } = both(), away = (d: number): void => { for (const s of [one, two]) teleportPlayer(a.zone, s.p, m.at.x + d, m.at.z); }, every = runningPieces(a.zone)[0]!.piece.everyMs;
    for (const s of [one, two]) { s.p.level = 6; setTale(s.p, 'tale:quarry', 'active'); }
    away(200); a.run(120_000, () => runningPieces(a.zone).length === 0); expect(runningPieces(a.zone)).toEqual([]);
    away(4); a.run(240_000); expect(runningPieces(a.zone)).toEqual([]);
    a.run(every, () => runningPieces(a.zone).length > 0); expect(runningPieces(a.zone).map((r) => r.piece.id)).toContain(m.id);
  }, 120_000);
  it('who opens the game in a second window reads there what is going on', () => {
    const { a, one } = both(), told = () => one.p.outbox.filter((m) => m.t === 'scene');
    expect(told()).toEqual([]);
    tellPieces(a.zone, one.p); expect(told()).toMatchObject([{ title: 'Toll', text: runningPieces(a.zone)[0]!.text }]);
  });
});

describe('over a real connection', () => {
  // The simulation alone does not show it: what comes along has to be told to somebody, too.
  it.each(PIECE_NAMES)('%s is seen by whoever is there, and throws nobody out', async (name) => {
    const s = await bootServer({ zones: [SANDBOX, BRIARVALE], startZone: 'briarvale', devCommands: true });
    try {
      const b = await createBot({ url: s.url, joinTimeoutMs: 30_000 });
      const before = new Set(b.entities.keys());
      b.send({ t: 'dev', cmd: { k: 'god', on: true } });
      b.send({ t: 'dev', cmd: { k: 'event', name } });
      // Nobody comes along with the bees: all one gets of it is what the board says.
      if (name === 'kettle') { await b.waitFor('the words on the board', () => b.messages.some((m) => m.t === 'scene' && m.title === 'Like a Kettle'), 25_000); expect(b.closed).toBeNull(); await b.close(); return; }
      const body = { stampede: 'boar', stack: 'heath_fire', count: 'host_levy', lanterns: 'lake_lantern', service: 'skeleton', supper: 'skeleton', climb: 'guard', offduty: 'skeleton', toll: 'burrowkin', webbed: 'folk_webbed', firstday: 'cutthroat', relief: 'host_levy', boot: 'folk_peddler', late: 'skeleton' }[name]!, come = (): number => [...b.entities.values()].filter((e) => !before.has(e.id) && e.d === body).length;
      await b.waitFor(`somebody of the ${name}`, () => come() >= (MEETINGS.some((m) => m.id === `piece:${name}`) ? 1 : name === 'climb' ? 2 : 3), 45_000);
      // On the water, as it is told to whoever looks, and not along the bottom of the lake.
      if (name === 'lanterns') { const deep = (e: { x: number; z: number }): number => -BRIARVALE.height(e.x, e.z), lit = () => [...b.entities.values()].filter((e) => e.d === body && deep(e) > 0.4); await b.waitFor('one over deep water', () => lit().length > 0, 25_000); for (const e of lit()) expect(e.h, `${e.n} over ${deep(e).toFixed(1)} m`).toBeGreaterThan(deep(e) - 0.2); }
      expect(b.closed).toBeNull();
      await b.close();
    } finally { await s.close(); }
  }, 60_000);
});
