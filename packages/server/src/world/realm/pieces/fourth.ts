import { ENEMIES, lengthOf, planOf, taleCoins, taleXp, wayBetween, type EnemyId, type PersonId } from '@frontier/shared';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity } from '../../../sim/entities.ts';
import { addEntity, type Zone } from '../../../sim/zone.ts';
import { calls, castOf, extra, extrasOf, next, says, type Piece, type Run } from '../../vale/pieces.ts';

/**
 * The fourth milestone is back. The people from the Long Hedges bring it along on a cart, to put their toll right before
 * Briarvale's gate. Whoever stops them can push it the rest of the way, to the one who has always said that there were four;
 * and then those come who would like to have it stolen a second time.
 */
type P = { x: number; z: number };
const KEEPER = 'hollowdown:garrod' as PersonId, TOLLMAN = 'hollowdown:tollman' as EnemyId, ARCHER = 'hollowdown:toll_archer' as EnemyId;
/** The road, metres from the stone's old place outwards. */
let road: P[] | null = null;
function way(): P[] {
  if (road) return road;
  const p = planOf('hollowdown')!, a = p.places.get('hollowdown:milestone')!.hub!.square, b = p.places.get('hollowdown:wethercross')!.hub!.square, line = wayBetween(a, b), out: P[] = [], L = lengthOf(line);
  for (let s = 0; s <= Math.min(200, L); s += 1) { let left = s; for (let i = 1; i < line.length; i++) { const u = line[i - 1]!, v = line[i]!, l = Math.hypot(v.x - u.x, v.z - u.z); if (left <= l) { out.push({ x: u.x + ((v.x - u.x) * left) / l, z: u.z + ((v.z - u.z) * left) / l }); break; } left -= l; } }
  return road = out;
}
const at = (s: number): P => way()[Math.max(0, Math.min(way().length - 1, Math.round(s)))]!;
/** Where the cart comes from, how near they mean to bring it, where Ilse wants it, and where it is gone for good. */
const FROM = 118, BAR = 34, HOME = 7, AWAY = 150;
const DRAWN = 1.9, BACK = 2.3, PUSH = 1.35, MORE = 0.35, HANDS_M = 4.2, FOES_M = 13, MOST_MS = 270_000;
interface Cart { s: number; to: number }
const carts = new WeakMap<Run, Cart>();
/** A level below those who are there, as people who live off carts and not off fights. */
const level = (zone: Zone, run: Run): number => { const l = present(zone, run).map((p) => p.level); return Math.max(6, Math.min(9, Math.round(l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)) - 1)); };

/** Somebody of theirs, on the road and on their way. */
function send(zone: Zone, run: Run, id: EnemyId, s: number, k: number, to: number, pace: number): EnemyEntity {
  const dir = Math.sign(to - s) || -1, p = at(s), aside = (k % 2 ? 1 : -1) * (1.5 + Math.floor(k / 2) * 0.7), e = createEnemy(zone.nextId(), ENEMIES[id], level(zone, run), p.x + aside, p.z + aside, 0, 0, null, zone.collision), path: P[] = [];
  for (let q = s; dir > 0 ? q < to : q > to; q += dir * 12) path.push(at(q));
  path.push(at(to));
  e.march = { path, next: 1, aside, arrived: false, siege: null, patrol: false, run: pace, gate: 0, yard: null, prowlAt: 0 };
  requestState(e, 'march'); addEntity(zone, e);
  run.cast.add(e.id); run.part.set(e.id, 'draws');
  return e;
}
const gang = (zone: Zone, run: Run): EnemyEntity[] => castOf(zone, run).filter((e) => e.state !== 'dead');
/** Everybody who is there, also in the first moment, when nobody has been written down yet. */
const present = (zone: Zone, run: Run) => [...zone.players.values()].filter((p) => p.state !== 'dead' && Math.hypot(p.move.x - run.piece.at.x, p.move.z - run.piece.at.z) <= run.piece.r);
/** Two of them for one, three for two, and one more for every second one after that: whoever comes here first comes alone. */
const gangOf = (zone: Zone, run: Run): number => { const n = present(zone, run).length; return n <= 1 ? 2 : Math.min(7, 3 + Math.floor((n - 2) / 2)); };

export const FOURTH: Piece = {
  id: 'piece:fourth', title: 'The Fourth One', get at() { return at(46); }, r: 92, get stand() { return at(12); }, everyMs: 12 * 60_000, settleMs: 12_000,
  // Everybody who comes out of the gate for the first time, unless they are far beyond being robbed. Whoever brings Ilse the list gives it to her first: then she speaks of the fourth one, and there it comes.
  meant: (p) => p.level >= 6 && p.level <= 20 && !p.tales.active.some((t) => t.id === 'tale:nineteen'),
  begin(zone, run) {
    run.text = 'A cart on the road'; carts.set(run, { s: FROM, to: BAR });
    const c = at(FROM), n = at(FROM - 6);
    extra(zone, run, 'stone_cart', 'The Fourth Milestone', c.x, c.z, Math.atan2(n.x - c.x, n.z - c.z), 'cart');
    for (let k = 0; k < gangOf(zone, run); k++) send(zone, run, k === 2 ? ARCHER : TOLLMAN, FROM - 2 - k, k, BAR, DRAWN);
    calls(zone, KEEPER, 'That\'s a cart. We\'re not expecting a cart.');
  },
  tick(zone, run) {
    const cart = carts.get(run), body = extrasOf(zone, run, 'cart')[0], age = zone.now - run.stepAt, foes = gang(zone, run);
    if (!cart || !body) return 'bad';
    for (const e of foes) e.awakeUntil = zone.now + 5000;
    const roll = (by: number): void => {
      const was = at(cart.s); cart.s = Math.max(HOME, Math.min(AWAY, cart.s + by)); const p = at(cart.s), q = at(cart.s - 3);
      body.move.x = p.x; body.move.z = p.z; body.move.y = zone.collision.height(p.x, p.z); body.move.yaw = Math.atan2(q.x - p.x, q.z - p.z); body.spd = Math.hypot(p.x - was.x, p.z - was.z) > 0.01 ? 1 : 0; zone.grid.update(body);
    };
    // It goes where those want it who are drawing it and are not busy just now.
    const drawn = foes.filter((e) => e.ai.state === 'march' && run.part.get(e.id) === 'draws' && Math.hypot(e.move.x - body.move.x, e.move.z - body.move.z) < 9).length;
    const hands = [...run.crew].map((id) => zone.players.get(id)).filter((p) => p && p.state !== 'dead' && Math.hypot(p.move.x - body.move.x, p.move.z - body.move.z) < HANDS_M).length;
    const near = foes.some((e) => Math.hypot(e.move.x - body.move.x, e.move.z - body.move.z) < FOES_M);
    body.spd = 0;
    if (run.step === 0) {
      if (drawn > 0 && cart.s > BAR) roll(-DRAWN * 0.1);
      if (age > 6000 && run.done === 0) { run.done = 1; calls(zone, KEEPER, 'That\'s a stone on it. That\'s MINE! That\'s the FOURTH one!'); run.text = 'They have the fourth milestone. Stop the cart'; }
      if (cart.s <= BAR + 0.5 && run.text !== 'They are putting up the toll') { run.text = 'They are putting up the toll'; const e = foes[0]; if (e) says(zone, e, 'Here\'ll do. Penny a head, penny a leg.'); for (const f of foes) { f.march = null; f.home.x = f.move.x; f.home.z = f.move.z; if (f.threat.entries.size === 0) requestState(f, 'idle'); } }
      if (foes.length === 0) { run.done = 0; run.of = 10; next(zone, run, 'Put your back into it: to the milestone'); calls(zone, KEEPER, 'Don\'t just stand there! Bring it here!'); }
      return zone.now - run.began > MOST_MS ? 'bad' : null;
    }
    // Everybody who stands at it pushes.
    const start = Number(run.part.get(-1) ?? (run.part.set(-1, String(Math.max(cart.s, BAR))), cart.s));
    if (hands > 0 && !near) roll(-(PUSH + MORE * Math.min(4, hands - 1)) * 0.1); else if (drawn > 0 && hands === 0) roll(BACK * 0.1);
    run.done = Math.max(0, Math.min(10, Math.round((10 * (start - cart.s)) / Math.max(1, start - HOME))));
    if (run.step === 1) {
      if (cart.s < start - 9 || age > 30_000) {
        for (let k = 0; k < gangOf(zone, run); k++) { const e = send(zone, run, k === 2 ? ARCHER : TOLLMAN, Math.min(AWAY, cart.s + 42 + k * 2), k, Math.max(HOME, cart.s), 3.6); if (k === 0) says(zone, e, 'Oi! That\'s our stone! We stole it!'); }
        next(zone, run, 'Those are the rest of them');
      }
    } else if (run.step === 2) {
      // In a hurry they look neither left nor right. Whoever sees somebody at their cart is not in a hurry any more.
      for (const e of foes) if (e.march && run.part.get(e.id) === 'draws' && [...run.crew].some((id) => { const p = zone.players.get(id); return p && p.state !== 'dead' && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < 12; })) { e.march = null; e.home.x = e.move.x; e.home.z = e.move.z; if (e.threat.entries.size === 0) requestState(e, 'idle'); }
      // Whoever of them gets to the cart with nobody there takes it back where it came from.
      for (const e of foes) if (e.march && e.threat.entries.size === 0 && hands === 0 && Math.hypot(e.move.x - body.move.x, e.move.z - body.move.z) < 5 && run.part.get(e.id) !== 'back') {
        run.part.set(e.id, 'back'); const path: P[] = []; for (let q = cart.s; q < AWAY; q += 12) path.push(at(q)); path.push(at(AWAY)); e.march = { ...e.march, path, next: 1, arrived: false, run: BACK };
      }
      const away = foes.filter((e) => run.part.get(e.id) === 'back' && e.ai.state === 'march').length;
      if (away > 0 && hands === 0) roll(BACK * 0.1);
      run.text = away > 0 && hands === 0 ? 'They are off with it again' : foes.length > 0 ? 'Those are the rest of them' : 'Put your back into it: to the milestone';
      if (cart.s >= AWAY - 1) return 'bad';
    }
    if (cart.s <= HOME + 0.5 && run.step < 3) { if (foes.length > 0) run.text = 'Not while they are still about'; else { run.done = 10; calls(zone, KEEPER, 'Four. There. One, two, three, FOUR. Say it. Somebody say it.'); next(zone, run, 'There are four of them again'); } }
    if (run.step === 3 && age > 4500) return 'good';
    return zone.now - run.began > MOST_MS ? 'bad' : null;
  },
  end: { good: 'Ilse has chained it to the lodge. It will be gone by Thursday.', bad: 'There are three milestones. There have always been three. Do not ask.' },
  pay: (p, how) => ({ xp: taleXp(Math.min(p.level, 10), how === 'good' ? 0.85 : 0.3), coins: how === 'good' ? taleCoins(Math.min(p.level, 10), 0.7) : 0, ...(how === 'good' ? { goods: { stew: 2 } } : {}) }),
};
