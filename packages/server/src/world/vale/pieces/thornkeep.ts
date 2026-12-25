import { KEEP, valeWork } from '@frontier/shared';
import type { NpcEntity } from '../../../sim/entities.ts';
import { watch } from '../../townsfolk.ts';
import { crewOf, extra, extrasOf, keepBeside, liesDown, next, says, stepTo, type Piece } from '../pieces.ts';

type P = { x: number; z: number };

// ── The climb ───────────────────────────────────────────────────────────────────

const GATE: P = { x: KEEP.x + KEEP.gate[0], z: KEEP.z + KEEP.gate[1] }, FIRE: P = { x: -26, z: -167 };
const ON_THE_WAY: readonly (readonly [who: 'Hal' | 'Long Meg', text: string])[] = [
  ['Hal', 'Vane says we\'re to walk with you. He says we\'re not to say it was him.'], ['Long Meg', 'Two years I\'ve slept under this hill. I\'ve never seen the top of it.'],
  ['Hal', 'Is it always this quiet?'], ['Long Meg', 'No. It\'s us. They\'re listening.'], ['Hal', 'My gran used to say he\'d get up if I didn\'t eat my crusts.'], ['Long Meg', 'And did you?'], ['Hal', 'No.'],
];
const AT_THE_GATE: readonly (readonly [who: 'Hal' | 'Long Meg', text: string])[] = [['Long Meg', 'That\'s us. Somebody\'s got to hold the door.'], ['Hal', 'If you\'re not out by dark, we\'re coming in.'], ['Long Meg', 'We\'re not.'], ['Hal', 'We might.']];
const WORD_MS = 5200, GATE_WORD_MS = 2600, SHOT_MS = 1700, /** Of what a watchman at a gate does. */ SHARE = 0.34, /** So long at the gate, and they say what they have to say, fight or no fight. */ AT_GATE_MS = 8000;

/** Two of the watch come along, as far as the gate. */
export const CLIMB: Piece = {
  id: 'piece:climb', title: 'The Climb', at: { x: -20, z: -192 }, r: 52, everyMs: 14 * 60_000,
  meant: (p) => p.tales.active.some((t) => t.id === 'tale:king' && !(t.parts[0]! > 0)),
  begin(zone, run) {
    run.text = 'Somebody is running after you';
    extra(zone, run, 'guard', 'Hal', FIRE.x, FIRE.z, 0, 'left'); extra(zone, run, 'guard', 'Long Meg', FIRE.x + 1.6, FIRE.z + 1.2, 0, 'right');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, lead = crewOf(zone, run).sort((a, b) => Math.hypot(a.move.x - GATE.x, a.move.z - GATE.z) - Math.hypot(b.move.x - GATE.x, b.move.z - GATE.z))[0], all = extrasOf(zone, run), said = Number(run.part.get(0) ?? 0);
    const speak = (lines: typeof ON_THE_WAY, every: number): boolean => { const l = lines[said]; if (!l) return true; if (zone.now < Number(run.part.get(-1) ?? 0)) return false; const e = all.find((o) => o.name === l[0]); if (e) says(zone, e, l[1]); run.part.set(0, String(said + 1)); run.part.set(-1, String(zone.now + every)); return false; };
    for (const e of all) if (zone.now >= e.nextSwingAt) { watch(zone, e, 0, SHARE); if (e.lastCombatAt === zone.now) e.nextSwingAt = zone.now + SHOT_MS; }
    if (!lead) return null;
    if (run.step === 0) {
      for (const e of all) keepBeside(zone, e, lead, run.part.get(e.id) === 'left' ? -2 : 2, 1.8);
      const near = all.some((e) => Math.hypot(e.move.x - lead.move.x, e.move.z - lead.move.z) < 7);
      if (near && age > 1500) { run.text = 'Up to the gate'; if (!lead.self.combat) speak(ON_THE_WAY, WORD_MS); }
      const there = Math.hypot(lead.move.x - GATE.x, lead.move.z - GATE.z) < 8;
      if (!there) run.part.delete(-2); else if (!run.part.has(-2)) run.part.set(-2, String(zone.now));
      if (there && (!lead.self.combat || zone.now - Number(run.part.get(-2)) > AT_GATE_MS)) { run.part.set(0, '0'); run.part.set(-1, '0'); next(zone, run, 'They will hold the gate'); }
      return null;
    }
    for (const e of all) if (stepTo(zone, e, { x: GATE.x + (run.part.get(e.id) === 'left' ? -3 : 3), z: GATE.z + 3.4 }, 4)) e.move.yaw = 0;
    return speak(AT_THE_GATE, GATE_WORD_MS) && age > 12_000 ? 'good' : null;
  },
  end: { good: 'You did not go up there alone.', bad: 'They waited at the foot of the hill.' },
  pay: (p) => ({ xp: Math.round(valeWork(Math.min(p.level, 10)) * 0.7 / 5) * 5, coins: 50, goods: { potion: 2, might: 1 } }),
};

// ── Off duty ────────────────────────────────────────────────────────────────────

const CHAIR: P = { x: KEEP.x, z: KEEP.z - 14.4 }, DOOR: P = { x: KEEP.x, z: KEEP.z + 24 }, WATCHES_M = 3.4;
const place = (i: number): P => ({ x: KEEP.x + (i % 2 ? 3.6 : -3.6), z: KEEP.z - 7.5 + Math.floor(i / 2) * 3.4 });
const MEN = 8, FALLS_MS = 850;
const GOODBYES: Readonly<Record<number, string>> = { 0: 'Goodnight, sir.', 2: 'Goodnight.', 3: 'Is there still a Larkwell? Good.', 5: 'Goodnight.', 7: 'Two hundred years. My feet.' };

/** The king is dead, and his men come in to ask who has the watch. */
export const OFF_DUTY: Piece = {
  id: 'piece:offduty', title: 'Off Duty', at: { x: KEEP.x, z: KEEP.z - 6 }, r: 34, hush: 60, atOnce: true, everyMs: 10 * 60_000,
  meant: (p) => p.tales.active.some((t) => t.id === 'tale:king' && t.parts[0]! > 0),
  begin(_zone, run) { run.text = 'It is very quiet'; },
  tick(zone, run) {
    const age = zone.now - run.stepAt, men = extrasOf(zone, run, 'comes'), first = extrasOf(zone, run)[0], look = (e: NpcEntity, at: P): void => { e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };
    switch (run.step) {
      case 0: if (age > 4500) { for (let i = 0; i < MEN; i++) extra(zone, run, i < 2 ? 'nailed_captain' : 'skeleton', i < 2 ? 'Captain of Thornkeep' : 'Man of Thornkeep', DOOR.x + (i % 2 ? 1.1 : -1.1), DOOR.z + Math.floor(i / 2) * 1.8, Math.PI, 'comes'); next(zone, run, 'His men are coming in'); } return null;
      case 1: {
        let there = 0;
        for (const [i, e] of men.entries()) if (stepTo(zone, e, place(i), 2.3)) { there++; look(e, CHAIR); }
        if (there === MEN || age > 40_000) { if (first) says(zone, first, 'Is he gone?'); next(zone, run); }
        return null;
      }
      case 2: if (age > 2600) { if (men[1]) says(zone, men[1], 'He\'s gone.'); next(zone, run); } return null;
      case 3: if (age > 2800) { if (first) says(zone, first, 'Then who has the watch?'); next(zone, run, 'Somebody has to have the watch. Stand before the chair'); } return null;
      case 4: {
        const p = crewOf(zone, run).find((o) => Math.hypot(o.move.x - CHAIR.x, o.move.z - CHAIR.z) < WATCHES_M);
        if (p) { for (const e of men) look(e, p.move); if (first) says(zone, first, 'Thornkeep. All quiet. Nothing to report.'); run.part.set(-1, String(p.id)); next(zone, run, 'You have the watch'); }
        else if (age > 40_000) { if (first) says(zone, first, 'Nobody. That\'ll do.'); next(zone, run, 'Nobody has the watch'); }
        return null;
      }
      case 5: if (age > 3000) { const p = zone.players.get(Number(run.part.get(-1) ?? -1)); if (p) says(zone, p, 'Stand down.'); next(zone, run); } return null;
      // One after the other, from the door.
      default: {
        const gone = extrasOf(zone, run, 'down').length;
        if (gone < MEN && age > 1800 + gone * FALLS_MS) { const i = MEN - 1 - gone, e = extrasOf(zone, run)[i]; if (e) { const word = GOODBYES[MEN - 1 - i]; if (word) says(zone, e, word); liesDown(run, e); } }
        return age > 1800 + MEN * FALLS_MS + 3500 ? 'good' : null;
      }
    }
  },
  end: { good: 'The watch at Thornkeep is over. It has lasted two hundred years.', bad: 'The hall is empty.' },
  pay: (p) => ({ xp: Math.round(valeWork(Math.min(p.level, 10)) * 1.2 / 5) * 5, coins: 120, goods: { stew: 5, potion: 3 } }),
};
