import { PLACES, contSlope, resolveCollisions, taleCoins, taleXp, waterAt, type Goods, type PersonId, type PlaceId } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { calls, crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { across, carries } from './passing.ts';
import { squareOf, wayFrom, type P } from './road.ts';

/**
 * What happens by itself in the Elderwood and wants a pair of hands: boughs that go back to lie where they fell, barrels that roll down to the
 * river with a summer in each, a ward round, and those who come as far as the light does. Nobody is struck in any of them.
 */
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:elderwood:${id}`) || p.tales.active.some((t) => t.id === `tale:elderwood:${id}`));
const spot = (id: string): P => { const { x, z } = PLACES[`elderwood:${id}` as PlaceId]; return { x, z }; };
const wood = (hub: string): P => squareOf('elderwood', hub);
const gap = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const what = (run: Run, e: NpcEntity): string => run.part.get(e.id) ?? '';
/** What an event pays that one has worked for. */
const pays = (most: number, goods: Goods, less: Goods = {}): Piece['pay'] => (p, how) => { const l = Math.min(p.level, most); return how === 'good' ? { xp: taleXp(l, 0.8), coins: taleCoins(l, 0.6), goods } : { xp: taleXp(l, 0.3), coins: 12, goods: less }; };
/** A line and what lies left and right of it: `along` metres from its middle, `aside` to the right. */
interface Line { mid: P; dx: number; dz: number }
const line = (from: P, to: P, mid: P): Line => { const d = gap(from, to) || 1; return { mid, dx: (to.x - from.x) / d, dz: (to.z - from.z) / d }; };
const on = (l: Line, along: number, aside: number): P => ({ x: l.mid.x + l.dx * along - l.dz * aside, z: l.mid.z + l.dz * along + l.dx * aside });
/** The nearest spot where nothing stands. */
const free = (zone: Zone, p: P): P => resolveCollisions(zone.collision, p.x, p.z, 0.6);
/** Whether people get from one end of it to the other and back, `wide` metres to either side as well: nobody is lured down a slope that he does not get up again. */
const level = (l: Line, from: number, to: number, wide: number): boolean => { for (let s = from; s <= to; s += 4) for (const k of [-wide, 0, wide]) { const p = on(l, s, k); if (waterAt(p.x, p.z) || contSlope(p.x, p.z) > 0.5) return false; } return true; };
const once = <T>(make: () => T): (() => T) => { let v: T | undefined; return () => (v ??= make()); };

// ── South of Thornglade: Gerald ─────────────────────────────────────────────────

/** The road between the hedge and the Windfalls, and the five spots on it where they would like to lie. */
const road = once((): Line => { const a = wood('thornglade'), b = squareOf('hollowdown', 'wethercross'), s = 305; return line(wayFrom('elderwood', a, b, s - 12), wayFrom('elderwood', a, b, s + 12), wayFrom('elderwood', a, b, s)); });
const BOUGHS = 5, APART = 6.5, VERGE = 12, CREEPS = 1.25, GOES = 1.9, STANDS_M = 2.6, THINKS_M = 5, EVERY_MS = 5200;
/** Which of them sets off next: never the one beside the last. */
const TURN = [2, 0, 3, 1, 4] as const;
const place = (i: number): P => on(road(), (i - (BOUGHS - 1) / 2) * APART, 0), verge = (i: number): P => on(road(), (i - (BOUGHS - 1) / 2) * APART, (i % 2 ? 1 : -1) * VERGE);

export const GERALD: Piece = {
  id: 'piece:gerald', title: 'Back by Supper', get at() { return road().mid; }, r: 46, hush: 60, get stand() { return on(road(), 0, 2); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 13 && p.level <= 22 && did(p, 'fallen_twice'),
  begin(zone, run) {
    run.text = 'Something is creaking in the verge'; run.of = BOUGHS;
    for (let i = 0; i < BOUGHS; i++) { const v = free(zone, verge(i)), to = place(i); extra(zone, run, 'creeping_bough', i === 2 ? 'Gerald' : 'Bough, On Its Way', v.x, v.z, Math.atan2(to.x - v.x, to.z - v.z), `waits:${i}`); }
    // Up from Hollowdown, towards the hedge.
    const c = on(road(), 34, 0); extra(zone, run, 'folk_peddler', 'A Man With Cheese', c.x, c.z, Math.atan2(-road().dx, -road().dz), 'cheese');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = extrasOf(zone, run), boughs = all.filter((e) => what(run, e).includes(':')), man = all.find((e) => what(run, e) === 'cheese'), crew = crewOf(zone, run);
    if (man) carries(zone, run, man, { body: 'hand_cart', ahead: 1.15 });
    for (const e of boughs) {
      const [w, n] = what(run, e).split(':') as [string, string], i = Number(n), to = place(i), set = (s: string): void => { run.part.set(e.id, `${s}:${n}`); };
      if (w === 'comes') {
        if (gap(e.move, to) < THINKS_M && crew.some((p) => gap(p.move, to) < STANDS_M)) { set('goes'); run.done++; e.spd = 0; if (i === 2) calls(zone, 'elderwood:bettany' as PersonId, 'Is that Gerald? Tell him no!'); }
        else if (stepTo(zone, e, to, CREEPS)) { set('lies'); e.move.yaw = Math.atan2(-road().dz, road().dx); }
      } else if (w === 'goes' && stepTo(zone, e, verge(i), GOES)) set('back');
    }
    const kind = (s: string): NpcEntity[] => boughs.filter((e) => what(run, e).startsWith(`${s}:`)), sent = BOUGHS - kind('waits').length;
    if (run.step === 0 && age > 3500) { if (man) says(zone, man, 'Is it clear? It\'s CHEESE! It won\'t keep!'); next(zone, run, 'They want to lie in the road again. Stand where one is going, and it thinks better of it'); }
    else if (run.step === 1) {
      if (sent < BOUGHS && age > sent * EVERY_MS) { const e = boughs.find((q) => what(run, q) === `waits:${TURN[sent]}`); if (e) run.part.set(e.id, `comes:${TURN[sent]}`); }
      const c = kind('comes').sort((a, b) => gap(a.move, place(Number(what(run, a).split(':')[1]))) - gap(b.move, place(Number(what(run, b).split(':')[1]))))[0]; run.aim = c ? place(Number(what(run, c).split(':')[1])) : null;
      if (sent === BOUGHS && !kind('comes').length) { if (man) says(zone, man, kind('lies').length > 2 ? 'There was a road here this morning!' : 'That\'ll do! Mind your toes!'); next(zone, run, 'Let him through'); }
    } else if (run.step === 2 && man) {
      // He goes round one or two of them. At the third he turns round and goes home.
      const blocked = kind('lies').length > 2, there = stepTo(zone, man, on(road(), blocked ? 14 : -22, 0), 3.1);
      if (there || age > 22_000) { says(zone, man, blocked ? 'I\'ll eat it myself, then! All of it!' : 'Much obliged! Have a corner. That\'s the good side.'); next(zone, run); }
    } else if (run.step === 3 && age > 3800) return kind('lies').length > 2 ? 'bad' : 'good';
    return zone.now - run.began > 110_000 ? 'bad' : null;
  },
  end: { good: 'They have all gone back to the verge. One of them has a nail in it.', bad: 'Gerald is in the road again. Somebody will come for him on Monday.' },
  pay: pays(16, { stew: 2 }),
};

// ── Below the Weeping Rows: what rolls down to the river ────────────────────────

const BARRELS = 10, LANES = [-7.5, -2.5, 2.5, 7.5] as const, LANE = [1, 2, 0, 3, 1, 0, 3, 2, 1, 3] as const, FROM = -23, DOWN = 23, ROLLS = 4.9, STOPS_M = 1.7, NEXT_MS = 3400, RISES = 1.5;
/** Between the Rows and the harbour, as near to the middle of the way as there are forty metres on which nothing would swim or stick. */
const slope = once((): Line => {
  const a = spot('weeping_rows'), b = wood('mossmouth'), far = gap(a, b), dry = (l: Line): number => [FROM, -11, 0, 11, DOWN].reduce((n, s) => n + LANES.filter((k) => { const p = on(l, s, k); return !waterAt(p.x, p.z) && contSlope(p.x, p.z) < 0.55; }).length, 0);
  const all = Array.from({ length: 23 }, (_, i) => far / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9).filter((s) => s > 60 && s < far - 110).flatMap((s) => [0, 22, -22, 44, -44].map((k) => { const m = across(a, b, s), l = line(a, b, m); return line(a, b, on(l, 0, k)); }));
  return all.find((l) => dry(l) === 5 * LANES.length) ?? all.sort((x, y) => dry(y) - dry(x))[0]!;
});

export const DOWNHILL: Piece = {
  id: 'piece:downhill', title: 'Downhill All the Way', get at() { return slope().mid; }, r: 68, hush: 78, get stand() { return on(slope(), 8, 0); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 15 && p.level <= 23 && did(p, 'fish_oil', 'clay', 'in_writing', 'both_sides'),
  begin(zone, run) { run.text = 'Something is rumbling up there, and coming nearer'; run.of = BARRELS; const m = free(zone, on(slope(), FROM - 3, 0)); extra(zone, run, 'folk_magister', 'A Gentleman From the Company', m.x, m.z, Math.atan2(slope().dx, slope().dz), 'counts'); },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = extrasOf(zone, run), man = all.find((e) => what(run, e) === 'counts'), crew = crewOf(zone, run), rolling = all.filter((e) => what(run, e).startsWith('rolls:')), sent = Number(run.part.get(-1) ?? 0);
    for (const e of rolling) {
      const [, n, m] = what(run, e).split(':') as [string, string, string], along = Number(m) + (ROLLS * 2 * 50) / 1000, p = on(slope(), along, LANES[LANE[Number(n)]!]!), who = crew.find((q) => gap(q.move, p) < STOPS_M);
      if (who) { run.done++; run.part.set(e.id, 'stopped'); e.spd = 0; extra(zone, run, 'lake_lantern', '', e.move.x, e.move.z, 0, 'light', zone.collision.height(e.move.x, e.move.z) + 0.6); continue; }
      e.move.x = p.x; e.move.z = p.z; e.move.yaw = Math.atan2(slope().dx, slope().dz); e.spd = ROLLS; lift(zone, e, zone.collision.height(p.x, p.z)); zone.grid.update(e);
      if (along >= DOWN) run.part.set(e.id, 'gone'); else run.part.set(e.id, `rolls:${n}:${along}`);
    }
    // What was in it goes up between the trees, and out.
    for (const e of all) if (what(run, e) === 'light') { const y = e.move.y + (RISES * 2 * 50) / 1000; if (y > zone.collision.height(e.move.x, e.move.z) + 9) lift(zone, e, zone.collision.height(e.move.x, e.move.z) - 40); else lift(zone, e, y); zone.grid.update(e); }
    if (run.step === 0 && age > 3200) { if (man) says(zone, man, 'Kindly stand clear! Kindly! They are sold!'); next(zone, run, 'Stand in front of a barrel, and it goes no further'); }
    else if (run.step === 1) {
      if (sent < BARRELS && age > sent * NEXT_MS) { const p = on(slope(), FROM, LANES[LANE[sent]!]!); extra(zone, run, 'rolled_barrel', '', p.x, p.z, Math.atan2(slope().dx, slope().dz), `rolls:${sent}:${FROM}`); run.part.set(-1, String(sent + 1)); }
      const first = rolling.filter((e) => what(run, e).startsWith('rolls:'))[0]; run.aim = first ? { x: first.move.x, z: first.move.z } : null;
      if (sent === BARRELS && rolling.length === 0) { if (man) says(zone, man, run.done >= 6 ? 'One regrets this. One will be writing to somebody.' : 'Thank you! The Company thanks you for standing about!'); next(zone, run, run.done >= 6 ? 'It is getting light between the trees' : 'Down at the river somebody is counting them'); }
    } else if (run.step === 2 && age > 4500) return run.done >= 6 ? 'good' : 'bad';
    return zone.now - run.began > 90_000 ? 'bad' : null;
  },
  end: { good: 'It is light between the trees, as on a day in June. It does not last. It did not last then, either.', bad: 'At the bottom somebody says that it was a good day.' },
  pay: pays(18, { potion: 1, might: 1 }),
};

// ── At the Silk Water: they do their rounds ─────────────────────────────────────

const NURSES = 6, WALKS = 2.4, STOPS = 3, STILL_MS = 2900, GRACE_MS = 1100, PASSES = 5;
/** `stood`: where everybody was when she began to count. */
const rounds = new WeakMap<Run, { way: Line; moved: Set<number>; stood: Map<number, P> }>(), FIDGETS_M = 0.5;
/** They come by where somebody is, and not through a rock. */
function wayPast(zone: Zone, p: P): Line { for (let k = 0; k < 24; k++) { const a = zone.rng() * Math.PI * 2, l: Line = { mid: p, dx: Math.sin(a), dz: Math.cos(a) }, open = [-24, -12, 0, 12, 24].every((s) => { const q = on(l, s, PASSES), f = free(zone, q); return gap(f, q) < 0.8; }) && level(l, -28, 34, PASSES); if (open || k === 23) return l; } return { mid: p, dx: 1, dz: 0 }; }

export const ROUNDS: Piece = {
  id: 'piece:rounds', title: 'Evening Rounds', get at() { return spot('silk_water'); }, r: 86, hush: 90, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 16 && p.level <= 23 && !p.self.combat && did(p, 'eleven_short', 'bundles', 'dressings'),
  begin(zone, run) {
    const near = [...zone.players.values()].filter((p) => p.state !== 'dead').sort((a, b) => gap(a.move, run.piece.at) - gap(b.move, run.piece.at))[0], way = wayPast(zone, near ? { x: near.move.x, z: near.move.z } : run.piece.at); rounds.set(run, { way, moved: new Set(), stood: new Map() });
    run.text = 'Something is coming along the shore, on a great many feet, in step'; run.of = STOPS;
    for (let i = 0; i < NURSES; i++) { const p = on(way, -26 - Math.floor(i / 2) * 1.5, PASSES + (i % 2 ? 0.7 : -0.7)); extra(zone, run, 'spiderling', i === 1 ? 'Orderly' : '', p.x, p.z, Math.atan2(way.dx, way.dz), `nurse:${i}`); }
    const s = on(way, -32, PASSES), b = on(way, -27.5, PASSES); extra(zone, run, 'spinner', 'Sister', s.x, s.z, Math.atan2(way.dx, way.dz), 'sister'); extra(zone, run, 'carried_bundle', 'Somebody, Tucked In', b.x, b.z, Math.atan2(way.dx, way.dz), 'bundle');
  },
  tick(zone, run) {
    const r = rounds.get(run); if (!r) return 'bad';
    const all = extrasOf(zone, run), sister = all.find((e) => what(run, e) === 'sister'), bundle = all.find((e) => what(run, e) === 'bundle'), crew = crewOf(zone, run), age = zone.now - run.stepAt, s = Number(run.part.get(-1) ?? 0);
    if (!sister || !bundle) return 'bad';
    const stops = [18, 26, 34], walking = run.step % 2 === 0, at = walking ? s + (WALKS * 2 * 50) / 1000 : s;
    run.part.set(-1, String(at)); run.aim = { x: bundle.move.x, z: bundle.move.z };
    const put = (e: NpcEntity, back: number, side: number, up = 0): void => { const p = on(r.way, -26 + at - back, PASSES + side); e.move.x = p.x; e.move.z = p.z; e.move.yaw = Math.atan2(r.way.dx, r.way.dz); e.spd = walking ? WALKS : 0; lift(zone, e, zone.collision.height(p.x, p.z) + up); zone.grid.update(e); };
    for (const e of all) { const w = what(run, e); if (w.startsWith('nurse:')) { const i = Number(w.slice(6)); put(e, Math.floor(i / 2) * 1.5, i % 2 ? 0.7 : -0.7); } }
    put(bundle, 1.5, 0, 0.42); put(sister, 6, 0);
    if (walking && run.step / 2 < STOPS && at >= stops[run.step / 2]!) { r.moved.clear(); r.stood.clear(); says(zone, sister, 'Hush.'); next(zone, run, 'They have stopped. So had you better'); }
    else if (!walking) {
      // She counts whoever is about. What lies still or stands still is well, and what fidgets is not.
      if (age > GRACE_MS) for (const p of crew) { const was = r.stood.get(p.id); if (!was) r.stood.set(p.id, { x: p.move.x, z: p.move.z }); else if (gap(was, p.move) > FIDGETS_M) r.moved.add(p.id); }
      if (age > GRACE_MS + STILL_MS) {
        const quiet = crew.some((p) => !r.moved.has(p.id)); if (quiet) run.done++;
        const said = [quiet ? 'I feel much better, thank you.' : 'That one fidgets. They\'ll want to look at that.', quiet ? 'Is it visiting? Is somebody there?' : 'Lie down! It\'s so much nicer if you lie down!', quiet ? 'Tell Mab I\'ll be a while yet.' : 'Sister! There\'s one here who won\'t keep still!'][(run.step - 1) / 2]!; says(zone, bundle, said);
        next(zone, run, run.step + 1 < STOPS * 2 ? 'They are going on' : 'They have done their rounds');
      }
    }
    if (run.step === STOPS * 2 && at > 60) return run.done >= 2 ? 'good' : 'bad';
    return zone.now - run.began > 100_000 ? 'bad' : null;
  },
  end: { good: 'You have been looked over, and are well. One can tell by the way that nobody has done anything about it.', bad: 'There is a bandage round your ankle. It is a very good bandage. You did not see who put it there.' },
  pay: pays(19, { potion: 2 }, { potion: 1 }),
};

// ── At the last window: as far as the light goes ────────────────────────────────

/** Out from the lamp towards the dusk, or as near to that as the hill allows. */
const pane = once((): Line => {
  const h = wood('last_sill'), d = spot('dim_edge'), to = Math.atan2(d.x - h.x, d.z - h.z), way = (i: number, m: number): Line => { const a = to + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.22, e = { x: h.x + Math.sin(a) * 100, z: h.z + Math.cos(a) * 100 }; return line(h, e, across(h, e, m)); };
  const all = [46, 52, 42].flatMap((m) => Array.from({ length: 15 }, (_, i) => way(i, m)));
  return all.find((l) => level(l, IN, OUT, 9)) ?? all.find((l) => level(l, IN, OUT, 4)) ?? way(0, 46);
});
const GUESTS = 7, DRIFTS = 1.05, LOOKS_MS = 1700, LOOKS_M = 3.2, HOMEWARD = 1.9, IN = -26, OUT = 24, COME_MS = 4600, ASIDE = [0, -9, 8, -4, 12, -13, 4] as const;
const looked = new WeakMap<Run, Map<number, number>>();

export const WINDOW: Piece = {
  id: 'piece:window', title: 'As Far as the Light', get at() { return pane().mid; }, r: 48, hush: 70, get stand() { return on(pane(), 0, 0); }, everyMs: 13 * 60_000,
  meant: (p) => p.level >= 17 && p.level <= 23 && did(p, 'last_window', 'north_road', 'hatbox_heart'),
  begin(zone, run) { run.text = 'It has gone quiet on the north side'; run.of = GUESTS; looked.set(run, new Map()); calls(zone, 'elderwood:hild' as PersonId, 'There they are. You needn\'t be brave about it. Stand where they can see you.'); },
  tick(zone, run) {
    const age = zone.now - run.stepAt, all = extrasOf(zone, run), crew = crewOf(zone, run), sent = Number(run.part.get(-1) ?? 0), seen = looked.get(run)!;
    for (const e of all) {
      const [w, n] = what(run, e).split(':') as [string, string], aside = ASIDE[Number(n)]!;
      if (w === 'comes') {
        const p = crew.find((q) => gap(q.move, e.move) < LOOKS_M);
        if (p) { const since = seen.get(e.id) ?? zone.now; seen.set(e.id, since); e.spd = 0; e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z); if (zone.now - since > LOOKS_MS) { run.part.set(e.id, `goes:${n}`); run.done++; if (run.done === 4) says(zone, e, 'Is that the lamp?'); } }
        else { seen.delete(e.id); if (stepTo(zone, e, on(pane(), IN, aside * 0.35), DRIFTS, true)) run.part.set(e.id, `drinks:${n}`); lift(zone, e, zone.collision.height(e.move.x, e.move.z)); }
      } else if (w === 'goes') { stepTo(zone, e, on(pane(), OUT + 20, aside * 1.6), HOMEWARD, true); lift(zone, e, zone.collision.height(e.move.x, e.move.z)); }
    }
    const coming = all.filter((e) => what(run, e).startsWith('comes:')), drinking = all.filter((e) => what(run, e).startsWith('drinks:')).length;
    if (run.step === 0 && age > 4200) next(zone, run, 'Go to one and stand before it, till it has seen enough');
    else if (run.step === 1) {
      if (sent < GUESTS && age > sent * COME_MS) { const p = on(pane(), OUT, ASIDE[sent]!); extra(zone, run, 'shade', 'Somebody, Once', p.x, p.z, Math.atan2(-pane().dx, -pane().dz), `comes:${sent}`, zone.collision.height(p.x, p.z)); run.part.set(-1, String(sent + 1)); }
      const first = [...coming].sort((a, b) => gap(a.move, on(pane(), IN, 0)) - gap(b.move, on(pane(), IN, 0)))[0]; run.aim = first ? { x: first.move.x, z: first.move.z } : null;
      if (sent === GUESTS && coming.length === 0) { calls(zone, 'elderwood:hild' as PersonId, drinking > 2 ? 'Well. It\'s only oil. I\'ve oil.' : 'Seven. And one of them waved. Did you see?'); next(zone, run, drinking > 2 ? 'The lamp has burnt down' : 'They are going back'); }
    } else if (run.step === 2 && age > 5000) return drinking > 2 ? 'bad' : 'good';
    return zone.now - run.began > 120_000 ? 'bad' : null;
  },
  end: { good: 'Out there they are going home, one behind the other. One of them has turned round once more.', bad: 'Hild has filled it up to the line again. She has not said anything.' },
  pay: pays(20, { potion: 2, stew: 1 }),
};

export const WOODWORK: readonly Piece[] = [GERALD, DOWNHILL, ROUNDS, WINDOW];
