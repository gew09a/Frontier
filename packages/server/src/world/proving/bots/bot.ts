import { GCD_MS, INPUT_RATE, mulberry32, type Ability, type WireCommand } from '@frontier/shared';
import type { BotSkill } from '@frontier/shared/proving';
import { enqueueCommands, queueAction } from '../../../sim/control.ts';
import { canSee, distance, edgeDistance } from '../../../sim/combat/rules.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { World } from '../../../sim/world.ts';
import type { Zone } from '../../../sim/zone.ts';
import { BOONS, asleep, heldFor, hunters, inReach, isBlade, isMender, look, pace, saves, share, stunned, type View } from './view.ts';
import { placesAround, sees, straight, wayTo, type Spot } from './ways.ts';
import { harm, help, holds, inHand, refills } from './worth.ts';

/**
 * Somebody who fights against people, for the places nobody has taken. He plays by the same keys as everybody else: steps and
 * presses go through the same queue as those of a client, and he may do nothing a client may not. He goes round corners, keeps
 * away from blades if he has none, breaks off what the others cast, and saves the way out for when he needs it. What his abilities
 * are worth he reads from the tables (worth.ts), so he can play what we change without being told.
 */
export interface Bot {
  /** Once in every tick; what it decides counts in the next one. */
  think(live: boolean): void;
  /** A new round. */
  begin(): void;
}
interface Habits { /** Until he answers something he sees, ms, and up to so much later. */ readonly react: number; readonly waver: number; /** Between two presses. */ readonly rest: number; /** Of so many casts he means to break one. */ readonly breaks: number; /** Knows what boons, cover and distance are for. */ readonly knows: boolean }
const HABITS: Readonly<Record<BotSkill, Habits>> = {
  new: { react: 650, waver: 500, rest: 450, breaks: 0.3, knows: false },
  good: { react: 300, waver: 220, rest: 120, breaks: 0.75, knows: true },
  best: { react: 160, waver: 0, rest: 0, breaks: 1, knows: true },
};
const STEP_MS = 1000 / INPUT_RATE;
/** Where somebody who shoots likes to stand, and where he begins to feel a blade. */
const FAR = 17, NEAR = 6.5;
/** How long a choice stands before he thinks about it again. */
const CHOICE_MS = 700, WAY_MS = 220, HIDE_MS = 3500, HIDE_AGAIN_MS = 12_000;

export function createBot(world: World, zone: Zone, p: PlayerEntity, skill: BotSkill): Bot {
  const h = HABITS[skill], rng = mulberry32(p.id * 7919 + 13);
  // Asked anew in every round: when he is made he has learned nothing yet.
  let blade = false, mender = false;
  let mx = 0, mz = 0, yaw = p.move.yaw, prey: PlayerEntity | null = null, choiceAt = 0, goal: Spot | null = null, next: Spot | null = null, wayAt = 0, hideUntil = 0, hideAgain = 0, pressAt = 0, req = 0, aim: Spot | null = null;
  /** Every cast of others he has seen: when he answers it, or never. */
  let heard = new Map<number, { start: number; at: number }>();

  const halt = (): void => { mx = 0; mz = 0; };
  const face = (o: Spot): void => { yaw = Math.atan2(o.x - p.move.x, o.z - p.move.z); };
  const walk = (to: Spot): void => {
    const { x, z } = p.move, now = world.now;
    if (Math.hypot(to.x - x, to.z - z) < 0.3) { halt(); return; }
    if (now >= wayAt || !goal || Math.hypot(goal.x - to.x, goal.z - to.z) > 2 || (next && Math.hypot(next.x - x, next.z - z) < 0.5)) { goal = { x: to.x, z: to.z }; next = wayTo({ x, z }, goal); wayAt = now + WAY_MS; }
    const at = next ?? to, dx = at.x - x, dz = at.z - z, d = Math.hypot(dx, dz) || 1;
    mx = dx / d; mz = dz / d;
  };
  const press = (def: Ability, target: PlayerEntity | null): void => {
    queueAction(p.control, { t: 'cast', req: ++req, abil: def.id, target: target?.id ?? null, seq: p.control.receivedSeq, using: [...def.agreed] }, world.now);
    pressAt = world.now + 100 + h.rest * (0.5 + rng());
  };
  const isReady = (def: Ability): boolean => (p.self.cds[def.id] ?? 0) <= world.now + 30 && p.self.res >= def.cost && (!def.needsPet || p.self.pet !== null) && !(def.cooldownMs > 0 && p.casting?.def.id === def.id);

  /** Whom he goes for: near, hurt, somebody who mends, somebody his friends are at already. He does not change his mind for a little. */
  const choose = (v: View): void => {
    if (prey && v.rivals.includes(prey) && !asleep(prey) && world.now < choiceAt) return;
    choiceAt = world.now + CHOICE_MS;
    let best: PlayerEntity | null = null, most = -Infinity;
    for (const r of v.rivals) {
      let s = -distance(p, r) * (blade ? 1.3 : 0.7) + (r === prey ? 6 : 0) + (canSee(zone, p, r) ? 6 : 0) - (asleep(r) ? 60 : 0);
      if (h.knows) s += (1 - share(r)) * 16 + (isMender(r) ? 5 : 0) + v.friends.filter((f) => f !== p && f.target === r.id).length * 5 - (r.mods.taken < 0.8 ? 8 : 0);
      if (s > most) { most = s; best = r; }
    }
    prey = best;
  };

  /** Whom he can hear casting something worth breaking off. */
  const toBreak = (v: View): PlayerEntity | null => {
    for (const r of v.rivals) {
      const c = r.casting;
      if (!c || c.def.castMs <= 0 || c.end - world.now < 60) continue;
      let k = heard.get(r.id);
      if (!k || k.start !== c.start) heard.set(r.id, k = { start: c.start, at: rng() < h.breaks ? c.start + h.react + rng() * h.waver : Infinity });
      if (world.now >= k.at) return r;
    }
    return null;
  };

  /** Ground that burns under him. Traps nobody sees. */
  const danger = (): Spot | null => {
    for (const f of zone.fields) if (f.def.for === 'foes' && !f.def.trap && zone.duel!.rivals(f.by.owner, p.id) && Math.hypot(f.x - p.move.x, f.z - p.move.z) < f.def.r + 0.4 && f.end - world.now > 900) return f;
    return null;
  };
  /** The best place near him by this measure, if it is better than where he stands. */
  const placeFor = (good: (s: Spot) => number, far: number): Spot | null => {
    let best: Spot | null = null, most = good(p.move) + 0.5;
    for (const s of placesAround(p.move, far)) { const g = good(s) - Math.hypot(s.x - p.move.x, s.z - p.move.z) * 0.15; if (g > most && straight(p.move.x, p.move.z, s.x, s.z)) { most = g; best = s; } }
    return best;
  };

  /** Where he goes. True: he has to get away, and will not stand still for anything. */
  const move = (v: View, foe: PlayerEntity): boolean => {
    const { now } = world, blades = v.rivals.filter((r) => isBlade(r) && distance(p, r) < NEAR + 2);
    face(foe.move);
    if (stunned(p)) { halt(); return false; }
    const fire = h.knows ? danger() : null;
    if (fire && !(blade && foe.hp < foe.stats.maxHp * 0.25)) { const out = placeFor((s) => Math.min(8, Math.hypot(s.x - fire.x, s.z - fire.z)) - (blade ? Math.hypot(s.x - foe.move.x, s.z - foe.move.z) * 0.4 : 0), 9); if (out) { walk(out); return true; } }
    if (blade) {
      if (edgeDistance(p, foe) > 1.5 || !canSee(zone, p, foe)) walk(foe.move); else halt();
      return false;
    }
    // Behind a corner for a moment, where somebody can mend him or he himself can.
    const heals = mender || p.activeAuras.some((a) => a.def.tick?.kind === 'heal') || v.friends.some((f) => f !== p && isMender(f));
    if (h.knows && share(p) < 0.4 && heals && now >= hideAgain && hunters(v, p).length > 0) { hideUntil = now + HIDE_MS; hideAgain = now + HIDE_AGAIN_MS; aim = null; }
    if (now < hideUntil) {
      aim ??= placeFor((s) => -v.rivals.filter((r) => sees(s, r.move)).length * 10 + Math.min(...v.rivals.map((r) => Math.hypot(r.move.x - s.x, r.move.z - s.z))) * 0.3, 12);
      if (aim && Math.hypot(aim.x - p.move.x, aim.z - p.move.z) > 0.5) { walk(aim); return true; }
    }
    // Away from a blade while it cannot follow.
    if (h.knows && blades.some((b) => pace(b) < pace(p) * 0.85 && distance(p, b) < NEAR + 2)) {
      if (!aim || Math.hypot(aim.x - p.move.x, aim.z - p.move.z) < 0.6) aim = placeFor((s) => Math.min(...blades.map((b) => Math.hypot(b.move.x - s.x, b.move.z - s.z))) + (sees(s, foe.move) ? 4 : 0) - Math.max(0, Math.hypot(foe.move.x - s.x, foe.move.z - s.z) - 21), 12);
      if (aim) { walk(aim); return true; }
    }
    aim = null;
    // Whoever mends has to see those he mends.
    const hurt = mender ? v.friends.filter((f) => f !== p && share(f) < 0.8).sort((a, b) => share(a) - share(b))[0] : undefined;
    if (hurt && (!canSee(zone, p, hurt) || distance(p, hurt) > 24)) { walk(hurt.move); return false; }
    if (distance(p, foe) > (p.casting ? 23 : FAR + 3) || !canSee(zone, p, foe)) walk(foe.move); else halt();
    return false;
  };

  /** One press, if there is one worth it. */
  const act = (v: View, foe: PlayerEntity, runs: boolean): void => {
    const { now } = world;
    if (stunned(p) || p.queued || p.control.actions.length > 0) return;
    const all: Ability[] = [];
    for (const id in p.build.known) { const d = inHand(p, id); if (d && isReady(d)) all.push(d); }
    const dist = edgeDistance(p, foe), visible = canSee(zone, p, foe), after = hunters(v, p), mine = share(p);
    // What cannot wait: it needs no free hand.
    const caster = toBreak(v);
    if (caster) { const d = all.find((o) => holds(p, o).breaks && inReach(zone, p, caster, o)); if (d) { if (p.casting) queueAction(p.control, { t: 'stopCast' }, now); press(d, caster); return; } }
    if (now < pressAt) return;
    const free = !p.casting && p.self.gcdEnd <= now + 200, may = (d: Ability): boolean => (d.gcd ? free : !p.casting || d.castMs === 0) && (!runs || d.castMs === 0);
    if (after.length > 0 || v.rivals.some((r) => distance(p, r) < 5)) {
      const safe = p.activeAuras.some((a) => (a.def.damageTakenMult ?? 1) < 0.8);
      const d = all.find((o) => may(o) && ((saves(p, o) === 'great' && mine < (h.knows ? 0.45 : 0.25) && !safe) || (saves(p, o) === 'small' && mine < 0.85)));
      if (d) { press(d, null); return; }
    }
    if (!blade) {
      const close = v.rivals.filter((r) => isBlade(r) && distance(p, r) < 4.8 && !stunned(r))[0];
      if (close) {
        const slow = all.find((o) => may(o) && o.area.k === 'aroundSelf' && !o.allies && holds(p, o).slow < 0.6 && distance(p, close) < o.area.r - 0.3);
        if (slow && heldFor(close, now) < 600) { press(slow, null); return; }
        const jump = all.find((o) => o.effects.some((f) => f.t === 'dash' && f.dir !== 'target'));
        // Not straight away, or he would only come after with everything he has.
        if (jump && h.knows && may(jump) && (heldFor(close, now) > 800 || mine < 0.6)) {
          const back = jump.effects.some((f) => f.t === 'dash' && f.dir === 'back');
          if (back) face(close.move); else { const to = placeFor((s) => Math.hypot(s.x - close.move.x, s.z - close.move.z), 12); if (to) walk(to); }
          press(jump, null); return;
        }
      }
    } else if (dist > 5.5 && visible) {
      const d = all.find((o) => o.effects.some((f) => (f.t === 'dash' && f.dir === 'target') || (f.t === 'haul' && f.distance > 0)) && inReach(zone, p, foe, o));
      if (d) { press(d, foe); return; }
    }
    // A light for all of them, when more than one is badly off.
    const light = mender && v.friends.filter((f) => distance(p, f) < 9 && share(f) < 0.5).length >= Math.min(2, v.friends.length) ? all.find((o) => o.id === 'last_lantern' && may(o)) : undefined;
    if (light) { press(light, null); return; }
    let best: Ability | null = null, on: PlayerEntity | null = null, most = 0;
    const offer = (d: Ability, w: number, target: PlayerEntity | null): void => { const s = w / Math.max(GCD_MS, d.castMs); if (s > most) { most = s; best = d; on = target; } };
    if (free) for (const d of all) {
      if (!d.gcd || !may(d)) continue;
      if (d.target === 'ally' || d.area.k === 'aroundTarget' && d.allies) for (const f of v.friends) {
        const many = d.area.k === 'aroundTarget' ? v.friends.filter((o) => distance(f, o) < 9) : [f], need = share(f);
        // Somebody near his end is worth more than numbers say, and nobody mends a scratch.
        if (need > 0.92 && hunters(v, f).length === 0) continue;
        if (f === p || inReach(zone, p, f, d)) offer(d, many.reduce((s, o) => s + help(p, o, d, hunters(v, o).length > 0), 0) * (need < 0.35 ? 2.2 : need < 0.6 ? 1.5 : 1) * (mender ? 1 : 0.5), f);
      }
      else if (saves(p, d) === null) for (const r of v.rivals) {
        const near = v.rivals.filter((o) => distance(r, o) < 5).length, hold = holds(p, d), round = d.area.k === 'aroundSelf' || d.area.k === 'frontCone';
        if (r !== foe && !(hold.fragile && v.rivals.length > 1)) continue;
        if (round ? distance(p, r) > (d.area as { r: number }).r - 0.2 || !canSee(zone, p, r) : d.target === 'enemy' ? !inReach(zone, p, r, d) : d.effects.some((f) => f.t === 'field') ? distance(p, r) > 4 : true) continue;
        // To sleep with one nobody is at: whoever mends first.
        if (hold.fragile) { if (r !== foe && v.friends.every((f) => f.target !== r.id) && heldFor(r, now) === 0 && !r.activeAuras.some((a) => a.def.harmful && a.def.tick)) offer(d, p.stats.power * (isMender(r) ? 4 : 2.5), r); continue; }
        if (asleep(r) || (near > 1 && d.area.k !== 'single' && v.rivals.some((o) => asleep(o) && distance(o, r) < 6))) continue;
        let w = harm(p, r, d, round ? v.rivals.filter((o) => distance(p, o) < (d.area as { r: number }).r).length : near, now);
        // Holding him: to finish him, to keep him off, or to stay with him.
        if (h.knows && heldFor(r, now) < 400) { if (hold.stun > 0) w += p.stats.power * (hold.stun / 1000) * (share(r) < 0.5 || mine < 0.5 ? 0.6 : 0.25); else if (hold.slow < 0.7 && (blade ? !isBlade(r) : isBlade(r) && distance(p, r) < 14)) w += p.stats.power * (1 - hold.slow) * 1.1; }
        offer(d, w, d.target === 'enemy' ? r : null);
      }
    }
    // Before he runs dry, not after: it takes a while to pay.
    const spring = h.knows && p.self.res < p.self.mres * 0.55 ? all.find((o) => may(o) && refills(p, o)) : undefined;
    if (spring) { press(spring, null); return; }
    // What makes the next blows better, when they are about to come.
    if (h.knows && visible && !asleep(foe) && dist < (blade ? 3.5 : 24) && share(foe) > 0.25 && !stunned(p)) {
      const d = all.find((o) => BOONS.has(o.id) && may(o) && (o.target !== 'enemy' || inReach(zone, p, foe, o)) && !p.activeAuras.some((a) => o.effects.some((f) => f.t === 'aura' && f.aura === a.def.id)) && !foe.activeAuras.some((a) => o.effects.some((f) => f.t === 'aura' && f.aura === a.def.id)));
      if (d && !(mender && mine < 0.5)) { press(d, d.target === 'enemy' ? foe : null); return; }
    }
    // Needs no free hand, and there is something in it.
    const extra = all.find((d) => !d.gcd && d.target === 'enemy' && !BOONS.has(d.id) && inReach(zone, p, foe, d) && !asleep(foe) && (holds(p, d).breaks ? blade && !foe.casting && foe.classId !== 'mage' && heldFor(foe, now) < 200 && holds(p, d).stun > 0 : holds(p, d).slow < 0.7 ? h.knows && heldFor(foe, now) < 400 : false));
    if (extra && !p.casting) { press(extra, foe); return; }
    if (best && free) { if ((best as Ability).castMs > 0) halt(); press(best, on); }
  };

  return {
    begin() { blade = isBlade(p); mender = isMender(p); prey = null; heard = new Map(); goal = next = aim = null; hideUntil = hideAgain = pressAt = wayAt = choiceAt = 0; halt(); yaw = p.move.yaw; },
    think(live) {
      const { now } = world;
      if (!live || p.state === 'dead') halt(); else {
        const v = look(zone, p);
        choose(v);
        if (!prey) halt(); else {
          // Somebody with a bow and a knife keeps off a warrior, and stays with everybody else.
          blade = isBlade(p) && (p.classId === 'warrior' || prey.classId !== 'warrior');
          const foe = prey, runs = move(v, foe);
          // Nobody walks out of his own spell, unless the ground burns or he has to get away.
          if (p.casting && p.casting.def.castMs > 0 && !(runs && share(p) < 0.4)) halt();
          if (p.target !== foe.id) queueAction(p.control, { t: 'target', id: foe.id }, now);
          if (asleep(foe)) { if (p.self.auto) queueAction(p.control, { t: 'auto', on: false }, now); } else if (!p.self.auto && p.target === foe.id) queueAction(p.control, { t: 'auto', on: true }, now);
          act(v, foe, runs);
        }
      }
      for (let k = 1; k <= 3; k++) { const c: WireCommand = [p.control.receivedSeq + 1, mx, mz, yaw, 0]; enqueueCommands(p.control, [c], now + k * STEP_MS); }
    },
  };
}
