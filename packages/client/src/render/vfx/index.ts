import { ENEMIES, PLAYER_SPEED, mulberry32, type EnemyId } from '@frontier/shared';
import type { ClientEntity, CreateModule } from '../../contracts.ts';
import { createAuraLoops } from './auras.ts';
import { createBeckon } from './beckon.ts';
import { createBodies } from './bodies.ts';
import { createBolts } from './bolts.ts';
import { createCasting } from './casting.ts';
import { clamp01 } from './core/ease.ts';
import { createStage, type PlayAt, type Seq } from './core/stage.ts';
import { legs } from './core/glsl.ts';
import { autoSwingOf, HEAVY_AUTO } from './data/enemy.ts';
import { DEATH, LORD_FALL, RETURN, WOUND, WOUND_PLAYER, fleshOf, passingOf } from './data/flesh.ts';
import { CRIT, CRIT_RING, DOT, HEAL_DIRECT, HITS, HOT, HURT, IMMUNE } from './data/hits.ts';
import { boltFor, breakBits, fadeBits, fxFor, TIER_SCALE } from './data/index.ts';
import { COINS, consumeSeq, DISCOVERED, GOODS_TAKEN, LEARNED, TALE_PAID } from './data/moments.ts';
import * as W from './data/world.ts';
import { useDirector, type FireEvent, type Hit } from './director.ts';
import { createHandiwork } from './handiwork.ts';
import { createHazards } from './hazards.ts';
import { createMatter } from './matter.ts';
import { createPlace, heft } from './place.ts';
import { surfaceAt } from './surface.ts';
import { KIT_MOMENTS } from './data/skills/kits.ts';
import { AURA_MOMENTS } from './data/skills/auras.ts';
import { createFields } from './fields.ts';
import { createSideRings } from './sides.ts';
import { createStrikes } from './strikes.ts';
import { createVolleys } from './volley.ts';
import { createWakes } from './wakes.ts';
import { createWaters } from './water.ts';
import { createWarnings } from './warnings.ts';

/** Shake fades with distance but never vanishes for things that happen on screen. */
const SHAKE_NEAR = 6, SHAKE_FAR = 28;
/** Trauma from being hit, by what hit me. */
const HURT_SHAKE = { small: 0.07, medium: 0.16, large: 0.36 } as const;

/** Body radius from which every step and the fall itself shake the ground: world bosses only. */
const GIANT = 1.4;
/** Champions and commanders go down with half of that weight. */
const LORD = 0.97;

export const createVfx: CreateModule = (ctx) => {
  const { state, bus } = ctx;
  // Live play seeds from nothing in particular; determinism only matters to the preview, which reseeds.
  const rng = mulberry32(0x5eed);
  const { director, done } = useDirector(ctx);

  const shake = (amount: number, x: number, z: number): void => {
    if (!ctx.settings.shake) return;
    const me = state.me, d = me ? Math.hypot(x - me.x, z - me.z) : 0;
    const k = 1 - 0.8 * clamp01((d - SHAKE_NEAR) / (SHAKE_FAR - SHAKE_NEAR));
    if (amount * k > 0.015) ctx.shake(amount * k);
  };
  const stage = createStage({ groundHeight: ctx.groundHeight, resolve: (id, name, out) => place.anchor(id, name, out), shake, calm: () => ctx.settings.reduceFlashing, dust: (x, z) => (surfaceAt(state.zone, x, z) === 'ash' ? 'soot' : 'haze'), rng });
  const matter = createMatter(ctx);
  const place = createPlace(ctx, () => stage, matter);
  ctx.scene.add(stage.object);
  stage.object.userData.stats = stage.stats;

  const casting = createCasting(ctx, stage, place, (abil) => fxFor(abil)?.cast, rng, matter);
  const bolts = createBolts(ctx, stage, place, director, (ev) => boltFor(ev.abil, place.entity(ev.src)?.def ?? null), rng);
  const warnings = createWarnings(ctx, stage, place, director, rng);
  const volleys = createVolleys(ctx, stage, place, rng), strikes = createStrikes(ctx, stage, place, rng), wakes = createWakes(ctx, stage, place), waters = createWaters(ctx, stage);
  const fields = createFields(ctx, stage, rng), sides = createSideRings(ctx, stage);
  const auras = createAuraLoops(ctx, stage, place, rng);
  const bodies = createBodies(ctx, stage, place, rng);
  const hands = createHandiwork(ctx, stage, shake, rng);
  const beckon = createBeckon(ctx, stage, place, rng), hazards = createHazards(ctx, stage);

  /** Alternates mirrored swings per attacker, in step with the animation's own alternation. */
  const swings = new Map<number, number>();

  const at = (seq: Seq | undefined, p: PlayAt | null): void => { if (seq && p) stage.play(seq, p); };
  /** Belongs to a person and walks along with them. */
  const followed = (seq: Seq, id: number): void => { const p = place.under(id); if (p) { p.frame = stage.frames.acquire(id, 'feet'); stage.play(seq, p); } };
  const isEnemy = (e: ClientEntity | null): boolean => e?.kind === 'enemy';
  /** Bigger bodies take bigger hits, but not in proportion. */
  const bulk = (e: ClientEntity | null): number => (e ? Math.min(1.6, Math.max(0.75, Math.sqrt(place.height(e) / 1.9))) : 1);
  /** Far hits are drawn a little larger than life: at 25 m an honest spark is three pixels. */
  const legible = (p: PlayAt): number => 1 + 0.45 * clamp01((Math.hypot(p.x - ctx.camera.position.x, p.z - ctx.camera.position.z) - 11) / 16);
  const targetOf = (ev: FireEvent): number | null => (ev.target === ev.src ? null : ev.target);

  /**
   * The camera sits right behind me, so my own melee sparks would burst behind my helmet. Lift them
   * over the shoulder, on the side the blade came from.
   */
  const clearOfHero = (p: PlayAt, src: number): void => {
    if (src !== state.me?.id || p.reach > 4.2) return;
    // Far enough to the side that the face and chest of whoever I hit stay clear of the star.
    const m = ctx.camera.matrixWorld.elements, wide = 0.26 + p.radius * 0.55, side = (swings.get(src) ?? 0) % 2 ? wide : -wide;
    p.x += m[0]! * side; p.z += m[2]! * side;
    p.y += 0.34;
  };

  const onHit = (h: Hit): void => {
    const { ev, def } = h;
    const dst = place.entity(ev.dst), src = place.entity(ev.src), mine = ev.dst === state.me?.id;
    const p = place.struck(ev.src, ev.dst);
    if (!p || !dst) return;
    const size = bulk(dst) * legible(p);
    clearOfHero(p, ev.src);
    if (ev.immune) { p.scale = size; stage.play(IMMUNE, p); return; }
    if (ev.kind === 'dot') { const seq = DOT[ev.school] ?? DOT.nature!; p.scale = size; stage.play(seq, p); return; }
    const fx = def ? fxFor(def.id) : undefined;
    const accent = ev.crit ? 1.18 : 1;
    if (h.steady) { p.scale = 0.75 * size; stage.play(fx?.impact ?? HITS[ev.school], p); return; }
    if (!h.late) {
      if (fx?.impact) p.scale = accent * size;
      else p.scale = (def ? TIER_SCALE[h.tier] : 0.78) * accent * size;
      const heavy = !def && isEnemy(src) && src !== null && place.radius(src) > 0.8;
      // Players bleed light and steel; the school still shows when it is magic.
      const base = dst.kind === 'player' ? (ev.school === 'physical' ? HURT : HITS[ev.school]) : heavy ? HEAVY_AUTO : HITS[ev.school];
      stage.play(fx?.impact ?? base, p);
      if (ev.school === 'physical') { const wound = dst.kind === 'player' ? WOUND_PLAYER : WOUND[fleshOf(dst.def)]; if (wound) stage.play(wound, p); }
      if (fx?.impactGround) { const y = p.y; p.y = ctx.groundHeight(dst.x, dst.z); p.x = dst.x; p.z = dst.z; p.scale = accent; stage.play(fx.impactGround, p); p.y = y; }
    }
    if (ev.crit) { const c = place.struck(ev.src, ev.dst); if (c) { clearOfHero(c, ev.src); c.scale = size * (def ? 0.85 + 0.15 * TIER_SCALE[h.tier] : 0.7); stage.play(CRIT, c); if (def) stage.play(CRIT_RING, c); } }
    if (mine) {
      // A telegraphed blow already shook the camera when it landed.
      const big = def && 'telegraph' in def ? 0.1 : def ? HURT_SHAKE[h.tier] : src && place.radius(src) > 0.8 ? 0.16 : HURT_SHAKE.small;
      shake(big + (ev.crit ? 0.18 : 0), dst.x, dst.z);
    } else if (ev.crit && ev.src === state.me?.id) shake(0.1, dst.x, dst.z);
  };

  const fromChest = (ev: FireEvent): PlayAt | null => {
    const p = place.from(ev.src, 'chest', targetOf(ev));
    if (!p) return null;
    // Area swings go where the server aimed them, not where the first victim happens to stand.
    if (ev.target === null) { p.yaw = ev.yaw; p.dx = Math.sin(ev.yaw); p.dy = 0; p.dz = Math.cos(ev.yaw); }
    return p;
  };

  const stop = director.listen({
    press(abil, target) {
      const me = state.me;
      const fx = fxFor(abil);
      if (!me || !fx) return;
      // Cast-time abilities answer the key with their build-up; this is only the first spark of it.
      if (fx.cast) { const p = place.from(me.id, fx.cast.anchor, target); if (p) { p.scale = 0.6; stage.play(FIRST_SPARK, p); } }
    },
    release(ev, def) {
      const src = place.entity(ev.src);
      const fx = def ? fxFor(def.id) : undefined;
      if (!fx) return;
      const from = def?.fx.cast === 'shout' ? 'head' : def?.fx.cast === 'dash' ? 'chest' : 'muzzle';
      const r = place.from(ev.src, from, def?.fx.cast === 'dash' ? null : targetOf(ev));
      // Wind that belongs to a leaping body leaves with it.
      if (r && from === 'chest') r.frame = stage.frames.acquire(ev.src, 'chest');
      const k = src && !(def && 'telegraph' in def) ? heft(place.radius(src)) : 1;
      if (r) r.scale = k;
      at(fx.release, r);
      if (fx.ground) {
        const p = place.under(ev.src);
        if (p && ev.target !== null && targetOf(ev) !== null) { const t = place.entity(ev.target); if (t && src) { p.yaw = Math.atan2(t.x - src.x, t.z - src.z); p.dx = Math.sin(p.yaw); p.dz = Math.cos(p.yaw); } }
        if (p) p.scale = k;
        at(fx.ground, p);
      }
      if (def && fx.thrown && !('telegraph' in def) && def.area.k === 'aroundTarget') strikes.start(ev, fx, def.area.r);
      if (def?.id === 'blink') wakes.start(ev.src);
      if (def?.id === 'volley') volleys.start(ev, def.area.k === 'aroundTarget' ? def.area.r : 5);
    },
    swing(ev, def, n) {
      const p = fromChest(ev);
      if (!p) return;
      // Quick blows come from the other side each time.
      p.flip = n % 2 ? -1 : 1;
      if (def) {
        const fx = fxFor(def.id);
        if (fx?.swing) stage.play(fx.swing, p);
        return;
      }
      const src = place.entity(ev.src);
      if (!src) return;
      const turn = swings.get(ev.src) ?? 0;
      swings.set(ev.src, turn + 1);
      p.flip = turn % 2 ? -1 : 1;
      p.dy = 0;
      stage.play(autoSwingOf(src.def), p);
    },
    contact(ev, def) {
      const fx = def ? fxFor(def.id) : undefined;
      if (!fx?.contact) return;
      const p = fromChest(ev);
      if (p) { p.bloom = 0.62; stage.play(fx.contact, p); }
    },
    launch: (f) => bolts.launch(f),
    // Nobody was hurt, or the server said no: the thing comes apart in its own colours. No star, no burst.
    expire(f) { const p = stage.aim(f.x, f.y, f.z); p.scale = 0.7; stage.play(fadeBits(fxFor(f.fire.abil ?? '')), p); },
    fizzle(f, ev) {
      volleys.stop(ev); strikes.stop(ev);
      const p = f ? stage.aim(f.x, f.y, f.z) : place.from(ev.src, 'muzzle', null);
      if (p) { p.scale = 0.7; stage.play(fadeBits(fxFor(ev.abil ?? '')), p); }
    },
    hit: onHit,
    heal(ev, def) {
      const p = place.under(ev.dst);
      if (!p) return;
      if (ev.kind === 'hot') { p.frame = stage.frames.acquire(ev.dst, 'feet'); stage.play(HOT, p); return; }
      p.scale = legible(p) * (ev.crit ? 1.25 : 1);
      p.frame = stage.frames.acquire(ev.dst, 'feet');
      stage.play(HEAL_DIRECT, p);
    },
    warn: (w) => warnings.add(w),
    warnLand(w) {
      const { ev } = w;
      const p = stage.aim(ev.x, ctx.groundHeight(ev.x, ev.z), ev.z);
      p.yaw = ev.yaw; p.dx = Math.sin(ev.yaw); p.dz = Math.cos(ev.yaw);
      const own = fxFor(ev.abil)?.land;
      if (own) { stage.play(own, p); return; }
      p.scale = ('r' in ev.shape ? ev.shape.r : ev.shape.len / 2) / 3.2;
      stage.play(fxFor('e_cinderfall')!.land!, p);
    },
  });

  const offs = [
    stop,
    bus.on('haz', (ev) => hazards.add(ev)), bus.on('hazStop', (ev) => hazards.stop(ev.id)),
    bus.on('castStop', (ev) => {
      if (ev.reason !== 'interrupted' && ev.reason !== 'stunned') return;
      const fx = fxFor(ev.abil);
      const p = place.from(ev.src, fx?.cast?.anchor ?? 'chest', null);
      if (!p) return;
      const mine = ev.by !== undefined && ev.by === state.me?.id;
      p.scale = mine ? 1.15 : 0.8;
      stage.play(W.INTERRUPT, p);
      stage.play(breakBits(fx), p);
      if (mine) shake(0.2, p.x, p.z);
    }),
    bus.on('aura', (ev) => {
      const p = place.under(ev.dst);
      if (!p) return;
      const seq = ev.aura === 'defensive_stance' ? (ev.on ? W.STANCE_UP : W.STANCE_DOWN) : !ev.on ? undefined
        : ev.aura === 'champion_enrage' ? W.ENRAGE_UP : undefined;
      const moment = AURA_MOMENTS[ev.aura] ?? KIT_MOMENTS[ev.aura], own = ev.on ? moment?.on : moment?.off;
      if (own) { p.frame = stage.frames.acquire(ev.dst, 'feet'); stage.play(own, p); return; }
      if (!seq) return;
      p.frame = ev.aura === 'defensive_stance' ? stage.frames.acquire(ev.dst, 'feet') : 0;
      stage.play(seq, p);
    }),
    bus.on('death', (ev) => {
      const e = place.entity(ev.id), p = place.under(ev.id);
      if (!e || !p) return;
      p.scale = isEnemy(e) ? Math.max(0.7, bulk(e) * 0.95) : 1;
      p.amount = isEnemy(e) ? Math.min(1.8, 0.5 + place.radius(e)) : 1;
      const kind = passingOf(e.def);
      stage.play(!isEnemy(e) ? W.DEATH_PLAYER : kind === 'ember' ? W.DEATH_ENEMY : DEATH[kind], p);
      const lord = isEnemy(e) ? place.under(ev.id) : null;
      if (lord && kind !== 'ember') { if (ENEMIES[e.def as EnemyId]?.crowd) stage.play(LORD_FALL[kind], lord); else if (place.radius(e) > 0.8) shake(0.22, e.x, e.z); }
      // The great fall splits a furnace open. Only the Horde carries one.
      else if (lord && place.radius(e) > LORD) { lord.scale = place.radius(e) > GIANT ? 1 : 0.5; stage.play(W.GIANT_FALL, lord); }
      else if (lord && place.radius(e) > 0.8) shake(0.3, e.x, e.z);
      bodies.died(ev.id);
    }),
    bus.on('respawn', (ev) => {
      const e = place.entity(ev.id), kind = e ? passingOf(e.def) : 'ember', p = place.under(ev.id);
      if (p && isEnemy(e) && kind !== 'ember') p.scale = Math.max(0.7, bulk(e));
      at(!isEnemy(e) ? W.RESPAWN_PLAYER : kind === 'ember' ? W.RESPAWN_ENEMY : RETURN[kind], p);
    }),
    bus.on('level', (ev) => { const p = place.under(ev.id); if (p) { p.frame = stage.frames.acquire(ev.id, 'feet'); stage.play(W.LEVEL_UP, p); } }),
    bus.on('evade', (ev) => { const p = place.under(ev.id); if (p) { p.scale = Math.max(1, p.radius * 1.4); p.frame = stage.frames.acquire(ev.id, 'feet'); stage.play(W.EVADE, p); } }),
    bus.on('loot', (ev) => {
      if (!state.me) return;
      if (ev.items.length > 0 && ev.from !== 'shop') at(W.LOOT_TAKEN, place.under(state.me.id));
      if ((ev.coins ?? 0) > 0) at(COINS, place.under(state.me.id));
      if (ev.goods && (ev.from === 'node' || ev.from === 'hide')) hands.got(ev.goods, hands.at.x, hands.at.z);
      else if (ev.goods && ev.from !== 'quest') at(GOODS_TAKEN, place.under(state.me.id));
      if (ev.from === 'quest') followed(TALE_PAID, state.me.id);
    }),
    bus.on('consume', (ev) => followed(consumeSeq(ev.good), ev.id)),
    bus.on('learned', () => { if (state.me) followed(LEARNED, state.me.id); }),
    bus.on('crafted', (ev) => { if (!state.me) return; at(W.LOOT_TAKEN, place.under(state.me.id)); if (ev.up) followed(LEARNED, state.me.id); }),
    bus.on('discovered', () => { if (state.me) at(DISCOVERED, place.under(state.me.id)); }),
    bus.on('nook', () => { if (state.me) at(DISCOVERED, place.under(state.me.id)); }),
    bus.on('local:footstep', (ev) => {
      const e = place.entity(ev.id);
      // The Silkmother is as big, but eight legs carry her: no single step weighs anything.
      if (e && place.radius(e) > GIANT && fleshOf(e.def) !== 'ichor') { stage.play(W.GIANT_STEP, stage.aim(ev.x, ev.y, ev.z)); return; }
      // Walking is silent on the eye; only running kicks anything up.
      if (!e || e.speed < PLAYER_SPEED * 0.72) return;
      const under = surfaceAt(state.zone, ev.x, ev.z);
      // Paving gives off no dust, unless something really heavy walks on it.
      if (under === 'stone' && place.radius(e) < 0.8) return;
      const p = stage.aim(ev.x, ev.y, ev.z), l = Math.hypot(e.vx, e.vz) || 1;
      p.dx = e.vx / l; p.dz = e.vz / l; p.scale = Math.max(0.9, place.radius(e) * 1.7);
      stage.play(under === 'ash' ? W.FOOT_ASH : W.FOOT_DUST, p);
    }),
    bus.on('local:jump', () => { if (state.me) at(W.JUMP_DUST, place.under(state.me.id)); }),
    bus.on('local:land', (ev) => { const p = state.me ? place.under(state.me.id) : null; if (p) { p.scale = 0.6 + 0.5 * clamp01(ev.speed / 12); stage.play(W.LAND_DUST, p); } }),
    bus.on('local:zone', () => { stage.clear(); casting.clear(); warnings.clear(); volleys.clear(); strikes.clear(); fields.clear(); wakes.clear(); waters.clear(); bodies.clear(); beckon.clear(); hands.clear(); hazards.clear(); swings.clear(); }),
  ];

  let time = 0;
  return {
    update(dt, nowMs) {
      time += dt;
      const me = state.me;
      if (me && me.state !== 'dead') legs.value.set(me.x, me.y, me.z, 1); else legs.value.w = 0;
      matter.update();
      director.update(nowMs);
      warnings.drawSpent();
      stage.update(dt, ctx.camera.quaternion);
      casting.update(dt, time);
      bolts.update(dt, time);
      warnings.update(dt, time);
      hazards.update(dt, time);
      volleys.update();
      strikes.update(dt, time);
      fields.update(dt, time); sides.update();
      wakes.update();
      waters.update(dt);
      auras.update(dt, time);
      bodies.update(dt, time);
      beckon.update(dt, time);
      hands.update(dt);
      stage.flush();
    },
    dispose() {
      for (const off of offs) off();
      done();
      fields.dispose(); waters.dispose();
      bodies.clear();
      hazards.dispose();
      stage.dispose();
    },
  };
};

const FIRST_SPARK: Seq = [{ k: 'glyph', glyph: 'glint', ramp: 'wind', ms: 170, size: [0.8, 2], hold: 0.4 }];
