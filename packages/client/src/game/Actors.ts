import * as THREE from 'three';
import { ABILITIES, AURAS, DIVING, DUNGEONS, ENEMIES, ENEMY_ABILITIES, FLYING, SWIMMING, WORLD_ABILITIES, hashString, isDoing, isDungeon, rideOf, type AbilityDef, type EnemyId, type MobAffix, type School } from '@frontier/shared';
import { SNEAK_AURA } from '@frontier/shared/frontline';
import type { CharacterDesc, EventBus } from '../contracts.ts';
import { cover } from '../render/characters/covers.ts';
import type { FrontierCharacter } from '../render/characters/index.ts';
import type { Ranks } from '../render/characters/ranks.ts';
import { mountUp, type Mounted } from '../render/characters/mounted.ts';
import { BEATS } from '../render/characters/clips/pastimes.ts';
import { angleDelta } from '../input/steering.ts';
import { rules } from '../render/graphics.ts';
import { UNSEEN_MIN_M, poseEvery, unseenDue } from './poseRate.ts';
import type { GameEntity, GameState } from './State.ts';

/** Building a character takes a few ms; spread a crowd over several frames. */
const VIEWS_PER_FRAME = 2;
/** Behind a cover there is no picture to be late for: ms of building people in each. */
const COVERED_MS = 40;
/** And otherwise a share of the time, not only so many a picture: a whole company that comes over the hill has to have bodies before it is there. */
const BUILDING = 0.15, BUILDING_MOST_MS = 8;
/** Seconds to come into sight: out of a door, out of the air, and at the edge of what one can see; and to go again. */
const COMES_S = 0.45, COMES_AFAR_S = 1.4, GOES_S = 0.5;
const FOOTSTEP_RANGE = 24;
/** Seconds between two looks whether somebody's better body has come; how many a second change over, so that a slow machine is through as soon as a quick one; and seconds for which the old one stays while the new one is woven in over it. */
const LOOKS_S = 0.25, CHANGES_A_SECOND = 60, STAYS_S = 0.3;
/** The square of how much further off somebody has to be who gives up his body for somebody nearer. */
const GIVES_WAY = 1.25;
/**
 * So many bodies may be posed in one picture; with more to do everybody but the nearest is posed less often. It never comes to that with twenty about,
 * and where it does, whoever is after me at arm's length, whoever is about to strike me and my target are posed in every picture all the same.
 */
const POSES = 64, POSES_LEAST = 0.36, AT_ARMS_LENGTH_M = 6;
/** Boots heard and seen in one picture, at most. */
const STEPS = 4;
/** Whoever fights this near is posed as often as for everybody, however weak the machine: one reads a blow before it lands. */
const REACH_M = 20;
/** Wings carry further than boots. */
const WINGBEAT_RANGE = 45;
/** A shove is over in a blink; longer and it reads as the server moving the body. */
const KNOCK_HALF_LIFE_S = 0.055;
/** Slower than this somebody stands still. */
const STILL_MPS = 0.3;
/** The longest step the springs of an animation take in one go. */
const MAX_POSE_S = 0.15;

const ABILITY_LOOKS: Readonly<Record<string, AbilityDef>> = { ...ENEMY_ABILITIES, ...WORLD_ABILITIES, ...ABILITIES };

/** What one works with, by the work. */
const TOOL_FOR: Readonly<Record<string, string>> = {
  use_gather_metal: 'mainhand/tool_pick/iron', use_gather_timber: 'mainhand/tool_hatchet/iron', use_gather_fibre: 'mainhand/tool_hook/iron', use_gather_herb: 'mainhand/tool_hook/iron', use_gather_hide: 'mainhand/tool_knife/iron',
  use_craft_smith: 'mainhand/tool_hammer/iron', use_craft_leatherworker: 'mainhand/tool_awl/walnut', use_craft_weaver: 'mainhand/tool_awl/walnut', use_craft_woodwright: 'mainhand/tool_knife/iron', use_craft_apothecary: 'mainhand/tool_knife/iron',
  use_job_burn: 'mainhand/tool_torch/walnut', use_job_light: 'mainhand/tool_torch/walnut', use_job_untie: 'mainhand/tool_knife/iron',
};
const TOOL_STAYS_MS = 700;

export interface Actors {
  /** Pose and animate every body where the core has placed it. `covered`: nobody sees the world yet, so nobody has to be woven into it. */
  update(dt: number, covered?: boolean): void;
  hitStop(ids: readonly number[], ms: number): void;
  /** `softly`: it was in sight a moment ago, and goes in half a second instead of at once. */
  remove(e: GameEntity, softly?: boolean): void;
  clear(): void;
  /** Bodies inside the picture, in the last one. */
  readonly seen: number;
  /** Everybody near has a body, and his clothes on. */
  readonly complete: boolean;
}

export interface ActorsDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  state: GameState;
  bus: EventBus;
  createCharacter(desc: CharacterDesc, ranks?: Ranks | null): FrontierCharacter;
  /** Whoever is not dressed piece by piece is drawn with all who look like him. */
  ranks?: Ranks | null;
  /** Hits on this entity have not been shown yet, so it must not react to them either. */
  isHeld(id: number): boolean;
  /** Can somebody at this place be seen from where one is? In a dungeon whole rooms cannot, and are not drawn. */
  sees?(x: number, z: number, sheet?: number): boolean;
}

export function createActors(d: ActorsDeps): Actors {
  const { scene, state, bus } = d;
  /** Those who lie in a boat as if they were dead. */
  const lying = new Set<number>(), ghosts = new Set<number>();
  const motion = { speed: 0, moveAngle: 0, grounded: true, vy: 0, flying: false, swim: 0 };
  const castPose: { school: School; kind: string } = { school: 'physical', kind: '' };
  const frozen = new Map<number, number>();
  const frustum = new THREE.Frustum();
  const toClip = new THREE.Matrix4();
  const bounds = new THREE.Sphere(new THREE.Vector3(), 2);
  let frameNo = 0, seen = 0, counting = 0;
  /** How much nearer than usual one has to be to be posed as often as usual, 0..1; bodies posed so far in this picture, and boots set down. */
  let throng = 1, posed = 0, steps = 0;
  /** Seconds a picture lasts, smoothed. */
  let frameS = 1 / 60;

  /** Seconds of animation to run now, or 0 to leave the pose as it is for this frame. */
  const poseStep = (e: GameEntity, v: FrontierCharacter, dt: number, meX: number, meZ: number): number => {
    e.poseDebt += dt;
    const far2 = (e.x - meX) ** 2 + (e.z - meZ) ** 2;
    let due = true;
    counting++;
    if (!e.isSelf && e.id !== state.targetId) {
      bounds.center.set(e.x, e.y + v.height * 0.5, e.z);
      bounds.radius = v.height;
      if (far2 > UNSEEN_MIN_M ** 2 && !frustum.intersectsSphere(bounds)) { counting--; due = !e.isAfar && unseenDue(e.poseDebt, frameNo, e.id); }
      else due = (frameNo + e.id) % poseEvery(far2, e.state === 'idle' && e.speed < 0.2 && !e.cast && !(e.shownDoing && BEATS[e.shownDoing]), frameS, throng === 1 ? (e.state === 'combat' && far2 < REACH_M * REACH_M ? 1 : rules().poses) : e.target === state.selfId && (far2 < AT_ARMS_LENGTH_M ** 2 || e.cast !== null) ? 1 : Math.min(e.state === 'combat' && far2 < REACH_M * REACH_M ? 1 : rules().poses, throng)) === 0;
    }
    // The clothes of somebody who is being dressed are made here, too.
    if (!due && !v.dressing) return 0;
    posed++;
    const step = Math.min(MAX_POSE_S, e.poseDebt);
    e.poseDebt = 0;
    return step;
  };

  const formless = (e: GameEntity): boolean => (e.def === 'waystone' && state.zone === 'frontier') || e.meta.ghost === true;
  const build = (e: GameEntity): FrontierCharacter | null => {
    try {
      // Players keep their look across sessions; enemies vary per instance.
      const seed = hashString(e.kind === 'player' ? e.name : `${e.def}:${e.id}`);
      // My own clothes are made at once: the first thing I see must not be an empty meadow. Everybody else's in slices.
      const view = d.createCharacter({ kind: e.kind, def: e.def, seed, scale: e.scale, level: e.level, ...(e.kind === 'player' ? { gear: e.net.gear ?? null, later: !e.isSelf, wait: !e.isSelf && e.mount === null } : { wait: e.mount === null, ...(e.kind === 'npc' ? { name: e.name } : {}), ...(e.net.gear ? { gear: e.net.gear } : {}) }) }, e.kind === 'enemy' || e.kind === 'npc' ? d.ranks : null);
      e.shownGear = e.net.gear;
      view.object.position.set(e.x, e.y, e.z);
      view.object.rotation.y = e.yaw;
      // Already dead when we first see it: lie there, do not fall over again.
      if (e.state === 'dead') { view.setDead(true, true); e.shownState = 'dead'; }
      if (e.meta.fixture !== undefined) { e.spent = e.meta.use === null; if (e.spent) view.setDead(true, true); }
      // In the frontier the waystone is a building already; this one is only there to be clicked.
      e.unseen = false;
      if (formless(e)) view.object.visible = false;
      // Whoever has something better coming asks for it at once.
      view.awaits?.(Math.hypot(e.x - (state.me?.x ?? 0), e.z - (state.me?.z ?? 0)));
      scene.add(view.object);
      e.moved = true;
      return view;
    } catch (err) {
      e.viewFailed = true;
      console.error(`no character view for ${e.kind}/${e.def}`, err);
      return null;
    }
  };

  /** Up on its mount, or down from it: from then on both are one view. */
  const seat = (e: GameEntity, v: FrontierCharacter): FrontierCharacter => {
    if (e.seatedOn !== null) v = (v as Mounted).dismount();
    // There has to be somebody to sit up there.
    if (e.mount !== null && v.awaits && v.dressing) { away(v); v = build(e) ?? v; }
    e.seatedOn = e.mount; e.moved = true;
    // Whoever sits goes where the saddle goes.
    v.object.matrixAutoUpdate = true;
    v.alone();
    if (e.mount !== null) v = mountUp(v, e.def, d.createCharacter({ kind: 'enemy', def: e.mount, seed: hashString(`${e.mount} of ${e.name}`), scale: 1, level: 1 }));
    return (e.view = v);
  };

  /** Bodies whose owners are gone, on their last few steps. */
  const going = new Set<{ v: FrontierCharacter; left: number; vx: number; vz: number; speed: number; from: number; /** He is not gone, he has only got another body: stays with him. */ after: GameEntity | null }>();
  const away = (v: FrontierCharacter): void => { scene.remove(v.object); v.dispose(); };
  const drop = (e: GameEntity, softly = false, changes = false) => {
    const v = e.view;
    if (!v) return;
    e.view = null;
    e.seatedOn = null;
    // What has crumbled already is not to be seen once more.
    if (!softly || e.there <= 0 || !v.object.visible || v.object.scale.y < 0.5) { away(v); return; }
    v.setHighlight(false); v.setCasting(null); v.object.matrixAutoUpdate = true;
    going.add({ v, left: GOES_S * e.there + (changes ? STAYS_S : 0), vx: e.vx, vz: e.vz, speed: e.state === 'dead' ? 0 : e.speed, from: e.there, after: changes ? e : null });
  };
  /** So many may still change over in this picture. */
  let changes = 0;
  /**
   * The body somebody has made for him by hand has come (render/models): he changes over, not all in one picture, and not while he does anything that one would see
   * break off. In front of one's eyes the new one is woven in over the old one; the server hears nothing of it.
   */
  const renew = (e: GameEntity, v: FrontierCharacter, far: number, covered: boolean): boolean => {
    if (!v.awaits || (e.state === 'dead' && !v.dressing) || e.mount !== null || (!covered && (changes <= 0 || (!v.dressing && (frameNo + e.id) % Math.max(1, Math.round(LOOKS_S / frameS)) !== 0)))) return false;
    if (!v.awaits(far) || v.winding || e.cast || (e.isSelf && state.cast)) return false;
    bounds.center.set(e.x, e.y + v.height * 0.5, e.z); bounds.radius = v.height;
    const seen = !covered && frustum.intersectsSphere(bounds), was = e.there; changes--;
    drop(e, seen, true); e.view = build(e); e.there = seen ? 0 : was;
    e.shownState = null; e.shownDoing = null; e.shownStun = e.shownCast = e.shownCarry = e.shownLow = false; e.shownTool = null; e.footfalls = 0; ghosts.delete(e.id); lying.delete(e.id);
    if (state.hoverId === e.id) e.view?.setHighlight(true);
    return true;
  };
  const letGo = (dt: number): void => {
    for (const g of going) {
      g.left -= dt;
      if (g.left <= 0) { going.delete(g); away(g.v); continue; }
      const { after } = g;
      if (after) { g.v.object.position.set(after.x + after.knockX, after.y, after.z + after.knockZ); g.v.object.rotation.y = after.yaw; if (!state.entities.has(after.id) && !state.afar.has(after.id)) { g.after = null; g.left = Math.min(g.left, GOES_S); } }
      else { g.v.object.position.x += g.vx * dt; g.v.object.position.z += g.vz * dt; }
      motion.speed = after ? after.speed : g.speed; motion.moveAngle = 0; motion.grounded = true; motion.vy = 0; motion.flying = false; motion.swim = 0;
      g.v.update(dt, motion);
      g.v.setThere(Math.min(1, g.left / GOES_S));
    }
  };
  /** Woven in from the first picture in which there is something to see of it. */
  const arrive = (e: GameEntity, v: FrontierCharacter, dt: number, covered: boolean): void => {
    if (e.there >= 1) return;
    if (covered || e.isSelf) e.there = 1; else if (!v.dressing) e.there = Math.min(1, e.there + dt / (e.isAfar ? COMES_AFAR_S : COMES_S));
    v.setThere(e.there);
  };

  /** Poses that follow from state. One-shot actions (swings, hits) come from events instead. */
  const applyState = (e: GameEntity, v: FrontierCharacter, serverNow: number) => {
    if (e.shownState !== e.state && !(e.state === 'dead' && d.isHeld(e.id))) {
      e.shownState = e.state;
      v.setCombat(e.state === 'combat');
      v.setDead(e.state === 'dead');
    }
    // A lever that has been thrown lies over, a chest that is empty stands open.
    if (e.meta.fixture !== undefined && (e.meta.use === null) !== e.spent) { e.spent = e.meta.use === null; v.setDead(e.spent); }
    let stunned = false;
    let knees = false, low = false;
    for (const a of e.auras) { if (AURAS[a.id]?.stun) stunned = true; if (a.id === 'on_his_knees') knees = true; else if (a.id === SNEAK_AURA) low = true; }
    if (e.isSelf) low = state.low; if (low !== e.shownLow) { e.shownLow = low; v.setLow?.(low); }
    if (stunned !== e.shownStun) { e.shownStun = stunned; v.setStunned(stunned); }
    const ride = state.dungeon?.riders?.[e.id], pose = ride && state.zone && isDungeon(state.zone) ? rideOf(DUNGEONS[state.zone], ride.fixture)?.pose ?? null : null;
    // Whoever has made his peace is not to look like one who has not.
    const pale = e.kind === 'enemy' && !e.hostile && (ENEMIES[e.def as EnemyId]?.aggroRadius ?? 0) > 0; if (pale !== ghosts.has(e.id)) { if (pale) ghosts.add(e.id); else ghosts.delete(e.id); v.setGhost(pale); }
    // Flat on his back, and not a word: as the others lie there.
    if ((pose === 'lies') !== lying.has(e.id)) { if (pose === 'lies') lying.add(e.id); else lying.delete(e.id); if (e.state !== 'dead') v.setDead(pose === 'lies'); }
    const doing = (pose === 'lies' ? null : pose) ?? (knees ? 'sit' : e.state === 'idle' && isDoing(e.meta.doing) ? e.meta.doing : null);
    if (doing !== e.shownDoing) { e.shownDoing = doing; v.setDoing(doing); }
    const carrying = e.isSelf ? state.quests.carrying !== null : e.meta.carrying === true;
    if (carrying !== e.shownCarry) { e.shownCarry = carrying; v.setCarrying?.(carrying); }
    // The server sends the whole outfit anew when any of it changes, so comparing the object is enough.
    if (e.net.gear !== e.shownGear) { e.shownGear = e.net.gear; v.setGear?.(e.net.gear ?? null); }
    // My own cast bar is the predicted one; it starts with the key press.
    const cast = e.isSelf ? state.cast : e.cast, tool = cast && e.kind === 'player' ? TOOL_FOR[cast.abil] : undefined;
    // It stays in the hand for a moment: the next vein is often the next step.
    if (tool) { e.toolUntil = serverNow + TOOL_STAYS_MS; if (e.shownTool !== tool) { e.shownTool = tool; v.setTool?.(tool); } } else if (e.shownTool && (serverNow > e.toolUntil! || e.state === 'combat' || cast)) { e.shownTool = null; v.setTool?.(null); }
    const def = cast ? ABILITY_LOOKS[cast.abil] : undefined;
    if (cast && def) {
      castPose.school = def.school;
      castPose.kind = def.fx.cast;
      v.setCasting(castPose, Math.max(0, Math.min(1, (serverNow - cast.start) / Math.max(1, cast.end - cast.start))));
      e.shownCast = true;
    } else if (e.shownCast) {
      v.setCasting(null);
      e.shownCast = false;
    }
  };

  /** Wing beats already heard, per view: a view that is built again starts over. */
  const beats = new WeakMap<FrontierCharacter, number>(), blows = new WeakMap<FrontierCharacter, number>(), strokes = new WeakMap<FrontierCharacter, number>();
  /** The animation knows when a foot lands; sound and dust follow it. */
  const footsteps = (e: GameEntity, v: FrontierCharacter) => {
    if (v.wingbeats !== (beats.get(v) ?? 0)) {
      beats.set(v, v.wingbeats);
      const p = state.me;
      if (e.state !== 'dead' && (!p || (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < WINGBEAT_RANGE ** 2)) bus.emit({ e: 'local:wingbeat', id: e.id, def: v.wings, size: v.height, x: e.x, y: e.y + v.height * 0.6, z: e.z });
    }
    if (v.blows !== (blows.get(v) ?? 0)) { blows.set(v, v.blows); bus.emit({ e: 'local:work', id: e.id }); }
    if (v.strokes !== (strokes.get(v) ?? 0)) { strokes.set(v, v.strokes); const p = state.me; if (e.state !== 'dead' && (!p || (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < FOOTSTEP_RANGE * FOOTSTEP_RANGE)) bus.emit({ e: 'local:stroke', id: e.id, x: e.x, y: e.y, z: e.z, under: e.mode === DIVING }); }
    if (v.footfalls === e.footfalls) return;
    e.footfalls = v.footfalls;
    const me = state.me;
    if (!e.grounded || e.mode || e.speed < 0.8 || e.state === 'dead') return;
    if (me && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > (FOOTSTEP_RANGE * throng) ** 2) return;
    if (!e.isSelf && steps++ >= STEPS) return;
    bus.emit({ e: 'local:footstep', id: e.id, x: e.x, y: e.y, z: e.z });
  };

  /** Most of a crowd stands where it stood: only whoever has moved is given a new place in the world. The dead shrink on their own (vfx/bodies.ts), so theirs is worked out every time. */
  const stand = (e: GameEntity, v: FrontierCharacter): void => {
    const o = v.object, x = e.x + e.knockX, z = e.z + e.knockZ;
    o.matrixAutoUpdate = e.state === 'dead';
    if (o.position.x === x && o.position.y === e.y && o.position.z === z && o.rotation.y === e.yaw && !e.moved) return;
    o.position.set(x, e.y, z); o.rotation.y = e.yaw;
    e.moved = false;
    if (!o.matrixAutoUpdate) { o.updateMatrix(); o.matrixWorldNeedsUpdate = true; }
  };
  /** Whoever is nearest of those far off who have no body yet; on a weak machine only so many have one, and then somebody further off has to give his up first. */
  const nextAfar = (meX: number, meZ: number): GameEntity | null => {
    let next: GameEntity | null = null, best = Infinity, last: GameEntity | null = null, most = 0, n = 0;
    for (const e of state.afar.values()) {
      if (e.viewFailed) continue;
      const d2 = (e.x - meX) ** 2 + (e.z - meZ) ** 2;
      if (e.view) { n++; if (d2 > most) { most = d2; last = e; } } else if (d2 < best) { best = d2; next = e; }
    }
    if (next && n >= rules().afar) { if (!last || most < best * GIVES_WAY) return null; drop(last, true); }
    return next;
  };
  /** One body in one picture. */
  const show = (e: GameEntity, dt: number, serverNow: number, meX: number, meZ: number, covered: boolean): void => {
    let v = e.view;
    if (!v) return;
    if (v.awaits && renew(e, v, Math.hypot(e.x - meX, e.z - meZ), covered)) { v = e.view; if (!v) return; if (e.there < 1) v.setThere(e.there); }
    // Whoever is not dressed piece by piece is made anew in what he has got.
    if (e.kind !== 'player' && e.net.gear !== e.shownGear) { away(v); v = e.view = build(e); if (!v) return; if (e.there < 1) v.setThere(e.there); }
    if (e.mount !== e.seatedOn) { v = seat(e, v); if (e.there < 1) v.setThere(e.there); }
    const until = frozen.get(e.id);
    let animDt = dt;
    if (until !== undefined) { if (performance.now() < until) animDt = 0; else frozen.delete(e.id); }
    // The shove holds during the freeze and slides back after it.
    const k = animDt === 0 ? 1 : 0.5 ** (animDt / KNOCK_HALF_LIFE_S);
    e.knockX *= k; e.knockZ *= k;
    stand(e, v);
    if (d.sees && !e.isSelf) { const unseen = !d.sees(e.x, e.z, e.sheet); if (unseen !== e.unseen) { e.unseen = unseen; v.object.visible = !unseen && !formless(e); } }
    applyState(e, v, serverNow);
    // Close by the effects see to that.
    if (e.isAfar) v.setAffix?.((e.meta.affix as MobAffix | undefined) ?? null);
    // Nobody notices him, and everybody may see why. With his first step it slides off, before the server has said so.
    const place = state.dungeon; cover(v, place?.covered?.includes(e.id) && e.speed < STILL_MPS ? DUNGEONS[place.id].hiding?.look ?? null : null, dt, e.there < 1);
    arrive(e, v, dt, covered);
    const pose = animDt === 0 ? 0 : poseStep(e, v, animDt, meX, meZ);
    if (pose === 0 && animDt > 0) return;
    const rides = state.dungeon?.riders?.[e.id] !== undefined; motion.speed = rides ? 0 : e.speed;
    motion.moveAngle = !rides && e.speed > 0.2 ? angleDelta(e.yaw, Math.atan2(e.vx, e.vz)) : 0;
    /* Whoever is up there and neither rises nor falls stands on something: a platform, a wall. */ motion.grounded = e.grounded || rides || (e.kind !== 'player' && !e.mode && e.vy === 0 && e.speed === 0);
    motion.vy = e.vy;
    motion.flying = e.mode === FLYING && !e.grounded;
    motion.swim = e.mode === SWIMMING ? 1 : e.mode === DIVING ? 2 : 0;
    v.update(pose, motion);
    if (!e.isAfar) footsteps(e, v);
  };

  return {
    get seen() { return seen; },
    get complete() { for (const e of state.entities.values()) if (e.view ? e.view.dressing : !e.viewFailed) return false; return true; },
    update(dt, covered = false) {
      let budget = VIEWS_PER_FRAME;
      const until = performance.now() + (covered ? COVERED_MS : Math.min(BUILDING_MOST_MS, dt * 1000 * BUILDING)), serverNow = state.serverNow();
      const meX = state.me?.x ?? 0, meZ = state.me?.z ?? 0;
      frameNo++; changes = Math.max(1, Math.round(CHANGES_A_SECOND * frameS));
      frameS += (dt - frameS) * 0.05;
      frustum.setFromProjectionMatrix(toClip.multiplyMatrices(d.camera.projectionMatrix, d.camera.matrixWorldInverse));
      for (const e of state.entities.values()) {
        if (!e.view && !e.viewFailed && (e.isSelf || budget-- > 0 || performance.now() < until)) e.view = build(e);
        show(e, dt, serverNow, meX, meZ, covered);
      }
      // Those far off when everybody near has a body, and of them whoever is nearest.
      for (let spare = budget >= VIEWS_PER_FRAME; spare; spare = performance.now() < until) { const e = nextAfar(meX, meZ); if (!e) break; e.view = build(e); }
      for (const e of state.afar.values()) show(e, dt, serverNow, meX, meZ, covered);
      letGo(dt);
      seen = counting; counting = 0;
      // Towards as many as there is room for, slowly: nobody is to see it change.
      if (posed > POSES) throng = Math.max(POSES_LEAST, throng * 0.98); else if (posed < POSES * 0.8 && throng < 1) throng = Math.min(1, throng * 1.01);
      posed = steps = 0;
    },
    hitStop(ids, ms) {
      const until = performance.now() + ms;
      for (const id of ids) if (id >= 0) frozen.set(id, Math.max(until, frozen.get(id) ?? 0));
    },
    remove: drop,
    clear() {
      for (const e of state.entities.values()) drop(e);
      for (const e of state.afar.values()) drop(e);
      for (const g of going) away(g.v);
      going.clear();
      frozen.clear();
    },
  };
}
