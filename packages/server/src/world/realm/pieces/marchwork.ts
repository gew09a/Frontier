import { PLACES, contSlope, planOf, resolveCollisions, taleCoins, taleXp, waterAt, type Goods, type PersonId, type PlaceId } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { calls, crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { onGround, openGround } from './ground.ts';
import { squareOf, type P } from './road.ts';

/**
 * What happens by itself in the Highmarch and wants somebody: nine cows on their way home, a wall that is a yard higher in the morning, and what comes down when the third verse
 * is sung wrong. Nobody is struck in any of them. Two of the stones say sorry.
 */
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:highmarch:${id}`) || p.tales.active.some((t) => t.id === `tale:highmarch:${id}`));
const place = (id: string): P => { const { x, z } = PLACES[`highmarch:${id}` as PlaceId]; return { x, z }; };
const hall = (hub: string): P => squareOf('highmarch', hub);
const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const what = (run: Run, e: NpcEntity): string => run.part.get(e.id) ?? '';
const pays = (most: number, goods: Goods, less: Goods = {}): Piece['pay'] => (p, how) => { const l = Math.min(p.level, most); return how === 'good' ? { xp: taleXp(l, 0.8), coins: taleCoins(l, 0.6), goods } : { xp: taleXp(l, 0.3), coins: 16, goods: less }; };
const free = (zone: Zone, p: P): P => resolveCollisions(zone.collision, p.x, p.z, 0.6);
const once = <T>(make: () => T): (() => T) => { let v: T | undefined; return () => (v ??= make()); };
/** A line and what lies left and right of it: `along` metres from its middle, `aside` to the right. */
interface Line { mid: P; dx: number; dz: number }
const line = (from: P, to: P, k: number, aside = 0): Line => { const d = gap(from, to) || 1, dx = (to.x - from.x) / d, dz = (to.z - from.z) / d; return { mid: { x: from.x + (to.x - from.x) * k - dz * aside, z: from.z + (to.z - from.z) * k + dx * aside }, dx, dz }; };
const on = (l: Line, along: number, aside: number): P => ({ x: l.mid.x + l.dx * along - l.dz * aside, z: l.mid.z + l.dz * along + l.dx * aside });
/** So much of it is water, or too steep to walk up again. */
const rough = (l: Line, half: number, wide: number): number => { let n = 0; for (let s = -half; s <= half; s += 6) for (const k of [-wide, 0, wide]) { const p = on(l, s, k); if (waterAt(p.x, p.z)) n += 3; else if (contSlope(p.x, p.z) > 0.5) n++; } return n; };
/** Between these two, where it is best to walk: near `k` of the way, and not in a town. */
function ground(from: P, to: P, k: number, half: number, wide: number): Line {
  const towns = [...planOf('highmarch')!.places.values()].flatMap((p) => (p.hub ? [{ ...p.hub.square, r: p.hub.r }] : [])), d = gap(from, to) || 1; let best = line(from, to, k), least = Infinity;
  for (let i = 0; i < 17; i++) for (const aside of [0, 26, -26, 52, -52, 90, -90]) {
    const at = k + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 14) / d; if (at < 0.05 || at > 0.95) continue;
    const l = line(from, to, at, aside), bad = rough(l, half, wide) * 20 + towns.reduce((n, t) => n + Math.max(0, t.r + half + 14 - gap(t, l.mid)) * 8, 0) + Math.abs(at - k) * d * 0.5 + Math.abs(aside);
    if (bad < least) { least = bad; best = l; }
  }
  return best;
}

// ── On the Home Grass: nine cows, going home ────────────────────────────────────

const COWS = 9, HALF = 27, WALKS = 1.75, BESIDE_M = 6.5, STEP_M = 2.7, STOPS_M = 3.4, SHOO_M = 2.8, RUNS = 5;
const track = once((): Line => ground(place('home_grass'), hall('stanmoor'), 0.4, HALF + 6, 6));
/** Where along it they are waited for, from which side, and by whom. */
const WAITING = [[-9, -1, 'A Tolm, Not Hiding', 'She\'s OURS! It says so on her EAR!', 'Oh. She\'s with YOU? Well. She might have said.'], [9, 1, 'A Varrick, Not Hiding', 'VARRICK! No. Hang on. Whose are they TODAY?', 'I\'ll have the next lot, then. I\'ve got all night.']] as const;

export const DUCHESS: Piece = {
  id: 'piece:duchess', title: 'By Herself, With Company', get at() { return track().mid; }, r: 52, hush: 66, get stand() { return on(track(), -HALF + 6, 3); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 19 && p.level <= 28 && !p.self.combat && did(p, 'nine_cows', 'same_nine_cows'),
  begin(zone, run) {
    const t = track(), yaw = Math.atan2(t.dx, t.dz); run.text = 'A red cow has opened a gate, and is holding it for the others'; run.of = 3; run.part.set(-1, String(-HALF));
    for (let i = 0; i < COWS; i++) { const p = on(t, -HALF - i * STEP_M, i % 2 ? 0.9 : -0.5); extra(zone, run, i === 0 ? 'red_cow' : 'march_cow', i === 0 ? 'Duchess' : '', p.x, p.z, yaw, `cow:${i}`); }
  },
  tick(zone, run) {
    const t = track(), age = zone.now - run.stepAt, all = extrasOf(zone, run), crew = crewOf(zone, run), her = all.find((e) => what(run, e) === 'cow:0'), men = all.filter((e) => what(run, e).startsWith('man:')); if (!her) return 'bad';
    let s = Number(run.part.get(-1));
    for (const [i, [along, side, name, shout]] of WAITING.entries()) if (run.step === 1 && s > along - 13 && !run.part.has(-10 - i)) { const p = free(zone, on(t, along, side * 15)); run.part.set(-10 - i, 'come'); const m = extra(zone, run, 'clan_raider', name, p.x, p.z, 0, `man:${i}:comes`); says(zone, m, shout); }
    let blocked: NpcEntity | null = null;
    for (const m of men) {
      const [, n, w] = what(run, m).split(':') as [string, string, string], [along, side, , , goes] = WAITING[Number(n)]!;
      if (w === 'comes' || w === 'stands') {
        const there = stepTo(zone, m, on(t, along, side * 0.4), RUNS); if (there && w === 'comes') { run.part.set(m.id, `man:${n}:stands`); m.move.yaw = Math.atan2(-t.dx, -t.dz); }
        if (crew.some((p) => gap(p.move, m.move) < SHOO_M)) { run.part.set(m.id, `man:${n}:goes`); run.done++; says(zone, m, goes); } else blocked = m;
      } else stepTo(zone, m, on(t, along, side * 24), RUNS * 0.6);
    }
    const near = crew.some((p) => gap(p.move, her.move) < BESIDE_M), held = !!blocked && gap(blocked.move, on(t, s, 0)) < STOPS_M + 1, walks = run.step === 1 && near && !held;
    if (walks) { s += (WALKS * 2 * 50) / 1000; run.part.set(-1, String(s)); }
    for (const e of all) { const w = what(run, e); if (!w.startsWith('cow:')) continue; const i = Number(w.slice(4)), p = on(t, s - i * STEP_M, i % 2 ? 0.9 : -0.5); e.move.x = p.x; e.move.z = p.z; e.move.yaw = Math.atan2(t.dx, t.dz); e.spd = walks ? WALKS : 0; lift(zone, e, zone.collision.height(p.x, p.z)); zone.grid.update(e); }
    run.aim = run.step === 1 ? { x: (blocked ?? her).move.x, z: (blocked ?? her).move.z } : null;
    if (run.step === 0 && age > 3600) next(zone, run, 'She knows the way. She likes somebody beside her, and nobody in front');
    else if (run.step === 1 && s >= HALF) { run.done = 3; says(zone, her, 'Moo.'); next(zone, run, 'She does the last gate with her nose'); }
    else if (run.step === 2 && age > 4200) return 'good';
    return zone.now - run.began > 105_000 ? 'bad' : null;
  },
  end: { good: 'Nine, and all by herself. Tomorrow it will have been forty men, and you will not be in it.', bad: 'They have gone back to the grass. She will do it tonight, when it is quieter.' },
  pay: pays(23, { stew: 2, potion: 1 }),
};

// ── At the Old March Wall: a yard higher ────────────────────────────────────────

const STONES = 5, LIFT_M = 1.9, LAYS_M = 4.6, ROW = 1.15;
/** Where they lie: along the wall and before it. */
const LIE: readonly (readonly [number, number])[] = [[-11, 7], [9, 10], [-3, 14], [13, 3], [-15, 12]];
/** From the Ring one walks to the wall with a sheet for the mason's marks: half way there, where nobody has built anything. Nobody ever came to the end of the wall that looks at Stanmoor. */
const wall = once((): Line => { const from = hall('ring'), to = place('march_wall'); return openGround('highmarch', { x: from.x + (to.x - from.x) * 0.52, z: from.z + (to.z - from.z) * 0.52 }, to, (g) => [g.mid, onGround(g, 0, -3.3), ...LIE.map(([a, b]) => onGround(g, a, b))], 60); });
const SAYS = ['That one is good.', 'That one goes there. No. There.', 'I know that one. It was here on Monday.', 'You have it the wrong way round. So has everybody.', 'There. Now they can lean on it.'] as const;

export const YARD: Piece = {
  id: 'piece:yard', title: 'A Yard Higher', get at() { return wall().mid; }, r: 40, hush: 56, get stand() { return on(wall(), 0, 5); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 21 && p.level <= 28 && !p.self.combat && did(p, 'umpire', 'higher_wall'),
  begin(zone, run) {
    const l = wall(); run.text = 'Somebody very large is sitting before the wall, looking at the stones that lie about'; run.of = STONES;
    extra(zone, run, 'ogre', 'Somebody Large, With a Trowel', on(l, 0, -1.6).x, on(l, 0, -1.6).z, Math.atan2(-l.dz, l.dx), 'mason');
    LIE.forEach(([a, b], i) => { const p = free(zone, on(l, a, b)); extra(zone, run, 'loose_stone', '', p.x, p.z, i * 1.3, `lies:${i}`); });
  },
  tick(zone, run) {
    const l = wall(), age = zone.now - run.stepAt, all = extrasOf(zone, run), crew = crewOf(zone, run), mason = all.find((e) => what(run, e) === 'mason'), stones = all.filter((e) => what(run, e) !== 'mason'); if (!mason) return 'bad';
    const put = (e: NpcEntity, p: P, up: number): void => { e.move.x = p.x; e.move.z = p.z; lift(zone, e, zone.collision.height(p.x, p.z) + up); zone.grid.update(e); }, held = new Set(stones.map((e) => what(run, e)).filter((w) => w.startsWith('held:')).map((w) => Number(w.slice(5))));
    if (run.step === 1) for (const e of stones) {
      const [w, n] = what(run, e).split(':') as [string, string];
      if (w === 'lies') { const p = crew.find((q) => !held.has(q.id) && gap(q.move, e.move) < LIFT_M); if (p) { held.add(p.id); run.part.set(e.id, `held:${p.id}`); } }
      else if (w === 'held') {
        const p = crew.find((q) => q.id === Number(n));
        if (!p) { run.part.set(e.id, 'lies:0'); put(e, e.move, 0); continue; }
        put(e, { x: p.move.x + Math.sin(p.move.yaw) * 0.62, z: p.move.z + Math.cos(p.move.yaw) * 0.62 }, 0.72); e.move.yaw = p.move.yaw;
        if (gap(p.move, mason.move) < LAYS_M) { const k = run.done++; run.part.set(e.id, `laid:${k}`); put(e, on(l, (k % 3 - 1) * ROW + (k > 2 ? ROW / 2 : 0), -3.3), k > 2 ? 0.52 : 0); e.move.yaw = Math.atan2(-l.dz, l.dx); says(zone, mason, SAYS[k]!); }
      }
    }
    const mine = stones.find((e) => what(run, e).startsWith('held:')), lies = stones.filter((e) => what(run, e).startsWith('lies:')), first = crew[0];
    run.aim = run.step !== 1 ? null : mine ? { x: mason.move.x, z: mason.move.z } : first ? lies.map((e) => ({ x: e.move.x, z: e.move.z })).sort((a, b) => gap(a, first.move) - gap(b, first.move))[0] ?? null : null;
    if (run.step === 0 && age > 2600 && !run.part.has(-1)) { run.part.set(-1, 'said'); says(zone, mason, 'They have pulled it down again. They were singing.'); }
    if (run.step === 0 && age > 6200) next(zone, run, 'Walk up to a stone, and you have it. Take it to him');
    else if (run.step === 1 && run.done >= STONES) next(zone, run, 'He is stroking it flat with one finger');
    else if (run.step === 2 && age > 5200) return 'good';
    return zone.now - run.began > 95_000 ? 'bad' : null;
  },
  end: { good: 'It is a yard higher, and has a little shelf. He has left you half of his dinner on it.', bad: 'He will do the others himself, when it is dark. He did not say anything. There was nothing wrong with that.' },
  pay: pays(24, { stew: 2, might: 1 }, { stew: 1 }),
};

// ── On the Scarp: the third verse ────────────────────────────────────────────

const ROCKS = 8, FALLS_MS = 2500, NEXT_MS = 3300, HIGH = 26, UNDER_M = 2.3;
/** Among the rocks one is sent to turn over: up there one hears every word. */
const yard = once((): Line => openGround('highmarch', place('gale_scarp'), hall('galehold'), (g) => [g.mid, ...[-11, -5, 5, 11].flatMap((a) => [-8, 0, 8].map((b) => onGround(g, a, b)))], 90));
/** What is sung, and what comes back. */
const WRONG: readonly (readonly [string, string])[] = [
  ['"And FORTY sat them down to dine"', 'There were thirty-eight.'], ['"The bull was BIGGER than a barn"', 'It was not a big bull.'], ['"A hundred spears"', 'Eleven. One was a rake.'], ['"The falls ran RED"', 'It was jam.'],
  ['"And not a dog was heard to bark"', 'There were two dogs. They barked.'], ['"The bride wore WHITE"', 'It was blue. It had been let out.'], ['"She DROWNED!"', 'She did not.'], ['"And no man ever laughed again"', 'I heard it. It was laughing.'],
];
const SINGERS = [['folk_innkeeper', 'Third Verse, First Voice'], ['folk_farmwife', ''], ['folk_smith', '']] as const;

export const THIRD_VERSE: Piece = {
  id: 'piece:third_verse', title: 'Corrections', get at() { return yard().mid; }, r: 40, hush: 56, get stand() { return on(yard(), 3, 0); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 21 && p.level <= 28 && !p.self.combat && did(p, 'third_verse', 'was_there'),
  begin(zone, run) {
    const l = yard(); run.text = 'Three people are singing, very quietly, and looking up'; run.of = ROCKS;
    SINGERS.forEach(([body, name], i) => { const p = free(zone, on(l, -11, (i - 1) * 1.7)); extra(zone, run, body, name, p.x, p.z, Math.atan2(l.dx, l.dz), `sings:${i}`); });
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = extrasOf(zone, run), crew = crewOf(zone, run), voice = all.find((e) => what(run, e) === 'sings:0'), sent = Number(run.part.get(-1) ?? 0); let hits = Number(run.part.get(-2) ?? 0);
    for (const e of all) {
      const w = what(run, e); if (!w.startsWith('falls:')) continue;
      const [, n, since] = w.split(':') as [string, string, string], k = Math.min(1, (zone.now - Number(since)) / FALLS_MS), floor = zone.collision.height(e.move.x, e.move.z);
      lift(zone, e, floor + HIGH * (1 - k * k)); zone.grid.update(e);
      if (k < 1) continue;
      run.part.set(e.id, `lies:${n}`); run.done++;
      if (crew.some((p) => gap(p.move, e.move) < UNDER_M)) { hits++; run.part.set(-2, String(hits)); if (hits < 3) calls(zone, 'highmarch:uhl' as PersonId, 'Sorry. That was not for you.'); } else calls(zone, 'highmarch:uhl' as PersonId, WRONG[Number(n)]![1]);
    }
    const next_ = all.find((e) => what(run, e).startsWith('falls:')); run.aim = next_ ? { x: next_.move.x, z: next_.move.z } : null;
    if (run.step === 0 && age > 3800) next(zone, run, 'Something is coming down for every word that is wrong. Do not stand where the arrow points');
    else if (run.step === 1) {
      if (sent < ROCKS && age > sent * NEXT_MS) {
        const p = crew[sent % Math.max(1, crew.length)], at = p ? { x: p.move.x, z: p.move.z } : on(yard(), 0, 0);
        run.part.set(-1, String(sent + 1)); if (voice) says(zone, voice, WRONG[sent]![0]);
        extra(zone, run, 'loose_stone', '', at.x, at.z, sent, `falls:${sent}:${zone.now}`, zone.collision.height(at.x, at.z) + HIGH);
      }
      if (run.done >= ROCKS) { if (voice) says(zone, voice, hits > 3 ? 'We\'ll stop. We\'ll stop! We didn\'t know that you were COLLECTING them!' : 'That\'s all of it? Nothing for the last line?'); next(zone, run, 'It has gone quiet up there'); }
    } else if (run.step === 2 && age > 4600) return hits > 3 ? 'bad' : 'good';
    return zone.now - run.began > 75_000 ? 'bad' : null;
  },
  end: { good: 'Eight mistakes, and you have stood under none of them for long. They are writing it all down.', bad: 'He is sorry. He has said so for each of them. They were for the song.' },
  pay: pays(24, { potion: 2, swift: 1 }, { potion: 1 }),
};

export const MARCHWORK: readonly Piece[] = [DUCHESS, YARD, THIRD_VERSE];
