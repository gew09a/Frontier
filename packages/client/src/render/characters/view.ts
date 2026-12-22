import * as THREE from 'three';
import { ENEMIES, hashString, PLAYER_RADIUS, type EnemyId, type School } from '@frontier/shared';
import type { AnchorName, CharacterAction, CharacterDesc, CharacterView } from '../../contracts.ts';
import { outlineMaterial, SCHOOL_GLOW, tone, toonCharacterMaterial, viewFocus } from '../materials/index.ts';
import { createAnimator } from './animator.ts';
import { buildBody, type BuiltBody, type CharacterDefinition } from './body.ts';
import { B, instantiateRig } from './rig.ts';

/** CharacterView plus what the base contract does not name. */
export interface FrontierCharacter extends CharacterView {
  /** Dazed wobble for stuns; any play()/setCasting() still layers on top. */
  setStunned(on: boolean): void;
  /** Act so that the contact pose lands in `contactIn` seconds; `raised` = a cast already wound it up. See Animator. */
  strike(action: CharacterAction, contactIn: number, raised?: boolean): void;
  retime(contactIn: number): void;
  readonly winding: boolean;
  cancelAction(): void;
  /** Recoil away from a blow. `push` = its direction relative to facing, PI = straight back. */
  hit(amount: number, push: number): void;
  /** Hit flash. `rim` 0 lights the whole body, 1 mostly its outline, so the pose stays readable. */
  flash(strength?: number, rim?: number): void;
  /** Triangles in the body (the outline and shadow draw the same count again). */
  readonly triangles: number;
  /** Count of foot touchdowns; a change means "play a footstep now". */
  readonly footfalls: number;
}

const built = new Map<CharacterDefinition, BuiltBody>();
function bodyFor(def: CharacterDefinition): BuiltBody {
  let b = built.get(def);
  if (!b) { b = buildBody(def); built.set(def, b); }
  return b;
}

/** Build a body ahead of time, so the first one of its kind does not cost a frame mid-game. */
export const warmBody = (def: CharacterDefinition): void => { bodyFor(def); };

const ANCHOR_BONE: Record<Exclude<AnchorName, 'muzzle' | 'feet'>, number> = { head: B.head, chest: B.chest, handR: B.handR, handL: B.handL };
const tmp = new THREE.Vector3();

export function createCharacterView(def: CharacterDefinition, desc: CharacterDesc): FrontierCharacter {
  const body = bodyFor(def), { rig } = body, inst = instantiateRig(rig);
  const seed = (desc.seed ^ hashString(desc.def)) >>> 0;
  // A few percent of size variation keeps a pack from looking stamped out.
  const jitter = desc.kind === 'player' || desc.scale > 1.3 ? 1 : 0.97 + (seed % 61) / 1000;
  const scale = desc.scale * jitter;

  const object = new THREE.Group();
  object.name = `char:${desc.def}`;
  const model = new THREE.Group();
  model.scale.setScalar(scale);
  object.add(model);

  const mesh = new THREE.SkinnedMesh(body.geometry, toonCharacterMaterial());
  const ink = new THREE.SkinnedMesh(body.geometry, outlineMaterial());
  model.add(inst.root, mesh, ink);
  model.updateMatrixWorld(true);
  const id = new THREE.Matrix4();
  mesh.bind(inst.skeleton, id); ink.bind(inst.skeleton, id);
  mesh.castShadow = true; mesh.receiveShadow = true;
  // One generous sphere: exact skinned bounds would cost a full vertex pass per frame.
  const bounds = new THREE.Sphere(new THREE.Vector3(0, def.height * 0.55, 0), def.height * 1.5);
  mesh.boundingSphere = bounds; ink.boundingSphere = bounds;

  const anim = createAnimator(rig, inst, def.anim, scale, seed);
  const fx = inst.fx, rim = tone(def.rim), rimBase = def.rimStrength ?? 0.7;
  // Shader state layout: see toon.ts.
  fx[4] = rim.r; fx[5] = rim.g; fx[6] = rim.b; fx[7] = rimBase; fx[13] = 1;
  let flash = 0, highlight = 0, highlightTarget = 0, casting = false, glowShown = false, disposed = false;

  const muzzle = { idle: rig.index[def.muzzle.bone]!, cast: rig.index[(def.castMuzzle ?? def.muzzle).bone]! };
  const glows = (def.glows ?? ['glowR', 'glowL']).map((n) => inst.bones[rig.index[n]!]!);
  for (const b of [B.glowR, B.glowL]) inst.bones[b]!.scale.setScalar(0.0001);
  const carry = rig.index.carry === undefined ? null : inst.bones[rig.index.carry]!;
  let carryOn = false, carryT = 0;
  carry?.scale.setScalar(0.0001);
  const motionIn = { speed: 0, moveAngle: 0, grounded: true, vy: 0, yaw: 0 };

  const view: FrontierCharacter = {
    object,
    height: def.height * scale,
    radius: def.radius !== undefined ? def.radius * scale : ENEMIES[desc.def as EnemyId]?.radius ?? PLAYER_RADIUS,
    triangles: body.triangles,
    get footfalls() { return anim.footfalls; },
    play(action: CharacterAction, ms?: number) { anim.play(action, ms); },
    strike(action, contactIn, raised = false) { anim.strike(action, contactIn, raised); },
    retime(contactIn) { anim.retime(contactIn); },
    get winding() { return anim.winding; },
    cancelAction() { anim.cancel(); },
    hit(amount, push) { anim.hit(amount, push); },
    setCasting(cast: { school: School; kind: string } | null, progress = 0) {
      if (!cast) { casting = false; anim.cast(null, 0); return; }
      casting = true;
      anim.cast(cast.kind, progress);
      const c = tone(SCHOOL_GLOW[cast.school]);
      fx[0] = c.r; fx[1] = c.g; fx[2] = c.b;
      // Physical wind-ups are told by the body, not by magic sparkles.
      glowShown = cast.school !== 'physical';
    },
    setCombat(on) { anim.combat(on); },
    setDead(on, instant = false) { anim.dead(on, instant); if (on) { casting = false; flash *= 0.5; } if (instant) view.update(0, motionIn); },
    setStunned(on) { anim.stun(on); },
    flash(strength = 1, rim = 0) { flash = Math.max(flash, Math.min(1, strength)); fx[15] = rim; },
    setStealthTint(color) {
      if (color === null) { fx[11] = 0; return; }
      const c = tmpColor.setHex(color);
      fx[8] = c.r; fx[9] = c.g; fx[10] = c.b; fx[11] = 0.55;
    },
    setCarrying(on) { carryOn = on; anim.burden(on); },
    setHighlight(on) { highlightTarget = on ? 1 : 0; },
    update(dt, motion) {
      if (disposed) return;
      motionIn.speed = motion.speed; motionIn.moveAngle = motion.moveAngle; motionIn.grounded = motion.grounded; motionIn.vy = motion.vy;
      motionIn.yaw = object.rotation.y;
      anim.update(dt, motionIn);
      if (viewFocus.on) {
        // Past ~35 m the ink line is thinner than a pixel, and the sun's shadow map ends at 20 m.
        const d = Math.sqrt((object.position.x - viewFocus.x) ** 2 + (object.position.z - viewFocus.z) ** 2) - def.height * scale;
        ink.visible = d < (ink.visible ? 36 : 33);
        mesh.castShadow = d < 26;
      }
      flash = Math.max(0, flash - dt * 9 * (0.35 + flash));
      highlight += (highlightTarget - highlight) * Math.min(1, dt * 18);
      if (carry && carryT !== (carryOn ? 1 : 0)) {
        carryT = carryOn ? Math.min(1, carryT + dt * 4.5) : Math.max(0, carryT - dt * 7);
        // Lands on the back with a little bounce.
        carry.scale.setScalar(Math.max(0.0001, carryOn ? carryT * (1 + 0.5 * Math.sin(carryT * Math.PI) * (1 - carryT)) : carryT));
      }
      const lvl = anim.castLevel, dead = anim.deadLevel;
      fx[3] = 0.5 + lvl; fx[7] = rimBase * (1 - dead * 0.6); fx[12] = flash;
      // Embers flare while winding up and die with their owner.
      fx[13] = (1 + lvl * 0.9) * (def.burns ? 1 : 1 - dead * 0.8); fx[14] = highlight * (1 - dead);
      const g = glowShown ? Math.max(0.0001, lvl * (casting ? 1 : 0.9)) : 0.0001;
      for (let i = 0; i < glows.length; i++) glows[i]!.scale.setScalar(g);
    },
    getAnchor(name, out) {
      if (name === 'feet') return object.getWorldPosition(out);
      if (name === 'muzzle') {
        const m = casting || anim.castLevel > 0.2 ? def.castMuzzle ?? def.muzzle : def.muzzle;
        const b = inst.bones[m === def.muzzle ? muzzle.idle : muzzle.cast]!;
        b.updateWorldMatrix(true, false);
        return out.set(m.at[0], m.at[1], m.at[2]).applyMatrix4(b.matrixWorld);
      }
      const b = inst.bones[ANCHOR_BONE[name]]!;
      b.updateWorldMatrix(true, false);
      const up = name === 'head' ? (def.height - rig.rest[B.head * 3 + 1]!) * 0.5 : name === 'chest' ? (rig.spec.shoulderY - rig.spec.chestY) * 0.6 : 0;
      return out.copy(tmp.set(0, up, 0)).applyMatrix4(b.matrixWorld);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      object.removeFromParent();
      // Geometry and materials are shared; only the bone texture belongs to this instance.
      inst.skeleton.dispose();
    },
  };
  view.update(0, motionIn);
  return view;
}
const tmpColor = new THREE.Color();
