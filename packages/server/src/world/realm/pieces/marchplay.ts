import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { removeEntity } from '../../../sim/zone.ts';
import { crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece } from '../../vale/pieces.ts';
import { onGround, once, openGround, type Ground } from './ground.ts';
import { did, free, gap, hall, pays, place, what } from './marchwork.ts';
import type { P } from './road.ts';

/**
 * The second half of the walk (docs/high-hour.md): at Craghollow a place in a row that nobody closes up, and before the Ring two clans, two gates and a goat.
 * Nobody is struck in either of them.
 */
const between = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
const along = (g: Ground, p: P): { s: number; aside: number } => { const x = p.x - g.mid.x, z = p.z - g.mid.z; return { s: x * g.dx + z * g.dz, aside: z * g.dx - x * g.dz }; };

// ── Between the Shaft Head and Craghollow: water, in buckets ──────────────────────────

/** Six men, and between the third and the fourth of them room for one who had long arms. */
const STAND = [-11.2, -7.9, -4.6, 4.6, 7.9, 11.2] as const, BUCKETS = 8, ROW_MS = 1700, EVERY_MS = 2600, HELD_OUT_MS = 7000, FLIES_MS = 900, TAKE_M = 2.1, GIVE_M = 2.4, UP = 0.78;
const row = once((): Ground => openGround('highmarch', between(place('shaft_head'), hall('craghollow'), 0.69), hall('craghollow'), (g) => [-14, -9, -5, 0, 5, 9, 14].flatMap((s) => [-1.5, 2.5, 6].map((a) => onGround(g, s, a))), 90, 1.8));
const TA = ['Ta.', 'You\'re quick. He never moved his feet.', 'He just turned round. Like a gate.', 'We could close up. We\'ve all seen that we could.', 'Nobody\'s said it.', 'So we throw it over. We\'ve got it down to a drop.', 'Mostly it\'s my boots.', 'That\'s the lot. He\'d have said "Ta".'] as const;

export const LONG_ARMS: Piece = {
  id: 'piece:long_arms', title: 'He Had Long Arms', get at() { return row().mid; }, r: 60, hush: 66, get stand() { return onGround(row(), 0, 4); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 23 && p.level <= 28 && !p.self.combat && did(p, 'what_they_bought', 'not_in_the_song'),
  begin(zone, run) {
    const g = row(), yaw = Math.atan2(-g.dz, g.dx); run.text = 'Six men are handing buckets up out of a hole. In the middle of the row there is a gap, and none of them looks at it'; run.of = BUCKETS;
    STAND.forEach((s, i) => { const p = onGround(g, s, 0); extra(zone, run, 'folk_miner', i === 2 ? 'The Third Man' : i === 3 ? 'The Fifth Man' : '', p.x, p.z, yaw, `man:${i}`); });
  },
  tick(zone, run) {
    const g = row(), age = zone.now - run.stepAt, crew = crewOf(zone, run), all = extrasOf(zone, run), man = (i: number): NpcEntity | undefined => all.find((e) => what(run, e) === `man:${i}`), third = man(2), fifth = man(3); if (!third || !fifth) return 'bad';
    const buckets = all.filter((e) => !what(run, e).startsWith('man:')), of = (kind: string): NpcEntity[] => buckets.filter((e) => what(run, e).startsWith(`${kind}:`)), held = new Set(of('held').map((e) => Number(what(run, e).slice(5))));
    const put = (e: NpcEntity, p: P, up: number): void => { e.move.x = p.x; e.move.z = p.z; lift(zone, e, zone.collision.height(p.x, p.z) + up); zone.grid.update(e); };
    if (run.step === 1) {
      const last = Number(run.part.get(-1) ?? 0);
      if (zone.now - last > EVERY_MS && of('in').length === 0 && of('waits').length < 2 && run.done + of('held').length + of('waits').length < BUCKETS) { const p = onGround(g, STAND[0], 0.55); run.part.set(-1, String(zone.now)); extra(zone, run, 'carried_bucket', '', p.x, p.z, 0, `in:${zone.now}`, zone.collision.height(p.x, p.z) + UP); }
    }
    for (const e of buckets) {
      const [kind, n] = what(run, e).split(':') as [string, string], since = zone.now - Number(n);
      if (kind === 'in') { const k = Math.min(1, since / ROW_MS); put(e, onGround(g, STAND[0] + (STAND[2] - STAND[0]) * k, 0.55), UP); if (k === 1) run.part.set(e.id, `waits:${zone.now}`); }
      else if (kind === 'waits') {
        put(e, onGround(g, STAND[2] + 0.55, 0.2), UP);
        const p = crew.find((q) => !held.has(q.id) && gap(q.move, third.move) < TAKE_M);
        if (p) { held.add(p.id); run.part.set(e.id, `held:${p.id}`); } else if (since > HELD_OUT_MS) { run.part.set(e.id, `flies:${zone.now}`); if (!run.part.has(-2)) { run.part.set(-2, 'said'); says(zone, third, 'Mind! That\'s how we do it when there\'s nobody.'); } }
      } else if (kind === 'held') {
        const p = crew.find((q) => q.id === Number(n)); if (!p) { run.part.set(e.id, `waits:${zone.now}`); continue; }
        put(e, { x: p.move.x + Math.sin(p.move.yaw) * 0.55, z: p.move.z + Math.cos(p.move.yaw) * 0.55 }, UP); e.move.yaw = p.move.yaw;
        if (gap(p.move, fifth.move) < GIVE_M) { says(zone, fifth, TA[run.done]!); run.done++; run.part.set(e.id, `out:${zone.now}`); }
      } else if (kind === 'flies') { const k = Math.min(1, since / FLIES_MS); put(e, onGround(g, STAND[2] + (STAND[3] - STAND[2]) * k, 0.4), UP + 2.2 * k * (1 - k) * 2); if (k === 1) run.part.set(e.id, `over:${zone.now}`); }
      else if (kind === 'out' || kind === 'over') { const k = Math.min(1, since / ROW_MS); put(e, onGround(g, STAND[3] + (STAND[5] - STAND[3]) * k, 0.55), UP); if (k === 1) { if (kind === 'over') { run.cast.delete(e.id); removeEntity(zone, e.id); } else { const i = Number(run.part.get(-3) ?? 0); run.part.set(-3, String(i + 1)); run.part.set(e.id, 'stands:0'); put(e, onGround(g, STAND[5] + 1.5 + (i % 4) * 0.55, 0.3 + Math.floor(i / 4) * 0.6), 0); } } }
    }
    const first = crew[0], mine = first && held.has(first.id); run.aim = run.step === 1 ? { x: (mine ? fifth : third).move.x, z: (mine ? fifth : third).move.z } : null;
    if (run.step === 0 && age > 2400 && !run.part.has(-4)) { run.part.set(-4, 'said'); says(zone, third, 'It\'s come in again. It\'s only water.'); }
    if (run.step === 0 && age > 5200) next(zone, run, 'Take the bucket from the one who is holding it out, and carry it across to the next');
    else if (run.step === 1 && run.done >= BUCKETS) next(zone, run, 'They are wiping their hands. They are standing as they stood');
    else if (run.step === 2 && age > 5200) return 'good';
    return zone.now - run.began > 80_000 ? 'bad' : null;
  },
  end: { good: 'It is dry. They have gone in to their soup, and left his place as it was.', bad: 'They have thrown the rest of it across. About half got there. They are used to that.' },
  pay: pays(25, { stew: 2, potion: 1 }, { stew: 1 }),
};

// ── Before the Ring: one goat, two gates ────────────────────────────────────────

const GATE_S = 15, POST = 2.6, WIDE = 9.5, SHY_M = 6.5, KNOWS_M = 6, FAST = 5.4, GOALS = 3, REST_MS = 2600;
const field = once((): Ground => openGround('highmarch', between(hall('ring'), hall('galehold'), 0.2), hall('ring'), (g) => [-17, -11, -5, 0, 5, 11, 17].flatMap((s) => [-8, -3, 3, 8].map((a) => onGround(g, s, a))), 150, 2));
/** Whoever stands behind the gate it went in by, and what the other one makes of it. */
const IN = [['It\'s IN! Nobody touched it! It WANTED to!', 'That was the wind!'], ['That\'s ours! It\'s the goat\'s own free will!', 'It SLIPPED!'], ['And in! And home! And DRY!', 'He\'s fed it! It smells of bun!']] as const;

export const TWO_GATES: Piece = {
  id: 'piece:two_gates', title: 'Two Gates, One Goat', get at() { return field().mid; }, r: 64, hush: 70, get stand() { return onGround(field(), 0, 8); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 23 && p.level <= 28 && !p.self.combat && did(p, 'quorum', 'no_edges', 'the_wall'),
  begin(zone, run) {
    const g = field(); run.text = 'A Varrick and a Tolm are shouting at a goat. At each end of the grass there is a gate, and nothing else'; run.of = GOALS;
    for (const s of [-1, 1]) {
      for (const a of [-POST, POST]) { const p = onGround(g, s * GATE_S, a); extra(zone, run, 'tally_post', '', p.x, p.z, Math.atan2(g.dx * -s, g.dz * -s), 'post'); }
      const m = free(zone, onGround(g, s * (GATE_S + 3), s * 1.4)); extra(zone, run, 'clan_raider', s < 0 ? 'In Goal, for the Varrick' : 'In Goal, for the Tolm', m.x, m.z, Math.atan2(g.dx * -s, g.dz * -s), `man:${s}`);
    }
    const p = onGround(g, 0, -6); extra(zone, run, 'folk_child', 'Who Is Keeping Score', p.x, p.z, Math.atan2(-g.dz, g.dx), 'child'); extra(zone, run, 'ram', 'The Goat', g.mid.x, g.mid.z, 0, 'goat');
  },
  tick(zone, run) {
    const g = field(), age = zone.now - run.stepAt, crew = crewOf(zone, run), all = extrasOf(zone, run), by = (part: string): NpcEntity | undefined => all.find((e) => what(run, e) === part), goat = by('goat'), child = by('child'); if (!goat || !child) return 'bad';
    const back = Number(run.part.get(-1) ?? 0), here = along(g, goat.move); run.aim = null;
    if (run.step === 1 && back) { if (stepTo(zone, goat, g.mid, 3.4) || zone.now - back > 9000) run.part.delete(-1); }
    else if (run.step === 1) {
      const near = crew.map((p) => ({ p, d: gap(p.move, goat.move) })).sort((a, b) => a.d - b.d)[0], first: PlayerEntity | undefined = crew[0];
      let s = 0, a = 0; if (near && near.d < SHY_M) { const w = along(g, near.p.move), d = Math.max(0.4, near.d), f = 1.4 - near.d / SHY_M; s = ((here.s - w.s) / d) * f; a = ((here.aside - w.aside) / d) * f; }
      // It likes neither the edge nor the corners, and it knows what a gate is.
      const go = Math.hypot(s, a) > 0.05, end = Math.sign(here.s) || 1;
      if (go && Math.abs(here.aside) > WIDE - 3) a -= Math.sign(here.aside) * 0.9; if (go && GATE_S - Math.abs(here.s) < KNOWS_M) { a -= Math.sign(here.aside) * Math.min(1, Math.abs(here.aside) * 0.5); if (s * end > 0) s += end * 0.4; }
      const l = Math.hypot(s, a), pace = go ? Math.min(FAST, 2.4 + l * 3.4) : 0;
      if (pace) { const p = free(zone, { x: goat.move.x + ((g.dx * s - g.dz * a) / l) * pace * 0.1, z: goat.move.z + ((g.dz * s + g.dx * a) / l) * pace * 0.1 }); goat.move.yaw = Math.atan2(p.x - goat.move.x, p.z - goat.move.z); goat.move.x = p.x; goat.move.z = p.z; lift(zone, goat, zone.collision.height(p.x, p.z)); zone.grid.update(goat); }
      goat.spd = pace;
      const now = along(g, goat.move);
      if (Math.abs(now.s) > GATE_S && Math.abs(now.aside) < POST) { const [cheers, moans] = IN[run.done]!, side = Math.sign(now.s); run.done++; run.part.set(-1, String(zone.now)); const w = by(`man:${side}`), l_ = by(`man:${-side}`); if (w) says(zone, w, cheers); if (l_) says(zone, l_, moans); }
      else if (Math.abs(now.s) > GATE_S + 4 || Math.abs(now.aside) > WIDE + 4) run.part.set(-1, String(zone.now));
      if (first) { const to = onGround(g, (Math.sign(now.s - along(g, first.move).s) || 1) * (GATE_S + 2), 0), d = gap(to, goat.move) || 1; run.aim = { x: goat.move.x - ((to.x - goat.move.x) / d) * 1.8, z: goat.move.z - ((to.z - goat.move.z) / d) * 1.8 }; }
    }
    if (run.step === 0 && age > 1800 && !run.part.has(-2)) { run.part.set(-2, 'said'); says(zone, child, 'It\'s nil all! It\'s been nil all since MONDAY!'); }
    if (run.step === 0 && age > 5000) next(zone, run, 'It goes away from whoever comes near it. Either gate will do');
    else if (run.step === 1 && run.done >= GOALS) { run.part.delete(-1); next(zone, run, 'They are reckoning it up, and both of them are smiling'); says(zone, child, 'That\'s two to one! Or one to two!'); }
    else if (run.step === 2) { for (const [ms, s, text] of [[REST_MS, -1, 'Same time Thursday?'], [REST_MS * 2, 1, 'I\'ll bring the goat.']] as const) if (age > ms && !run.part.has(-4 - s)) { run.part.set(-4 - s, 'said'); const m = by(`man:${s}`); if (m) says(zone, m, text); } if (age > REST_MS * 3) return 'good'; }
    return zone.now - run.began > 95_000 ? 'bad' : null;
  },
  end: { good: 'Two to one. Both of them have won, and the goat has eaten the paper.', bad: 'It is still nil all. The goat has gone to look for somebody with manners.' },
  pay: pays(25, { potion: 2, swift: 1 }, { potion: 1 }),
};

export const MARCHPLAY: readonly Piece[] = [LONG_ARMS, TWO_GATES];
