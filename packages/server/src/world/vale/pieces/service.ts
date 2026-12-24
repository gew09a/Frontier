import { ENEMIES, VALE_PEOPLE, valeWork } from '@frontier/shared';
import { createEnemy, type NpcEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { calls, crewOf, extra, extrasOf, liesDown, next, runningPieces, says, type Piece, type Run } from '../pieces.ts';

/**
 * The evening service at the Barrowfield. The dead of the nearest rows get up and stand, each over his own stone, and
 * wait. Brother Cassian reads the names, and whoever goes and stands beside the one he has read lets him lie down again.
 * Somebody who is called and finds nobody there takes it badly.
 */
const NAMES = ['Aldous', 'Peter Tanner', 'Will Tanner', 'Nan, From the Mill', 'Edric Marrin', 'Sam Hallam', 'Joan Pike', 'Hob the Drummer'] as const;
/** He never had a name for this one. */
const LAST = 'Nobody Knows', ASKED = 'And you. I\'m sorry. I never had your name.';
const { x: X, z: Z } = VALE_PEOPLE.cassian;
const STONES = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ({ x: 206.5 + c * 7.2 + (r % 2) * 2, z: -152 - r * 6.4 })));
const BESIDE_M = 2.3, CALLED_MS = 11_000, PAUSE_MS = 1700, ENOUGH = 6, UP_MS = 420;

/** In another order than they stand in, and the nameless one last. */
const order = (n: number): number => [4, 0, 7, 2, 5, 1, 6, 3, 8][n]!;
const nameOf = (i: number): string => NAMES[i] ?? LAST;
const dead = (zone: Zone, run: Run, i: number): NpcEntity | undefined => extrasOf(zone, run).find((e) => e.name === nameOf(i) && e.state !== 'dead');

/** He has shut the book. */
const EATING = 9;

export const SERVICE: Piece = {
  id: 'piece:service', title: 'The Evening Service', at: { x: 211, z: -157 }, r: 36, hush: 46, everyMs: 12 * 60_000,
  meant: (p) => p.tales.done.includes('tale:barrows'),
  begin(zone, run) { run.text = 'A bell, and nobody at the rope'; calls(zone, 'cassian', 'That\'s the bell. Stay close, if you would. They always want to know who you are.'); },
  tick(zone, run) {
    const age = zone.now - run.stepAt, n = Number(run.part.get(0) ?? 0);
    for (const e of extrasOf(zone, run, 'down')) if (zone.now > Number(run.part.get(-e.id) ?? Infinity)) { run.cast.delete(e.id); removeEntity(zone, e.id); }
    const lay = (e: NpcEntity): void => { liesDown(run, e); run.part.set(-e.id, String(zone.now + 4000)); };
    // Somebody has banged on the pot, a stone's throw from here. Two calls at once is one too many, and he knows which of them he would follow.
    if (run.step !== EATING && runningPieces(zone).some((r) => r.piece.id === 'piece:supper')) {
      for (const e of extrasOf(zone, run)) if (e.state !== 'dead') lay(e);
      calls(zone, 'cassian', 'Is that supper? Go on, then. I\'ll do the names at the table.');
      run.aim = null; run.last = 'They have gone in to supper. The names can wait until the plates are down.';
      next(zone, run, 'They can smell it'); run.step = EATING; return null;
    }
    switch (run.step) {
      case EATING: return age > 4500 ? 'good' : null;
      // One after the other, each over his own stone, looking at the fire.
      case 0: {
        const up = extrasOf(zone, run).length;
        if (up < STONES.length) { if (age > 4200 + up * UP_MS) { const s = STONES[up]!; extra(zone, run, up === STONES.length - 1 ? 'wight' : 'skeleton', nameOf(up), s.x, s.z, Math.atan2(X - s.x, Z - s.z), 'stands'); } return null; }
        if (age > 9500) { run.of = STONES.length; next(zone, run, 'Stand beside the one he calls'); run.stepAt = zone.now - PAUSE_MS; }
        return null;
      }
      // He reads a name.
      case 1: {
        if (age < PAUSE_MS) return null;
        if (n >= STONES.length) { next(zone, run); run.step = 3; return null; }
        const i = order(n);
        const who = dead(zone, run, i); run.aim = who ? { x: who.move.x, z: who.move.z } : null;
        calls(zone, 'cassian', i < NAMES.length ? `${nameOf(i)}.` : ASKED);
        next(zone, run, i < NAMES.length ? `He is calling ${nameOf(i)}` : 'He has no name for the last one');
        return null;
      }
      // Somebody comes, or nobody does.
      case 2: {
        const i = order(n), e = dead(zone, run, i), by = e && crewOf(zone, run).find((p) => Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < BESIDE_M);
        if (!e) { run.part.set(0, String(n + 1)); next(zone, run); run.step = 1; return null; }
        if (by) { e.move.yaw = Math.atan2(by.move.x - e.move.x, by.move.z - e.move.z); says(zone, e, i < NAMES.length ? 'Here.' : 'That\'s all right. It was a long time ago.'); lay(e); run.aim = null; run.done++; run.part.set(0, String(n + 1)); next(zone, run, 'Stand beside the one he calls'); run.step = 1; return null; }
        if (age < CALLED_MS) return null;
        // Two hundred years, and then nobody comes.
        run.aim = null;
        says(zone, e, 'I was here. I was HERE.');
        run.cast.delete(e.id); removeEntity(zone, e.id);
        const foe = createEnemy(zone.nextId(), ENEMIES[i === NAMES.length ? 'wight' : 'skeleton'], 6, e.move.x, e.move.z, e.move.yaw, 0, null, zone.collision);
        addEntity(zone, foe); foe.awakeUntil = zone.now + 60_000;
        // Whoever is left of them when the prayer is over lies down with the others.
        run.cast.add(foe.id);
        run.part.set(0, String(n + 1)); next(zone, run, 'Stand beside the one he calls'); run.step = 1;
        return null;
      }
      default: if (age > 1200 && age < 1300) calls(zone, 'cassian', run.done === STONES.length ? 'All of them. I\'ve never had all of them.' : 'Rest. The harvest is in.'); return age > 5200 ? (run.done >= ENOUGH ? 'good' : 'bad') : null;
    }
  },
  end: { good: 'They are lying down again, and this time somebody was there.', bad: 'Some of them will ask again tomorrow.' },
  pay: (p, how) => ({ xp: Math.round(valeWork(Math.min(p.level, 10)) * (how === 'good' ? 0.8 : 0.4) / 5) * 5, coins: how === 'good' ? 60 : 20, goods: how === 'good' ? { potion: 2, stew: 2 } : { potion: 1, stew: 1 } }),
};
