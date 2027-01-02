import * as THREE from 'three';
import { AFFIX_LOOK, FOE, GONE_STEPS, INK_M, ghostCharacterMaterial } from '../materials/toon.ts';
import type { Doing, MobAffix } from '@frontier/shared';
import { ENEMIES, hashString, PLAYER_RADIUS, type EnemyId, type School } from '@frontier/shared';
import type { AnchorName, CharacterAction, CharacterDesc, CharacterView } from '../../contracts.ts';
import { PLAIN } from '../graphics.ts';
import { outlineMaterial, SCHOOL_GLOW, tone, toonCharacterMaterial, viewFocus } from '../materials/index.ts';
import { createAnimator } from './animator.ts';
import type { RideMotion } from './clips/ride.ts';
import { buildBody, type BuiltBody, type CharacterDefinition, type ModelBody } from './body.ts';
import { CLASSIC, cancel, giveBack, order, rigOf, warmClassic, work, type Clothes, type Fitting } from './outfits/dress.ts';
import type { Looks } from './outfits/types.ts';
import type { Member, Ranks } from './ranks.ts';
import { B, instantiateRig } from './rig.ts';
import { aired, tinted } from './tint.ts';

/** CharacterView plus what the base contract does not name. */
export interface FrontierCharacter extends CharacterView {
  /** Dazed wobble for stuns; any play()/setCasting() still layers on top. */
  setStunned(on: boolean): void;
  /** What it is busy with while nobody disturbs it: grazing, sleeping, chopping wood. */
  setDoing(doing: Doing | null): void;
  /** Pale, and one sees through him: he wants nothing from anybody. */
  setGhost(on: boolean): void;
  /** Act so that the contact pose lands in `contactIn` seconds; `raised` = a cast already wound it up. See Animator. */
  strike(action: CharacterAction, contactIn: number, raised?: boolean): void;
  retime(contactIn: number): void;
  readonly winding: boolean;
  cancelAction(): void;
  /** Recoil away from a blow. `push` = its direction relative to facing, PI = straight back. */
  hit(amount: number, push: number): void;
  /** To be drawn by himself from now on, and no longer with those who look like him: whoever is carried by something. */
  alone(): void;
  /** Not there for a moment: between the two ends of a blink. */
  vanish(seconds: number): void;
  /** How much of it is there, 0 to 1: whoever comes into sight is woven in, whoever goes is woven out. */
  setThere(share: number): void;
  /** Hit flash. `rim` 0 lights the whole body, 1 mostly its outline, so the pose stays readable. */
  flash(strength?: number, rim?: number): void;
  /** Into the saddle, or out of it with null. `RIDING` in clips/ride.ts has the poses; `Mounted` in mounted.ts does all of this. */
  ride(pose: Float32Array | null, m?: RideMotion): void;
  /** What its wings are doing; null for whoever has none. */
  readonly flight: RideMotion | null;
  /** Place and bearing of a bone in the space of `object`. False if there is no such bone. */
  bonePlace(name: string, at: THREE.Vector3, turn: THREE.Quaternion): boolean;
  /** Height of the hips over the soles, standing: what a saddle has to know. */
  readonly hipHeight: number;
  /** Put these on: slot → look. Null: the class as everybody knows it. What is worn stays on until the new things are ready, unless `now`. */
  setGear(gear: Looks | null, now?: boolean): void;
  /** Ordered clothes are not on yet. */
  readonly dressing: boolean;
  /** Triangles in the body (the outline and shadow draw the same count again). */
  readonly triangles: number;
  /** Strokes of its wings so far; a change means one has just come down. */
  readonly wingbeats: number;
  /** Whose wings they are: its own name, or its mount's. */
  readonly wings: string;
  /** Count of foot touchdowns; a change means "play a footstep now". */
  readonly footfalls: number;
  /** Count of strokes while it swims. */
  readonly strokes: number;
  /** Count of loud moments in what it is busy with (`setDoing`). */
  readonly blows: number;
  /** Left out: this is what he looks like. Else a better body is on its way (render/models), and it is asked for this way: true, it is here, and he should be made again. `far`: metres from where one looks. */
  awaits?(far: number): boolean;
}

const built = new Map<CharacterDefinition, BuiltBody>();
function bodyFor(def: CharacterDefinition): BuiltBody {
  let b = built.get(def);
  if (!b) { b = buildBody(def); built.set(def, b); }
  return b;
}

/** Build a body ahead of time, so the first one of its kind does not cost a frame mid-game. */
export const warmBody = (def: CharacterDefinition): void => { if (def.wears) warmClassic(def.wears); else bodyFor(def); };

const ANCHOR_BONE: Record<Exclude<AnchorName, 'muzzle' | 'feet'>, number> = { head: B.head, chest: B.chest, handR: B.handR, handL: B.handL };

const AFFIX_RIM: Readonly<Record<MobAffix, string>> = { swift: '#b4fff2', burning: '#ff6a1e', armored: '#a9c3e6', frenzied: '#ff1f1a' };
/** Past this, a player's buckles and stitches are not drawn any more. */
const FINE_M = PLAIN ? 9 : 24;
/** Every body with a line round it is drawn twice. A very weak machine draws it round whoever can be fought and is near, and round whoever is meant (setHighlight). */
const PLAIN_INK_M = 18;
/** Colours of so many things at once: a body, its hair, nine garments, two weapons, a crate, and some to spare. */
const COATS = 32;
/** Before the first clothes are ready there is nothing to draw. */
const NOBODY = new THREE.BufferGeometry();
/** Burning Death goes off this long after the body falls; see the ability's castMs. */
const FUSE_S = 1.4;

/** `tint` as in EnemyDef: a colour and how much of it, 0..1. For bodies; clothes have palettes of their own. */
/** `ranks`: he stands among all who look like him and is drawn with them (ranks.ts), as long as he is like them. */
/** `nobody`: there is nothing to be seen of him yet, and nothing is made for him; his body is on its way (index.ts). */
export function createCharacterView(def: CharacterDefinition, desc: CharacterDesc, tint?: readonly [hex: string, k: number], ranks: Ranks | null = null, nobody = false): FrontierCharacter {
  let made = def.model ?? null, letGo = made?.hold();
  const body = def.wears || made ? null : bodyFor(def), rig = made?.rig ?? body?.rig ?? rigOf(def.wears!), inst = instantiateRig(rig, made?.palette, made?.other ? COATS : 0), paint = body && desc.kind === 'enemy' ? aired(body.geometry) : body?.geometry, geometry = made ? made.levels[0]! : !paint ? NOBODY : tint ? tinted(paint, tint[0], tint[1]) : paint;
  const seed = (desc.seed ^ hashString(desc.def)) >>> 0;
  // A few percent of size variation keeps a pack from looking stamped out.
  const jitter = desc.kind === 'player' || desc.scale > 1.3 ? 1 : 0.97 + (seed % 61) / 1000;
  const scale = desc.scale * jitter * (def.size ?? 1);

  const object = new THREE.Group();
  object.name = `char:${desc.def}`;
  const model = new THREE.Group();
  model.scale.setScalar(scale);
  // Whoever has not moved need not be asked again in every picture where he is, he and all that he is made of. (A rider moves with the saddle, though.)
  object.updateMatrixWorld = (force) => { if (force || object.matrixAutoUpdate || object.matrixWorldNeedsUpdate || object.children.length > 1) THREE.Object3D.prototype.updateMatrixWorld.call(object, force); };
  // Whoever asks in between where a hand is (sparks, stars round a head) gets the whole body moved, not the hand alone: else the body would count as done for this picture and stay behind.
  object.updateWorldMatrix = (parents, _children, force) => THREE.Object3D.prototype.updateWorldMatrix.call(object, parents, true, force);

  const mesh = new THREE.SkinnedMesh(geometry, made?.paints.one.paint ?? toonCharacterMaterial());
  const ink = new THREE.SkinnedMesh(geometry, made?.paints.one.ink ?? outlineMaterial());
  const lines = rig.names.length + (made?.palette.length ?? 0) / 16, bounds = new THREE.Sphere(new THREE.Vector3(0, def.height * 0.55, 0), Math.max(def.height * 1.5, (def.reach ?? 0) * 1.6));
  let member: Member | null = ranks && (body || made) ? ranks.enlist(geometry, lines, { at: object, scale, bones: inst.skeleton, numbers: (inst.skeleton.boneMatrices as Float32Array).subarray(0, lines * 16), middle: bounds.center.y * scale, reach: bounds.radius * scale }, made) : null;
  /** Out of the ranks: from now on he has a mesh of his own. */
  const alone = (): void => { if (!member) return; member.leave(); member = null; object.add(model); model.add(mesh, ink); inst.skeleton.dirty = true; };
  // Where a hand of his is, is asked of `model`; but nothing of it is drawn, so nobody has to look into it for every picture.
  if (member) model.parent = object; else { object.add(model); model.add(mesh, ink); }
  // The skeleton works in model space ('detached'), so a character that only moves needs no new matrices.
  const id = new THREE.Matrix4();
  const send = (gl: THREE.WebGLRenderer): void => { made?.deliver(gl); inst.skeleton.send(gl); };
  for (const m of [mesh, ink]) { m.bindMode = THREE.DetachedBindMode; m.bind(inst.skeleton, id); m.matrixAutoUpdate = false; m.onBeforeRender = m.onBeforeShadow = send; }
  model.updateMatrix(); model.matrixAutoUpdate = false;
  mesh.castShadow = true; mesh.receiveShadow = true;
  // One generous sphere: exact skinned bounds would cost a full vertex pass per frame.
  mesh.boundingSphere = bounds; ink.boundingSphere = bounds;

  let ghost = false;
  const anim = made?.animate(inst, scale, seed) ?? createAnimator(rig, inst, def.anim, scale, seed);
  // Whoever can be fought says so to the shaders: see FOE in toon.ts.
  const fx = inst.fx, rim = tone(def.rim), rimBase = def.rimStrength ?? 0.7, foe = desc.kind === 'enemy' ? FOE : 0;
  // Shader state layout: see toon.ts.
  fx[4] = rim.r; fx[5] = rim.g; fx[6] = rim.b; fx[7] = rimBase + foe; fx[13] = 1;
  let gone = 0, flash = 0, highlight = 0, highlightTarget = 0, casting = false, glowShown = false, disposed = false;

  let reach: Pick<CharacterDefinition, 'muzzle' | 'castMuzzle' | 'glows'> = def;
  const lights = ['glowR', 'glowL', 'glowS'].flatMap((n) => { const i = rig.index[n]; return i === undefined ? [] : [inst.bones[i]!]; });
  const glowing = (names: readonly string[] | undefined) => { for (const l of lights) l.scale.setScalar(0.0001); return (names ?? ['glowR', 'glowL']).map((n) => inst.bones[rig.index[n]!]!); };
  let glows = glowing(def.glows);
  const carry = made || rig.index.carry === undefined ? null : inst.bones[rig.index.carry]!;
  let carryOn = false, carryT = 0;

  /** Whoever has just become simpler does not become fine again for half a step back. */
  const nearer = (m: number): number => (made && mesh.geometry !== made.levels[0] ? m : m + 1.5);
  let clothes: Clothes | null = null, fitting: Fitting | null = null, looks: Looks | null = desc.gear ?? null, packed = false, tool: string | null = null;
  const bareLeft = ({ offhand: _, ...rest }: Looks): Looks => rest;
  const putOn = (c: Clothes): void => {
    const old = clothes;
    clothes = c; reach = c.reach; glows = glowing(c.reach.glows);
    mesh.geometry = ink.geometry = c.near;
    mesh.visible = ink.visible = true;
    anim.restyle(c.anims, c.used);
    if (old) giveBack(old);
  };
  /** Of a modelled one: what he has ordered, until it is here. */
  let ordered: (() => ModelBody | null) | null = null;
  // Of all bodies there are, mine is the one that is not made "later".
  if (desc.later === false) made?.mine();
  const wearOther = (next: ModelBody): void => {
    if (desc.later === false) next.mine();
    const back = next.hold(); letGo?.(); letGo = back; made = next; inst.recolour(next.palette); mesh.geometry = ink.geometry = next.levels[0]!; next.settle?.(anim); inst.skeleton.dirty = true;
  };
  const tailor = (now: boolean): void => {
    if (made?.other) { ordered = made.other(looks, tool, packed); const next = ordered?.() ?? null; if (next) { wearOther(next); ordered = null; } return; }
    if (!def.wears || nobody) return;
    cancel(fitting);
    // With a tool in the right hand the left one is empty: nobody breaks rock with a shield on.
    fitting = order(def.wears, desc.seed, tool ? bareLeft({ ...(looks ?? CLASSIC[def.wears]), mainhand: tool }) : looks, { pack: packed, now });
    if (fitting.clothes) { putOn(fitting.clothes); fitting = null; }
  };
  if (def.wears) { mesh.visible = ink.visible = false; tailor(!desc.later); }
  carry?.scale.setScalar(0.0001);
  const motionIn = { speed: 0, moveAngle: 0, grounded: true, vy: 0, yaw: 0, flying: false, swim: 0 };

  let wash = 0, missing = 0;
  const showTint = (): void => { const v = wash + 2 * missing; if (fx[11] !== v) { fx[11] = v; inst.skeleton.dirty = true; } };
  let affix: MobAffix | null = null, roused = false, rouse = 0, clock = 0, fuse = 0;

  /** World position of a point near a joint, given relative to that joint. */
  const spot = (bone: number, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => {
    model.updateWorldMatrix(true, false);
    return inst.carry(bone, rig.rest[bone * 3]! + x, rig.rest[bone * 3 + 1]! + y, rig.rest[bone * 3 + 2]! + z, out).applyMatrix4(model.matrixWorld);
  };

  const view: FrontierCharacter = {
    object,
    height: def.height * scale,
    radius: def.radius !== undefined ? def.radius * scale : ENEMIES[desc.def as EnemyId]?.radius ?? PLAYER_RADIUS,
    get triangles() { return clothes?.triangles ?? made?.triangles ?? body?.triangles ?? 0; },
    get dressing() { return nobody || fitting !== null; },
    setGear(gear, now = false) { looks = gear; tailor(now); },
    setTool(look) { if (look !== tool) { tool = look; tailor(false); } },
    get footfalls() { return anim.footfalls; }, get blows() { return anim.blows; }, get strokes() { return anim.strokes; },
    get wingbeats() { return anim.flight?.beats ?? 0; }, wings: desc.def,
    play(action: CharacterAction, ms?: number) { anim.play(action, ms); },
    strike(action, contactIn, raised = false) { anim.strike(action, contactIn, raised); },
    retime(contactIn) { anim.retime(contactIn); },
    get winding() { return anim.winding; },
    cancelAction() { anim.cancel(); },
    ride(pose, m) { anim.ride(pose, m); },
    get flight() { return anim.flight; },
    hipHeight: rig.spec.hipY * scale,
    bonePlace(name, at, turn) {
      const i = rig.index[name];
      if (i === undefined) return false;
      inst.carry(i, rig.rest[i * 3]!, rig.rest[i * 3 + 1]!, rig.rest[i * 3 + 2]!, at).multiplyScalar(scale);
      turn.setFromRotationMatrix(tmpMatrix.fromArray(inst.skeleton.boneMatrices as unknown as number[], i * 16));
      return true;
    },
    hit(amount, push) { anim.hit(amount, push); },
    setCasting(cast: { school: School; kind: string } | null, progress = 0) {
      if (!cast) { casting = false; anim.cast(null, 0); return; }
      casting = true;
      anim.cast(cast.kind, progress, cast.school);
      const c = tone(def.castTint ?? SCHOOL_GLOW[cast.school]);
      fx[0] = c.r; fx[1] = c.g; fx[2] = c.b;
      // Physical wind-ups are told by the body, not by magic sparkles.
      glowShown = cast.school !== 'physical';
    },
    setCombat(on) { anim.combat(on); },
    setDead(on, instant = false) { anim.dead(on, instant); if (on) { casting = false; flash *= 0.5; } if (instant) view.update(0, motionIn); },
    setStunned(on) { anim.stun(on); },
    setDoing(doing) { anim.busy(doing); },
    setGhost(on) { alone(); mesh.material = on ? made?.paints.ghost() ?? ghostCharacterMaterial() : made?.paints.one.paint ?? toonCharacterMaterial(); ghost = on; ink.visible = !on; mesh.renderOrder = on ? 4 : 0; mesh.castShadow = !on; },
    vanish(seconds) { gone = seconds; model.visible = false; if (member) member.shown = false; },
    alone,
    flash(strength = 1) { flash = Math.max(flash, Math.min(1, strength)); },
    setAffix(next, on = false) {
      roused = on;
      if (next === affix) return;
      affix = next;
      anim.hurry(affix === 'swift');
      const c = tone(affix ? AFFIX_RIM[affix] : def.rim);
      fx[4] = c.r; fx[5] = c.g; fx[6] = c.b;
      if (!affix) fx[15] = 0;
    },
    setStealthTint(color) {
      if (color === null) { wash = 0; showTint(); return; }
      const c = tmpColor.setHex(color);
      fx[8] = c.r; fx[9] = c.g; fx[10] = c.b; wash = 0.55; inst.skeleton.dirty = true;
      showTint();
    },
    setThere(share) { missing = Math.round((1 - Math.max(0, Math.min(1, share))) * GONE_STEPS); showTint(); },
    setCarrying(on) {
      carryOn = on; anim.burden(on);
      // The crate is only part of the mesh once somebody has picked one up.
      if (made?.other ? on !== packed : on && !packed) { packed = on; tailor(false); }
    },
    setLow(on) { anim.low(on); },
    setHighlight(on) { highlightTarget = on ? 1 : 0; },
    update(dt, motion) {
      if (disposed) return;
      if (gone > 0 && (gone -= dt) <= 0) { model.visible = true; if (member) member.shown = true; }
      if (ordered) { const next = ordered(); if (next) { wearOther(next); ordered = null; } }
      if (fitting) {
        work(fitting);
        if (fitting.clothes) { putOn(fitting.clothes); fitting = null; } else if (fitting.failed) fitting = null;
      }
      motionIn.speed = motion.speed; motionIn.moveAngle = motion.moveAngle; motionIn.grounded = motion.grounded; motionIn.vy = motion.vy; motionIn.flying = motion.flying ?? false; motionIn.swim = motion.swim ?? 0;
      motionIn.yaw = object.rotation.y;
      anim.update(dt, motionIn);
      if (viewFocus.on && !desc.close) {
        // Past ~35 m the ink line is thinner than a pixel. What a body stands on may have been moved instead.
        const at = object.parent?.position, d = Math.sqrt((object.position.x + (at?.x ?? 0) - viewFocus.x) ** 2 + (object.position.z + (at?.z ?? 0) - viewFocus.z) ** 2) - def.height * scale;
        // An enemy keeps its line much longer: in front of bright grass it is what one sees of him.
        ink.visible = (PLAIN ? highlight > 0.02 || highlightTarget > 0 || (foe > 0 && d < PLAIN_INK_M) : d < (foe ? INK_M.foe : INK_M.folk)) && mesh.visible;
        mesh.castShadow = !ghost && d < viewFocus.shade && missing < GONE_STEPS / 2;
        if (member) { member.ink = ink.visible; member.shade = mesh.castShadow; }
        if (made && !member) { const g = made.levels[Math.min(made.levels.length - 1, d < nearer(12) ? 0 : d < nearer(30) ? 1 : 2)]!; if (mesh.geometry !== g) mesh.geometry = ink.geometry = g; }
        if (clothes) { const g = d < (mesh.geometry === clothes.near ? FINE_M + 2 : FINE_M) ? clothes.near : clothes.far; if (mesh.geometry !== g) mesh.geometry = ink.geometry = g; }
      }
      flash = Math.max(0, flash - dt * 9 * (0.35 + flash));
      highlight += (highlightTarget - highlight) * Math.min(1, dt * 18);
      if (carry && carryT !== (carryOn ? 1 : 0)) {
        carryT = carryOn ? Math.min(1, carryT + dt * 4.5) : Math.max(0, carryT - dt * 7);
        // Lands on the back with a little bounce.
        carry.scale.setScalar(Math.max(0.0001, carryOn ? carryT * (1 + 0.5 * Math.sin(carryT * Math.PI) * (1 - carryT)) : carryT));
      }
      const lvl = anim.castLevel, dead = anim.deadLevel;
      fx[3] = 0.5 + lvl; fx[7] = rimBase * (1 - dead * 0.6) + (dead > 0.5 ? 0 : foe); fx[12] = flash;
      // Embers flare while winding up and die with their owner.
      fx[13] = (1 + lvl * 0.9) * (def.burns ? 1 : 1 - dead * 0.8); fx[14] = highlight * (1 - dead);
      if (affix) {
        clock += dt;
        rouse += ((roused && dead === 0 ? 1 : 0) - rouse) * Math.min(1, dt * 7);
        // Swift and burning use the number as a phase, frenzied as a level.
        let k = 0;
        if (affix === 'swift') k = (clock * 0.55 + seed * 0.13) % 1;
        // The corpse is a fuse: it breathes faster and faster until it goes off, then it is cinders.
        else if (affix === 'burning') { fuse = dead > 0 ? fuse + dt : 0; k = (clock * 0.45 + fuse * fuse * 2.2 + seed * 0.13) % 1; fx[13] = fuse > FUSE_S ? 0.12 : 1 + lvl * 0.9 + fuse * 0.5; }
        else if (affix === 'frenzied') k = rouse * (0.72 + 0.28 * Math.sin(clock * 11));
        fx[15] = AFFIX_LOOK[affix] + k * 0.9;
        fx[7] = (affix === 'frenzied' ? 0.95 + 2.1 * k : 1.25) * (1 - dead * 0.6) + (dead > 0.5 ? 0 : foe);
      }
      const g = glowShown ? Math.max(0.0001, lvl * (casting ? 1 : 0.9)) : 0.0001;
      for (let i = 0; i < glows.length; i++) glows[i]!.scale.setScalar(g);
      inst.commit();
    },
    getAnchor(name, out) {
      if (name === 'feet') return object.getWorldPosition(out);
      if (name === 'muzzle') {
        const m = casting || anim.castLevel > 0.2 ? reach.castMuzzle ?? reach.muzzle : reach.muzzle;
        return spot(rig.index[m.bone]!, m.at[0], m.at[1], m.at[2], out);
      }
      const up = name === 'head' ? (def.height - rig.rest[B.head * 3 + 1]!) * 0.5 : name === 'chest' ? (rig.spec.shoulderY - rig.spec.chestY) * 0.6 : 0;
      return spot(ANCHOR_BONE[name], 0, up, 0, out);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      object.removeFromParent();
      // Geometry and materials are shared; only the bone texture belongs to this instance.
      member?.leave(); member = null;
      inst.skeleton.dispose(); letGo?.();
      cancel(fitting); fitting = null;
      if (clothes) { giveBack(clothes); clothes = null; }
    },
  };
  view.update(0, motionIn);
  return view;
}
const tmpColor = new THREE.Color(), tmpMatrix = new THREE.Matrix4();
