import { PLACES, planOf, taleXp, type PersonId, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { far, keepUp, leaves, look, meeting as told, on, speak, type Meeting, type P } from '../../vale/meeting.ts';
import { extra, extrasOf, says, stepTo, type Piece } from '../../vale/pieces.ts';
import { roadFrom } from './road.ts';

/**
 * It is a long way from one place of Hollowdown to the next. Where people really walk there is somebody who comes up to one
 * and has something to say: half a minute, nothing to click, and one can walk on. How it goes is told in vale/meeting.ts.
 */
const meeting = (d: Omit<Meeting, 'at' | 'r'>, at: () => P): Piece => told({ ...d, get at() { return at(); }, r: 70 } as Meeting, (level) => taleXp(Math.min(level, 15)));
/** Nobody comes running after somebody who could buy the county. */
const here = (p: PlayerEntity): boolean => p.level >= 8 && p.level <= 20;
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:hollowdown:${id}`) || p.tales.active.some((t) => t.id === `tale:hollowdown:${id}`));

// ── From the milestone to Wethercross ───────────────────────────────────────────

/** He has stolen a sheep, which is what one does here. This one comes after him. */
const EWE: Piece = meeting({
  roams: true, id: 'ewe', title: 'She Followed Him Home', body: 'folk_peddler', name: 'A Thief With a Sheep', comes: 'A man is hurrying towards you. A sheep is hurrying after him',
  meant: here,
  beside(zone, run, e, p) {
    const ewe = extrasOf(zone, run, 'ewe')[0] ?? extra(zone, run, 'sheep', '', e.move.x - Math.sin(e.move.yaw) * 3, e.move.z - Math.cos(e.move.yaw) * 3, e.move.yaw, 'ewe');
    // After him, and for a moment after somebody better.
    const to = run.step === 3 ? p : e, d = far(ewe, to);
    if (d > 2) stepTo(zone, ewe, to.move, Math.max(3, Math.min(8.5, d * 1.4))); else look(ewe, to.move);
  },
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['You! Do you want a sheep?', 2600], ['I stole her on Thursday. I\'ve taken her back twice.', 3600], ['She comes AFTER me. I\'ve a name to think of.', 2600]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'It\'s all right! She doesn\'t like him either!'); run.last = 'Behind you somebody is explaining himself to a sheep.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'She is looking at you') : null;
      case 3: look(e, p.move); if (speak(m, [['She\'s looking at you. She\'s never looked at ME like that.', 3600], ['Have this. It\'s what I got for her, the first time.', 3200], ['Now I\'m going to run. Don\'t let on.', 2600]])) return on(m, 4, 'He is running'); return null;
      default: return leaves(m, undefined, 6.8) ? 'good' : null;
    }
  },
  end: { good: 'He has a good start. She is in no hurry. She knows where he lives.', bad: 'They have gone over the hill, one after the other.' },
  share: 0.3, coins: 24,
}, () => roadFrom('wethercross', 'milestone', 390));

// ── From High Fold over to the White Ewe ────────────────────────────────────────

/** Lucian Frye is measuring the hill. Somebody has to be at the other end of it. */
const TAPE: Piece = meeting({
  id: 'tape', title: 'The Other End', body: 'folk_farmer', name: 'A Man Holding a Tape', comes: 'Somebody is coming towards you with one arm held out',
  meant: (p) => here(p) && (p.level >= 10 || did(p, 'man_with_tape')),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['You couldn\'t take this a moment?', 2600], ['It\'s the end of a tape. There\'s a gentleman on the other end.', 3600], ['"Stand there," he said. That was Sunday.', 2400]])) return on(m, 2, 'Take the end of it, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'No, no! It\'s only that my nose itches!'); run.last = 'He has taken it in the other hand.'; return on(m, 4); }
        return p.spd < 0.5 && far(e, p) < 5 && age > 2600 ? on(m, 3, 'You have the end of a tape') : null;
      case 3: look(e, p.move); if (speak(m, [['Oh, that\'s my ARM. I\'d been wondering.', 3000], ['There! Did you feel that? He pulled. Then he\'s got his number.', 3800], ['Or a sheep\'s walked into it. It\'s mostly that.', 3200], ['I\'ll have it back now. I said I\'d stand there.', 2400]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'Ninety paces, and a person. It will be in the book.', bad: 'He is standing there again. He said that he would.' },
  share: 0.3, coins: 12, goods: { might: 1 },
}, () => { const plan = planOf('hollowdown')!, f = plan.people.get('hollowdown:frye' as PersonId)!, h = plan.places.get('hollowdown:high_fold')!.hub!.square, k = 200 / Math.hypot(h.x - f.x, h.z - f.z); return { x: f.x + (h.x - f.x) * k, z: f.z + (h.z - f.z) * k }; });

// ── From Wethercross down to Nether Staithe ─────────────────────────────────────

/** Piers Lannock has asked Dawnhold for men, and has filled in the form. This is what they had. */
const MEN: Piece = meeting({
  roams: true, id: 'men', title: 'The Men', body: 'folk_reeve', name: 'A Clerk From Dawnhold', comes: 'Somebody in good shoes is hurrying after you',
  meant: (p) => here(p) && (p.level >= 10 || did(p, 'downriver', 'chandler')),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Nether Staithe has asked for men.', 2800], ['There\'s a form for it. "Number of men required."', 3200], ['I\'m the men.', 2200]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'I\'ll put that the road was busy!'); run.last = 'She is writing you down. There is no column for it.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'She is looking at your boots') : null;
      case 3: look(e, p.move); if (speak(m, [['You\'ve been in a fight. Is that... do the men do that?', 3600], ['I do a very clear hand. I thought that it might be that sort of men.', 3800], ['They gave me this, for whoever\'s in charge. I should think that\'s you.', 3400]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'The men have arrived, and would like to know where the men are to sleep.', bad: 'The men have gone on by themselves.' },
  share: 0.3, coins: 18, goods: { potion: 2 },
}, () => roadFrom('wethercross', 'staithe', 300));

// ── From Nether Staithe over to the Sexton's boy at Pennyfield ──────────────────────────────────────

/** The boglings sit in rows, and look down the river (Joan Keel has seen it). One has come out late, and there is somebody standing there. */
const PEW: Piece = meeting({
  id: 'pew', title: 'Move Along a Little', body: 'bogling', name: 'Something Wet', comes: 'Something small and wet is coming after you, quite politely',
  meant: (p) => here(p) && (p.level >= 10 || did(p, 'churchgoers')),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Hmmm.', 2400], ['Hmm-hmm?', 2200]])) return on(m, 2, 'It wants to stand next to you'); return null;
      case 2:
        // Beside him, and looking where he looks.
        if (far(e, p) > 9) { says(zone, e, 'Hm!'); run.last = 'It has moved up one, to make room for the next.'; return on(m, 4); }
        if (far(e, p) > 2) keepUp(zone, e, p); else { e.spd = 0; e.move.yaw = p.move.yaw; }
        return p.spd < 0.5 ? (age > 5000 ? on(m, 3, 'It is looking where you are looking') : null) : (run.stepAt = zone.now, null);
      case 3: e.move.yaw = p.move.yaw; if (speak(m, [['Hmmmmm.', 2600], ['HMMMMMMM.', 3000], ['Hm.', 1800]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'There is a wet penny in your hand. You seem to have been in church.', bad: 'It has found somebody else to stand next to.' },
  share: 0.35, coins: 1, goods: { potion: 1 },
}, () => { const a = planOf('hollowdown')!.places.get('hollowdown:staithe')!.hub!.square, b = planOf('hollowdown')!.people.get('hollowdown:wilmot' as PersonId)!; return { x: a.x + (b.x - a.x) * 0.35, z: a.z + (b.z - a.z) * 0.35 }; });

// ── From Wethercross out to the gallows ─────────────────────────────────────────

/** The Host is one short in the row, and he is a long way off on one boot (hue.ts). The sergeant has an inspection, and Pennygate is only over the hill. */
const TWENTY: Piece = meeting({
  roams: true, id: 'twenty', title: 'Twenty', body: 'host_levy', name: 'A Sergeant With a List', comes: 'A sergeant of the Host is waving at you. He has nothing in the other hand but a pencil',
  meant: (p) => here(p) && p.level >= 10,
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Halt! Are you anybody?', 2600], ['There\'s an inspection at four, and I\'ve got nineteen.', 3400], ['You needn\'t STAY. You\'ve only to be counted.', 2800]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'Nineteen and a BUSH, then!'); run.last = 'He is putting a hat on a bush.'; return on(m, 4); }
        return p.spd < 0.5 && age > 2800 ? on(m, 3, 'You are being counted') : null;
      case 3: look(e, p.move); if (speak(m, [['Eighteen. Nineteen.', 2800], ['TWENTY.', 2600], ['Oh, that\'s lovely. It hasn\'t come out since the spring.', 3400], ['There\'s a day\'s pay in it. We\'re robbers, not cheats.', 2800]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'By the books of the Host you have served for one day, with distinction.', bad: 'It is nineteen again.' },
  share: 0.35, coins: 31,
}, () => { const { x, z } = PLACES['hollowdown:gallows_rise' as PlaceId]; return { x, z }; });

export const ROADSIDE: readonly Piece[] = [EWE, TAPE, MEN, PEW, TWENTY];
