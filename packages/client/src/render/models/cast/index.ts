import * as THREE from 'three';
import type { CharacterDesc } from '../../../contracts.ts';
import type { Animator, AnimSet } from '../../characters/animator.ts';
import type { CharacterDefinition, ModelBody } from '../../characters/body.ts';
import { folkAnims } from '../../characters/clips/folk.ts';
import type { Rig, SkeletonInstance } from '../../characters/rig.ts';
import { modelPaints } from '../../materials/modelled.ts';
import { createModelAnimator, forgetMoves, movesOf, type ModelAnimator } from '../animator.ts';
import { ask, dressStats, dressed, expect, hold, hurry, isComing, onGone, paletteOf, sinceLast, waiting, wears, type Dressed, type Picked } from '../dress.ts';
import { art, coming, loadArt, pages } from '../store.ts';
import { beastFor, coat } from './beasts.ts';
import { deadFor } from './dead.ts';
import { personFor } from './people.ts';
import { isSlave, SLAVES_ALIKE, slaveFor } from './slaves.ts';
import type { Part, Role } from './role.ts';

export type { Part, Role } from './role.ts';

/** Pieces that are dyed by themselves say which of his coats of colours is theirs (dress.ts, wornOf). */
const fits = new WeakMap<Role, { worn: readonly string[]; coats: readonly Picked[] }>();
export function wornBy(role: Role): { worn: readonly string[]; coats: readonly Picked[] } {
  let f = fits.get(role);
  if (!f) {
    const keys: string[] = [], coats: Picked[] = [];
    const worn = role.worn.map((id) => { const own = role.coats?.[id]; if (!own) return id; const key = JSON.stringify(own); let n = keys.indexOf(key); if (n < 0) { n = keys.push(key) - 1; coats.push(own); } return `${id}~${n + 1}`; });
    fits.set(role, (f = { worn, coats }));
  }
  return f;
}

/** Who somebody is played by, whether his model is here or not. Whoever goes by his own name comes before whoever goes by his body. */
export function partFor(body: string, desc: Who, tint?: CharacterDesc['tint']): Part | null {
  const slave = isSlave(desc.def) ? slaveFor(desc.def, desc.seed) : null; if (slave) return slave;
  const dead = deadFor(body, desc.def, tint); if (dead) return dead;
  const beast = beastFor(desc.def, body); if (beast) return { name: `${desc.def}/${body}`, role: beast, tint: beast.tint ?? coat(tint) };
  return personFor(body, desc, tint);
}
type Who = Pick<CharacterDesc, 'kind' | 'gear' | 'def' | 'name'> & Partial<Pick<CharacterDesc, 'seed' | 'tool' | 'pack'>>;
/** What he is drawn from, or null: nobody plays him, or he is not here. */
export function castFor(body: string, desc: Who, tint?: CharacterDesc['tint']): CharacterDefinition | null {
  if (!art()) return null;
  const p = partFor(body, desc, tint), def = p && modelled(p.name, p.role, p.tint ?? p.role.tint); if (!def?.model || desc.kind !== 'player') return def;
  // Whoever plays changes his clothes, and nothing else about him: the same bones, the same step.
  const other: NonNullable<ModelBody['other']> = (looks, tool, pack) => {
    const q = partFor(body, { ...desc, gear: looks ?? null, tool, pack }, tint); if (!q) return null;
    const { worn } = wornBy(q.role);
    return () => { const m = ask(worn, 0) ? modelled(q.name, q.role)?.model : undefined; return m ? { ...m, other } : null; };
  };
  return { ...def, model: { ...def.model, other } };
}
/**
 * For whoever was made the old way because his model was not here: asks for it, and is true as soon as it is and he may change over (game/Actors.ts).
 * `far`: metres; those nearest come first. Null: nobody plays him.
 */
export function castSoon(body: string, desc: Who, tint?: CharacterDesc['tint']): ((far: number) => boolean) | null {
  // On the start screen one stands there before anybody knows what there is.
  if (!art() && coming()) { let soon: ReturnType<typeof castSoon> | undefined; return (far) => { if (!art()) return false; soon ??= castSoon(body, desc, tint); return soon?.(far) ?? false; }; }
  const p = art() && partFor(body, desc, tint); if (!p) return null;
  const { worn } = wornBy(p.role); missed.set(worn.join('+'), worn);
  return (far) => ask(worn, far) && modelled(p.name, p.role, p.tint ?? p.role.tint) !== null;
}
/** Whoever was made the old way because his model was not here, so far: a picture of a scene (preview/main.ts) is taken when they are. */
export const missed = new Map<string, readonly string[]>();
/** Some are not all alike, and who will be met of them nobody knows: then all there are. */
const alike = (desc: Who): Who[] => (isSlave(desc.def) ? Array.from({ length: SLAVES_ALIKE * 3 }, (_, seed) => ({ ...desc, seed })) : [desc]);
/** Everybody who lives in a country, before the first of them is met. */
export function castAhead(all: readonly { body: string; desc: Who; tint?: CharacterDesc['tint'] }[]): void {
  if (art()) expect(all.flatMap(({ body, desc, tint }) => alike(desc).flatMap((d) => { const p = partFor(body, d, tint); return p ? [wornBy(p.role).worn] : []; })));
}
/** Is his model on its way? */
export function castComing(body: string, desc: Who, tint?: CharacterDesc['tint']): boolean { const p = art() && partFor(body, desc, tint); return !!p && isComing(wornBy(p.role).worn); }
/** Is somebody one can see still waited for? Asked behind the loading screen, and then more is fetched at once than otherwise. */
export const castWaits = (): boolean => art() !== null && waiting();
/** Bodies keep coming. */
export const castFlows = (): boolean => sinceLast() < FLOW_MS;
const FLOW_MS = 1500;
export const castHurry = (on: boolean): void => { if (art()) hurry(on); };

/** In the air as long as it lives; and what has wings and no clip for them beats them when it flies. */
function aloft(a: Animator, inst: SkeletonInstance, rig: Rig, lift: number, beats: number | null): Animator {
  const { update } = a, wings = beats === null ? [] : (['wingL', 'wingR'] as const).flatMap((n, i) => (rig.index[n] === undefined ? [] : [[inst.bones[rig.index[n]]!, i ? -1 : 1] as const])); let t = beats ?? 0;
  a.update = (dt, g) => {
    update.call(a, dt, g); inst.root.position.y = rig.rest[4]! + lift * (1 - a.deadLevel);
    if (g.flying) { t += dt; for (const [w, s] of wings) w.quaternion.setFromAxisAngle(ALONG, s * (1.25 + 0.75 * Math.sin(t * 26))); }
  };
  return a;
}
const ALONG = new THREE.Vector3(0, 0, 1);

/** What people do for whom nobody has made a clip: once for each build, however many of them there are. */
const owns = new WeakMap<Rig, AnimSet>();
const own = (rig: Rig): AnimSet => { let a = owns.get(rig); if (!a) owns.set(rig, (a = folkAnims(rig.spec, {}))); return a; };
const bodies = new Map<string, { d: Dressed; def: CharacterDefinition }>();
onGone((d) => { for (const [k, b] of bodies) if (b.d === d) bodies.delete(k); if (!wears((o) => o.skeleton === d.skeleton && o.moves === d.moves)) forgetMoves(d); });
/** One body with these things on, or null as long as they are not here. */
export function modelled(name: string, role: Role, tint?: CharacterDesc['tint']): CharacterDefinition | null {
  const { worn, coats } = wornBy(role), d = dressed(worn); if (!d) return null;
  const key = `${name}|${d.key}|${JSON.stringify([role.colours ?? {}, coats])}|${tint?.join() ?? ''}|${role.light ?? ''}|${role.lift ?? ''}|${role.flaps ?? ''}|${role.height}|${role.keeps ?? ''}|${role.shade ?? ''}`, known = bodies.get(key); if (known) return known.def;
  const m = movesOf(d); if (!m) return null;
  const ours: AnimSet | null = d.rig.people ? own(d.rig.rig) : null, book = pages(), size = role.height / d.tall, lift = (role.lift ?? 0) / size;
  const model: ModelBody = { rig: d.rig.rig, levels: d.levels, palette: paletteOf(d, role.colours, tint, role.light, coats, role), triangles: d.triangles, paints: modelPaints(book), deliver: (gl) => book.deliver(gl, d.skins), shows: (gl) => book.shows(gl, d.skins), mine: () => book.dear(d.skins), hold: () => hold(d), settle: (a) => (a as Partial<ModelAnimator>).holds?.(d), animate: (inst, scale, seed) => { const a = createModelAnimator(d, m, inst, ours, scale, seed); return lift || role.flaps ? aloft(a, inst, d.rig.rig, lift, role.flaps ? seed : null) : a; } };
  const def: CharacterDefinition = { rig: d.rig.rig.spec, build: () => {}, anim: ours ?? ({} as AnimSet), model, size, height: d.tall + lift, reach: d.levels[0]!.boundingSphere!.radius * 1.4, rim: role.rim ?? '#ffe6cf', rimStrength: role.rimStrength ?? 0.35, muzzle: (role.muzzle as CharacterDefinition['muzzle'] | undefined) ?? { bone: d.rig.people ? 'handR' : 'head', at: d.rig.people ? [0, 0, 0.6] : [0, 0, 0.2] }, glows: [] };
  bodies.set(key, { d, def });
  return def;
}
/** The list of what there is. True if there is any; never fails. Where a line is so slow that it takes longer than `ms`, the game does not wait: whoever is met before that has the old body, whoever comes later the new one. */
export function castReady(ms = Infinity): Promise<boolean> {
  const all = loadArt().then((index) => index !== null);
  return ms === Infinity ? all : Promise.race([all, new Promise<boolean>((done) => { setTimeout(() => done(false), ms); })]);
}
/** What ranks have to know of them beforehand (characters/ranks.ts). */
export const castPaints = (): Pick<ModelBody, 'paints' | 'deliver'> => { const book = pages(); return { paints: modelPaints(book), deliver: (gl) => book.deliver(gl, []) }; };
/** Once for every picture, with the card the world is drawn on: sends what has come. */
export const castPump = (gl: THREE.WebGLRenderer): void => { if (art()) pages().pump(gl); };
export const castStats = (): object | null => (art() ? { ...dressStats(), book: pages().stats } : null);
