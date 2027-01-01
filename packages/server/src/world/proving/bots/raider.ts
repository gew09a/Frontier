import { GCD_MS, INPUT_RATE, mulberry32, type Ability, type WireCommand } from '@frontier/shared';
import { FIELD, type BotSkill } from '@frontier/shared/proving';
import { enqueueCommands, queueAction } from '../../../sim/control.ts';
import { canSee, distance, edgeDistance } from '../../../sim/combat/rules.ts';
import type { EnemyEntity, Entity, PlayerEntity } from '../../../sim/entities.ts';
import type { World } from '../../../sim/world.ts';
import type { Zone } from '../../../sim/zone.ts';
import type { Bot } from './bot.ts';
import { isMender, isTank, isUnderIt, sightOf, strikesAhead, wayOut, type Sight } from './sight.ts';
import { BOONS, isBlade, saves, share, stunned } from './view.ts';
import type { Spot } from './ways.ts';
import { harm, help, holds, inHand, refills } from './worth.ts';

/**
 * Somebody who fights against a boss, or against any enemies, for the places nobody has taken. The same keys as everybody, and he knows what each of them is
 * worth from the tables (worth.ts). Whoever can hold stands in front and turns the boss away from the others, whoever mends looks after all of them, and the
 * rest goes for whom it is about now. He steps out of what he sees coming, as late as somebody of his skill does, and now and then not at all.
 */
interface Habits { readonly react: number; readonly waver: number; readonly rest: number; /** Of so many casts he means to break one. */ readonly breaks: number; /** Of so many warnings he misses one. */ readonly misses: number; /** Uses what makes him better, and what saves him. */ readonly knows: boolean }
const HABITS: Readonly<Record<BotSkill, Habits>> = {
  new: { react: 800, waver: 700, rest: 450, breaks: 0.4, misses: 0.2, knows: false },
  good: { react: 420, waver: 350, rest: 120, breaks: 0.8, misses: 0.06, knows: true },
  best: { react: 200, waver: 0, rest: 0, breaks: 1, misses: 0, knows: true },
};
const STEP_MS = 1000 / INPUT_RATE;
/** Where somebody who shoots stands, and from where he draws nearer. */
const FAR = 15, TOO_FAR = 21;
/** So many wounds in his armor are enough for whoever holds: the next one takes over. */
const TORN = 2;
/** Nobody presses himself into the wall. */
const EDGE = 9, inside = (s: Spot): boolean => s.x > FIELD.bounds.minX + EDGE && s.x < FIELD.bounds.maxX - EDGE && s.z > FIELD.bounds.minZ + EDGE && s.z < FIELD.bounds.maxZ - EDGE && Math.abs(s.x) + Math.abs(s.z) < 76;
const MEASURE = 1;
const isBoss = (e: Entity): boolean => e.kind === 'enemy' && e.def.rank === 'boss';
const torn = (p: PlayerEntity): number => p.activeAuras.find((a) => a.def.harmful && (a.def.physicalTakenMult ?? 1) > 1)?.stacks ?? 0;

export function createRaider(world: World, zone: Zone, p: PlayerEntity, skill: BotSkill): Bot {
  const h = HABITS[skill], rng = mulberry32(p.id * 7919 + 13);
  // Known when it begins: until then nobody has told him what he is.
  let blade = false, mender = false, tank = false;
  let mx = 0, mz = 0, yaw = p.move.yaw, prey: EnemyEntity | null = null, pressAt = 0, req = 0, out: Spot | null = null, bearing = rng() * Math.PI * 2;
  /** What he has seen coming, and casts he has heard: when he answers, or never. */
  let seen = new Map<number, number>(), heard = new Map<number, { start: number; at: number }>();

  const halt = (): void => { mx = 0; mz = 0; };
  const face = (o: Spot): void => { yaw = Math.atan2(o.x - p.move.x, o.z - p.move.z); };
  const walk = (to: Spot, near = 0.35): void => {
    const dx = to.x - p.move.x, dz = to.z - p.move.z, d = Math.hypot(dx, dz);
    if (d < near) { halt(); return; }
    mx = dx / d; mz = dz / d;
  };
  const press = (def: Ability, target: Entity | null): void => {
    queueAction(p.control, { t: 'cast', req: ++req, abil: def.id, target: target?.id ?? null, seq: p.control.receivedSeq, using: [...def.agreed] }, world.now);
    pressAt = world.now + 100 + h.rest * (0.5 + rng());
  };
  const isReady = (def: Ability): boolean => (p.self.cds[def.id] ?? 0) <= world.now + 30 && p.self.res >= def.cost && (!def.needsPet || p.self.pet !== null) && !(def.cooldownMs > 0 && p.casting?.def.id === def.id);
  const inReach = (o: Entity, def: Ability): boolean => (def.range <= 0 || edgeDistance(p, o) <= def.range - 0.2) && canSee(zone, p, o);
  const has = (e: Entity, id: string): boolean => e.activeAuras.some((a) => a.def.id === id);

  /** His armor is in pieces and mine is not: my turn. */
  const takesOver = (holder: PlayerEntity): boolean => torn(holder) >= TORN && torn(p) <= torn(holder) - 2;

  /** Whoever holds takes whom nobody holds; of two who hold the one with the whole armor has the boss. Everybody else goes for the same one: first for whoever has been called. */
  const choose = (v: Sight): EnemyEntity | null => {
    const boss = v.foes.find(isBoss), small = v.foes.filter((e) => e !== boss);
    if (tank) {
      const mine = v.tanks.indexOf(p), holder = v.tanks.find((t) => t.id === boss?.target);
      const has = boss && (holder === p ? true : holder ? takesOver(holder) : mine === 0);
      if (boss && has) return boss;
      const loose = small.filter((e) => !v.tanks.some((t) => t.id === e.target)), near = (l: readonly EnemyEntity[]): EnemyEntity | undefined => l.reduce<EnemyEntity | undefined>((m, e) => (!m || distance(p, e) < distance(p, m) ? e : m), undefined);
      return near(loose) ?? near(small.filter((e) => e.target === p.id)) ?? near(small) ?? boss ?? null;
    }
    if (small.length === 0) return boss ?? null;
    // Who mends or sings first, then whoever is nearly done: all of them at the same one.
    const worth = (e: EnemyEntity): number => (e.def.preferredRange > 6 ? 0.5 : 0) + (1 - e.hp / e.stats.maxHp) - (blade ? distance(p, e) * 0.03 : 0) + (e === prey ? 0.1 : 0) - e.stats.maxHp / 1e5;
    return small.reduce((m, e) => (worth(e) > worth(m) ? e : m));
  };

  /** What comes down where he stands, as far as he has noticed it; and everything that is drawn, for where he goes. */
  const coming = () => {
    const { now } = world, drawn = zone.telegraphs.filter((t) => t.end > now - 120);
    for (const t of drawn) if (!seen.has(t.id)) seen.set(t.id, rng() < h.misses ? Infinity : t.start + h.react + rng() * h.waver);
    if (seen.size > 200) seen = new Map([...seen].slice(-60));
    return drawn.filter((t) => now >= seen.get(t.id)!);
  };
  /** True: he has to get away now. */
  const move = (v: Sight, foe: EnemyEntity): boolean => {
    face(foe.move);
    if (stunned(p)) { halt(); return false; }
    const under = coming(), e = foe.move;
    if (under.some((t) => isUnderIt(t, p.move, 0.3))) {
      if (!out || under.some((t) => isUnderIt(t, out!, 0.3))) out = wayOut(p.move, under, inside, (s) => -Math.abs(Math.hypot(s.x - e.x, s.z - e.z) - (blade ? 2.5 : FAR)));
      if (out) { walk(out, 0.2); return true; }
    }
    out = null;
    const d = distance(p, foe);
    let to: Spot | null = null;
    if (tank || (blade && foe.target === p.id) || (blade && !strikesAhead(foe))) { if (edgeDistance(p, foe) > 1.5) to = e; }
    else if (blade) {
      // Behind him, a little to one side each.
      const a = e.yaw + Math.PI + ((p.id % 5) - 2) * 0.35, r = foe.radius + 1.2, at = { x: e.x + Math.sin(a) * r, z: e.z + Math.cos(a) * r };
      const front = Math.cos(Math.atan2(p.move.x - e.x, p.move.z - e.z) - e.yaw);
      if (edgeDistance(p, foe) > 1.6 || front > 0.2) to = d < foe.radius + 4 && front > 0.2 ? { x: e.x + Math.sin(e.yaw + Math.PI / 2 * (Math.sin(Math.atan2(p.move.x - e.x, p.move.z - e.z) - e.yaw) >= 0 ? 1 : -1)) * (r + 1.5), z: e.z + Math.cos(e.yaw + Math.PI / 2 * (Math.sin(Math.atan2(p.move.x - e.x, p.move.z - e.z) - e.yaw) >= 0 ? 1 : -1)) * (r + 1.5) } : at;
    } else {
      const hurt = mender ? v.friends.filter((f) => f !== p && share(f) < 0.8 && distance(p, f) > 24)[0] : undefined;
      if (hurt) to = hurt.move;
      // Spread out round him, each at a bearing of his own: then one mark on the ground is one person's business.
      else if (d > (p.casting ? 24 : TOO_FAR)) to = { x: e.x + Math.sin(bearing) * FAR * 0.8, z: e.z + Math.cos(bearing) * FAR * 0.8 };
      else if (h.knows && !p.casting && foe.target !== p.id && (d < 8 || (strikesAhead(foe) && d < 11 && Math.cos(Math.atan2(p.move.x - e.x, p.move.z - e.z) - e.yaw) > 0.5))) { to = { x: e.x + Math.sin(bearing) * FAR, z: e.z + Math.cos(bearing) * FAR }; if (!inside(to)) { bearing += 1; to = null; } }
      // Away from whoever limps behind him.
      else if (h.knows && !tank && foe.target === p.id && d < 7 && foe.mods.speed < 0.75 && !foe.mods.stunned) { const s = wayOut(p.move, under, inside, (q) => Math.hypot(q.x - e.x, q.z - e.z) * 3); if (s) { walk(s); return true; } }
      if (!to && !canSee(zone, p, foe)) to = e;
    }
    if (!to) { halt(); return false; }
    walk(to);
    // Not into something that is about to come down.
    const step = { x: p.move.x + mx * 1.4, z: p.move.z + mz * 1.4 };
    if (under.some((t) => isUnderIt(t, step, 0.3))) halt();
    return false;
  };

  /** Whom he can hear casting something worth breaking off. */
  const toBreak = (v: Sight): EnemyEntity | null => {
    for (const e of v.foes) {
      const c = e.casting;
      if (!c || !c.def.interruptible || c.end - world.now < 60) continue;
      let k = heard.get(e.id);
      if (!k || k.start !== c.start) heard.set(e.id, k = { start: c.start, at: rng() < h.breaks ? c.start + h.react + rng() * (h.waver + 300) : Infinity });
      if (world.now >= k.at) return e;
    }
    return null;
  };

  const act = (v: Sight, foe: EnemyEntity, runs: boolean): void => {
    const { now } = world;
    if (stunned(p) || p.queued || p.control.actions.length > 0) return;
    const all: Ability[] = [];
    for (const id in p.build.known) { const d = inHand(p, id); if (d && isReady(d)) all.push(d); }
    const caster = toBreak(v);
    if (caster) { const d = all.find((o) => holds(p, o).breaks && inReach(caster, o)); if (d) { if (p.casting) queueAction(p.control, { t: 'stopCast' }, now); press(d, caster); return; } }
    if (now < pressAt) return;
    const mine = share(p), after = v.foes.filter((e) => e.target === p.id), free = !p.casting && p.self.gcdEnd <= now + 200, may = (d: Ability): boolean => (d.gcd ? free : !p.casting || d.castMs === 0) && (!runs || d.castMs === 0);
    if (tank) {
      const stance = all.find((o) => o.effects.some((f) => f.t === 'toggleAura' && !has(p, f.aura)));
      if (stance) { press(stance, null); return; }
      // Somebody else has him who should not. Two who hold do not call him back and forth.
      const other = v.tanks.find((t) => t.id === foe.target);
      if (foe.target !== null && foe.target !== p.id && (!other || (isBoss(foe) && takesOver(other)))) { const d = all.find((o) => o.effects.some((f) => f.t === 'taunt') && (o.target !== 'enemy' ? distance(p, foe) < 8 : inReach(foe, o))); if (d) { press(d, d.target === 'enemy' ? foe : null); return; } }
    }
    if (after.length > 0) {
      const safe = p.activeAuras.some((a) => a.def.id !== 'defensive_stance' && (a.def.damageTakenMult ?? 1) < 0.8), d = all.find((o) => may(o) && ((saves(p, o) === 'great' && mine < (h.knows ? 0.5 : 0.25) && !safe) || (saves(p, o) === 'small' && mine < 0.9)));
      if (d) { press(d, null); return; }
    }
    if (!blade) {
      const close = after.find((e) => distance(p, e) < 4.8 && !e.def.stunImmune && !e.mods.stunned);
      if (close) {
        const slow = all.find((o) => may(o) && o.area.k === 'aroundSelf' && !o.allies && holds(p, o).slow < 0.6 && distance(p, close) < o.area.r - 0.3);
        if (slow && close.mods.speed > 0.8) { press(slow, null); return; }
        const jump = h.knows ? all.find((o) => may(o) && o.effects.some((f) => f.t === 'dash' && f.dir !== 'target')) : undefined;
        if (jump && close.mods.speed < 0.8) {
          if (jump.effects.some((f) => f.t === 'dash' && f.dir === 'back')) face(close.move); else { const to = wayOut(p.move, zone.telegraphs, inside, (q) => Math.hypot(q.x - close.move.x, q.z - close.move.z) * 3); if (to) walk(to); }
          press(jump, null); return;
        }
      }
    } else if (edgeDistance(p, foe) > 5.5 && !runs) {
      const d = all.find((o) => o.effects.some((f) => f.t === 'dash' && f.dir === 'target') && inReach(foe, o));
      if (d && !zone.telegraphs.some((t) => isUnderIt(t, foe.move, 1.5))) { press(d, foe); return; }
    }
    const light = mender && v.friends.filter((f) => distance(p, f) < 9 && share(f) < 0.5).length >= Math.min(2, v.friends.length) ? all.find((o) => o.id === 'last_lantern' && may(o)) : undefined;
    if (light) { press(light, null); return; }
    let best: Ability | null = null, on: Entity | null = null, most = 0;
    const offer = (d: Ability, w: number, target: Entity | null): void => { const s = w / Math.max(GCD_MS, d.castMs); if (s > most) { most = s; best = d; on = target; } };
    if (free) {
      const hurt = v.friends.filter((f) => share(f) < 0.92 || v.foes.some((e) => e.target === f.id));
      // Whoever mends strikes only when nobody needs him, and pays for it only when he has plenty.
      const needed = mender && hurt.some((f) => share(f) < 0.8), saving = mender && p.self.res < p.self.mres * 0.8;
      for (const d of all) {
        if (!d.gcd || !may(d)) continue;
        if (d.target === 'ally' || (d.area.k === 'aroundTarget' && d.allies)) {
          for (const f of hurt) {
            if (f !== p && !inReach(f, d)) continue;
            const hunted = v.foes.some((e) => e.target === f.id), many = d.area.k === 'aroundTarget' ? v.friends.filter((o) => distance(f, o) < 9) : [f], need = share(f);
            offer(d, many.reduce((s, o) => s + help(p, o, d, hunted && o === f, MEASURE), 0) * (need < 0.35 ? 2.2 : need < 0.6 ? 1.6 : 1) * (!mender ? 0.5 : need < 0.8 ? 10 : 1.5), f);
          }
        } else if (saves(p, d) === null && !(saving && d.cost > 0) && !(needed && !saving)) {
          const round = d.area.k === 'aroundSelf' || d.area.k === 'frontCone', hold = holds(p, d);
          if (hold.fragile) continue;
          if (round ? distance(p, foe) > (d.area as { r: number }).r + foe.radius - 0.3 : d.target === 'enemy' ? !inReach(foe, d) : d.effects.some((f) => f.t === 'field') ? distance(p, foe) > 4 : true) continue;
          let w = harm(p, foe, d, round ? v.foes.filter((o) => distance(p, o) < (d.area as { r: number }).r + o.radius).length : v.foes.filter((o) => distance(foe, o) < 5).length, now, MEASURE);
          // What holds him is worth the blows he does not strike.
          if (h.knows && foe.target === p.id && !foe.def.stunImmune && !foe.mods.stunned) { if (hold.stun > 0) w += p.stats.power * (hold.stun / 1000) * 0.5; else if (hold.slow < 0.7 && !blade && foe.def.preferredRange < 6 && foe.mods.speed > 0.8) w += p.stats.power * (1 - hold.slow) * 1.1; }
          // Whoever holds has to be worse to look at than the others.
          if (tank) w *= 1 + 0.25 * (d.effects.reduce((m, f) => (f.t === 'damage' ? Math.max(m, f.threat ?? 1) : m), 1) - 1);
          offer(d, w, d.target === 'enemy' ? foe : null);
        }
      }
    }
    const spring = h.knows && p.self.res < p.self.mres * 0.55 ? all.find((o) => may(o) && refills(p, o)) : undefined;
    if (spring) { press(spring, null); return; }
    if (h.knows && edgeDistance(p, foe) < (blade ? 3.5 : 22) && foe.hp > p.stats.maxHp * 0.6) {
      const d = all.find((o) => BOONS.has(o.id) && may(o) && (o.target !== 'enemy' || inReach(foe, o)) && !o.effects.some((f) => f.t === 'aura' && (has(p, f.aura) || has(foe, f.aura))));
      if (d && !(mender && v.friends.some((f) => share(f) < 0.5))) { press(d, d.target === 'enemy' ? foe : null); return; }
    }
    const extra = all.find((d) => !d.gcd && d.target === 'enemy' && !BOONS.has(d.id) && !d.effects.some((f) => f.t === 'taunt' || f.t === 'dash') && !holds(p, d).breaks && harm(p, foe, d, 1, now, MEASURE) > 0 && inReach(foe, d));
    if (extra && !p.casting) { press(extra, foe); return; }
    if (best && free) { if ((best as Ability).castMs > 0) halt(); press(best, on); }
  };

  return {
    begin() { blade = isBlade(p); mender = isMender(p); tank = isTank(p); prey = null; seen = new Map(); heard = new Map(); out = null; pressAt = 0; bearing = ((p.id * 2.399) % (Math.PI * 2)); halt(); yaw = p.move.yaw; },
    think(live) {
      const { now } = world;
      if (!live || p.state === 'dead') halt(); else {
        const v = sightOf(zone); prey = choose(v);
        // Whoever holds goes first; the others come when somebody has his eye on him.
        const first = v.tanks[0], waits = first !== undefined && first !== p && v.foes.every((e) => e.threat.entries.size === 0);
        if (!prey || waits) halt(); else {
          const foe = prey, runs = move(v, foe);
          if (p.casting && p.casting.def.castMs > 0 && !runs) halt();
          if (p.target !== foe.id) queueAction(p.control, { t: 'target', id: foe.id }, now);
          else if (!p.self.auto) queueAction(p.control, { t: 'auto', on: true }, now);
          act(v, foe, runs);
        }
      }
      for (let k = 1; k <= 3; k++) { const c: WireCommand = [p.control.receivedSeq + 1, mx, mz, yaw, 0]; enqueueCommands(p.control, [c], now + k * STEP_MS); }
    },
  };
}
