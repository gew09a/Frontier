import { PLACES, contSlope, planOf, resolveCollisions, taleCoins, taleXp, waterAt, PEOPLE, type Goods, type PersonId, type PlaceId } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import { far, keepUp, leaves, look, meeting as told, on, speak, type Line } from '../../vale/meeting.ts';
import { crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { squareOf, type P } from './road.ts';

/**
 * What happens in Hollowdown to whoever is there, and has something in it for him to do: a tollman who has brought a door, a parish that has got into
 * the wind, and three old men who are one short. Nobody is struck in any of them, and one can walk on.
 */
const place = (id: string): P => { const { x, z } = PLACES[`hollowdown:${id}` as PlaceId]; return { x, z }; };
const person = (id: string): P => planOf('hollowdown')!.people.get(`hollowdown:${id}` as PersonId) ?? PEOPLE[`hollowdown:${id}` as PersonId];
const part = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const here = (p: PlayerEntity): boolean => p.level >= 9 && p.level <= 20;
const pays = (goods: Goods): Piece['pay'] => (p, how) => { const l = Math.min(p.level, 15); return how === 'good' ? { xp: taleXp(l, 0.7), coins: taleCoins(l, 0.6), goods } : { xp: taleXp(l, 0.25), coins: 0 }; };
const isFree = (zone: Zone, p: P, r = 0.6): boolean => dist(resolveCollisions(zone.collision, p.x, p.z, r), p) < 0.05 && !waterAt(p.x, p.z) && contSlope(p.x, p.z) < 0.6;
/** The nearest spot to this one where somebody can stand, looked for in rings. */
function freeNear(zone: Zone, at: P, r = 0.6, most = 12): P {
  for (let d = 0; d <= most; d++) for (let i = 0; i < Math.max(1, d * 5); i++) { const a = (i / Math.max(1, d * 5)) * Math.PI * 2, p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }; if (isFree(zone, p, r)) return p; }
  return at;
}

// ── Between Wethercross and the hedges: a toll ──────────────────────────────────

/** They have pulled down his bar. He has brought what he had at home. */
const ROUNDS = 3, AHEAD_M = 4.4, PAST_M = 7.5;
const YOU_WENT_ROUND = ['That\'s ROUND! You can\'t go ROUND! It\'s a DOOR!', 'There! Now it\'s here! It\'s ALWAYS been here!', 'I can do this all day! I can\'t. It\'s oak.'] as const;
const LETS_IN: readonly Line[] = [['You\'re stopping? Nobody stops.', 2800], ['Well. Then I open it. Like that. After you.', 3200], ['That\'s the nicest anybody\'s been, all week. No, you keep the penny. You\'ll want it for the way back.', 4800]];
const doors = new WeakMap<Run, { at: P; yaw: number; rounds: number }>();
/** The way he is going, or the way he looks. */
const ahead = (p: PlayerEntity, m: number): P => ({ x: p.move.x + Math.sin(p.move.yaw) * m, z: p.move.z + Math.cos(p.move.yaw) * m });
const KNOCK: Piece = told({
  roams: true, id: 'knock', title: 'A Door in the Open', body: 'cutthroat', name: 'A Tollman Without a Bar', comes: 'Somebody is running after you with a front door on his back', meant: here, r: 70,
  get at() { return part(squareOf('hollowdown', 'wethercross'), place('long_hedges'), 0.5); },
  beside(zone, run, e) {
    const s = doors.get(run), stands = s && (run.step === 3 || run.step === 4), x = stands ? s.at.x : e.move.x - Math.sin(e.move.yaw) * 0.42, z = stands ? s.at.z : e.move.z - Math.cos(e.move.yaw) * 0.42, yaw = stands ? s.yaw + (run.step === 4 && run.last ? 1.25 : 0) : e.move.yaw;
    const door = extrasOf(zone, run, 'door')[0] ?? extra(zone, run, 'carried_door', '', x, z, yaw, 'door');
    door.move.x = x; door.move.z = z; door.move.yaw = yaw; lift(zone, door, zone.collision.height(x, z) + (stands ? 0 : 0.32)); zone.grid.update(door);
  },
  tick(m) {
    const { zone, run, e, p, age } = m, s = doors.get(run) ?? { at: { x: e.move.x, z: e.move.z }, yaw: 0, rounds: 0 }; doors.set(run, s);
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (!speak(m, [['One penny!', 1800], ['They\'ve had my bar down. So I\'ve brought the door. From home.', 3400]])) return null; run.of = ROUNDS; return on(m, 2, 'He is getting in front of you');
      case 2: {
        // Wherever one is going, that is where the door is.
        const to = freeNear(zone, ahead(p, AHEAD_M), 0.5, 3);
        if (!stepTo(zone, e, to, Math.max(6.8, p.spd + 3)) && age < 6000) return null;
        s.at = { x: e.move.x, z: e.move.z }; s.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
        const side = freeNear(zone, { x: s.at.x + Math.cos(s.yaw) * 1.05, z: s.at.z - Math.sin(s.yaw) * 1.05 }, 0.4, 2); e.move.x = side.x; e.move.z = side.z; look(e, p.move); lift(zone, e, zone.collision.height(side.x, side.z)); zone.grid.update(e);
        if (s.rounds > 0) says(zone, e, YOU_WENT_ROUND[s.rounds - 1]!);
        return on(m, 3, 'A door. Stand still before it, or go round');
      }
      case 3:
        look(e, p.move); run.aim = s.at;
        if (dist(p.move, s.at) > PAST_M) {
          run.done = ++s.rounds;
          if (s.rounds < ROUNDS) return on(m, 2, 'He is getting in front of you again');
          says(zone, e, 'Go on, then. You might have KNOCKED.'); run.last = 'He is carrying it home again. They will want to know where it has been.'; return on(m, 5);
        }
        if (age > 100_000) return 'bad';
        return p.spd < 0.5 && dist(p.move, s.at) < 5.5 && age > 2400 ? (run.of = 0, on(m, 4, 'He did not think that anybody would')) : null;
      case 4: look(e, p.move); if (m.mem.line > 1) run.last = 'You have been let in at a door in the middle of a field. In the end he would not take the penny.'; return speak(m, LETS_IN) ? on(m, 5) : null;
      default: return leaves(m, undefined, 3.4) ? 'good' : null;
    }
  },
  end: { good: 'He is carrying it home again.', bad: 'Behind you there is a door standing in a field. Somebody is knocking on it, from the inside.' },
  share: 0.45, coins: 11, goods: { potion: 1 },
}, (level) => taleXp(Math.min(level, 15)));

// ── Out in the open, where the wind is: a parish ────────────────────────────────

/** What is on each of them, for whoever has caught it to hear. */
const LEAVES = ['That\'s the Marls! All NINE of them!', 'A christening! He bit the vicar!', 'Two weddings! Hold them apart!', 'That\'s my mother\'s hand!', 'Burials! Mind the edges!', 'That\'s only the coal. Keep it anyway!', 'That\'s me! Don\'t READ it!'] as const;
const ENOUGH = 5, CATCH_M = 2.1, GONE_M = 46, BLOWS_MS = 50_000;
const winds = new WeakMap<Run, { dx: number; dz: number }>();
/** Downhill and away from water, where one can run after them. */
function windAt(zone: Zone, at: P): { dx: number; dz: number } {
  let best = { dx: 0, dz: 1 }, most = -Infinity;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), n = [6, 12, 18, 24, 30, 36].reduce((k, d) => k + (isFree(zone, { x: at.x + dx * d, z: at.z + dz * d }, 1.4) ? 1 : 0), 0) + zone.rng() * 0.8; if (n > most) { most = n; best = { dx, dz }; } }
  return best;
}
const PARISH: Piece = {
  roams: true, id: 'piece:parish', title: 'In the Wrong Order', get at() { return part(place('home_farms'), squareOf('hollowdown', 'wethercross'), 0.35); }, r: 56, hush: 70, everyMs: 15 * 60_000, meant: (p) => here(p) && !p.self.combat,
  begin(zone, run) {
    run.text = 'The wind has got hold of somebody\'s book';
    const { at } = run.piece, w = windAt(zone, at), s = freeNear(zone, { x: at.x - w.dx * 8, z: at.z - w.dz * 8 }); winds.set(run, w);
    extra(zone, run, 'folk_farmwife', 'A Woman With Half a Book', s.x, s.z, Math.atan2(w.dx, w.dz), 'owner');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, w = winds.get(run), e = extrasOf(zone, run, 'owner')[0], people = crewOf(zone, run), flying = extrasOf(zone, run).filter((l) => run.part.get(l.id)?.startsWith('leaf:')); if (!w || !e) return 'bad';
    if (run.step === 0) {
      if (age < 1600) return null;
      says(zone, e, 'Stop them! That\'s the PARISH! That\'s everybody!'); run.of = LEAVES.length;
      LEAVES.forEach((_, i) => { const side = ((i * 5) % 7) - 3, d = 3 + (i % 3) * 3.2, x = e.move.x + w.dx * d - w.dz * side * 2.1, z = e.move.z + w.dz * d + w.dx * side * 2.1; extra(zone, run, 'loose_leaf', 'A Leaf of It', x, z, i, `leaf:${i}`); });
      return next(zone, run, 'Run after the leaves, before the wind has them over the hill'), null;
    }
    if (run.step === 1) {
      const t = zone.now / 1000, by = people[0], first = by ? [...flying].sort((a, b) => far(a, by) - far(b, by))[0] : undefined; run.aim = first ? { x: first.move.x, z: first.move.z } : null; if (by) look(e, by.move);
      for (const l of flying) {
        const i = Number(run.part.get(l.id)!.slice(5)), who = people.find((p) => far(p, l) < CATCH_M);
        if (who) { run.done++; says(zone, e, LEAVES[i]!); run.cast.delete(l.id); run.part.delete(l.id); removeEntity(zone, l.id); continue; }
        // It comes in gusts: a leaf lies still for a moment, and then it is off again.
        const gust = Math.max(0, Math.sin(t * 0.85 + i * 1.7)), step = (0.35 + gust * 5.2) * 0.1, wob = Math.sin(t * 2.3 + i * 2) * 0.09 * (0.3 + gust);
        l.move.x += w.dx * step - w.dz * wob; l.move.z += w.dz * step + w.dx * wob; l.move.yaw += gust * 0.35; l.spd = 0; lift(zone, l, zone.collision.height(l.move.x, l.move.z) + 0.12 + gust * (0.9 + (i % 3) * 0.35)); zone.grid.update(l);
        if (dist(l.move, run.piece.at) > GONE_M) { run.cast.delete(l.id); run.part.delete(l.id); removeEntity(zone, l.id); }
      }
      if (flying.length > 0 && age < BLOWS_MS) return null;
      run.aim = null; const good = run.done >= ENOUGH; says(zone, e, good ? 'I\'ll never get them back in order. He\'s buried on this one. And then he\'s born. And here he\'s getting married.' : 'That was the whole of Easter.');
      return next(zone, run, good ? 'She is putting them back into the book' : 'She is looking after them'), null;
    }
    if (by(e, people)) look(e, by(e, people)!.move);
    if (run.step === 2 && age > 5200) { says(zone, e, run.done >= ENOUGH ? 'I think I\'ll leave it.' : 'Well. They\'ve got out for once.'); return next(zone, run), null; }
    return run.step === 3 && age > 3200 ? (run.done >= ENOUGH ? 'good' : 'bad') : null;
  },
  end: { good: 'In that parish one is buried first now, and born after that, and then one gets married. It ends very well.', bad: 'There is a hawthorn over there with a wedding in it.' },
  pay: pays({ stew: 1, potion: 1 }),
};
const by = (e: NpcEntity, people: readonly PlayerEntity[]): PlayerEntity | undefined => [...people].sort((a, b) => far(a, e) - far(b, e))[0];

// ── Before the abbey: three old men who are one short ───────────────────────────

/** Ding, dang, dong, and then it is one's own turn. One pulls a bell with one's whole weight, and since there is no bell they do it with that. */
const BEAT_MS = 820, BEATS = 5, ROUNDS_MOST = 14, WANTED = 6, EARLY_MS = 380, LATE_MS = 620, HOP_MS = 520, HOP_M = 0.62, COAT_M = 3.2;
const RINGERS = [['folk_farmer', 'The Treble', 'Ding!'], ['folk_fisher', 'The Second', 'Dang!'], ['folk_carter', 'The Third', 'Dong!']] as const;
interface Peal { from: number; rung: number; aloft: Set<number>; hit: number; missed: number; row: readonly P[]; yaw: number }
const peals = new WeakMap<Run, Peal>();
const AT_HIT: Readonly<Record<number, readonly [who: number, text: string]>> = { 1: [2, 'That\'s it! That\'s where he came in!'], 3: [1, 'You\'re flat. So was he.'], 5: [0, 'Don\'t stop now. Don\'t ANYBODY stop.'] };
const TENOR: Piece = {
  id: 'piece:tenor', title: 'Ding, Dang, Dong', get at() { return part(squareOf('hollowdown', 'staithe'), person('withy'), 0.62); }, r: 40, hush: 60, everyMs: 15 * 60_000, meant: (p) => p.level >= 11 && p.level <= 20 && !p.self.combat,
  begin(zone, run) {
    run.text = 'Three old men are standing in a row, with room for one more';
    // In a row across the way to the water, and looking at it.
    const water = place('abbey_water'), { at } = run.piece, yaw = Math.atan2(water.x - at.x, water.z - at.z), m = freeNear(zone, at, 3), row = [0, 1, 2, 3].map((i) => freeNear(zone, { x: m.x - Math.cos(yaw) * (i - 1.5) * 1.8, z: m.z + Math.sin(yaw) * (i - 1.5) * 1.8 }, 0.45, 2));
    RINGERS.forEach(([body, name], i) => extra(zone, run, body, name, row[i]!.x, row[i]!.z, yaw, `rings:${i}`)); extra(zone, run, 'lying_coat', 'The Tenor\'s Coat', row[3]!.x + Math.sin(yaw) * 0.9, row[3]!.z + Math.cos(yaw) * 0.9, yaw, 'coat');
    peals.set(run, { from: 0, rung: -1, aloft: new Set(), hit: -1, missed: 0, row, yaw });
  },
  tick(zone, run) {
    const s = peals.get(run), age = zone.now - run.stepAt, men = [0, 1, 2].map((i) => extrasOf(zone, run, `rings:${i}`)[0]), people = crewOf(zone, run); if (!s || men.some((e) => !e)) return 'bad';
    const say = (i: number, text: string): void => says(zone, men[i]!, text), once = (k: number, after: number, i: number, text: string): void => { if (age > after && !run.part.has(-k)) { run.part.set(-k, 'said'); say(i, text); } }, coat = s.row[3]!;
    run.aim = coat;
    if (run.step === 0) {
      for (const e of men) { const p = by(e!, people); if (p) look(e!, p.move); }
      once(1, 2200, 0, 'Are you anybody\'s tenor?'); once(2, 5000, 1, 'We rang at the abbey. Forty years. We were in the Ferry, the night it went down.'); once(3, 9600, 2, 'Not him. He\'d gone on ahead, to oil it.'); once(4, 13_200, 0, 'It wants four. You stand by his coat. After the dong you JUMP.');
      if (age > 16_800) { run.of = WANTED; s.from = zone.now + 600; next(zone, run, 'Stand by the coat, and jump when it is your turn: ding, dang, dong, YOU'); for (const e of men) e!.move.yaw = s.yaw; }
      return null;
    }
    if (run.step === 1) {
      const t = zone.now - s.from, round = Math.floor(t / (BEAT_MS * BEATS)), beat = t - round * BEAT_MS * BEATS;
      if (t < 0) return null;
      men.forEach((e, i) => { const k = (beat - i * BEAT_MS) / HOP_MS, up = k >= 0 && k < 1 ? HOP_M * 4 * k * (1 - k) : 0; e!.spd = 0; lift(zone, e!, zone.collision.height(e!.move.x, e!.move.z) + up); zone.grid.update(e!); const n = round * BEATS + i; if (k >= 0 && k < 1 && s.rung < n) { s.rung = n; say(i, RINGERS[i]![2]); } });
      // His own turn: he has left the ground by his own doing, beside the coat, at about the right moment.
      for (const p of people) {
        const up = !p.move.grounded, was = s.aloft.has(p.id); if (up) s.aloft.add(p.id); else s.aloft.delete(p.id);
        if (up && !was && s.hit < round && dist(p.move, coat) < COAT_M && beat > 3 * BEAT_MS - EARLY_MS && beat < 3 * BEAT_MS + LATE_MS) { s.hit = round; s.missed = 0; run.done++; const l = AT_HIT[run.done]; if (l) say(l[0], l[1]); }
      }
      if (beat > 3 * BEAT_MS + LATE_MS + 60 && s.hit < round && !run.part.has(-100 - round)) { run.part.set(-100 - round, 'missed'); if (++s.missed % 3 === 2) say(2, s.missed < 4 ? 'Not WITH me. After me. Then jump.' : 'Never mind. We\'re used to it.'); }
      if (run.done >= WANTED || round >= ROUNDS_MOST) { for (const e of men) lift(zone, e!, zone.collision.height(e!.move.x, e!.move.z)); next(zone, run, run.done >= WANTED ? 'They have stopped. Somebody else has not' : 'They are getting their breath back'); }
      return null;
    }
    if (run.done >= WANTED) { once(20, 3400, 2, 'That\'s him.'); once(21, 6000, 1, 'He\'s early.'); once(22, 8400, 0, 'He was ALWAYS early.'); return age > 11_600 ? 'good' : null; }
    once(23, 1400, 0, 'It\'s the knees. Same time tomorrow.'); return age > 5200 ? 'bad' : null;
  },
  end: { good: 'Under the water somebody has rung the fourth. It was in very good time.', bad: 'Ding, dang, dong. They wait for a moment, each time, and then they begin again.' },
  pay: pays({ potion: 2 }),
};

export const DOWNPLAY: readonly Piece[] = [KNOCK, PARISH, TENOR];
