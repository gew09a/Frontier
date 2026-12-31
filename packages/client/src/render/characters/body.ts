import type * as THREE from 'three';
import { createMeshBuilder, finely, mirrorX, xf, type Paint, type Poly, type V3, type WeightFn, type Weights } from '../materials/geo/index.ts';
import type { ClassId } from '@frontier/shared';
import type { CharacterDesc } from '../../contracts.ts';
import type { AnimSet, Animator } from './animator.ts';
import { B, createRig, type BoneName, type Rig, type RigSpec, type SkeletonInstance } from './rig.ts';

/** What a character file provides: proportions, geometry, motion. */
export interface CharacterDefinition {
  rig: RigSpec;
  build(b: Body): void;
  anim: AnimSet;
  /** Drawn this many times as big as it was written down. `height` and `radius` are before it. Great things are written at the size of a horse, so that clips and hides are shared with smaller kin. */
  size?: number;
  /** Top of the head/helm at scale 1; crests and horns may go above. */
  height: number;
  /** How far it gets from its own middle, tail and wings included; for culling. Default: from the height. */
  reach?: number;
  /** Click/target radius at scale 1. Default: the enemy table, or a person. */
  radius?: number;
  /** Rim light colour: warm sky for friends, ember for the AI faction. */
  rim: string;
  rimStrength?: number;
  /** Where projectiles and swing trails start. `cast` overrides it while a cast is running. */
  muzzle: { bone: string; at: V3 };
  castMuzzle?: { bone: string; at: V3 };
  /** Enlarges everything on the head bone; heroic proportions want a slightly big head. */
  headScale?: number;
  /** Embers and flames outlive it: engines burn after they are wrecked. */
  burns?: boolean;
  /** Bones that carry a cast glow (see castGlow). Default: both hands. */
  glows?: readonly string[];
  /** Somebody who puts things on: the body comes from the wardrobe (outfits/), `build` is not asked. */
  wears?: ClassId;
  /** Made by hand and not by code: `build` is not asked then either (render/models). */
  model?: ModelBody;
  /** Colour of that glow, where the school's own would tell the wrong story: the barrow dead burn cold. */
  castTint?: string;
}

/** A body that came ready made, with its own bones, clips and pictures. */
export interface ModelBody {
  /** Whoever changes his clothes: asks for what he is drawn from in these things, on the same skeleton. The answer is asked until it says so; null: not here yet. Left out: he never does. */
  readonly other?: (looks: CharacterDesc['gear'], tool: string | null, pack: boolean) => (() => ModelBody | null) | null;
  /** He has these in his hands now: said to the one that moves him. */
  settle?(a: Animator): void;
  readonly rig: Rig;
  /** From near to far, and how the numbers behind the bones are filled that say whose colours these are. */
  readonly levels: readonly THREE.BufferGeometry[]; readonly palette: Float32Array;
  readonly triangles: number;
  readonly paints: { readonly one: { readonly paint: THREE.Material; readonly ink: THREE.Material }; readonly ranks: { readonly paint: THREE.Material; readonly ink: THREE.Material }; ghost(): THREE.Material };
  /** Just before it is drawn: what is still missing on the card. */
  deliver(gl: THREE.WebGLRenderer): void;
  /** Is everything of it on this card? Until then there is nothing to be seen of what is missing. */
  shows(gl: THREE.WebGLRenderer): boolean;
  /** It is I who wears this: a window in which I stand is to show me at once. */
  mine(): void;
  /** Somebody has it on: it stays. The answer gives it back. */
  hold(): () => void;
  animate(inst: SkeletonInstance, scale: number, seed: number): Animator;
}

export interface SideBones { pad: number; arm: number; fore: number; hand: number; leg: number; shin: number; foot: number; glow: number }

export interface Body {
  readonly rig: Rig;
  /** Add a part in the bone's local space. */
  part(bone: BoneName | (string & {}), poly: Poly, paint: Paint, weights?: Weights | WeightFn): void;
  /** Run once per side. `s` is -1 for the right, +1 for the left. */
  sides(fn: (s: -1 | 1, name: 'R' | 'L') => void): void;
  /** Author for the left (+x) side, mirror automatically for the right. */
  mir(s: -1 | 1, poly: Poly): Poly;
  bone(name: string): number;
  readonly triangles: number;
}

export interface BuiltBody { rig: Rig; geometry: THREE.BufferGeometry; triangles: number }

export function buildBody(def: CharacterDefinition): BuiltBody {
  const rig = createRig(def.rig), mb = createMeshBuilder();
  const bone = (n: string): number => {
    const i = rig.index[n];
    if (i === undefined) throw new Error(`unknown bone ${n}`);
    return i;
  };
  const body: Body = {
    rig, bone,
    get triangles() { return mb.triangles; },
    part(name, poly, paint, weights) {
      const i = bone(name);
      if (i === B.head && def.headScale) poly = xf(poly, { s: def.headScale });
      mb.add(poly, paint, [rig.rest[i * 3]!, rig.rest[i * 3 + 1]!, rig.rest[i * 3 + 2]!], weights ?? [[i, 1]]);
    },
    sides(fn) { fn(-1, 'R'); fn(1, 'L'); },
    mir: (s, p) => (s < 0 ? mirrorX(p) : p),
  };
  finely('body', () => def.build(body));
  return { rig, geometry: mb.build(true), triangles: mb.triangles };
}

/** Weights for cloth hanging from y=0 over a chain of bones, blended across each joint. */
export function chain(bones: readonly number[], lens: readonly number[], blend = 0.3): WeightFn {
  return (_x, y) => {
    let d = -y, i = 0;
    while (i < bones.length - 1 && d > lens[i]!) { d -= lens[i]!; i++; }
    const l = lens[i] ?? lens[lens.length - 1]!, t = d / l;
    if (t < blend && i > 0) { const w = 0.5 + 0.5 * (t / blend); return [[bones[i]!, w], [bones[i - 1]!, 1 - w]]; }
    if (t > 1 - blend && i < bones.length - 1) { const w = 0.5 + 0.5 * ((1 - t) / blend); return [[bones[i]!, w], [bones[i + 1]!, 1 - w]]; }
    return [[bones[i]!, 1]];
  };
}

/** Turn something modelled pointing up (+y, flat to ±z) into grip space: tip along +z, leading edge down (-y). */
export const toGrip = (p: Poly): Poly => xf(xf(p, { r: [0, Math.PI / 2, 0] }), { r: [Math.PI / 2, 0, 0] });

export { B };
