import { TICK_MS, VALE_PEOPLE, valeWork } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import { calls, extra, extrasOf, next, says, stepTo, type Piece, type Run } from '../pieces.ts';

/**
 * The Host comes to be counted. Eight of the levy and a sergeant march up the road to the table, fall in and sound
 * off, and there is a place empty in the row. Whoever stands in it is number five.
 */
type P = { x: number; z: number };
void TICK_MS;
const { x: X, z: Z } = VALE_PEOPLE.pym;
const ROAD: readonly P[] = [{ x: -78, z: -50.6 }, { x: -60, z: -50 }, { x: -48.7, z: -49.4 }, { x: -36, z: -46.4 }];
/** The row along the road, looking at the table. */
const PLACES = 9, EMPTY = 4, FROM: P = { x: -27.5, z: -41.4 }, TO: P = { x: -10.5, z: -36.4 };
const place = (i: number): P => ({ x: FROM.x + ((TO.x - FROM.x) * i) / (PLACES - 1), z: FROM.z + ((TO.z - FROM.z) * i) / (PLACES - 1) });
const GAP = place(EMPTY), HEAD: P = { x: -21.5, z: -44.2 };
const FACING = Math.atan2(X - GAP.x, Z - GAP.z);
const PACE = 2.6, STANDS_M = 1.7, PATIENCE = 3, SAYS_MS = 950;
const WORDS = ['One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven.', 'Eight.', 'Nine.'] as const;

const inGap = (zone: Zone, run: Run): PlayerEntity | undefined => [...run.crew].map((id) => zone.players.get(id)).find((p): p is PlayerEntity => !!p && p.state !== 'dead' && Math.hypot(p.move.x - GAP.x, p.move.z - GAP.z) < STANDS_M);
const levies = (zone: Zone, run: Run) => extrasOf(zone, run, 'levy');
const seat = (k: number): number => (k < EMPTY ? k : k + 1);

/** The wagon with the dog stands within hearing: whoever is laying stones there, or about to, is not called away. */
const atTheWagon = (p: PlayerEntity): boolean => p.tales.active.some((t) => t.id === 'tale:wolves' && (t.parts[0] ?? 0) >= 4 && (t.parts[2] ?? 0) < 1);

export const COUNT: Piece = {
  id: 'piece:count', title: 'The Count', at: { x: GAP.x, z: GAP.z }, r: 46, hush: 42, everyMs: 11 * 60_000,
  meant: (p) => !atTheWagon(p) && (p.tales.done.includes('tale:assessor') || p.tales.active.some((t) => t.id === 'tale:assessor')),
  begin(zone, run) {
    run.text = 'A drum on the western road';
    // Two by two, the sergeant in front.
    const first = ROAD[0]!;
    extra(zone, run, 'host_ganger', 'Sergeant of the Count', first.x + 3, first.z, Math.PI / 2, 'sergeant');
    for (let k = 0; k < PLACES - 1; k++) extra(zone, run, 'host_levy', 'Host Levyman', first.x - Math.floor(k / 2) * 1.9, first.z + (k % 2 ? 0.8 : -0.8), Math.PI / 2, 'levy');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, row = levies(zone, run), sergeant = extrasOf(zone, run, 'sergeant')[0];
    if (!sergeant) return 'bad';
    const yaw = (e: { move: { yaw: number } }, to: number): void => { e.move.yaw = to; };
    switch (run.step) {
      // Up the road, then each to his place.
      case 0: {
        let there = 0;
        for (const [k, e] of [sergeant, ...row].entries()) {
          const at = Number(run.part.get(-e.id) ?? 1), end = k === 0 ? HEAD : place(seat(k - 1)), aside = k === 0 ? 0 : (k % 2 ? -0.8 : 0.8), way = ROAD[at];
          if (!way) { if (stepTo(zone, e, end, PACE)) { there++; yaw(e, k === 0 ? FACING + Math.PI : FACING); } } else if (stepTo(zone, e, { x: way.x, z: way.z + aside }, PACE)) run.part.set(-e.id, String(at + 1));
        }
        if (there === row.length + 1 || age > 60_000) { calls(zone, 'pym', 'Ah. Punctual. Shall we?'); next(zone, run, 'The fifth place in the row is empty'); }
        return null;
      }
      case 1: if (age > 3800) { says(zone, sergeant, 'Levy! By the right! Sound off!'); run.done = 0; run.of = PLACES; next(zone, run); } return null;
      // One after the other. At the gap somebody has to say something.
      case 2: {
        const n = run.done;
        if (age < SAYS_MS * (n === EMPTY ? 1.6 : 1)) return null;
        if (n === PLACES) { says(zone, sergeant, 'Nine! Nine and correct!'); next(zone, run, 'Nine, and correct'); return null; }
        if (n === EMPTY) {
          const p = inGap(zone, run);
          if (p) { says(zone, p, WORDS[EMPTY]!); run.part.set(-p.id * 1000, 'counted'); run.done++; run.stepAt = zone.now; return null; }
          const tries = Number(run.part.get(0) ?? 0) + 1; run.part.set(0, String(tries));
          if (tries >= PATIENCE) { says(zone, sergeant, 'Four. Four and a hole. Right. Nobody sits down.'); next(zone, run, 'Four, and a hole'); run.step = 4; return null; }
          says(zone, sergeant, tries === 1 ? 'Five? Who\'s five? WHO IS FIVE? Again!' : 'I can hear you not being there! Again!');
          run.done = 0; run.stepAt = zone.now + 1500; run.text = 'Somebody has to be number five'; return null;
        }
        const e = row[n < EMPTY ? n : n - 1]; if (e) says(zone, e, WORDS[n]!);
        run.done++; run.stepAt = zone.now; return null;
      }
      case 3: if (age > 2600) { calls(zone, 'pym', 'That is the first time since the spring.'); next(zone, run); run.step = 5; } return null;
      case 4: if (age > 2600) { calls(zone, 'pym', 'I shall write "about nine".'); next(zone, run); } return null;
      // And away again, the way they came. What becomes of them behind the bend is nobody's business.
      default: {
        for (const [k, e] of [sergeant, ...row].entries()) if (age > k * 350) stepTo(zone, e, { x: ROAD[1]!.x - 10, z: ROAD[1]!.z + (k % 2 ? 0.8 : -0.8) }, PACE);
        if (age > 9000) { for (const e of extrasOf(zone, run)) if ([...run.crew].every((id) => { const p = zone.players.get(id); return !p || Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) > 30; })) { run.cast.delete(e.id); removeEntity(zone, e.id); } }
        return age > 9000 ? (run.done === PLACES ? 'good' : 'bad') : null;
      }
    }
  },
  end: { good: 'You are down as number five. A day\'s pay, less deductions.', bad: 'They will be at it until dark.' },
  pay: (p, how) => ({ xp: Math.round(valeWork(Math.min(p.level, 7)) * (how === 'good' ? 0.8 : 0.35) / 5) * 5, coins: how === 'good' ? 45 : 0, ...(how === 'good' ? { goods: { bread: 2 } } : {}) }),
};
