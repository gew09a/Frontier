import { WATER_Y, lakeAt, valeWork } from '@frontier/shared';
import type { NpcEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { calls, extra, extrasOf, lift, next, personOf, says, stepTo, type Piece, type Run } from '../pieces.ts';

/**
 * Stillmere puts a lantern on the water for everybody the lake has kept, with the name on it. They are meant to
 * go across. The wind has them in the reeds before they are out, and whoever wades in and walks up to one sends it on.
 */
type P = { x: number; z: number };
const NAMES = ['Tam', 'Perrin Reed', 'Nan Whitlock', 'Little Joss', 'Goody Marl', 'Edric Vance', 'Sarah Pell', 'Hob Tanner', 'Wil Tanner', 'Ada Crane', 'The Man in the Red Coat', 'Somebody\'s'] as const;
/** Off the village, along the reeds of the south-western shallows where one can stand, and Moll's landing on the other side. */
const OUT: P = { x: 193, z: 66 }, REEDS: readonly P[] = [{ x: 189.5, z: 83.5 }, { x: 192, z: 88 }, { x: 195.5, z: 94 }, { x: 201.5, z: 102.5 }, { x: 210, z: 104.5 }, { x: 219, z: 106 }], ACROSS: P = { x: 261, z: 92 };
const EVERY_MS = 2600, DRIFT = 1.5, PUSHED = 2.7, REACH_M = 2.6, MOST_MS = 170_000;
/** Every third goes by itself: one sees where they are meant to go. */
const goesAlone = (i: number): boolean => i % 3 === 1;
const wander = (i: number, k: number): number => Math.sin(i * 12.9 + k * 4.1) * 0.5;
/** Where it gets caught: in the water, however the shore runs. */
const caughtAt = (i: number): P => { const a = REEDS[i % REEDS.length]!, p = { x: a.x + wander(i, 1) * 3, z: a.z + wander(i, 2) * 3 }; for (let n = 0; n < 20 && lakeAt(p.x, p.z) > 0.93; n++) { p.x += (232 - p.x) * 0.03; p.z += (48 - p.z) * 0.03; } return p; };

function float(zone: Zone, run: Run, e: NpcEntity): void {
  const [what, n] = run.part.get(e.id)!.split(':') as [string, string], i = Number(n), set = (w: string): void => { run.part.set(e.id, `${w}:${n}`); };
  // On the water, not on the bed of it. How it rocks is the business of its body.
  lift(zone, e, WATER_Y + 0.02);
  if (what === 'out') { if (stepTo(zone, e, goesAlone(i) ? { x: 214, z: 66 + (i % 4) * 3 } : caughtAt(i), DRIFT, true)) set(goesAlone(i) ? 'over' : 'stuck'); }
  else if (what === 'stuck') { const p = [...run.crew].map((id) => zone.players.get(id)).find((q) => q && q.state !== 'dead' && Math.hypot(q.move.x - e.move.x, q.move.z - e.move.z) < REACH_M); if (p) set('over'); }
  else if (what === 'over' && stepTo(zone, e, { x: ACROSS.x + wander(i, 3) * 7, z: ACROSS.z + wander(i, 4) * 7 }, PUSHED, true)) { set('there'); run.done++; }
}

export const LANTERNS: Piece = {
  id: 'piece:lanterns', title: 'For the Ones It Kept', at: { x: 191, z: 90 }, r: 60, hush: 50, everyMs: 13 * 60_000,
  meant: (p) => ['tale:nets', 'tale:boglings', 'tale:lamps'].some((t) => p.tales.done.includes(t)),
  begin(zone, run) { run.text = 'A bell at the water'; calls(zone, 'hesk', 'That\'s the bell. Come down to the water, if you\'re coming.'); },
  tick(zone, run) {
    const age = zone.now - run.stepAt, lit = extrasOf(zone, run);
    for (const e of lit) float(zone, run, e);
    if (run.step === 0 && age > 5000) { run.of = NAMES.length; next(zone, run, 'A lantern for each of them'); }
    else if (run.step === 1 && age > EVERY_MS * lit.length) {
      const i = lit.length, name = NAMES[i]!; extra(zone, run, 'lake_lantern', name, OUT.x + wander(i, 5) * 3, OUT.z + wander(i, 6) * 3, 0, `out:${i}`, WATER_Y + 0.02);
      const hesk = personOf(zone, 'hesk'); if (hesk && i < 9) says(zone, hesk, `${name}.`);
      if (i === NAMES.length - 1) next(zone, run);
    }
    if (run.step >= 1 && lit.some((e) => run.part.get(e.id)!.startsWith('stuck'))) run.text = 'The reeds have them. Wade in, they only want a push';
    else if (run.step === 2) run.text = 'They are on their way';
    if (run.step === 2 && run.done === NAMES.length) { calls(zone, 'hesk', 'There. That\'s all of them over.'); next(zone, run, 'All of them are over'); }
    if (run.step === 3 && age > 4500) { calls(zone, 'moll', 'Got them. All twelve. Tell him I counted.'); return 'good'; }
    return zone.now - run.began > MOST_MS ? (run.done >= NAMES.length / 2 ? 'good' : 'bad') : null;
  },
  end: { good: 'Across the water somebody has lit a lamp, and put it out, and lit it again.', bad: 'Some of them went out in the reeds. Hesk will fetch them in the morning.' },
  pay: (p, how) => ({ xp: Math.round(valeWork(Math.min(p.level, 6)) * (how === 'good' ? 0.8 : 0.4) / 5) * 5, coins: how === 'good' ? 30 : 10, goods: how === 'good' ? { trout: 3 } : { trout: 1 } }),
};
