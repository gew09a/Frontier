import * as THREE from 'three';
import type { School } from '@frontier/shared';
import type { CharacterAction } from '../../contracts.ts';
import type { Animator, AnimSet, MotionInput } from '../characters/animator.ts';
import { newPose } from '../characters/channels.ts';
import { B, type SkeletonInstance } from '../characters/rig.ts';
import { newSecondary, updateSecondary, type SecondaryInput } from '../characters/secondary.ts';
import { createBorrowed, type Borrowed } from './borrowed.ts';
import type { Dressed } from './dress.ts';
import { add, blend, copyStance, motionOf, newStance, wear, type Motion, type Stance } from './motion.ts';
import { art, trackOf } from './store.ts';

/** What a family can do by itself, by the names of the delivery. */
export interface Moves { readonly idle: Motion; readonly walk: Motion | null; readonly run: Motion; readonly attack: readonly Motion[]; readonly hit: Motion | null; readonly death: Motion }
const moves = new Map<string, Moves | null>();
export function movesOf(d: Dressed): Moves | null {
  let m = moves.get(d.skeleton);
  if (m === undefined) {
    const index = art()!, own = index.clips[d.family] ?? {}, at = (s: string): number => { const k = index.skeletons[s]!; return k.bones[k.roles.hips ?? 0]!.at[1]; }, tall = at(d.skeleton) / at(d.family);
    const get = (n: string): Motion | null => (own[n] ? motionOf(own[n], trackOf(own[n]), d.rig, tall) : null), idle = get('idle'), run = get('run'), death = get('death');
    // Without these three a body cannot be put into the world.
    m = idle && run && death ? { idle, run, death, walk: get('walk'), hit: get('hit'), attack: (d.rig.people ? ['one_hand.swing_1', 'one_hand.swing_2', 'one_hand.swing_3'] : ['attack_1', 'attack_2', 'attack_3']).map(get).filter((x): x is Motion => x !== null) } : null;
    moves.set(d.skeleton, m);
  }
  return m;
}

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Of the way to the blow, up to where one waits with the weapon raised if there is time to spare. */
const TOP = 0.55;
/** A blow is never hurried more than so much; what does not fit of the wind-up is left out. */
const RUSH = 2.2;
/**
 * A walk may be stretched so far, and hurried so far, before it has to become a run: two gaits half and half are no gait, their feet go through the
 * ground. Metres a second at which one becomes the other, up and down again: whoever goes just as fast does not change his mind at every step.
 */
const STRETCH = 1.4, PEOPLE_RUN = [2.6, 2.2] as const, BEASTS_RUN = [2.7, 2.3] as const;
/** Blows with a blade; everything else people do with their hands the game shows as it always did, until there are clips for it. */
const BLADE: ReadonlySet<string> = new Set(['attack', 'attack2', 'cut', 'swing', 'slam']);
const LEGS = ['legR', 'shinR', 'footR', 'legL', 'shinL', 'footL', 'skirtF', 'skirtB', 'skirtL', 'skirtR'], FORELEGS = ['armR', 'foreR', 'handR', 'armL', 'foreL', 'handL'];

function meanOf(m: Motion, n: number): Stance {
  const out = newStance(n), one = newStance(n), N = 24; m.at(0, out);
  for (let k = 1; k < N; k++) { m.at((k / N) * m.secs, one); blend(out, one, 1 / (k + 1)); }
  return out;
}
const yawed = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

/**
 * Moves a modelled body by its own clips and does everything the game asks of a body (characters/animator.ts). `ours`: how people of ours move; what
 * there is no clip for yet is borrowed from there. Beasts do without.
 */
export function createModelAnimator(d: Dressed, m: Moves, inst: SkeletonInstance, ours: AnimSet | null, scale: number, seed: number): Animator {
  const { rig, people } = d.rig, n = rig.names.length, base = newStance(n), other = newStance(n), last = newStance(n), from = newStance(n), start = newStance(n), third = newStance(n);
  const borrowed: Borrowed | null = ours && people ? createBorrowed(d.rig, m.idle, ours, scale, seed) : null;
  const legs = new Float32Array(n), whole = new Float32Array(n).fill(1); for (const name of people ? LEGS : [...LEGS, ...FORELEGS]) { const i = rig.index[name]; if (i !== undefined) legs[i] = 1; }
  const share = new Float32Array(n);
  const none = newPose(), sec = rig.extras.length ? newSecondary(rig, seed) : null, secIn: SecondaryInput = { dt: 0, fwd: 0, side: 0, vy: 0, yaw: 0, dead: 0, cast: 0, used: null };
  let time = ((seed % 97) / 97) * m.idle.secs, phase = (seed % 13) / 13, going = 0, running = false, twist = 0, steps = 0;
  let fade = 1, fadeS = 0.1, pending = false, fresh = true;
  let action: Motion | null = null, actionT = 0, contactIn = -1, blowNo = 0, lent = false, lentS = 0, lifted = 0;
  let castKind: string | null = null, castP = 0, castLevel = 0, castLent = false;
  let hitT = 9, hitK = 1, dead = false, deadT = 0, deadLevel = 0, stunned = false, hurry = 1, busy = false, burden = false, riding = false;
  const turn = (secs: number): void => { if (!fresh) { pending = true; fadeS = secs; } };
  if (m.hit) m.hit.at(0, start);
  // How the legs are on average while it walks: a longer step swings further to both sides of that.
  const middle = m.walk ? meanOf(m.walk, n) : null;
  /** Is there a clip of theirs for it? */
  const own = (a: string): boolean => m.attack.length > 0 && (!people || BLADE.has(a));

  const swing = (contact: number, raised: boolean): void => {
    action = m.attack[blowNo++ % m.attack.length]!; contactIn = Math.max(0, contact); lent = false;
    actionT = raised ? action.blow * TOP : Math.max(0, action.blow - contactIn * RUSH);
    turn(raised ? 0.06 : 0.09);
  };
  return {
    get castLevel() { return castLevel; }, get deadLevel() { return deadLevel; }, get winding() { return lent ? borrowed!.anim.winding : action !== null && contactIn >= 0 && actionT < action.blow; },
    get footfalls() { return steps + (borrowed?.anim.footfalls ?? 0); }, get strokes() { return borrowed?.anim.strokes ?? 0; }, get blows() { return borrowed?.anim.blows ?? 0; }, flight: null,
    play(a: CharacterAction, ms) {
      if (dead) return;
      if (a === 'hit') { hitT = 0; hitK = ms ? Math.min(1.4, ms / 220) : 1; return; }
      if (own(a)) swing((0.35 * (ms ?? 700)) / 1000, false); else if (borrowed) { action = null; lent = true; borrowed.anim.play(a, ms); turn(0.08); }
    },
    strike(a, contact, raised) { if (dead) return; if (own(a)) swing(contact, raised); else if (borrowed) { action = null; lent = true; borrowed.anim.strike(a, contact, raised); turn(0.08); } },
    retime(contact) { if (lent) borrowed!.anim.retime(contact); else if (action && contactIn >= 0 && actionT < action.blow) contactIn = Math.max(0, contact); },
    cancel() { if (lent) { borrowed!.anim.cancel(); lent = false; turn(0.14); } if (action) { action = null; contactIn = -1; turn(0.14); } },
    hit(amount) { if (!dead) { hitT = 0; hitK = Math.min(1.5, amount); } },
    cast(kind, progress, school?: School) {
      if (kind === null) { if (castKind === null) return; castKind = null; if (castLent) { borrowed!.anim.cast(null, 0); castLent = false; lent = true; } turn(0.13); return; }
      castP = clamp(progress); const mine = own(kind);
      if (castKind !== kind) { castKind = kind; action = null; castLent = !mine && borrowed !== null; turn(0.12); }
      if (castLent) borrowed!.anim.cast(kind, progress, school);
    },
    combat(on) { borrowed?.anim.combat(on); }, stun(on) { if (on !== stunned) { stunned = on; if (on) action = null; borrowed?.anim.stun(on); turn(0.12); } },
    burden(on) { if (on !== burden) { burden = on; borrowed?.anim.burden(on); turn(0.2); } }, busy(doing) { const on = doing !== null; if (on !== busy) turn(0.4); busy = on; borrowed?.anim.busy(doing); },
    hurry(on) { hurry = on ? 0.7 : 1; borrowed?.anim.hurry(on); }, ride(pose, r) { if ((pose !== null) !== riding) { riding = pose !== null; turn(0.25); } borrowed?.anim.ride(pose, r); }, restyle() {},
    dead(on, instant) {
      if (on === dead && !instant) return;
      dead = on; deadT = instant && on ? 60 : 0; action = null; castKind = null; lent = castLent = false; hitT = 9;
      if (instant) { fresh = true; fade = 1; } else turn(on ? 0.12 : 0.3);
    },
    update(dt, g: MotionInput) {
      time += dt; const speed = g.speed / scale; let from2 = 0;
      if (dead) {
        deadT += dt; m.death.at(deadT, base); deadLevel = smooth(0, m.death.secs * 0.75, deadT); castLevel = Math.max(0, castLevel - dt * 8); going = 0;
      } else {
        deadLevel = 0;
        const moving = !g.swim && !riding ? smooth(0, 0.35, speed) : 0; going += (moving - going) * (1 - Math.exp(-dt * 14)); if (going < 0.002) going = 0;
        m.idle.at(time, base);
        // Without a walk of their own people borrow one below a run.
        const [up, down] = people ? PEOPLE_RUN : BEASTS_RUN, fast = running ? speed > down : speed > up; if (fast !== running) { running = fast; if (going > 0.3) turn(0.22); }
        const alone = m.walk === null && borrowed !== null && !running ? 1 : 0;
        if (going > 0) {
          const back = Math.abs(g.moveAngle) > 1.75 ? -1 : 1, gait = m.walk && !running ? m.walk : m.run, long = gait === m.walk ? clamp(0.6 + (0.4 * speed) / Math.max(0.1, gait.speed), 1, STRETCH) : 1, stride = gait.speed * gait.secs * long * hurry, was = phase, feet = people || running ? 2 : 4;
          phase += (back * speed * dt) / Math.max(0.1, stride); if (alone < 0.5 && Math.floor(phase * feet) !== Math.floor(was * feet)) steps++;
          gait.at(phase * gait.secs, other);
          if (long > 1.01 && middle) { gait.at(phase * gait.secs, third); add(other, middle, third, long - 1, legs); }
          blend(base, other, going);
          let a = g.moveAngle; if (back < 0) a -= Math.sign(a) * Math.PI; twist += (clamp(a, -1.35, 1.35) * going - twist) * (1 - Math.exp(-dt * 12));
        } else twist *= Math.exp(-dt * 12);
        if (people && Math.abs(twist) > 0.01) sidle(base.q, twist);
        from2 = borrowed ? Math.max(stunned || busy || riding || burden || !g.grounded || (g.swim ?? 0) > 0 ? 1 : 0, alone * going) : 0;
        const lend = lent || castLent;
        if (borrowed && (from2 > 0 || lend || borrowed.on)) {
          borrowed.on = from2 > 0 || lend; borrowed.anim.update(dt, g);
          if (borrowed.on) { borrowed.read(other); if (from2 > 0) blend(base, other, from2); if (lend && from2 < 1) { for (let i = 0; i < n; i++) share[i] = legs[i] ? 1 - going : 1; blend(base, other, 1 - from2, share); } }
          if (lent && !borrowed.anim.winding && (lentS += dt) > 0.75) { lent = false; lentS = 0; turn(0.2); }
        }
        if (castKind !== null && !castLent) { castLevel += (0.35 + 0.65 * castP - castLevel) * (1 - Math.exp(-dt * 14)); if (m.attack.length) { const c = m.attack[blowNo % m.attack.length]!; c.at(c.blow * TOP * smooth(0, 1, castP), other); over(1); } } else castLevel = Math.max(0, castLevel - dt * 6);
        if (action) {
          if (contactIn >= 0 && actionT < action.blow) {
            const left = action.blow - actionT, top = action.blow * TOP; contactIn = Math.max(0, contactIn - dt);
            if (contactIn <= 0) { actionT = action.blow; contactIn = -1; } else if (left >= contactIn) actionT += left * (dt / (contactIn + dt)); else if (actionT < top) actionT = Math.min(top, actionT + dt);
          } else actionT += dt;
          if (actionT >= action.secs) { action = null; turn(0.18); } else { action.at(actionT, other); over(1); }
        }
        hitT += dt;
        if (m.hit && hitT < m.hit.secs) { m.hit.at(hitT, other); add(base, start, other, hitK * (action || castKind !== null ? 0.45 : 0.9)); }
        if (stunned && !borrowed) reel(base.q, time);
      }
      if (pending) { copyStance(last, from); fade = 0; pending = false; }
      if (fade < 1) { fade = Math.min(1, fade + dt / fadeS); const k = smooth(0, 1, fade); copyStance(base, other); copyStance(from, base); blend(base, other, k); }
      copyStance(base, last);
      wear(base, inst.bones, rig.rest, B.hips); if (borrowed) { lifted += ((dead ? 0 : from2) - lifted) * (fresh ? 1 : 1 - Math.exp(-dt * 16)); borrowed.root(inst.root, lifted < 0.003 ? 0 : lifted); } else inst.root.quaternion.setFromAxisAngle(UP, twist);
      if (sec) { secIn.dt = dt; secIn.fwd = speed * Math.cos(g.moveAngle); secIn.side = speed * Math.sin(g.moveAngle) * going; secIn.vy = g.vy; secIn.yaw = g.yaw; secIn.dead = deadLevel; secIn.cast = castLevel; updateSecondary(rig, inst, sec, none, secIn); }
      fresh = false;
    },
  };
  /** What is in `other` over what the body does; whoever is on his way keeps his legs to himself. */
  function over(k: number): void { if (going > 0.01) { for (let i = 0; i < n; i++) share[i] = legs[i] ? 1 - going : 1; blend(base, other, k, share); } else blend(base, other, k, whole); }
  /** To the side the hips turn and the shoulders stay. */
  function sidle(q: Float32Array, a: number): void {
    for (const [i, k] of [[B.hips, 1], [B.spine, -0.5], [B.chest, -0.5]] as const) { yawed.setFromAxisAngle(UP, a * k).multiply(hold.fromArray(q, i * 4)).toArray(q, i * 4); }
  }
}
const hold = new THREE.Quaternion(), roll = new THREE.Quaternion(), E = new THREE.Euler();
function reel(q: Float32Array, t: number): void { for (const [i, k] of [[B.head, 0.3], [B.chest, 0.08], [B.spine, 0.06]] as const) roll.setFromEuler(E.set(0.5 * k + k * Math.cos(t * 5.2), 0, k * Math.sin(t * 5.2))).premultiply(hold.fromArray(q, i * 4)).toArray(q, i * 4); }
