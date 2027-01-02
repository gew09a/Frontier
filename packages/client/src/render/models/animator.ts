import * as THREE from 'three';
import type { School } from '@frontier/shared';
import type { CharacterAction } from '../../contracts.ts';
import type { Animator, AnimSet, MotionInput } from '../characters/animator.ts';
import { newPose } from '../characters/channels.ts';
import { B, type Rig, type SkeletonInstance } from '../characters/rig.ts';
import { newSecondary, updateSecondary, type SecondaryInput } from '../characters/secondary.ts';
import { createBorrowed, type Borrowed } from './borrowed.ts';
import type { Dressed } from './dress.ts';
import { handsOf, type Grip, type Hands } from './hands.ts';
import { draw, stow } from './held.ts';
import { add, blend, copyStance, looseOf, motionOf, newStance, wear, type Loose, type Motion, type Stance } from './motion.ts';
import { art, trackOf } from './store.ts';

/** What a body can do by itself, by the names of the delivery. `gaits`: from slow to fast; none for whoever is rooted to the spot. */
export interface Moves { readonly idle: Motion; readonly gaits: readonly Motion[]; readonly attack: readonly Motion[]; readonly hit: Motion | null; readonly death: Motion; /** Everything there is, by name. */ readonly all: ReadonlyMap<string, Motion>; /** Of people: by how they hold what they have in their hands. */ readonly hands?: Map<Grip, Hands> }
function handsFor(m: Moves, grip: Grip): Hands { let h = m.hands?.get(grip); if (!h) { h = handsOf(m.all, grip); m.hands?.set(grip, h); } return h; }
/** Whoever was made for peace and has to fight all the same: what of his looks most like a blow, when it lands, and how much of it is one; seconds. */
const INSTEAD: readonly (readonly [clip: string, blow: number, secs: number])[] = [['peck', 0.62, 1.1], ['bark', 0.23, 0.9]];
function makeshift(all: ReadonlyMap<string, Motion>): Motion[] {
  const of = (m: Motion, blow: number, secs: number): Motion => ({ ...m, loop: false, blow, secs: Math.min(secs, m.secs) });
  for (const [n, blow, secs] of INSTEAD) { const m = all.get(n); if (m) return [of(m, blow, secs)]; }
  // A frog jumps at him.
  const leap = all.has('croak') ? all.get('run') : undefined; return leap ? [of(leap, 0.42, leap.secs)] : [];
}
const known = new Map<string, Moves | null>(), setOf = (d: Dressed): string => `${d.skeleton}/${d.moves}`;
export function movesOf(d: Dressed): Moves | null {
  let m = known.get(setOf(d));
  if (m === undefined) {
    const index = art()!, own = index.moves[d.moves], s = index.skeletons[d.skeleton]!, hips = s.bones[s.roles.hips ?? -1]?.at[1] ?? 0, tall = own && own.tall > 0 && hips > 0 ? hips / own.tall : 1, all = new Map<string, Motion>();
    for (const [n, c] of Object.entries(own?.clips ?? {})) all.set(n, motionOf(c, trackOf(c), d.rig, tall));
    const get = (n: string): Motion | null => all.get(n) ?? null, some = (...n: string[]): Motion[] => n.map(get).filter((x): x is Motion => x !== null), idle = get('idle'), death = get('death');
    // Without these two a body cannot be put into the world.
    m = idle && death ? { idle, death, all, hands: new Map(), hit: get('hit'), gaits: some('walk', 'trot', 'run'), attack: some('attack_1', 'attack_2', 'attack_3') } : null;
    if (m && m.attack.length === 0 && !d.rig.people) m = { ...m, attack: makeshift(all) };
    known.set(setOf(d), m);
  }
  return m;
}
/** Its clips lie in a bundle that has been given back. */
export const forgetMoves = (d: Dressed): void => { known.delete(setOf(d)); };

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Of the way to the blow, up to where one waits with the weapon raised if there is time to spare. */
const TOP = 0.55;
/** A blow is never hurried more than so much; what does not fit of the wind-up is left out. */
const RUSH = 2.2;
/**
 * Two gaits half and half are no gait, their feet go through the ground. So it is one or the other: the next one begins a little above the middle
 * between their speeds, and ends a little below it, or whoever goes just as fast would change his mind at every step.
 */
const UP = 1.2, DOWN = 0.85;
/** Whoever is sent along faster than his clip goes first takes longer steps, up to so much, and then quicker ones, up to so much, and only so many a second for legs of a metre. Past that he slides: a wheel of legs looks worse. */
const LONGER = 1.45, QUICKER = 2, ROUND_S = 0.42;
/** Six legs and more may whir: a spider whose legs are a blur looks right, and hers are short and her steps cannot be stretched. */
const WHIRS = 3.3, MANY = /^l(eg)?\d/;
/** What somebody is busy with → a clip for it, if there is one. */
const PASTIMES: Readonly<Record<string, readonly string[]>> = { graze: ['graze', 'peck', 'nibble', 'sniff'], eat: ['graze', 'peck', 'nibble', 'sniff'], howl: ['howl', 'bark'], sleep: ['sleep'], sit: ['sit'], drink: ['graze', 'peck'] };
/** Whoever goes more to the side than this, or more backwards than that, does it with other steps, if he has some; with a little to spare, so that nobody changes his mind at every turn of the mouse. Radians. */
const SIDE = 1.0, BACK = 2.2, SPARE = 0.12;
/** In the air for less than this nobody goes down on his knees when he lands. */
const LANDS_S = 0.3;
/** Of the leap one has gone down on one's knees already when the feet leave the ground. */
const CROUCH_S = 0.14;
/** What walks, by the names of the delivery; and what hangs over it. */
const WALKS = /leg|shin|paw|hoof|foot|^l\d(up|lo|ft)/i, SKIRTS = /^(skirt|coat|loin)/;

const between = (a: Motion, b: Motion): number => (a.speed > 0 && b.speed > 0 ? Math.sqrt(a.speed * b.speed) : 1.8), ARMS: ReadonlySet<number> = new Set([B.armR, B.foreR, B.handR, B.armL, B.foreL, B.handL]);
const means = new WeakMap<Motion, Stance>();
function meanOf(m: Motion, n: number, loose: Loose): Stance {
  const known = means.get(m); if (known) return known;
  const out = newStance(n, loose), one = newStance(n, loose), N = 24; m.at(0, out);
  for (let k = 1; k < N; k++) { m.at((k / N) * m.secs, one); blend(out, one, 1 / (k + 1)); }
  means.set(m, out);
  return out;
}
const yawed = new THREE.Quaternion(), TALL = new THREE.Vector3(0, 1, 0);

/** `holds`: he has something else in his hands from now on, and the same body. */
export interface ModelAnimator extends Animator { holds(next: Dressed): void }
/**
 * Moves a modelled body by its own clips and does everything the game asks of a body (characters/animator.ts). `ours`: how people of ours move; what
 * there is no clip for yet is borrowed from there. Beasts do without.
 */
export function createModelAnimator(d: Dressed, m: Moves, inst: SkeletonInstance, ours: AnimSet | null, scale: number, seed: number): ModelAnimator {
  const { rig, people } = d.rig, n = rig.names.length, loose = looseOf([...m.all.values(), ...m.gaits, { moved: [B.hips], swelled: [] }]), [base, other, last, from, start, third] = Array.from({ length: 6 }, () => newStance(n, loose)) as [Stance, Stance, Stance, Stance, Stance, Stance];
  const borrowed: Borrowed | null = ours && people ? createBorrowed(d.rig, m.idle, ours, scale, seed) : null;
  // A beast's arms are legs.
  const four = rig.index.frontLegL !== undefined, legs = new Float32Array(n), whole = new Float32Array(n).fill(1); for (const [name, i] of Object.entries(rig.index)) if (i > 0 && (WALKS.test(name) || SKIRTS.test(name)) && !(four && ARMS.has(i))) legs[i] = 1; if (four) for (const i of ARMS) legs[i] = 1;
  const drawnTo = new THREE.Vector3(), share = new Float32Array(n), arms = people ? limbs(rig) : null, carried = newStance(n, loose), carryShare = new Float32Array(n);
  const clipOf = (name: string): Motion | null => m.all.get(name) ?? null, fly = clipOf('fly'), reeling = clipOf('stunned'), jump = people ? clipOf('jump') : null, fall = clipOf('fall'), land = clipOf('land');
  /** What he has in his hands may change; everything else about him stays. */
  let hands = handsFor(m, d.grip), { pull } = d;
  /** Forward, to the left, to the right, back. */
  const ways: readonly (Motion | null)[] = [null, clipOf('strafe_l'), clipOf('strafe_r'), clipOf('run_back')], sideways = people && ways.slice(1).every((w) => w !== null), slung = people && rig.index.back !== undefined && rig.index.gripR !== undefined;
  const none = newPose(), sec = rig.extras.length ? newSecondary(rig, seed) : null, secIn: SecondaryInput = { dt: 0, fwd: 0, side: 0, vy: 0, yaw: 0, dead: 0, cast: 0, used: null };
  let time = ((seed % 97) / 97) * m.idle.secs, phase = (seed % 13) / 13, going = 0, gear = 0, twist = 0, steps = 0;
  let fade = 1, fadeS = 0.1, pending = false, fresh = true;
  let action: Motion | null = null, actionT = 0, contactIn = -1, blowNo = 0, lent = false, lentS = 0, lifted = 0, was0 = '';
  let fight = false, way = 0, airT = -1, landT = 9, drawn = 0, away = 0, wasAway = false;
  let castKind: string | null = null, castP = 0, castT = 0, castLevel = 0, castLent = false;
  let hitT = 9, hitK = 1, dead = false, deadT = 0, deadLevel = 0, stunned = false, hurry = 1, busy = false, pastime: Motion | null = null, burden = false, low = false, riding = false;
  const turn = (secs: number): void => { if (!fresh) { pending = true; fadeS = secs; } };
  if (m.hit) m.hit.at(0, start);
  // How the legs are on average in each gait: a longer step swings further to both sides of that. Not where legs also move from their places, or they would come off.
  const rigid = !loose.moved.some((i) => i !== B.hips && legs[i]), legM = Math.max(0.2, rig.rest[B.hips * 3 + 1]!), whirs = rig.names.some((x) => MANY.test(x)), quicker = whirs ? WHIRS : QUICKER, roundS = ROUND_S * Math.sqrt(legM) * (whirs ? 0.4 : 1);
  /** Is there a clip of theirs for it? */
  const own = (a: string): readonly Motion[] | null => (people ? hands.acts.get(a) ?? null : m.attack.length > 0 ? m.attack : null);

  const swing = (all: readonly Motion[], contact: number, raised: boolean): void => {
    action = all[blowNo++ % all.length]!; contactIn = Math.max(0, contact); lent = false;
    actionT = raised ? action.top ?? action.blow * TOP : Math.max(0, action.blow - contactIn * RUSH);
    turn(raised ? 0.06 : 0.09);
  };
  return {
    get castLevel() { return castLevel; }, get deadLevel() { return deadLevel; }, get winding() { return lent ? borrowed!.anim.winding : action !== null && contactIn >= 0 && actionT < action.blow; },
    get footfalls() { return steps + (borrowed?.anim.footfalls ?? 0); }, get strokes() { return borrowed?.anim.strokes ?? 0; }, get blows() { return borrowed?.anim.blows ?? 0; }, flight: null,
    play(a: CharacterAction, ms) {
      if (dead) return;
      if (a === 'hit') { hitT = 0; hitK = ms ? Math.min(1.4, ms / 220) : 1; return; }
      // Whoever leaves the ground is seen to do so (`grounded`).
      if (a === 'jump' && jump) return;
      const mine = own(a); if (mine) swing(mine, (0.35 * (ms ?? 700)) / 1000, false); else if (borrowed) { action = null; lent = true; borrowed.anim.play(a, ms); turn(0.08); }
    },
    strike(a, contact, raised) { if (dead) return; const mine = own(a); if (mine) swing(mine, contact, raised); else if (borrowed) { action = null; lent = true; borrowed.anim.strike(a, contact, raised); turn(0.08); } },
    retime(contact) { if (lent) borrowed!.anim.retime(contact); else if (action && contactIn >= 0 && actionT < action.blow) contactIn = Math.max(0, contact); },
    cancel() { if (lent) { borrowed!.anim.cancel(); lent = false; turn(0.14); } if (action) { action = null; contactIn = -1; turn(0.14); } },
    hit(amount) { if (!dead) { hitT = 0; hitK = Math.min(1.5, amount); } },
    cast(kind, progress, school?: School) {
      if (kind === null) { if (castKind === null) return; castKind = null; if (castLent) { borrowed!.anim.cast(null, 0); castLent = false; lent = true; } turn(0.13); return; }
      castP = clamp(progress); const mine = people ? hands.casts.has(kind) || (hands.acts.has(kind) && kind !== 'shoot') : m.attack.length > 0;
      if (castKind !== kind) { castKind = kind; castT = 0; action = null; castLent = !mine && borrowed !== null; turn(0.12); }
      if (castLent) borrowed!.anim.cast(kind, progress, school);
    },
    combat(on) { borrowed?.anim.combat(on); if (on !== fight) { fight = on; if (hands.ready && people) turn(0.3); } }, stun(on) { if (on !== stunned) { stunned = on; if (on) action = null; borrowed?.anim.stun(on); turn(0.12); } },
    burden(on) { if (on !== burden) { burden = on; borrowed?.anim.burden(on); turn(0.2); } }, low(on) { if (on !== low) { low = on; borrowed?.anim.low(on); turn(0.16); } }, busy(doing) { const next = doing === null ? null : PASTIMES[doing]?.map((n) => m.all.get(n)).find((x) => x) ?? null, on = doing !== null && next === null; if (on !== busy || next !== pastime) turn(0.4); busy = on; pastime = next; borrowed?.anim.busy(on ? doing : null); },
    hurry(on) { hurry = on ? 0.7 : 1; borrowed?.anim.hurry(on); }, ride(pose, r) { if ((pose !== null) !== riding) { riding = pose !== null; turn(0.25); } borrowed?.anim.ride(pose, r); }, restyle() {},
    holds(next: Dressed) { const h = handsFor(m, next.grip); pull = next.pull; if (h !== hands) { hands = h; action = null; turn(0.25); } },
    dead(on, instant) {
      if (on === dead && !instant) return;
      dead = on; deadT = instant && on ? 60 : 0; action = null; castKind = null; lent = castLent = false; hitT = 9;
      if (instant) { fresh = true; fade = 1; pending = false; } else turn(on ? 0.12 : 0.3);
    },
    update(dt, g: MotionInput) {
      time += dt; const speed = g.speed / scale; let from2 = 0;
      if (dead) {
        deadT += dt; m.death.at(deadT, base); deadLevel = smooth(0, m.death.secs * 0.75, deadT); castLevel = Math.max(0, castLevel - dt * 8); going = 0;
      } else {
        deadLevel = 0;
        const moving = !g.swim && !riding && !(g.flying && fly) ? smooth(0, 0.35, speed) : 0; going += (moving - going) * (1 - Math.exp(-dt * 14)); if (going < 0.002) going = 0;
        const air = jump !== null && fall !== null && !g.grounded && !g.swim && !g.flying && !riding, upright = people && !busy && !burden && !low && !riding && !g.swim;
        if (air !== airT >= 0) { if (air) airT = CROUCH_S; else { if (airT > LANDS_S + CROUCH_S) landT = 0; airT = -1; } turn(air ? 0.09 : 0.12); }
        if (air) { airT += dt; if (airT < jump.secs && g.vy > -1) jump.at(airT, base); else fall.at(time, base); } else (g.flying && fly ? fly : stunned && reeling ? reeling : pastime ?? (fight && upright && hands.ready ? hands.ready : m.idle)).at(time, base);
        const gaits = fight && hands.run && m.gaits.length > 1 ? [...m.gaits.slice(0, -1), hands.run] : m.gaits; let want = Math.min(gear, Math.max(0, gaits.length - 1));
        while (want + 1 < gaits.length && speed > between(gaits[want]!, gaits[want + 1]!) * UP) want++;
        while (want > 0 && speed < between(gaits[want - 1]!, gaits[want]!) * UP * DOWN) want--;
        if (want !== gear) { gear = want; if (going > 0.3) turn(0.22); }
        // Without a walk of their own people borrow one below a run.
        const alone = borrowed !== null && gaits.length === 1 && speed < gaits[0]!.speed * 0.7 ? 1 : 0;
        if (sideways && gear > 0) {
          const a = Math.abs(g.moveAngle), next = a < SIDE + (way === 0 ? SPARE : -SPARE) ? 0 : a > BACK + (way === 3 ? -SPARE : SPARE) ? 3 : g.moveAngle > 0 ? 1 : 2; if (next !== way) { way = next; if (going > 0.3) turn(0.2); }
        } else way = 0;
        if (going > 0 && gaits.length > 0 && !air) {
          const back = way === 0 && Math.abs(g.moveAngle) > 1.75 ? -1 : 1, gait = ways[way] ?? gaits[gear]!, was = phase, feet = four && gear === 0 ? 4 : 2, fast = gait.speed > 0 ? speed / gait.speed : 1, long = rigid && gait.speed > 0 ? clamp(0.6 + 0.4 * fast, 1, LONGER) : 1;
          // Whoever floats or hops at a pace of his own does it in his own time, whatever the ground does under him.
          const rounds = gait.speed > 0 ? Math.min(fast / long / gait.secs, Math.max(1 / gait.secs, Math.min(quicker / gait.secs, 1 / roundS))) / hurry : clamp(speed / 2, 1, 1.5) / gait.secs;
          phase += back * rounds * dt; if (alone < 0.5 && Math.floor(phase * feet) !== Math.floor(was * feet)) steps++;
          gait.at(phase * gait.secs, other);
          if (long > 1.01) { gait.at(phase * gait.secs, third); add(other, meanOf(gait, n, loose), third, long - 1, legs); }
          blend(base, other, going);
          let a = g.moveAngle; if (back < 0 || way === 3) a -= Math.sign(a) * Math.PI; else if (way) a -= way === 1 ? Math.PI / 2 : -Math.PI / 2; twist += (clamp(a, -1.35, 1.35) * going - twist) * (1 - Math.exp(-dt * 12));
        } else twist *= Math.exp(-dt * 12);
        if (people && Math.abs(twist) > 0.01) sidle(base.q, twist);
        const carry = upright ? (fight ? hands.alert : hands.ease) : null; if (carry && arms) { carry.as.at(0, carried); const wide = !air && going > 0.5 && gear > 0 ? 0.85 : 1; for (let i = 0; i < n; i++) carryShare[i] = (arms[i] === 1 && carry.right) || (arms[i] === 2 && carry.left) ? wide : 0; blend(base, carried, 1, carryShare); }
        from2 = borrowed ? Math.max((stunned && !reeling) || busy || riding || burden || low || (!g.grounded && !jump) || (g.swim ?? 0) > 0 ? 1 : 0, alone * going) : 0;
        const lend = lent || castLent, all = from2 > 0 && alone * going < 1, on = `${speed > 0.15}${all && from2 >= 1}`; if (on !== was0) { if (was0) turn(0.2); was0 = on; }
        if (borrowed && (from2 > 0 || lend || borrowed.on)) {
          borrowed.on = from2 > 0 || lend; borrowed.anim.update(dt, g);
          if (borrowed.on) { borrowed.read(other); if (from2 > 0) blend(base, other, from2); if (lend && from2 < 1) { for (let i = 0; i < n; i++) share[i] = legs[i] ? 1 - going : 1; blend(base, other, 1 - from2, share); } }
          if (lent && !borrowed.anim.winding && (lentS += dt) > 0.75) { lent = false; lentS = 0; turn(0.2); }
        }
        if (landT < 9 && land) { landT += dt; if (landT < land.secs && going < 0.3 && !air) { land.at(landT, other); blend(base, other, 1 - smooth(land.secs * 0.6, land.secs, landT)); } else landT = 9; }
        const raise = castKind !== null && people ? hands.casts.get(castKind) : undefined;
        if (raise && !castLent) {
          // As fast as it takes to have it up in the first half, however short it is.
          castT += dt; castLevel += (0.35 + 0.65 * castP - castLevel) * (1 - Math.exp(-dt * 14)); const all = castT / Math.max(castP, 0.02), t = castT * Math.max(1, raise.start.secs / (0.55 * all));
          if (t < raise.start.secs) raise.start.at(t, other); else raise.hold.at(t - raise.start.secs, other); over(1);
        } else if (castKind !== null && !castLent) { castLevel += (0.35 + 0.65 * castP - castLevel) * (1 - Math.exp(-dt * 14)); const all = own(castKind) ?? own('attack'); if (all?.length) { const c = all[blowNo % all.length]!; c.at(c.blow * TOP * smooth(0, 1, castP), other); over(1); } } else castLevel = Math.max(0, castLevel - dt * 6);
        if (action) {
          if (contactIn >= 0 && actionT < action.blow) {
            const left = action.blow - actionT, top = action.blow * TOP; contactIn = Math.max(0, contactIn - dt);
            if (contactIn <= 0) { actionT = action.blow; contactIn = -1; } else if (left >= contactIn) actionT += left * (dt / (contactIn + dt)); else if (actionT < top) actionT = Math.min(top, actionT + dt);
          } else actionT += dt;
          if (actionT >= action.secs) { action = null; turn(0.18); } else { action.at(actionT, other); over(1); }
        }
        hitT += dt;
        if (m.hit && hitT < m.hit.secs) { m.hit.at(hitT, other); add(base, start, other, hitK * (action || castKind !== null ? 0.45 : 0.9)); }
        if (stunned && !borrowed && !reeling) reel(base.q, time);
      }
      if (pending) { copyStance(last, from); fade = 0; pending = false; }
      if (fade < 1) { fade = Math.min(1, fade + dt / fadeS); const k = smooth(0, 1, fade); copyStance(base, other); copyStance(from, base); blend(base, other, k); }
      copyStance(base, last);
      wear(base, inst.bones, rig); if (borrowed) { lifted += ((dead ? 0 : from2) - lifted) * (fresh ? 1 : 1 - Math.exp(-dt * 16)); borrowed.root(inst.root, lifted < 0.003 ? 0 : lifted); } else inst.root.quaternion.setFromAxisAngle(TALL, twist);
      // Nobody swims with a sword in his hand.
      const wet = slung && !dead && (g.swim ?? 0) > 0 ? 1 : 0; away += (wet - away) * (1 - Math.exp(-dt * 9)); if (slung && away > 0.01) for (const grip of [rig.index.gripR!, rig.index.gripL!]) if (grip) { inst.bones[grip]!.position.copy(rested(rig, grip)); stow(inst, rig, grip, rig.index.back!, away > 0.99 ? 1 : away); } else if (slung && wasAway) for (const grip of [rig.index.gripR!, rig.index.gripL!]) if (grip) inst.bones[grip]!.position.copy(rested(rig, grip));
      wasAway = away > 0.01;
      if (pull && rig.index.string) drawn = draw(inst, rig, rig.index.string, rig.index.gripL!, rig.index.gripR!, pull, drawnTo, hands.grip === 'bow' && ((action?.top !== undefined && actionT > action.top * 0.45 && actionT < action.blow) || (castKind !== null && !castLent && castT > 0.35)), drawn, dt);
      if (sec) { secIn.dt = dt; secIn.fwd = speed * Math.cos(g.moveAngle); secIn.side = speed * Math.sin(g.moveAngle) * going; secIn.vy = g.vy; secIn.yaw = g.yaw; secIn.dead = deadLevel; secIn.cast = castLevel; updateSecondary(rig, inst, sec, none, secIn); }
      fresh = false;
    },
  };
  /** What is in `other` over what the body does; whoever is on his way keeps his legs to himself. */
  function over(k: number): void { if (going > 0.01) { for (let i = 0; i < n; i++) share[i] = legs[i] ? 1 - going : 1; blend(base, other, k, share); } else blend(base, other, k, whole); }
  /** To the side the hips turn and the shoulders stay. */
  function sidle(q: Float32Array, a: number): void {
    for (const [i, k] of [[B.hips, 1], [B.spine, -0.5], [B.chest, -0.5]] as const) { yawed.setFromAxisAngle(TALL, a * k).multiply(hold.fromArray(q, i * 4)).toArray(q, i * 4); }
  }
}
/** 1 for everything from the right shoulder on, 2 from the left. */
function limbs({ parent }: Rig): Uint8Array { const out = new Uint8Array(parent.length); for (let i = 1; i < out.length; i++) for (let p = i; p > 0; p = parent[p]!) if (p === B.padR || p === B.padL) { out[i] = p === B.padR ? 1 : 2; break; } return out; }
/** Where a joint stands, seen from the one it hangs from. */
const rested = ({ rest, parent }: Rig, i: number): THREE.Vector3 => { const p = parent[i]! * 3; return resting.set(rest[i * 3]! - rest[p]!, rest[i * 3 + 1]! - rest[p + 1]!, rest[i * 3 + 2]! - rest[p + 2]!); }, resting = new THREE.Vector3();
const hold = new THREE.Quaternion(), roll = new THREE.Quaternion(), E = new THREE.Euler();
function reel(q: Float32Array, t: number): void { for (const [i, k] of [[B.head, 0.3], [B.chest, 0.08], [B.spine, 0.06]] as const) roll.setFromEuler(E.set(0.5 * k + k * Math.cos(t * 5.2), 0, k * Math.sin(t * 5.2))).premultiply(hold.fromArray(q, i * 4)).toArray(q, i * 4); }
