import { FOOTPRINTS, PLACES, contSlope, depthAt, planOf, resolveCollisions, roundOf, siteById, taleCoins, taleXp, waterAt, type Goods, type PlaceId } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { calls, crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { squareOf, wayFrom, type P } from './road.ts';

/**
 * What happens by itself on the Skerrow coast and wants a pair of hands: a roof that would like to go, the post from the ship, and sixty dead men with oil on their
 * backs who have to be shown the way by somebody with a lamp. Nobody is struck in any of them.
 */
const has = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:skerrow:${id}`));
const heard = (p: PlayerEntity, ...ids: readonly string[]): boolean => has(p, ...ids) || ids.some((id) => p.tales.active.some((t) => t.id === `tale:skerrow:${id}`));
const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const what = (run: Run, e: NpcEntity): string => run.part.get(e.id) ?? '';
const once = <T>(make: () => T): (() => T) => { let v: T | undefined; return () => (v ??= make()); };
const free = (zone: Zone, p: P): P => resolveCollisions(zone.collision, p.x, p.z, 0.6);
/** What an event pays that one has worked for. */
const pays = (most: number, goods: Goods, less: Goods = {}): Piece['pay'] => (p, how) => { const l = Math.min(p.level, most); return how === 'good' ? { xp: taleXp(l, 0.8), coins: taleCoins(l, 0.6), goods } : { xp: taleXp(l, 0.3), coins: 12, goods: less }; };
const TICK_S = 0.1;

// ── Between the Haven and the Hard: a roof that wants to go ─────────────────────

const ROPES = 5, GUSTS = 9, GUST_MS = 4300, HOLDS_MS = 700, SLIPS_MS = 5600, FOOT_M = 1.9, ENOUGH = 6;
/** Which rope comes off its peg next: never the one beside the last. */
const TURN = [2, 0, 3, 1, 4, 2, 0, 4, 1] as const;
/** A flat piece beside the way down to the boats where nobody has built anything, and which way the row of pegs runs. */
const yard = once((): { mid: P; dx: number; dz: number } => {
  const a = squareOf('skerrow', 'haven'), b = squareOf('skerrow', 'hard'), all = [120, 105, 135, 90, 150, 75, 165, 60, 180].flatMap((s) => {
    const m = wayFrom('skerrow', a, b, s), n = wayFrom('skerrow', a, b, s + 6), d = gap(m, n) || 1, dx = (n.x - m.x) / d, dz = (n.z - m.z) / d;
    return [9, -9, 13, -13, 18, -18, 24, -24].map((k) => ({ mid: { x: m.x - dz * k, z: m.z + dx * k }, dx, dz }));
  });
  // From one rope to the next one runs: a house on the way is as bad as a house on the peg.
  const built = planOf('skerrow')!.structures.filter((s) => FOOTPRINTS[s.kind].k !== 'none');
  const rough = (y: { mid: P; dx: number; dz: number }): number => {
    const near = built.filter((s) => gap(s, y.mid) < 40); let worst = 0;
    for (let i = 0; i <= ROPES - 1; i += 0.25) { const p = peg(y, i); worst = Math.max(worst, waterAt(p.x, p.z) ? 9 : contSlope(p.x, p.z)); if (near.some((s) => gap(s, p) < roundOf(s) + 1.2)) worst += 2; }
    return worst;
  };
  return all.map((y) => ({ y, r: rough(y) })).sort((x, y) => x.r - y.r)[0]!.y;
});
const peg = (y: { mid: P; dx: number; dz: number }, i: number): P => ({ x: y.mid.x + y.dx * (i - (ROPES - 1) / 2) * 5.2, z: y.mid.z + y.dz * (i - (ROPES - 1) / 2) * 5.2 });

export const FRESH: Piece = {
  id: 'piece:fresh', title: 'It Is Fresh Today', get at() { return yard().mid; }, r: 46, hush: 60, everyMs: 14 * 60_000,
  meant: (p) => p.level >= 15 && p.level <= 24 && heard(p, 'stones', 'two_sails'),
  begin(zone, run) {
    const y = yard(); run.text = 'The wind has stopped, all at once. A woman is looking up'; run.of = ENOUGH;
    for (let i = 0; i < ROPES; i++) { const p = free(zone, peg(y, i)); extra(zone, run, 'roof_rope', 'Roof Rope', p.x, p.z, Math.atan2(-y.dz, y.dx), `tight:${i}`); }
    const s = free(zone, { x: y.mid.x - y.dz * 5, z: y.mid.z + y.dx * 5 }); extra(zone, run, 'folk_farmwife', 'Mrs Cable, Under Her Roof', s.x, s.z, Math.atan2(y.dz, -y.dx), 'cable');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = extrasOf(zone, run), wife = all.find((e) => what(run, e) === 'cable'), ropes = all.filter((e) => what(run, e).includes(':')), crew = crewOf(zone, run), sent = Number(run.part.get(-1) ?? 0);
    for (const e of ropes) {
      const [w, n, since, held] = what(run, e).split(':') as [string, string, string?, string?]; if (w !== 'loose') continue;
      const on = crew.some((c) => gap(c.move, e.move) < FOOT_M), h = Number(held) + (on ? TICK_S * 1000 : 0), t = zone.now - Number(since);
      if (h >= HOLDS_MS) { run.done++; run.part.set(e.id, `tight:${n}`); lift(zone, e, zone.collision.height(e.move.x, e.move.z)); continue; }
      if (t > SLIPS_MS) { run.part.set(e.id, `tight:${n}`); lift(zone, e, zone.collision.height(e.move.x, e.move.z)); if (wife) says(zone, wife, 'There goes a slate! That was a good slate!'); continue; }
      // It is up off its peg, and lashing about.
      run.part.set(e.id, `loose:${n}:${since}:${h}`); e.move.yaw += Math.sin(t / 90) * 0.35; lift(zone, e, zone.collision.height(e.move.x, e.move.z) + 0.25 + Math.abs(Math.sin(t / 130)) * (on ? 0.15 : 0.7)); zone.grid.update(e);
    }
    const loose = ropes.filter((e) => what(run, e).startsWith('loose:'));
    if (run.step === 0 && age > 3200) { if (wife) says(zone, wife, 'It\'s only breathing in! Get a foot on a rope!'); next(zone, run, 'A rope that comes off its peg wants a foot on it, quickly'); }
    else if (run.step === 1) {
      if (sent < GUSTS && age > sent * GUST_MS) { const e = ropes.find((q) => what(run, q) === `tight:${TURN[sent]}`); if (e) run.part.set(e.id, `loose:${TURN[sent]}:${zone.now}:0`); run.part.set(-1, String(sent + 1)); if (sent === 4 && wife) says(zone, wife, 'Lean on it! It\'ll get bored! They always get bored!'); }
      const first = loose[0]; run.aim = first ? { x: first.move.x, z: first.move.z } : null;
      if (sent === GUSTS && !loose.length && age > GUSTS * GUST_MS) { if (wife) says(zone, wife, run.done >= ENOUGH ? 'There. It\'s gone to bother somebody else. You\'ll have tea.' : 'That\'s my chimney. That\'s my chimney, going to sea.'); next(zone, run, run.done >= ENOUGH ? 'It is only a wind again' : 'Something large has gone over the harbour, turning'); }
    } else if (run.step === 2 && age > 4200) return run.done >= ENOUGH ? 'good' : 'bad';
    return zone.now - run.began > 80_000 ? 'bad' : null;
  },
  end: { good: 'The roof has stayed. She says that it only wanted to be asked.', bad: 'She has a very good view now. She has put a pan under it.' },
  pay: pays(19, { stew: 2 }),
};

// ── On the Wrack Line: the post from the Charlotte ──────────────────────────────

const BOTTLES = 8, FLOATS_MS = 9000, WAITS_MS = 9000, NEXT_MS = 5200, CATCH_M = 2.2, POST = 5;
/** Along the water's edge: where one stands to the knee, and where the sea is that they come from. */
const strand = once((): readonly { at: P; from: P }[] => {
  const { x, z } = PLACES['skerrow:wrack_line' as PlaceId], out: { at: P; from: P; far: number }[] = [];
  for (let dx = -60; dx <= 150; dx += 3) for (let dz = -90; dz <= 60; dz += 3) {
    const p = { x: x + dx, z: z + dz }, d = depthAt(p.x, p.z); if (d < 0.04 || d > 0.95 || contSlope(p.x, p.z) > 0.8) continue;
    // Out to where it gets deep.
    for (let a = 0; a < 12; a++) { const q = { x: p.x + Math.sin((a / 12) * 6.283) * 15, z: p.z + Math.cos((a / 12) * 6.283) * 15 }; if (depthAt(q.x, q.z) > 1 && depthAt((p.x + q.x) / 2, (p.z + q.z) / 2) > d) { out.push({ at: p, from: q, far: Math.hypot(dx, dz) }); break; } }
  }
  const [first] = out.sort((a, b) => a.far - b.far), near = first ? out.filter((o) => gap(o.at, first.at) < 40) : [], row: { at: P; from: P }[] = [];
  for (const o of near) if (row.length < BOTTLES && row.every((r) => gap(r.at, o.at) > 5)) row.push(o);
  return row;
});
const beach = once((): P => { const s = strand(); return s.length ? { x: s.reduce((a, o) => a + o.at.x, 0) / s.length, z: s.reduce((a, o) => a + o.at.z, 0) / s.length } : PLACES['skerrow:wrack_line' as PlaceId]; });
const LETTERS = ['"Dear Mother, we lie off a most friendly coast."', '"They wave to us! All of them, all day."', '"A lady rowed out to us, and was worried about something."', '"We are to be in on Thursday. I have washed my shirt."', '"The goat is well. She does not like the cliffs."', '"Keep my dinner."'] as const;

export const POSTBAG: Piece = {
  id: 'piece:postbag', title: 'Post From the Charlotte', get at() { return beach(); }, r: 58, hush: 72, everyMs: 14 * 60_000,
  meant: (p) => p.level >= 15 && p.level <= 24 && strand().length >= 5 && heard(p, 'two_sails', 'rum') && !has(p, 'lit'),
  begin(zone, run) {
    run.text = 'Somebody small is standing in the water up to the knees, with a sieve'; run.of = POST;
    const m = beach(), s = strand()[0]!, out = { x: s.at.x + (s.at.x - s.from.x) * 0.45, z: s.at.z + (s.at.z - s.from.z) * 0.45 }, p = free(zone, out); extra(zone, run, 'folk_child', 'A Boy With a Sieve', p.x, p.z, Math.atan2(m.x - p.x, m.z - p.z), 'boy');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, row = strand(), all = extrasOf(zone, run), boy = all.find((e) => what(run, e) === 'boy'), crew = crewOf(zone, run), sent = Number(run.part.get(-1) ?? 0), afloat = all.filter((e) => what(run, e).includes(':'));
    for (const e of afloat) {
      const [w, n, since] = what(run, e).split(':') as [string, string, string], { at, from } = row[Number(n) % row.length]!, t = zone.now - Number(since);
      if (w === 'got') continue;
      if (crew.some((c) => gap(c.move, e.move) < CATCH_M)) { run.part.set(e.id, `got:${n}:${zone.now}`); lift(zone, e, zone.collision.height(e.move.x, e.move.z) - 40); zone.grid.update(e); if (boy) says(zone, boy, LETTERS[run.done % LETTERS.length]!); run.done++; continue; }
      // In with the one wave, there for a while, and out again with the next.
      const k = t < FLOATS_MS ? t / FLOATS_MS : t < FLOATS_MS + WAITS_MS ? 1 : 1 - (t - FLOATS_MS - WAITS_MS) / FLOATS_MS;
      if (k <= 0) { run.part.set(e.id, `got:${n}:0`); lift(zone, e, zone.collision.height(e.move.x, e.move.z) - 40); zone.grid.update(e); continue; }
      const s = k * k * (3 - 2 * k); e.move.x = from.x + (at.x - from.x) * s; e.move.z = from.z + (at.z - from.z) * s; e.move.yaw += 0.03;
      lift(zone, e, zone.collision.height(e.move.x, e.move.z) + depthAt(e.move.x, e.move.z) - 0.12 + Math.sin(zone.now / 420 + Number(n)) * 0.07); zone.grid.update(e);
    }
    const left = afloat.filter((e) => !what(run, e).startsWith('got:'));
    if (run.step === 0 && age > 3200) { if (boy) says(zone, boy, 'It\'s post! They\'ve put it in bottles! It\'s going past!'); next(zone, run, 'Wade in, and get hold of a bottle before the sea takes it back'); }
    else if (run.step === 1) {
      if (sent < BOTTLES && age > sent * NEXT_MS) { const { from } = row[sent % row.length]!; extra(zone, run, 'weather_bottle', 'A Letter Home', from.x, from.z, sent, `floats:${sent}:${zone.now}`, zone.collision.height(from.x, from.z)); run.part.set(-1, String(sent + 1)); }
      const me = crew[0], closest = me ? [...left].sort((a, b) => gap(a.move, me.move) - gap(b.move, me.move))[0] : undefined; run.aim = closest ? { x: closest.move.x, z: closest.move.z } : null;
      if (sent === BOTTLES && !left.length) { if (boy) says(zone, boy, run.done >= POST ? 'I\'ll put a stamp on all of them. I\'ve got one stamp.' : 'They\'ll think that nobody wrote.'); next(zone, run, run.done >= POST ? 'He is putting them inside his jumper' : 'Out there somebody has let another one go'); }
    } else if (run.step === 2 && age > 4500) return run.done >= POST ? 'good' : 'bad';
    return zone.now - run.began > 100_000 ? 'bad' : null;
  },
  end: { good: 'There are eleven of them aboard, and they have all written home. They say that the people here are very kind.', bad: 'The sea has the rest of the post. It has had a good deal of post from here.' },
  pay: pays(19, { stew: 1, potion: 1 }, { bread: 1 }),
};

// ── Along the cliff to the Cape, on the Thursday: whoever has the lamp goes in front ──

const MEN = 6, BEHIND_M = 2.1, SEES_M = 10.5, PACE = 4.4, WALK_M = 62;
/** From the chapel's side to where one stands before the old light. They have come over the Ling, and have been round this rock twice. */
const path = once((): readonly P[] => {
  const s = siteById('skerrow_ruin_1')!, line = [[102, 102], [58, 58]].map(([x, z]): P => ({ x: s.x + x!, z: s.z + z! })), out: P[] = [];
  for (let m = 0; m <= WALK_M; m += 2) { let left = m; for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!, d = gap(a, b); if (left <= d || i === line.length - 1) { out.push({ x: a.x + ((b.x - a.x) * left) / d, z: a.z + ((b.z - a.z) * left) / d }); break; } left -= d; } }
  return out;
});
const SAID = ['Is that sixteen paces? I make it sixteen.', 'Somebody\'s stood on my heel!', 'I can smell a light. You can, you know. It\'s the brass.', 'Eleven years I\'ve not been out this late.'] as const;

export const NOBODY: Piece = {
  id: 'piece:nobody', title: 'Nobody Coming, With Oil', get at() { return path()[0]!; }, r: 48, hush: 80, atOnce: true, everyMs: 14 * 60_000,
  meant: (p) => p.level >= 19 && p.level <= 25 && has(p, 'what_time') && !has(p, 'lit'),
  begin(zone, run) {
    run.text = 'In the dark in front of you somebody has said "Sorry"'; run.of = WALK_M / 2;
    const l = path(), a = l[0]!, b = l[1]!, d = gap(a, b) || 1;
    for (let i = 0; i < MEN; i++) { const p = free(zone, { x: a.x - ((b.x - a.x) / d) * i * BEHIND_M, z: a.z - ((b.z - a.z) / d) * i * BEHIND_M }); extra(zone, run, 'folk_fisher', i ? 'Nobody' : 'Nobody, in Front', p.x, p.z, Math.atan2(b.x - a.x, b.z - a.z), `man:${i}`); extra(zone, run, 'powder_keg', '', p.x, p.z, 0, `keg:${i}`); }
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = extrasOf(zone, run), of = (s: string): NpcEntity[] => all.filter((e) => what(run, e).startsWith(`${s}:`)).sort((a, b) => what(run, a) < what(run, b) ? -1 : 1), men = of('man'), kegs = of('keg'), l = path(), first = men[0], crew = crewOf(zone, run);
    if (!first) return 'bad';
    // On his back, and it goes where he goes.
    men.forEach((m, i) => { const k = kegs[i]; if (!k) return; k.move.x = m.move.x - Math.sin(m.move.yaw) * 0.42; k.move.z = m.move.z - Math.cos(m.move.yaw) * 0.42; k.move.yaw = m.move.yaw; lift(zone, k, m.move.y + 0.85); zone.grid.update(k); });
    if (run.step === 0 && age > 3400) { says(zone, first, 'Who\'s that? Have you got a light? Go in FRONT, then! Not so fast!'); next(zone, run, 'Go before them towards the Cape. They lose sight of you when you hurry'); }
    else if (run.step === 1) {
      const lead = [...crew].sort((a, b) => gap(a.move, l.at(-1)!) - gap(b.move, l.at(-1)!))[0], at = Math.min(run.done, l.length - 1), to = l[Math.min(at + 1, l.length - 1)]!; run.aim = l[Math.min(at + 4, l.length - 1)]!;
      // Somebody is before them, and near enough to be seen.
      const seen = !!lead && gap(lead.move, first.move) < SEES_M && gap(lead.move, l.at(-1)!) < gap(first.move, l.at(-1)!) + 1.5;
      if (seen) { if (stepTo(zone, first, to, PACE)) { run.done = Math.min(run.done + 1, l.length - 1); if (run.done % 8 === 0) says(zone, men[1 + ((run.done / 8) % (MEN - 1))] ?? first, SAID[(run.done / 8 - 1) % SAID.length]!); } } else { first.spd = 0; if (lead && Math.floor(age / 6000) !== Math.floor((age - 100) / 6000)) says(zone, first, 'Where\'s he gone? Stand still, everybody! Is that you?'); }
      men.forEach((m, i) => { if (!i) return; const before = men[i - 1]!; if (gap(m.move, before.move) > BEHIND_M) stepTo(zone, m, before.move, PACE + 0.6); else m.spd = 0; });
      if (run.done >= l.length - 1) { says(zone, first, 'There she is! I could find my way from here dead!'); calls(zone, 'skerrow:loy', 'Mind the third one down! It\'s loose! It was always loose!'); for (const m of men) m.spd = 0; next(zone, run, 'They are taking their hats off to it'); }
      else if (age > 105_000) { says(zone, first, 'We\'ll sit down here. We\'ll sit down, and wait till it gets light.'); next(zone, run, 'They have sat down where they are'); }
    } else if (run.step === 2 && age > 5000) return run.done >= l.length - 1 ? 'good' : 'bad';
    return zone.now - run.began > 125_000 ? 'bad' : null;
  },
  end: { good: 'Sixty kegs are going up the steps of the old light, one after the other, and nobody is carrying them.', bad: 'Somebody finds them in the end. It is a harpy, and she calls them in to supper.' },
  pay: pays(22, { stew: 2, potion: 1 }),
};

export const COASTWORK: readonly Piece[] = [FRESH, POSTBAG, NOBODY];
