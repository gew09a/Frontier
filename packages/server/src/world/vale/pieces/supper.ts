import { VALE_PEOPLE, resolveCollisions, valeWork } from '@frontier/shared';
import type { Zone } from '../../../sim/zone.ts';
import { calls, extra, extrasOf, liesDown, next, says, stepTo, type Piece, type Run } from '../pieces.ts';

/**
 * Supper on the Barrowfield. It has been ready for two hundred years; what was missing was somebody to say so. Whoever
 * bangs on the pot sees them come in from their rows, wipe their feet on nothing, and sit down. It begins with the pot
 * (world/vale/talk.ts), never by itself.
 */
type P = { x: number; z: number };
const COOK = 'cook', { x: X, z: Z } = VALE_PEOPLE.cook;
/** Along two benches that somebody took for firewood long ago: where they sit, and out of which row they come. */
const SEATS: readonly (P & { from: P; name: string })[] = [
  [-6.4, 3.6, -26, 14, 'Aldous'], [-3.9, 4.1, -19, 23, 'Peter Tanner'], [-1.6, 3.7, -8, 27, 'Will Tanner'], [0.9, 4.4, 12, 25, 'Sam Hallam'], [3.6, 3.9, 24, 16, 'Joan Pike'],
  [-5.2, -3.8, -24, -15, 'Edric Marrin'], [-2.7, -4.3, -14, -24, 'Hob the Drummer'], [0.2, -3.6, 3, -28, 'Somebody\'s Uncle'], [2.8, -4.2, 17, -21, 'Nan, From the Mill'], [5.3, -3.5, 27, -9, 'Nobody Knows'],
].map(([x, z, fx, fz, name]) => ({ x: X + (x as number), z: Z + (z as number), from: { x: X + (fx as number), z: Z + (fz as number) }, name: name as string }));
const PACE = 2.7, LATE_MS = 24_000, EATS_MS = 11_000, MOST_MS = 100_000;
/** What he calls, and when after the pot. */
const COOK_CALLS: readonly (readonly [number, string])[] = [[600, 'SUPPER! Boots OFF!'], [7000, 'One ladle each! ONE, Tanner!'], [13_000, 'There\'s no meat in it! There was never any meat in it!'], [19_500, 'Room at the end, Nan! Budge up, Captain!']];
const AT_TABLE = ['Is it the barley?', 'It\'s the barley!', 'It\'s HOT.', 'Pass that down.', 'I had a lid. Who had my lid?'] as const;

/** Somebody is still being kept away from the table. */
const besieged = (zone: Zone): boolean => zone.realm?.scenes.some((s) => s.tale.id === 'tale:bones' && s.goneAt === null) ?? false;

export const SUPPER: Piece = {
  id: 'piece:supper', title: 'Supper', at: { x: X, z: Z }, r: 40, stand: { x: X + 2.4, z: Z + 1.2 }, hush: 44, everyMs: Infinity,
  meant: () => false,
  begin(zone, run) { run.text = 'Forty rows, and they have all heard it'; run.aim = null; for (const [i, s] of SEATS.entries()) extra(zone, run, i === SEATS.length - 1 ? 'wight' : 'skeleton', s.name, s.from.x, s.from.z, Math.atan2(X - s.from.x, Z - s.from.z), `comes ${i}`); },
  tick(zone, run) {
    const age = zone.now - run.began, was = age - 100;
    for (const [at, text] of COOK_CALLS) if (was < at && age >= at) calls(zone, COOK, text);
    for (const [i, s] of SEATS.entries()) {
      const e = extrasOf(zone, run, `comes ${i}`)[0];
      if (!e || age < 900 + i * 420) continue;
      // A stone in the way of the bench, or a very long row: whoever is nearly there sits down where he is.
      const seat = resolveCollisions(zone.collision, s.x, s.z, 0.5), near = Math.hypot(seat.x - e.move.x, seat.z - e.move.z) < 0.7;
      if (near || age > LATE_MS || stepTo(zone, e, { x: seat.x, z: seat.z }, PACE)) { e.spd = 0; e.move.yaw = Math.atan2(X - e.move.x, Z - e.move.z); run.part.set(e.id, `sits ${i}`); run.done++; if (i % 2 === 0) says(zone, e, AT_TABLE[i / 2]!); }
    }
    const step = zone.now - run.stepAt;
    if (run.step === 0 && run.done >= SEATS.length) { next(zone, run, 'They are eating'); return null; }
    if (run.step === 1 && step > EATS_MS && (!besieged(zone) || age > MOST_MS)) { next(zone, run, 'Nobody has asked for more'); calls(zone, COOK, 'That\'s everybody. Well. That\'s everybody.'); return null; }
    // One after the other, as people get up from a table.
    if (run.step === 2) { const i = Math.floor((step - 1800) / 520), e = i >= 0 ? extrasOf(zone, run, `sits ${i}`)[0] : undefined; if (e) liesDown(run, e); return step > 1800 + SEATS.length * 520 + 3200 ? 'good' : null; }
    return age > MOST_MS + 30_000 ? 'good' : null;
  },
  end: { good: 'Forty rows, and it went round. It is very quiet on the Barrowfield.', bad: '' },
  pay: (p) => ({ xp: Math.round((valeWork(Math.min(p.level, 10)) * 0.3) / 5) * 5, coins: 0, goods: { stew: 2 } }),
};
