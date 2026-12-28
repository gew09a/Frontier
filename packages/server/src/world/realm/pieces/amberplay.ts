import { contSlope, resolveCollisions, taleCoins, taleXp, waterAt, type Goods } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { amberSpot } from './amberways.ts';
import type { P } from './road.ts';

/**
 * What happens on the Amberveldt to whoever is there, and wants something of him: five people standing in a line before nothing, sparks which want
 * stamping out twice, and a horse who has never won. Nobody is struck in any of them, and one can walk on.
 */
const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const pays = (goods: Goods): Piece['pay'] => (p, how) => { const l = Math.min(p.level, 30); return how === 'good' ? { xp: taleXp(l, 0.75), coins: taleCoins(l, 0.6), goods } : { xp: taleXp(l, 0.25), coins: 0 }; };
const isFree = (zone: Zone, p: P, r = 0.6): boolean => gap(resolveCollisions(zone.collision, p.x, p.z, r), p) < 0.05 && !waterAt(p.x, p.z) && contSlope(p.x, p.z) < 0.6;
/** The nearest spot to this one where somebody can stand, looked for in rings. */
function freeNear(zone: Zone, at: P, r = 0.6, most = 10): P {
  for (let d = 0; d <= most; d++) for (let i = 0; i < Math.max(1, d * 5); i++) { const a = (i / Math.max(1, d * 5)) * Math.PI * 2, p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }; if (isFree(zone, p, r)) return p; }
  return at;
}
/** From here, the way on which most is free, so many metres to one side only, or to both. */
function clearWay(zone: Zone, from: P, metres: number, both = false): { dx: number; dz: number } {
  let best = { dx: 0, dz: 1 }, most = -1;
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * (both ? 1 : 2), dx = Math.sin(a), dz = Math.cos(a); let n = 0; for (let s = both ? -metres : 2; s <= metres; s += 2) if (isFree(zone, { x: from.x + dx * s, z: from.z + dz * s }, 1)) n++; if (n > most) { most = n; best = { dx, dz }; } }
  return best;
}
const nearest = (people: readonly PlayerEntity[], at: P): PlayerEntity | undefined => [...people].sort((a, b) => gap(a.move, at) - gap(b.move, at))[0];
const turnTo = (e: NpcEntity, at: P): void => { e.spd = 0; e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };
const whoIsHere = (zone: Zone, run: Run): PlayerEntity | undefined => nearest([...zone.players.values()].filter((q) => q.state !== 'dead'), run.piece.at);

// ── Between the Ricks and the Long Wait: a line before nothing ──────────────────

const LINE = 5, STEP_M = 1.9, MOVES_MS = 5200, IN_LINE_M = 1.7, OUT_MS = 5200;
const LINERS = ['folk_farmer', 'folk_farmwife', 'folk_carter', 'folk_child', 'folk_miner'] as const;
const FRONT = ['Oh. Well! No, I shan\'t say. You\'ll see.', 'Is that all? Is that ALL? Oh, that\'s lovely.', 'I\'ll just have one more. No? No. Quite right.', 'It\'s bigger than I THOUGHT!', 'Worth it. Every minute of it. Good evening.'] as const;
interface Line { head: P; dx: number; dz: number; gone: number; out: number; late: boolean }
const lines = new WeakMap<Run, Line>();
const QUEUE: Piece = {
  id: 'piece:whatfor', title: 'What Is It For?', get at() { return amberSpot('whatfor'); }, r: 40, hush: 58, everyMs: 15 * 60_000, meant: (p) => p.level >= 25 && p.level <= 32 && !p.self.combat,
  begin(zone, run) {
    run.text = 'Out there five people are standing in a line. There is nothing at the end of it'; const p = whoIsHere(zone, run), m = p?.move ?? run.piece.at, w = clearWay(zone, m, 18), head = freeNear(zone, { x: m.x + w.dx * 16, z: m.z + w.dz * 16 }, 1);
    LINERS.forEach((body, i) => extra(zone, run, body, i === LINE - 1 ? 'The Last One' : '', head.x - w.dx * STEP_M * i, head.z - w.dz * STEP_M * i, Math.atan2(w.dx, w.dz), `in:${i}`)); lines.set(run, { head, dx: w.dx, dz: w.dz, gone: 0, out: 0, late: false });
  },
  tick(zone, run) {
    const l = lines.get(run), people = crewOf(zone, run), age = zone.now - run.stepAt; if (!l) return 'bad';
    const spot = (i: number): P => ({ x: l.head.x - l.dx * STEP_M * i, z: l.head.z - l.dz * STEP_M * i }), man = (i: number): NpcEntity | undefined => extrasOf(zone, run, `in:${i}`)[0];
    /** So many are still before one. The late one, if there is one, has got in between. */
    const mine = LINE - l.gone + (l.late ? 1 : 0), at = spot(mine), p = nearest(people, at);
    for (let i = l.gone; i < LINE; i++) { const e = man(i); if (e) { if (gap(e.move, spot(i - l.gone)) > 0.2) stepTo(zone, e, spot(i - l.gone), 1.7); else { e.spd = 0; e.move.yaw = Math.atan2(l.dx, l.dz); } } }
    if (l.late) { const e = extrasOf(zone, run, 'late')[0]; if (e) { if (gap(e.move, spot(LINE - l.gone)) > 0.2) stepTo(zone, e, spot(LINE - l.gone), 3.4); else { e.spd = 0; e.move.yaw = Math.atan2(l.dx, l.dz); } } }
    for (const e of extrasOf(zone, run, 'done')) stepTo(zone, e, { x: e.move.x + l.dz * 9, z: e.move.z - l.dx * 9 }, 2.6);
    if (run.step === 0) { run.aim = at; const e = man(LINE - 1); if (age > 2600 && !run.part.has(-1) && e) { run.part.set(-1, 'a'); says(zone, e, 'Are you with us? Then you\'re after me.'); } if (age > 3200 && p && gap(p.move, at) < IN_LINE_M) { run.of = LINE; l.out = zone.now; next(zone, run, 'You are in it. Keep your place, and move up when they do'); } return age > 45_000 ? 'bad' : null; }
    if (run.step === 1) {
      run.aim = at; const inLine = !!p && gap(p.move, at) < IN_LINE_M + 0.6; if (inLine) l.out = zone.now;
      // Whoever leaves his place has left it. Somebody has been waiting for that, and is very polite about it.
      if (zone.now - l.out > OUT_MS) {
        if (l.late) return next(zone, run, 'You have lost your place'), void (run.step = 9), null;
        l.late = true; l.out = zone.now + 2500; const s = freeNear(zone, { x: at.x - l.dz * 9, z: at.z + l.dx * 9 }), e = extra(zone, run, 'folk_grocer', 'Somebody Who Was Not Standing There', s.x, s.z, 0, 'late'); says(zone, e, 'You weren\'t standing. So I thought.'); run.text = 'You are after her now. Keep your place'; return null;
      }
      if (age < MOVES_MS || zone.now - l.out > 1200) return null;
      const first = l.gone < LINE ? man(l.gone) : extrasOf(zone, run, 'late')[0]; if (first) { says(zone, first, l.gone < LINE ? FRONT[l.gone]! : 'It was only a short one.'); run.part.set(first.id, 'done'); }
      if (l.gone < LINE) l.gone++; else l.late = false; run.done = l.gone; run.stepAt = zone.now; l.out = zone.now;
      if (l.gone === LINE && !l.late) { run.aim = spot(0); return next(zone, run, 'There is nobody before you any more. Go up, and see'), null; }
      run.text = ['', 'Move up', 'Move up. It cannot be long now', 'Move up. One can nearly see it', 'You are next'][l.gone] ?? 'Move up'; return null;
    }
    if (run.step === 2) { const first = nearest(people, l.head); if (first && gap(first.move, l.head) < 1.6) { run.aim = null; return next(zone, run, 'It is the whole of the veldt, right out to the sky, and it is your turn'), null; } return age > 25_000 ? 'bad' : null; }
    if (run.step === 9) return 'bad';
    return age > 6500 ? 'good' : null;
  },
  end: { good: 'You have stood at the front. Behind you somebody has come up, and is asking what it is for.', bad: 'They have closed up. One cannot see where you stood.' },
  pay: pays({ swift: 1, stew: 1 }),
};

// ── On the old grass: stamp, and stamp again ────────────────────────────────────

const FIRES = 7, FOOT_M = 1.35, AGAIN_MS = 7000, LASTS_MS = 62_000, WANTED = 5;
interface Fire { id: number | null; at: P; state: 'burns' | 'glows' | 'out'; since: number }
const fires = new WeakMap<Run, Fire[]>();
const SHOUTS = ['That\'s ONE! Second stamp! They never do the SECOND STAMP!', 'It\'s only pretending! Again! AGAIN!', 'Lovely! Oh, that was lovely! I mean, well done!', 'There! Behind you! No, the other behind you!'] as const;
const STAMP: Piece = {
  id: 'piece:stamp', title: 'The Second Stamp', get at() { return amberSpot('stamp'); }, r: 44, hush: 62, everyMs: 15 * 60_000, meant: (p) => p.level >= 24 && p.level <= 31 && !p.self.combat,
  begin(zone, run) {
    run.text = 'Somebody in a helmet is hopping about in the grass, and it is smoking'; const m = whoIsHere(zone, run)?.move ?? run.piece.at, w = clearWay(zone, m, 14), at = freeNear(zone, { x: m.x + w.dx * 11, z: m.z + w.dz * 11 });
    extra(zone, run, 'folk_sergeant', 'A Fire Watch of One', at.x, at.z, Math.atan2(m.x - at.x, m.z - at.z), 'watch');
    fires.set(run, Array.from({ length: FIRES }, (_, i) => { const a = i * 2.4 + 0.6, d = 4 + (i % 3) * 3.6; return { id: null, at: freeNear(zone, { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }, 0.7, 5), state: 'burns' as const, since: 0 }; }));
  },
  tick(zone, run) {
    const all = fires.get(run), e = extrasOf(zone, run, 'watch')[0], people = crewOf(zone, run), age = zone.now - run.stepAt; if (!all || !e) return 'bad';
    const by = nearest(people, e.move), show = (f: Fire, i: number, y: number): void => { const o = extrasOf(zone, run, `fire:${i}`)[0] ?? extra(zone, run, 'heath_fire', '', f.at.x, f.at.z, i, `fire:${i}`); f.id = o.id; lift(zone, o, zone.collision.height(f.at.x, f.at.z) + y); zone.grid.update(o); };
    if (run.step === 0) { if (by) turnTo(e, by.move); if (age < 1800) return null; all.forEach((f, i) => show(f, i, 0)); says(zone, e, 'You! With the boots! Stamp on it! And then WAIT, and stamp AGAIN!'); run.of = FIRES; return next(zone, run, 'Stamp them out. What only glows gets up again: stamp twice'), null; }
    if (run.step === 1) {
      all.forEach((f, i) => {
        if (f.state === 'out') return;
        const foot = people.some((p) => p.move.grounded && gap(p.move, f.at) < FOOT_M);
        if (f.state === 'burns' && foot) { f.state = 'glows'; f.since = zone.now; show(f, i, -0.62); if (!run.part.has(-2 - (i % 4))) { run.part.set(-2 - (i % 4), 'a'); says(zone, e, SHOUTS[i % 4]!); } }
        // Glowing: whoever steps off it and on again has done it. Whoever goes away finds it burning.
        else if (f.state === 'glows') { if (foot && run.part.get(-20 - i) === 'off') { f.state = 'out'; run.part.delete(-20 - i); show(f, i, -8); run.done++; } else if (!foot && zone.now - f.since > 500) run.part.set(-20 - i, 'off'); if (f.state === 'glows' && zone.now - f.since > AGAIN_MS) { f.state = 'burns'; run.part.delete(-20 - i); show(f, i, 0); } }
      });
      const left = all.filter((f) => f.state !== 'out'), who = by ?? null, first = who ? [...left].sort((a, b) => gap(a.at, who.move) - gap(b.at, who.move))[0] : undefined; run.aim = first ? first.at : null;
      const goal = [...left].sort((a, b) => gap(a.at, e.move) - gap(b.at, e.move))[0]; if (goal) { if (gap(goal.at, e.move) > 2.1) stepTo(zone, e, goal.at, 2.4); else turnTo(e, goal.at); }
      if (left.length > 0 && age < LASTS_MS) return null;
      run.aim = null; all.forEach((f, i) => { if (f.state !== 'out') show(f, i, -8); }); const good = run.done >= WANTED;
      says(zone, e, good ? 'Out. All of it. Was I shouting? I was shouting. I\'ve never been so happy.' : 'It\'s gone under. That\'s worse. That\'s how the last one started.'); return next(zone, run, good ? 'He is writing it down, and his pencil shakes' : 'He has his hand flat on the ground'), null;
    }
    if (by) turnTo(e, by.move); return age > 5200 ? (run.done >= WANTED ? 'good' : 'bad') : null;
  },
  end: { good: '"Seven. Attended. Extinguished. TWICE." He has underlined it, and torn the paper.', bad: 'He is walking away with small steps, and listens at every one.' },
  pay: pays({ potion: 2 }),
};

// ── On the way to the Straight: he has never won ────────────────────────────────

const RACE_M = 46, BEHIND_MS = 9000;
interface Race { from: P; to: P; wait: number }
const races = new WeakMap<Run, Race>();
const RACE: Piece = {
  id: 'piece:race', title: 'He Has Never Won', get at() { return amberSpot('race'); }, r: 46, hush: 66, everyMs: 15 * 60_000, meant: (p) => p.level >= 27 && p.level <= 33 && !p.self.combat,
  begin(zone, run) {
    run.text = 'A boy is leading an old horse up to a line in the grass, and is waving to you'; const m = whoIsHere(zone, run)?.move ?? run.piece.at, w = clearWay(zone, m, RACE_M / 2 + 4, true), from = freeNear(zone, { x: m.x - (w.dx * RACE_M) / 2, z: m.z - (w.dz * RACE_M) / 2 }, 1), to = freeNear(zone, { x: m.x + (w.dx * RACE_M) / 2, z: m.z + (w.dz * RACE_M) / 2 }, 1), yaw = Math.atan2(to.x - from.x, to.z - from.z);
    extra(zone, run, 'mount_horse_black', 'Lightning', from.x, from.z, yaw, 'horse'); extra(zone, run, 'folk_child', 'A Boy, With Lightning', from.x + w.dz * 2.4, from.z - w.dx * 2.4, yaw, 'boy'); extra(zone, run, 'tally_post', '', to.x, to.z, 0, 'post'); races.set(run, { from, to, wait: 0 });
  },
  tick(zone, run) {
    const r = races.get(run), horse = extrasOf(zone, run, 'horse')[0], boy = extrasOf(zone, run, 'boy')[0], people = crewOf(zone, run), age = zone.now - run.stepAt; if (!r || !horse || !boy) return 'bad';
    const dx = (r.to.x - r.from.x) / RACE_M, dz = (r.to.z - r.from.z) / RACE_M, along = (p: P): number => (p.x - r.from.x) * dx + (p.z - r.from.z) * dz, line = { x: r.from.x - dz * 2.4, z: r.from.z + dx * 2.4 }, p = nearest(people, run.step === 0 ? line : horse.move);
    if (run.step === 0) {
      run.aim = line; if (p) turnTo(boy, p.move);
      if (age > 2000 && !run.part.has(-1)) { run.part.set(-1, 'a'); says(zone, boy, 'He\'s called Lightning. He\'s thirty. Would you race him? He\'s never won.'); }
      if (age > 6200 && !run.part.has(-2)) { run.part.set(-2, 'a'); says(zone, boy, 'I\'d not ask you to do anything. I\'m only SAYING. He\'s never won.'); }
      if (age > 6800 && p && gap(p.move, line) < 2.6) { says(zone, boy, 'Ready? GO!'); run.aim = r.to; return next(zone, run, 'To the post. He has never won. He is thirty'), null; }
      return age > 45_000 ? 'bad' : null;
    }
    if (run.step === 1) {
      run.aim = r.to; const him = along(horse.move), left = RACE_M - him; if (p) turnTo(boy, horse.move);
      // He goes as he can: he trots, and has to look round, and forgets what it was, and goes on.
      const thinks = (him > 14 && him < 17 && r.wait < 1) || (him > 30 && him < 33 && r.wait < 2);
      if (thinks && !run.part.has(-10 - r.wait)) run.part.set(-10 - r.wait, String(zone.now));
      const since = Number(run.part.get(-10 - r.wait) ?? 0); if (thinks && zone.now - since < 2300) turnTo(horse, p?.move ?? r.from); else { if (thinks) r.wait++; stepTo(zone, horse, r.to, 4.6); }
      if (p && along(p.move) > RACE_M - 1.4 && left > 2) { says(zone, boy, 'Oh.'); turnTo(horse, r.from); return next(zone, run, 'You have won'), void (run.step = 8), null; }
      if (left < 2) { says(zone, boy, 'He\'s WON! He\'s WON! Did you SEE him?'); r.wait = zone.now; return next(zone, run, 'He has won. Go and tell him so'), null; }
      return age > 60_000 ? 'bad' : null;
    }
    if (run.step === 2) { if (p) turnTo(horse, p.move); stepTo(zone, boy, { x: r.to.x + dz * 2, z: r.to.z - dx * 2 }, 5.4); if (p && gap(p.move, horse.move) < 3.4) { run.aim = null; return next(zone, run, 'He is looking at you, and then at the post, and then at you'), null; } return zone.now - r.wait > BEHIND_MS * 2 ? 'bad' : null; }
    if (run.step === 8) return age > 4200 ? 'bad' : null;
    if (age > 1200 && !run.part.has(-3)) { run.part.set(-3, 'a'); says(zone, boy, 'He says that you were very good. He says that you\'re not to mind.'); } if (p) turnTo(horse, p.move);
    return age > 5600 ? 'good' : null;
  },
  end: { good: 'He is walking home, and lifts his feet as he has not done for a long time. The boy has to run.', bad: 'He was only looking at the view, the boy says. He could have, if he had liked.' },
  pay: pays({ swift: 2, might: 1 }),
};

export const AMBERPLAY: readonly Piece[] = [QUEUE, STAMP, RACE];
