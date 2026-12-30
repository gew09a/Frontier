import * as THREE from 'three';
import type { CharacterDesc } from '../../../contracts.ts';
import type { Animator, AnimSet } from '../../characters/animator.ts';
import type { CharacterDefinition, ModelBody } from '../../characters/body.ts';
import { folkAnims } from '../../characters/clips/folk.ts';
import type { Rig, SkeletonInstance } from '../../characters/rig.ts';
import { modelPaints } from '../../materials/modelled.ts';
import { createModelAnimator, movesOf } from '../animator.ts';
import { dress, dressed, paletteOf } from '../dress.ts';
import { art, loadArt, pages } from '../store.ts';
import { BEASTS, beastFor, coat } from './beasts.ts';
import { deadFor } from './dead.ts';
import { PEOPLE, personFor } from './people.ts';
import type { Part, Role } from './role.ts';

export type { Part, Role } from './role.ts';

/** Who somebody is played by, whether his model is here or not. Whoever goes by his own name comes before whoever goes by his body. */
export function partFor(body: string, desc: Pick<CharacterDesc, 'kind' | 'gear' | 'def'>, tint?: CharacterDesc['tint']): Part | null {
  const dead = deadFor(body, desc.def, tint); if (dead) return dead;
  const beast = beastFor(desc.def, body); if (beast) return { name: `${desc.def}/${body}`, role: beast, tint: beast.tint ?? coat(tint) };
  return personFor(body, desc, tint);
}
/** What he is drawn from, or null: nobody plays him, or he is not here. */
export function castFor(body: string, desc: Pick<CharacterDesc, 'kind' | 'gear' | 'def'>, tint?: CharacterDesc['tint']): CharacterDefinition | null {
  if (!art()) return null;
  const p = partFor(body, desc, tint);
  return p && modelled(p.name, p.role, p.tint ?? p.role.tint);
}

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

const bodies = new Map<string, CharacterDefinition>();
/** One body with these things on, or null as long as they are not here. */
export function modelled(name: string, role: Role, tint?: CharacterDesc['tint']): CharacterDefinition | null {
  const d = dressed(role.worn); if (!d) return null;
  const key = `${name}|${d.key}|${JSON.stringify(role.colours ?? {})}|${tint?.join() ?? ''}|${role.light ?? ''}|${role.lift ?? ''}|${role.flaps ?? ''}|${role.height}|${role.keeps ?? ''}|${role.shade ?? ''}`; let def = bodies.get(key);
  if (!def) {
    const m = movesOf(d); if (!m) return null;
    const ours: AnimSet | null = d.rig.people ? folkAnims(d.rig.rig.spec, {}) : null, book = pages(), size = role.height / d.tall, lift = (role.lift ?? 0) / size;
    const model: ModelBody = { rig: d.rig.rig, levels: d.levels, palette: paletteOf(d, role.colours, tint, role.light, role), triangles: d.triangles, paints: modelPaints(book), deliver: (gl) => book.deliver(gl), animate: (inst, scale, seed) => { const a = createModelAnimator(d, m, inst, ours, scale, seed); return lift || role.flaps ? aloft(a, inst, d.rig.rig, lift, role.flaps ? seed : null) : a; } };
    def = { rig: d.rig.rig.spec, build: () => {}, anim: ours ?? ({} as AnimSet), model, size, height: d.tall + lift, reach: d.levels[0]!.boundingSphere!.radius * 1.4, rim: role.rim ?? '#ffe6cf', rimStrength: role.rimStrength ?? 0.35, muzzle: (role.muzzle as CharacterDefinition['muzzle'] | undefined) ?? { bone: d.rig.people ? 'handR' : 'head', at: d.rig.people ? [0, 0, 0.6] : [0, 0, 0.2] }, glows: [] };
    bodies.set(key, def);
  }
  return def;
}
/**
 * Everybody who has a role, before the first of them is seen. True if there are any; never fails. Where a line is so slow that it takes longer
 * than `ms`, the game does not wait: whoever is met before that has the old body, whoever comes later the new one.
 */
let all: Promise<boolean> | null = null;
export function castReady(ms = Infinity): Promise<boolean> {
  all ??= loadArt().then(async (index) => { if (!index) return false; return (await Promise.all([...Object.values(BEASTS), ...Object.values(PEOPLE)].map((r) => dress(r.worn)))).some((d) => d !== null); });
  return ms === Infinity ? all : Promise.race([all, new Promise<boolean>((done) => { setTimeout(() => done(false), ms); })]);
}
/** What ranks have to know of them beforehand (characters/ranks.ts). */
export const castPaints = (): Pick<ModelBody, 'paints' | 'deliver'> => { const book = pages(); return { paints: modelPaints(book), deliver: (gl) => book.deliver(gl) }; };
